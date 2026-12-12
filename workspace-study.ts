import {readFile} from 'node:fs/promises';
import {resolve,dirname} from 'node:path';
import type {Resource,StudySources} from './src/data';
import {topics} from './src/syllabus';
import {freeGuide,type ResourceAudit} from './src/resource-audit';
import {masteryChapters} from './src/lesson-details';
import {containsTerm,normalizeEvidence} from './src/source-content';
import {youtubeEmbed} from './src/youtube';

type PdfLink={url:string;video?:string;playlist?:string;page:number;title:string;context:string;section?:string};
type PdfInfo={path:string;pageCount:number;textPages:number;links:PdfLink[];pages:string[]};
const sections:Record<string,{subject:string;topic?:string}> = {
 'Operating System':{subject:'os'},'Computer Organization and Architecture (COA)':{subject:'coa'},
 'Computer Network (CN)':{subject:'net'},'Compiler Design (CD)':{subject:'compiler'},
 'Theory of Computation (TOC)':{subject:'toc'},'C-Programming':{subject:'prog',topic:'pointers'},
 'Data Structures (DS)':{subject:'prog'},Algorithm:{subject:'algo'},Algorithms:{subject:'algo'},
 'Digital Logic':{subject:'digital'},'Database Management System (DBMS)':{subject:'db'},
 'Discrete Mathematics':{subject:'math',topic:'discrete'},'Linear Algebra (LA)':{subject:'math',topic:'linear'},
 Probability:{subject:'math',topic:'prob'},Calculus:{subject:'math',topic:'calculus'},Aptitude:{subject:'ga'}
};
const extraPatterns:Record<string,string[]> = {
 discrete:['combinatory','graph planarity','graph coloring','graph connectivity','graph matching','first order logic','pigeonhole principle','group theory','partial order','set theory','relations'],
 linear:['matrix','eigen value','system of equations'],quant:['speed time distance','profit loss','ratio proportion','permutation and combination'],
 boolean:['min sum of products','prime implicants','functional completeness'],number:['binary codes','ieee representation'],
 vm:['demand paging','multilevel paging','translation lookaside buffer','least recently used'],tx:['timestamp ordering','two phase locking','conflict serializable'],
 lex:['compiler tokenization'],cache:['conflict misses','average memory access time','direct mapping'],
 paths:['bellman ford','dijkstras algorithm','minimum spanning tree','shortest path'],
 normal:['candidate key','armstrong axioms','functional dependency','relational model'],ra:['joins','natural join','tuple relational calculus'],
 automata:['minimal state automata','regular grammar','regular language'],cfg:['identify class language','dpda','pushdown automata'],tm:['reduction','recursively enumerable languages'],
 pointers:['programming in c','aliasing'],routing:['distance vector routing','routing protocols'],layers:['osi model','network layering']
};
function bookPatterns(documents:PdfInfo[]){
 const entries=new Map<string,Map<string,{year:number;theme:string}>>();
 const names=topics.map(topic=>({id:topic.id,aliases:[topic.label,...topic.aliases,...extraPatterns[topic.id]??[]].map(text=>text.toLowerCase())}));
 for(const doc of documents.filter(d=>/^Gate 202[56]\//.test(d.path))){
  for(const page of doc.pages)for(const m of page.matchAll(/^(?:\d+(?:\.\d+)*\s+)?([^\n:]{3,90}):\s*GATE CSE\s+(20\d{2})([^\n]*?)\|\s*Question:\s*(\d+)/gmi)){
   const year=Number(m[2]);if(year<2010||year>2026)continue;
   const theme=m[1].trim(), lower=theme.toLowerCase();
   const key=year+':'+(m[3].match(/set\s*(\d+)/i)?.[1]??'')+':'+m[4];
   const matches=names.filter(t=>t.aliases.some(a=>a===lower||a.length>5&&lower.startsWith(a+' ')));
   if(matches.length!==1)continue;
   const id=matches[0].id;
   if(!entries.has(id))entries.set(id,new Map());
   entries.get(id)!.set(key,{year,theme});
  }
 }
 return Object.fromEntries([...entries].map(([topic,questions])=>{
  const records=[...questions.values()], frequency=new Map<string,number>();
  for(const row of records)frequency.set(row.theme,(frequency.get(row.theme)??0)+1);
  return [topic,{questions:records.length,years:[...new Set(records.map(r=>r.year))].sort((a,b)=>b-a),themes:[...frequency].sort((a,b)=>b[1]-a[1]).slice(0,4).map(([theme])=>theme)}];
 }));
}
function selectedName(file:string,link:PdfLink){
 if(file.startsWith('094')||file.startsWith('110'))return link.playlist?'SQL summary and worked PYQs':'SQL concept and PYQ walkthrough';
 if(file.startsWith('077'))return 'Relational algebra PYQ walkthrough';
 if(file.startsWith('049'))return 'Lossless decomposition and chase test';
 if(file.startsWith('214'))return 'Countability question solutions';
 if(/Homework/.test(file))return file.replace(/^\d+_/, '').replace(/\.pdf$/i,'').replaceAll('_',' ')+' · video solution';
 return link.title&&link.title.length<75?link.title:link.playlist?'Lecture playlist':'Recorded lesson';
}
export async function loadResourceAudit(root:string,resources:Resource[]):Promise<ResourceAudit>{
 const indexDir=resolve(dirname(root),'gate-forge-cs','.workspace-index');
 const audit=JSON.parse(await readFile(resolve(indexDir,'resource-links.json'),'utf8')) as ResourceAudit;
 const fileLinks=new Map(resources.filter(r=>r.url).map(r=>[r.origin,r.url!]));
 for(const link of audit.links)for(const source of link.sources){
  const url=fileLinks.get(source.file);
  if(url)source.sourceUrl=url+(source.page?'#page='+source.page:'');
 }
 return audit;
}
export async function prepareStudySources(root:string,resources:Resource[]):Promise<StudySources>{
 const indexDir=resolve(dirname(root),'gate-forge-cs','.workspace-index');
 const pdfIndex=await readFile(resolve(indexDir,'pdf-index.json'),'utf8');
 const audit=await loadResourceAudit(root,resources).catch(()=>null);
 const review=await readFile(resolve(indexDir,'pack-build','video-review.json'),'utf8')
  .then(text=>new Map((JSON.parse(text) as {url:string;title?:string}[]).flatMap(item=>item.title?[[item.url,item.title]]:[])))
  .catch(()=>new Map<string,string>());
 const {documents}=JSON.parse(pdfIndex) as {documents:PdfInfo[]};
 const ocr=await readFile(resolve(indexDir,'ocr-pages.jsonl'),'utf8').catch(()=>'');
 const sequences=await readFile(resolve(indexDir,'course-sequences.json'),'utf8').then(text=>JSON.parse(text) as Pick<StudySources,'units'|'supplementary'>).catch(()=>({units:[],supplementary:[]}));
 const ocrPages=ocr.split('\n').filter(row=>row.startsWith('{')).flatMap(row=>{
  try{return [JSON.parse(row) as {path:string;page:number;text:string}];}catch{return [];}
 });
 const paths=new Map(resources.map(r=>[r.origin,r]));
 const lectures:StudySources['lectures']=[];
 const guide='GATE CS Free Resourcs.pdf';
 for(const doc of documents){
  const reference=paths.get(doc.path);
  if(!reference?.url)continue;
  const name=reference.title;
  for(const link of doc.links){
   const mapping=sections[link.section??link.title]??sections[link.context];
   const fallback=doc.path===guide?(link.page===7?sections['Discrete Mathematics']:link.page===5&&link.playlist?sections.Algorithms:undefined):undefined;
   const subject=mapping?.subject??fallback?.subject??reference.subject;
   const topic=mapping?.topic??fallback?.topic??reference.topic;
   const item={id:'lecture:'+link.url, title:selectedName(name,link),subject,topic,url:link.url,video:link.video,playlist:link.playlist,
    from:name,page:link.page,sourceUrl:reference.url+'#page='+link.page};
   if(lectures.some(existing=>existing.id===item.id&&existing.topic===item.topic&&existing.subject===item.subject))continue;
   lectures.push(item);
  }
 }
 if(audit){
  const present=new Set(lectures.map(lecture=>lecture.url));
  for(const link of audit.links){
   if(!['video','playlist','channel'].includes(link.kind)||present.has(link.url))continue;
   const source=link.sources.find(s=>s.file===freeGuide&&s.methods.includes('text'))??link.sources.find(s=>s.file===freeGuide)??link.sources[0];
   const mapped=sections[source.section??''];
   const original=paths.get(source.file);
   lectures.push({id:'lecture:'+link.url,title:source.label??(link.kind==='channel'?'YouTube channel':link.kind==='playlist'?'YouTube playlist':'YouTube video'),
    subject:mapped?.subject??original?.subject,topic:mapped?.topic??original?.topic,url:link.url,video:link.video,playlist:link.playlist,
    from:original?.title??source.file,page:source.page??1,sourceUrl:source.sourceUrl??''});
   present.add(link.url);
  }
 }
 const morePractice:StudySources['practice']=[];
 const guideDoc=documents.find(d=>d.path===guide);
 const guideResource=paths.get(guide);
 if(guideDoc&&guideResource?.url){
  let section='';
  for(const [i,page] of guideDoc.pages.entries()){
   for(const line of page.replace(/(https?:)\/\s+\//gi,'$1//').split('\n')){
    const heading=line.trim();
    if(sections[heading]||/^(free mock tests|notes)$/i.test(heading))section=heading;
    for(const m of line.matchAll(/https?:\/\/(?:www\.)?gateoverflow\.in\/exam\/\d+\/[a-z0-9-]+/gi)){
     const url=m[0].replace(/^http:/,'https:');
     if(morePractice.some(existing=>existing.url===url))continue;
     const slug=url.split('/').at(-1)?.replaceAll('-',' ')??'Practice set';
     const mapping=sections[section];
     morePractice.push({title:slug,subject:mapping?.subject,topic:mapping?.topic,url,from:guide,page:i+1,sourceUrl:guideResource.url+'#page='+(i+1)});
    }
   }
  }
 }
 const playable=lectures.filter(lecture=>youtubeEmbed(lecture.url)).map(lecture=>{
  const title=review.get(lecture.url)??lecture.title;
  const label=normalizeEvidence(title);
  const candidates=topics.filter(topic=>lecture.topic?topic.id===lecture.topic:!lecture.subject||topic.subject===lecture.subject);
  const matches=candidates.flatMap(topic=>(masteryChapters[topic.id]?.theory??[]).filter(concept=>concept.terms.some(term=>term.length>=4&&containsTerm(label,term))).map(concept=>({topic,concept})));
  if(matches.length===1){
   const {topic,concept}=matches[0];
   return {...lecture,title,topic:topic.id,subject:topic.subject,concept:concept.name,
    takeaway:'Title match. Use this when reviewing '+concept.name.toLowerCase()+'. Check your understanding: '+concept.proof[0]};
  }
  if(!matches.length){
   const topicMatches=candidates.filter(topic=>[topic.label,...topic.aliases].some(term=>term.length>=5&&containsTerm(label,term)));
   if(topicMatches.length===1){
    const topic=topicMatches[0];
    return {...lecture,title,topic:topic.id,subject:topic.subject,concept:topic.label,
     takeaway:'Topic title match. Use the player to find the segment for '+topic.sub.join(', ')+'.'};
   }
  }
  return {...lecture,title,takeaway:matches.length>1?'The title names '+matches.map(item=>item.concept.name).join(', ')+'. Use the playlist index to find the relevant segment.':'The available label is course-level. The subject and title can guide your choice of segment.'};
 });
 return {lectures:playable,practice:morePractice,...sequences,patterns:bookPatterns(documents),stats:{pdfs:documents.length,pages:documents.reduce((n,d)=>n+d.pageCount,0),textPages:documents.reduce((n,d)=>n+d.textPages,0),ocrPages:ocrPages.filter(page=>page.text.replace(/\s/g,'').length>=10).length, uniqueLectures:new Set(playable.map(l=>youtubeEmbed(l.url))).size}};
}

