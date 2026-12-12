import {readFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import type {Resource,SourceEvidence} from './src/data';
import {masteryChapters} from './src/lesson-details';
import {containsTerm,contentTopics,normalizeEvidence,splitStudyText,type ContentChunk} from './src/source-content';
import {topics} from './src/syllabus';

export type IndexedSource={resource:Resource;extension:string;path:string};
type Document={path:string;pages:string[]};
type Section=ContentChunk & {method:'text'|'OCR'|'workbook';resource:Resource};
type HistoricalPrompt={title:string;text:string;page:number;file:string};

function substantive(text:string){
 return text.replace(/https?:\/\/[^\s]+/g,'').trim().length>100;
}
function withoutMarkup(text:string){
 return text.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi,'').replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi,'')
  .replace(/<\/(?:p|li|h[1-6]|tr|div)>|<br\s*\/?>/gi,'\n').replace(/<[^>]*>/g,'').replace(/&(?:nbsp|lt|gt|amp|quot);/g,value=>({'&nbsp;':' ','&lt;':'<','&gt;':'>','&amp;':'&','&quot;':'"'}[value]??value));
}
const verbalGrammarTerms=['English grammar','subject verb agreement','verb tense','prepositions','modifiers','conditionals','error spotting'];

function evidenceLine(text:string,terms:string[]){
 return text.split('\n')
  .map(line=>line.trim().replace(/^(?:[-*+]\s+|[├└]─+\s*)/,''))
  .find(line=>line.length>=12&&line.length<=240&&!/^\||https?:\/\//i.test(line)
   &&terms.some(term=>containsTerm(normalizeEvidence(line),term)));
}

