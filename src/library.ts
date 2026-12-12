import type {TutorChat} from './tutor-context';
import {openDB} from 'idb';
import Papa from 'papaparse';
import type {Question,Resource,StudyState} from './data';
import {emptyState} from './data';
import {subjects,topics,topicMap} from './syllabus';
import {contentTopics} from './source-content';
import {youtubeEmbed} from './youtube';
const database=openDB('gate-forge-cs',1,{upgrade(db){db.createObjectStore('state');db.createObjectStore('files');}});
export async function loadStudy(){return (await (await database).get('state','study') as StudyState|undefined) ?? emptyState;}
export async function loadTutorChats(){return (await (await database).get('state','tutor-chats') as TutorChat[]|undefined)??[];}
export async function saveTutorChat(chat:TutorChat){
 const store=(await database).transaction('state','readwrite');
 const chats=(await store.store.get('tutor-chats') as TutorChat[]|undefined)??[];
 await store.store.put([chat,...chats.filter(item=>item.id!==chat.id)].sort((a,b)=>b.updated-a.updated),'tutor-chats');
 await store.done;
}
export async function saveStudy(state:StudyState){await (await database).put('state',state,'study');}
export async function loadWorkspace():Promise<{resources:Resource[];questions:Question[];notice?:string}>{
 const response=await fetch('/api/workspace-library');
 if(!response.ok||!response.headers.get('Content-Type')?.includes('application/json'))return {resources:[],questions:[]};
 return await response.json();
}
export async function workspaceText(resource:Resource):Promise<string>{
 if(!resource.workspace||!resource.url) return resource.text??'';
 const response=await fetch(resource.url.replace('/files/','/text/'));
 if(!response.ok)throw new Error('Study text is unavailable for this source.');
 const body=await response.json() as {text:string};
 return body.text;
}
const sessionFiles=new Map<string,File>();
export async function getFile(id:string){
 const item= sessionFiles.get(id) ?? await (await database).get('files',id) as File|FileSystemFileHandle|undefined;
 return item&&'getFile' in item?await item.getFile():item;
}
const normalize=(s:string)=>s.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g,' ').trim();
const has=(text:string,part:string)=>(' '+text+' ').includes(' '+normalize(part)+' ');
const subjectAliases:Record<string,string[]>={ga:['aptitude','verbal ability'],math:['engineering mathematics','discrete mathematics'],digital:['digital logic','dl'],coa:['coa','computer organization','computer architecture'],prog:['programming and dsa','programming and data structures'],algo:['algorithm','algorithms'],toc:['toc','theory of computation','automata'],compiler:['compiler design'],os:['os','operating systems','operating system'],db:['dbms','database','databases'],net:['computer networks','networking']};
export function classify(path:string,head:string){
 const p=normalize(path), h=normalize(head);
 const subject=subjects.find(s=>subjectAliases[s.id].some(a=>has(p,a)))?.id;
 const ranked=topics.map(t=>({t,score:Math.max(0,...[t.label,...t.aliases].map(a=>has(p,a)?(a.includes(' ')?10:7):has(h,a)?3:0))}))
 .filter(({t,score})=>score>0&&(!subject||subject===t.subject)).sort((a,b)=>b.score-a.score);
 const top=ranked[0];
 return {topic:top && top.score>(ranked[1]?.score??0)?top.t.id:undefined,subject:subject??top?.t.subject};
}
const supported=/\.(pdf|mp4|mkv|webm|md|txt|json|csv|html)$/i;
const privateFile=/(admit.?card|score.?card|application.?form|registration|candidate.?response|payment|passport|signature|(?:CS|DA)\d{2}S\d{6,})/i;
const pathFor=(file:File)=>file.webkitRelativePath||file.name;
export async function loadPdf(source:Uint8Array<ArrayBuffer>|string){
 const [{getDocument,GlobalWorkerOptions},{default:worker}]=await Promise.all([import('pdfjs-dist'),import('pdfjs-dist/build/pdf.worker.min.mjs?url')]);
 GlobalWorkerOptions.workerSrc=worker;
 return getDocument(typeof source==='string'?{url:source}:{data:source});
}
export async function extractPdf(file:File){
 const task=await loadPdf(new Uint8Array(await file.arrayBuffer()));
 try {
  const pdf=await task.promise;
  const pages:string[]=[];
  const links=new Map<string,string>();
  for(let i=1;i<=pdf.numPages;i++){
   const page=await pdf.getPage(i);
   const [content,annotations]=await Promise.all([page.getTextContent(),page.getAnnotations()]);
   pages.push(content.items.map(item=>'str' in item?item.str+(item.hasEOL?'\n':' '):'').join(''));
   for(const annotation of annotations){
    const url=annotation.url??annotation.unsafeUrl;
    const embed=url&&youtubeEmbed(url);
    if(embed)links.set(embed,url);
   }
   page.cleanup();
  }
  return {text:pages.join('\n\f\n'),links:[...links.values()]};
 } finally {await task.destroy();}
}
export function parseTextQuestions(text:string){
 const blocks=text.split(/(?:^|\n)[ \t]*(?:Q(?:uestion)?\.?[ \t]*\d{1,3}[.):]?[ \t]+|\d{1,3}[.)][ \t]+)/im).slice(1);
 return blocks.flatMap(block=>{
  const key=block.match(/(?:^|\n)\s*(?:Answer(?:\s+Key)?|Ans)\s*[:=-]\s*([^\n]+)/i);
  if(!key)return [];
  const before=block.slice(0,key.index).trim();
  const options=[...before.matchAll(/(?:^|\n)\s*(?:\(([A-H])\)|([A-H])[.)])\s*([\s\S]*?)(?=\n\s*(?:\([A-H]\)|[A-H][.)])|$)/g)];
  const letters=key[1].trim().match(/^[A-H](?:\s*[,;/+ ]\s*[A-H])*$/i);
  const number=key[1].match(/^\s*(-?\d+(?:\.\d+)?)\s*(?:(?:to|–|\.\.)\s*(-?\d+(?:\.\d+)?))?\s*$/i);
  if(!options.length&&!number || options.length&&!letters)return [];
  const solution=block.match(/(?:Explanation|Solution)\s*[:=-]\s*([\s\S]+)/i)?.[1]?.trim();
  const answers=letters?.[0].toUpperCase().match(/[A-H]/g)??[];
  return [{stem:options.length?before.slice(0,options[0].index).trim():before,type:options.length?(answers.length>1||/\bMSQ\b/i.test(before)?'MSQ':'MCQ'):'NAT',
   choices:options.map(o=>o[3].trim()),answer:number?[Number(number[1]),Number(number[2]??number[1])]:answers.map(a=>options.findIndex(o=>(o[1]||o[2])===a)),
   marks:/\b2[\s-]*marks?\b/i.test(before)?2:1,steps:solution?[solution]:[]}];
 });
}
export function validateQuestion(row:unknown,resource:Resource,index:number):Question|undefined{
 if(!row||typeof row!=='object')return;
 const r=row as Record<string,unknown>;
 const text=String(r.stem??r.question??'').trim();
 const type=String(r.type??'MCQ').toUpperCase() as Question['type'];
 if(!text||!['MCQ','MSQ','NAT'].includes(type))return;
 const choices=Array.isArray(r.choices)?r.choices.map(String):typeof r.choices==='string'?r.choices.split('|').map(x=>x.trim()).filter(Boolean):[];
 const raw=Array.isArray(r.answer)?r.answer:String(r.answer??'').trim().split(/[,;|]|\s+to\s+/i).filter(Boolean);
 const answer=[...new Set(raw.map(a=>type!=='NAT'&&typeof a==='string'&&/^[A-H]$/i.test(a)?a.toUpperCase().charCodeAt(0)-65:Number(a)))];
 if(!answer.length || answer.some(n=>!Number.isFinite(n)) || (type==='NAT'&&answer.length>2) || (type!=='NAT'&&(choices.length<2||answer.some(n=>n<0||n>=choices.length||!Number.isInteger(n)))) || (type==='MCQ'&&answer.length!==1))return;
 const year=Number(r.year??resource.origin.match(/\b(20(?:1[0-9]|2[0-6]))\b/)?.[0]);
 const pyq=String(r.format??'').toUpperCase()==='PYQ'||/\b(pyq|previous.year|question.?paper)\b/i.test(resource.origin);
 const difficulty=String(r.difficulty??'').toLowerCase();
 const topic=typeof r.topic==='string'&&topicMap[r.topic]?r.topic:resource.topic??'';
 return {id:resource.id+'-q'+index,topic,title:String(r.title??('Imported question '+(index+1))),stem:text,type,marks:Number(r.marks)===2?2:1,
  difficulty:difficulty==='easy'?'Easy':difficulty==='hard'?'Hard':'Medium',choices,answer:type==='NAT'?[Math.min(...answer),Math.max(...answer)]:answer,
  steps:Array.isArray(r.steps)?r.steps.map(String):[String(r.solution??'')].filter(Boolean),source:resource.source,origin:resource.origin,format:pyq?'PYQ':'DPP',
  year:year>=2010&&year<=2026?year:undefined,fileId:resource.id,code:typeof r.code==='string'?r.code:undefined,language:typeof r.language==='string'?r.language:undefined,formula:typeof r.formula==='string'?r.formula:undefined};
}
export type FolderEntry={file:File;path:string;handle?:FileSystemFileHandle};
type DirectoryHandle=FileSystemDirectoryHandle & {values:()=>AsyncIterable<FileSystemFileHandle|DirectoryHandle>};
export const directoryPicker=(window as Window & {showDirectoryPicker?:()=>Promise<DirectoryHandle>}).showDirectoryPicker?.bind(window);
export async function listFolder(folder:DirectoryHandle,prefix=folder.name):Promise<FolderEntry[]>{
 const entries:FolderEntry[]=[];
 for await(const handle of folder.values()){
  if(handle.name.startsWith('.')||handle.name==='node_modules')continue;
  const path=prefix+'/'+handle.name;
  if(handle.kind==='directory')entries.push(...await listFolder(handle as DirectoryHandle,path));
  else {
   const fileHandle=handle as FileSystemFileHandle;
   entries.push({file:await fileHandle.getFile(),path,handle:fileHandle});
  }
 }
 return entries;
}
export async function scanFolder(files:(File|FolderEntry)[],progress:(value:string)=>void){
 const entries:FolderEntry[]=files.map(item=>item instanceof File?{file:item,path:pathFor(item)}:item);
 const candidates=entries.filter(({file:f,path})=>supported.test(f.name)&&!privateFile.test(f.name)&&!/(^|[/\\])(?:\.|node_modules[/\\])/i.test(path)&&!/^(AGENTS|SOUL|USER|IDENTITY|TOOLS|HEARTBEAT)\.md$/i.test(f.name));
 const resources:Resource[]=[], questions:Question[]=[];
 const db=await database;
 for(const [i,{file,path,handle}] of candidates.entries()){
  progress('Reading '+(i+1)+' of '+candidates.length);
  const video=/\.(mp4|mkv|webm)$/i.test(file.name), pdf=/\.pdf$/i.test(file.name), id='local:'+path;
  let content='',notice:string|undefined,pdfLinks:string[]=[];
  try{
   if(pdf){
    const pdf=await extractPdf(file);
    content=pdf.text;pdfLinks=pdf.links;
    if(!content.trim())notice='No question text could be extracted from this scan.';
   }else if(!video){
    content=await file.text();
    if(/\.html$/i.test(file.name)){const doc=new DOMParser().parseFromString(content,'text/html');doc.querySelectorAll('script,style,iframe').forEach(e=>e.remove());pdfLinks=Array.from(doc.querySelectorAll('a[href]'),a=>a.getAttribute('href')??'');content=doc.body.textContent??'';}
   }
  }catch{notice='Text extraction failed for this source.';}
  const mapping=classify(file.name+' '+path,content.split(/\n/).slice(0,24).join(' ').slice(0,3500));
  const resource:Resource={id,...mapping,title:file.name,source:'Local Folder',origin:path,kind:video?'video':/\b(pyq|dpp|practice set|test series|question.?paper|mock)\b/i.test(normalize(file.name))?'paper':'note',text:pdf?undefined:content||undefined,size:file.size,notice};
  let rows:unknown[]=[];
  try{
   if(/\.json$/i.test(file.name)){const parsed=JSON.parse(content);rows=Array.isArray(parsed)?parsed:Array.isArray(parsed?.questions)?parsed.questions:[];}
   else if(/\.csv$/i.test(file.name))rows=Papa.parse(content,{header:true,skipEmptyLines:'greedy'}).data;
   else if(content)rows=parseTextQuestions(content);
  }catch{resource.notice='The question file could not be parsed.';}
  const extracted=rows.flatMap((row,j)=>{
   const q=validateQuestion(row,resource,j);
   if(!q)return [];
   const matching=contentTopics(q.title,q.stem,resource.subject);
   return [{...q,topic:q.topic||(matching.length===1?matching[0]:'')}];
  });
  if(extracted.length)resource.kind='paper';
  else if(resource.kind==='paper'&&!resource.notice)resource.notice='No graded questions were extracted. Timed practice requires a matching answer key.';
  if(!pdf)try{
   if(handle)await db.put('files',handle,id);
   else if(file.size<=128*1024*1024)await db.put('files',file,id);
   else {
    sessionFiles.set(id,file);
    resource.notice=[resource.notice,'The media is available for this browser session.'].filter(Boolean).join(' ');
   }
  }catch{sessionFiles.set(id,file);resource.notice=[resource.notice,'The browser could store this file for this session only.'].filter(Boolean).join(' ');}
  resources.push(resource);questions.push(...extracted);
  const urls=[...pdfLinks,...(content.match(/https?:\/\/[^\s)<>"\]]+/g)??[])];
  const seen=new Set<string>();
  for(const url of urls){
   const embed=youtubeEmbed(url);
   if(!embed||seen.has(embed))continue;
   seen.add(embed);
   resources.push({id:id+':youtube:'+seen.size,...mapping,title:file.name+' · Lecture '+seen.size,source:'Local Folder',origin:path,kind:'video',url});
  }
 }
 return {resources,questions,skipped:files.length-candidates.length};
}
export function summary(text:string){
 const candidates=text.replace(/^\s*#{1,6}\s+/gm,'').split(/\n+|(?<=[.!?])\s+(?=[A-Z])/).map(s=>s.trim().replace(/^[-*]\s+/,'')); 
 return [...new Set(candidates.filter(s=>s.length>=45&&s.length<=300))].slice(0,5);
}
export async function summarizeOnDevice(text:string){
 const api=(globalThis as typeof globalThis & {Summarizer?:{availability:()=>Promise<string>;create:(options:object)=>Promise<{summarize:(text:string)=>Promise<string>;destroy:()=>void}>}}).Summarizer;
 try{
  const availability=await api?.availability();
  if(api&&availability&&['available','downloadable','downloading'].includes(availability)){
   const model=await api.create({type:'key-points',length:'short',format:'plain-text'});
   try{return {text:await model.summarize(text.slice(0,14000)),generated:true};}
   finally{model.destroy();}
  }
 }catch{/* The browser can decline model creation or lack a supported language. */}
 return {text:summary(text).join('\n\n'),generated:false};
}
export function youtubeId(input:string){
 try{const url=new URL(input);const host=url.hostname.replace(/^www\./,'');const id=host==='youtu.be'?url.pathname.split('/')[1]:host==='youtube.com'||host==='m.youtube.com'?url.searchParams.get('v')??url.pathname.match(/^\/(?:embed|shorts|live)\/([^/]+)/)?.[1]:undefined;
 return id&&/^[\w-]{11}$/.test(id)?id:undefined;}catch{return;}
}
export async function searchVideos(key:string,query:string,signal:AbortSignal){
 const params=new URLSearchParams({key,q:query,part:'snippet',type:'video',videoEmbeddable:'true',maxResults:'6',order:'relevance'});
 const response=await fetch('https://www.googleapis.com/youtube/v3/search?'+params,{signal,referrerPolicy:'strict-origin'});
 if(!response.ok)throw new Error('YouTube search returned HTTP '+response.status+'.');
 const data=await response.json() as {items?:{id:{videoId:string};snippet:{title:string;channelTitle:string}}[]};
 return (data.items??[]).map(({id,snippet})=>({url:'https://www.youtube.com/watch?v='+id.videoId,title:new DOMParser().parseFromString(snippet.title,'text/html').body.textContent??snippet.title,provider:snippet.channelTitle}));
}