export async function loadInlineIndex(indexDir:string,entries:IndexedSource[]){
 const [pdf,legacyOcr,fullOcr,workbooks]=await Promise.all([
  readFile(resolve(indexDir,'pdf-index.json'),'utf8').then(text=>(JSON.parse(text) as {documents:Document[]}).documents).catch(()=>[]),
  readFile(resolve(indexDir,'ocr-pages.jsonl'),'utf8').catch(()=>''),
  readFile(resolve(indexDir,'full-ocr','pages.jsonl'),'utf8').catch(()=>''),
  readFile(resolve(indexDir,'workbooks.json'),'utf8').then(text=>JSON.parse(text) as Record<string,string>).catch(()=>({} as Record<string,string>)),
 ]);
 const docs=new Map(pdf.map(doc=>[doc.path,doc]));
 const scans=new Map<string,string>();
 for(const records of [legacyOcr,fullOcr]){
  for(const line of records.trim().split('\n').filter(Boolean)){
   try{
    const page=JSON.parse(line) as {path:string;page:number;text:string;status?:string};
    if(page.text.trim()&&(!page.status||page.status==='ok')){
     const name=page.path.startsWith('Forge Study Pack/')?page.path.slice('Forge Study Pack/'.length):page.path;
     scans.set(name+':'+page.page,page.text);
    }
   }catch{/* An incomplete OCR row does not affect the rest of the index. */}
  }
 }
 const byResource=new Map<string,Section[]>();
 await Promise.all(entries.map(async entry=>{
  const {resource,extension,path}=entry;
  if(extension==='.pdf'){
   const doc=docs.get(resource.origin)??pdf.find(item=>path.replaceAll('\\','/').endsWith('/'+item.path));
   if(!doc)return;
   byResource.set(resource.id,doc.pages.map((body,i)=>{
    const position=i+1;
    const scan=scans.get(doc.path+':'+position);
    const useScan=Boolean(scan&&scan.trim().length>body.trim().length&&body.trim().length<100);
    const text=useScan?scan!:body;
    const title=text.split('\n').find(line=>/[a-z]{3}/i.test(line)&&line.trim().length<120)?.trim()??'Page '+position;
    return {resource,title,text,page:position,method:useScan?'OCR':'text',topics:resource.topic?[resource.topic]:contentTopics(title,text,resource.subject)};
   }));
  }else if(['.md','.txt','.html','.csv','.json','.xlsx'].includes(extension)){
   const text=extension==='.xlsx'?workbooks[resource.title]:await readFile(path,'utf8').catch(()=>'');
   if(!text)return;
   const body=extension==='.html'?withoutMarkup(text):text;
   byResource.set(resource.id,splitStudyText(body,resource.subject,resource.topic).map(section=>({
    ...section,resource,method:extension==='.xlsx'?'workbook':'text',
   })));
  }
 }));
 const all=[...byResource.values()].flat();
 const topicSections=new Map<string,Section[]>();
 const synthesis:Record<string,SourceEvidence[]>={};
 const searchable=all.filter(section=>substantive(section.text)&&!/answer key|Free Resourcs|Syllabus\.pdf/i.test(section.resource.title));
 const byTopic=new Map<string,Section[]>();
 for(const section of searchable)for(const id of section.topics){
  const items=byTopic.get(id);
  if(items)items.push(section);
  else byTopic.set(id,[section]);
 }
 const normalized=new Map(searchable.map(section=>[section,normalizeEvidence(section.title+' '+section.text)]));
 for(const topic of topics){
  const {id}=topic;
  const concepts=masteryChapters[id]?.theory??topic.sub.map(name=>({name,terms:[name,...name.split(/, | & | and /i)]}));
  const topicMatches=byTopic.get(id)??[];
  const relevant=searchable.filter(section=>!section.resource.subject||section.resource.subject===topic.subject||section.resource.topic===id);
  const classified=new Set(topicMatches);
  const evidence:SourceEvidence[]=[];
  for(const concept of concepts){
   const terms=(id==='verbal'&&concept.name==='Grammar'?verbalGrammarTerms:concept.terms).filter(term=>term.length>=3);
   const matches=relevant.filter(section=>terms.some(term=>containsTerm(normalized.get(section)!,term)));
   for(const item of matches)classified.add(item);
   const sources=new Set(matches.map(section=>section.resource.id));
   const excerpts=matches.flatMap(section=>{
    if(/\.pdf$/i.test(section.resource.title))return [];
    const match=evidenceLine(section.text,terms);
    if(!match||normalizeEvidence(match)===normalizeEvidence(section.title))return [];
    const score=Number(section.resource.topic===id)*8
     +Number(section.resource.subject===topic.subject)*4
     +Number(Boolean(section.layer&&section.layer!=='reference'))*3
     +Number(section.topics.includes(id))*2
     -Number(section.method==='OCR');
    return [{section,score,match}];
   }).sort((a,b)=>b.score-a.score||a.section.resource.title.localeCompare(b.section.resource.title)||(a.section.page??0)-(b.section.page??0));
   const usedFiles=new Set<string>();
   const usedText=new Set<string>();
   const examples:SourceEvidence['examples']=[];
   for(const {section,match} of excerpts){
    const textKey=normalizeEvidence(match);
    if(usedFiles.has(section.resource.id)||usedText.has(textKey))continue;
    usedFiles.add(section.resource.id);usedText.add(textKey);
    examples.push({file:section.resource.title,heading:section.title,page:section.page,method:section.method,match});
    if(examples.length===4)break;
   }
   evidence.push({concept:concept.name,sections:matches.length,files:sources.size,examples});
  }
  topicSections.set(id,[...classified].sort((a,b)=>Number(a.resource.kind==='paper')-Number(b.resource.kind==='paper')||a.resource.title.localeCompare(b.resource.title)||(a.page??0)-(b.page??0)));
  synthesis[id]=evidence;
 }
 const historical=new Map<string,HistoricalPrompt[]>();
 const seen=new Map<string,Set<string>>();
 const heading=/^(?:\d+(?:\.\d+)*\s+)?([^\n:]{3,100}):\s*GATE\s+CSE\s+(\d{4})([^\n|]*?)\s*\|\s*(?:GA\s+)?Question:\s*([\d]+[\w-]*)[^\n]*$/gmi;
 for(const section of all){
  if(!/^Gate 202[56]\//.test(section.resource.origin)||!section.page)continue;
  const headers=[...section.text.matchAll(heading)];
  for(const [i,match] of headers.entries()){
   const [title,theme,year,set,number]=match;
   const body=section.text.slice(match.index+title.length,headers[i+1]?.index)
    .split(/\n(?:gate(?:cse)?-?\d{4}\b|Answer key\b)/i)[0].trim();
   if(!body)continue;
   const label=normalizeEvidence(theme);
   const ids=topics.filter(topic=>[topic.label,...topic.aliases,...(masteryChapters[topic.id]?.theory.flatMap(concept=>concept.terms)??[])]
    .some(term=>term.length>=4&&containsTerm(label,term))).map(topic=>topic.id);
   const key=[year,set.trim().toLowerCase(),number.toLowerCase()].join(':');
   for(const id of ids){
    const keys=seen.get(id)??new Set<string>();
    if(keys.has(key))continue;
    keys.add(key);seen.set(id,keys);
    const prompts=historical.get(id)??[];
    prompts.push({title:title.trim(),text:body,page:section.page,file:section.resource.title});
    historical.set(id,prompts);
   }
  }
 }
 return {byResource,topicSections,synthesis,historical};
}
