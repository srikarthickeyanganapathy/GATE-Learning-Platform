import {createHash} from 'node:crypto';
import {createReadStream} from 'node:fs';
import {readdir,readFile,realpath,stat} from 'node:fs/promises';
import {isPdfSource} from './src/data';
import type {IncomingMessage,ServerResponse} from 'node:http';
import {basename,dirname,extname,isAbsolute,relative,resolve,sep} from 'node:path';
import type {Plugin} from 'vite';
import type {Question,Resource} from './src/data';
import {noteQuestions,paperQuestions} from './workspace-questions';
import {loadResourceAudit,prepareStudySources} from './workspace-study';
import {loadInlineIndex} from './workspace-content';
import {splitStudyText} from './src/source-content';
import {passages,questionMaterial,type TutorMaterial} from './src/tutor-material';

const prefix='/api/workspace-library';
const folders=['Gate 2025','Gate 2026','GATE Full resource','GATE_CS','Notes'];
const rootStudyFiles=new Set(['Computer Science Syllabus.pdf','Day_01_Preparation_Notes_and_Lab.md','GATE CS Free Resourcs.pdf','GATE_80_Plus_Master_Blueprint_and_Schedule.md']);
const suffixPaper=/^G\d+Z\d+-CS26S\d+-(questionPaper|answerKey)\.pdf$/i;
const supported=new Set(['.pdf','.mp4','.webm','.mkv','.md','.txt','.html','.xlsx','.zip','.json','.csv']);
const excluded=/(admit.?card|score.?card|application.?form|registration|candidate.?response|payment|passport|signature)/i;
const paperFolders=new Set(['Gate 2025','Gate 2026','Papers & answer keys']);
const subjectIds=['','math','math','digital','coa','prog','algo','toc','compiler','os','db','net','ga'];
const MIME:Record<string,string>={'.pdf':'application/pdf','.mp4':'video/mp4','.webm':'video/webm','.mkv':'video/x-matroska','.md':'text/plain; charset=utf-8','.txt':'text/plain; charset=utf-8','.csv':'text/plain; charset=utf-8','.json':'application/json','.xlsx':'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet','.zip':'application/zip'};

type Entry={path:string;extension:string;resource:Resource;master?:'paper'|'key';sourceRoot?:string};
function classify(name:string,folder:string){
 const low=name.toLowerCase();
 const number=name.match(/^Subject_(\d{2})_/i)?.[1];
 if(number)return {subject:subjectIds[Number(number)]};
 if(folder==='Notes')return {subject:'coa'};
 if(/verbal ability/i.test(name))return {subject:'ga',topic:'verbal'};
 if(/digital logic/i.test(name))return {subject:'digital'};
 if(/programming and dsa/i.test(name))return {subject:'prog'};
 if(/compiler design/i.test(name))return {subject:'compiler'};
 if(/sql/.test(low))return {subject:'db',topic:'sql'};
 if(/relational algebra/.test(low))return {subject:'db',topic:'ra'};
 if(/decomposition|chase test|questions.on.keys/.test(low))return {subject:'db',topic:'normal'};
 if(/dbms/.test(low))return {subject:'db'};
 if(/countability|decision.problem|decid(e|er|able)/.test(low))return {subject:'toc',topic:'tm'};
 if(/closure/.test(low))return {subject:'toc',topic:'closure'};
 if(/ctx|\bpda\b|(?:^|_)pda(?:_|$)|cfg|context.sensitive|hierarchy|cfl/.test(low))return {subject:'toc',topic:'cfg'};
 if(/toc.*\.mp4$/i.test(name)||/regular.expression|regular.language|(?:^|_)dfa(?:_|$)/.test(low))return {subject:'toc',topic:'automata'};
 if(/toc|practice_set_1|homework|peter_linz/.test(low))return {subject:'toc'};
 return {};
}
function json(res:ServerResponse,status:number,value:unknown){
 res.statusCode=status;res.setHeader('Content-Type','application/json; charset=utf-8');res.end(JSON.stringify(value));
}
function loopback(req:IncomingMessage){
 const peer=req.socket.remoteAddress;
 return ['127.0.0.1','::1','::ffff:127.0.0.1'].includes(peer??'')&&
  /^(?:localhost|127\.0\.0\.1|\[::1\])(?::\d+)?$/i.test(req.headers.host??'')&&
  (!req.headers['sec-fetch-site']||['same-origin','none'].includes(String(req.headers['sec-fetch-site'])))&&
  (!req.headers.origin||req.headers.origin==='http://'+req.headers.host||req.headers.origin==='https://'+req.headers.host);
}
async function streamFile(req:IncomingMessage,res:ServerResponse,entry:Entry,root:string){
 const path=await realpath(entry.path);
 const within=relative(root,path);
 if(within.startsWith('..'+sep)||within==='..'||isAbsolute(within)||path!==entry.path){
  json(res,404,{error:'Resource is outside the study library.'});return;
 }
 const {size}=await stat(path);
 res.setHeader('Accept-Ranges','bytes');
 res.setHeader('Content-Type',MIME[entry.extension]??'application/octet-stream');
 const name=encodeURIComponent(entry.resource.title).replace(/['()*]/g,c=>'%'+c.charCodeAt(0).toString(16));
 const disposition=entry.extension==='.html'||entry.extension==='.xlsx'||entry.extension==='.zip'?'attachment':'inline';
 res.setHeader('Content-Disposition',disposition+"; filename*=UTF-8''"+name);
 let start=0,end=size-1;
 const range=req.headers.range;
 if(range){
  const match=range.match(/^bytes=(\d*)-(\d*)$/);
  if(match&&(match[1]||match[2])){
   start=match[1]?Number(match[1]):Math.max(0,size-Number(match[2]));
   end=match[1]&&match[2]?Math.min(size-1,Number(match[2])):size-1;
  }
  if(!match||(!match[1]&&!match[2])||!Number.isSafeInteger(start)||!Number.isSafeInteger(end)||start>=size||start>end){
   res.setHeader('Content-Range','bytes */'+size);res.statusCode=416;res.end();return;
  }
  res.statusCode=206;res.setHeader('Content-Range','bytes '+start+'-'+end+'/'+size);
 }
 res.setHeader('Content-Length',Math.max(0,end-start+1));
 if(req.method==='HEAD'||!size){res.end();return;}
 const stream=createReadStream(path,{start,end});
 res.once('close',()=>stream.destroy());
 stream.once('error',()=>res.destroy());
 stream.pipe(res);
}
export function workspaceLibrary(configuredRoot:string):Plugin & {tutorMaterials:()=>Promise<TutorMaterial[]>}{
 let snapshot:Promise<{root:string;entries:Map<string,Entry>;questions:Question[];paperWarning?:string}>|undefined;
 let resourceAudit:ReturnType<typeof loadResourceAudit>|undefined;
 let inline:ReturnType<typeof loadInlineIndex>|undefined;
 let learning:Promise<unknown>|undefined;
 async function index(){
  const root=await realpath(configuredRoot);
  const entries=new Map<string,Entry>();
  async function add(path:string,folder:string,master?:Entry['master'],sourceRoot=root){
   const name=basename(path),ext=extname(name).toLowerCase();
   if(!supported.has(ext)||(!master&&excluded.test(name)))return;
   const actual=await realpath(path),rel=relative(sourceRoot,actual);
   if(rel==='..'||rel.startsWith('..'+sep)||isAbsolute(rel))return;
   const id=createHash('sha256').update(relative(root,path).replaceAll(sep,'/')).digest('hex').slice(0,24);
   const title=master==='paper'?'GATE 2026 CS-1 — Master Question Paper.pdf':master==='key'?'GATE 2026 CS-1 — Master Answer Key.pdf':name;
   const origin=master?folder+'/'+title:relative(root,path).replaceAll(sep,'/');
   const paper=master||paperFolders.has(folder)||/\b(?:questions?|pyq|cpq|mock|practice.set|test.series|answer.?key)\b/i.test(name.replaceAll('_',' '));
   const kind=['.mp4','.mkv','.webm'].includes(ext)?'video':paper?'paper':'note';
   const resource:Resource={id:'workspace:'+id,title,origin,source:'Local Folder',kind,folder,workspace:true,
    ...classify(name,folder),url:prefix+'/files/'+id,size:(await stat(actual)).size};
   const entry={path:actual,extension:ext,resource,master};
   entries.set(id,{...entry,sourceRoot});
  }
  async function walk(path:string,folder:string){
   const dir=await readdir(path,{withFileTypes:true}).catch(error=>{if(error.code==='ENOENT')return [];throw error;});
   for(const entry of dir){
    if(entry.name.startsWith('.')||entry.isSymbolicLink())continue;
    const item=resolve(path,entry.name);
    if(entry.isDirectory())await walk(item,folder);
    else if(entry.isFile())await add(item,folder);
   }
  }
  for(const name of folders)await walk(resolve(root,name),name);
  const packRoot=await realpath(resolve(dirname(root),'GATE Forge Study Pack')).catch(()=>null);
  if(packRoot){
   for(const name of ['GATE Forge Study Notebook.pdf','GATE Forge Practice Workbook.xlsx']){
    const path=resolve(packRoot,name);
    if(await stat(path).then(info=>info.isFile()).catch(()=>false))await add(path,'Forge study pack',undefined,packRoot);
   }
  }
  const priorSyllabus=resolve(root,'Application','CS_2026_Syllabus.pdf');
  if(await stat(priorSyllabus).then(info=>info.isFile()).catch(()=>false))await add(priorSyllabus,'Study plans & references');
  for(const entry of await readdir(root,{withFileTypes:true})){
   if(!entry.isFile())continue;
   if(rootStudyFiles.has(entry.name))await add(resolve(root,entry.name),'Study plans & references');
   const match=entry.name.match(suffixPaper);
   if(match)await add(resolve(root,entry.name),'Papers & answer keys',match[1].toLowerCase()==='questionpaper'?'paper':'key');
  }
  const indexed=[...entries.values()];
  const notes=indexed.filter(e=>e.extension==='.md'&&/^Subject_\d{2}_/.test(e.resource.title));
  const questions=(await Promise.all(notes.map(async e=>noteQuestions(await readFile(e.path,'utf8'),e.resource)))).flat();
  const paper=indexed.find(e=>e.master==='paper'),key=indexed.find(e=>e.master==='key');
  let paperWarning:string|undefined;
  if(paper&&key){
   try{
    const verified=await paperQuestions(paper,key);
    questions.push(...verified);
    if(verified.length!==65)paperWarning='Some master-paper questions could not be matched to the grading key.';
   }catch{paperWarning='The master-paper key could not be matched to the extracted questions.';}
  }
  return {root,entries,questions,paperWarning};
 }
 function workspaceSnapshot(){
  return snapshot??=index().catch(error=>{snapshot=undefined;throw error;});
 }
 async function tutorMaterials(){
  const {entries,questions}=await workspaceSnapshot();
  const notes=[...entries.values()].filter(entry=>entry.resource.kind==='note'&&['.md','.txt'].includes(entry.extension));
  const materials=await Promise.all(notes.map(async ({path,resource})=>{
   const text=await readFile(path,'utf8').catch(()=>'');
   return splitStudyText(text,resource.subject,resource.topic).flatMap((section,i)=>passages({
    id:resource.id+':note:'+i,kind:'note',title:section.title,origin:resource.title,
    topic:resource.topic??section.topics[0],text:section.text,
   }));
  }));
  return [...materials.flat(),...questions.flatMap(q=>questionMaterial(q)??[])];
 }
 function serve(req:IncomingMessage,res:ServerResponse,next:()=>void){
  const path=req.url?.split('?')[0];
  if(path!==prefix&&!path?.startsWith(prefix+'/')){next();return;}
  res.setHeader('Cache-Control','no-store');
  res.setHeader('X-Content-Type-Options','nosniff');
  res.setHeader('Cross-Origin-Resource-Policy','same-origin');
  if(!loopback(req)){json(res,403,{error:'The study library is available on this computer only.'});return;}
  if(req.method!=='GET'&&req.method!=='HEAD'){json(res,405,{error:'Read-only library.'});return;}
  void (async()=>{
   const data=await workspaceSnapshot();
   function sourceIndex(){
    return inline??=loadInlineIndex(resolve(dirname(data.root),'gate-forge-cs','.workspace-index'),[...data.entries.values()]).catch(error=>{inline=undefined;throw error;});
   }
   if(path===prefix+'/resources'){
    resourceAudit??=loadResourceAudit(data.root,[...data.entries.values()].map(e=>e.resource)).catch(error=>{resourceAudit=undefined;throw error;});
    const audit=await resourceAudit;
    const selected=new URL(req.url??'', 'http://localhost').searchParams.get('file');
    if(selected){
     const links=audit.links.flatMap(link=>{
      const sources=link.sources.filter(source=>source.file===selected);
      return sources.length?[{...link,sources}]:[];
     });
     json(res,200,{...audit,links});
    }else json(res,200,audit);
    return;
   }
   if(path===prefix+'/learning'){
    learning??=Promise.all([prepareStudySources(data.root,[...data.entries.values()].map(e=>e.resource)),sourceIndex()])
     .then(([study,index])=>({...study,synthesis:index.synthesis})).catch(error=>{learning=undefined;throw error;});
    json(res,200,await learning);return;
   }
   if(path===prefix+'/topic-content'){
    const params=new URL(req.url??'', 'http://localhost').searchParams;
    const offset=Math.max(0,Number.parseInt(params.get('offset')??'0',10)||0);
    const index=await sourceIndex();
    const matches=index.topicSections.get(params.get('topic')??'')??[];
    const lesson=params.get('kind')==='lesson';
    const notes=matches.filter(section=>!isPdfSource(section.resource.title));
    const sections=lesson?notes.filter(section=>/^Subject_\d{2}_.+\.md$/i.test(section.resource.title)&&section.layer&&section.layer!=='reference'):notes;
    json(res,200,{total:sections.length,items:(lesson?sections:sections.slice(offset,offset+12)).map(section=>({
     title:section.title,text:section.text,page:section.page,file:section.resource.title,method:section.method,layer:section.layer,
    }))});return;
   }
   if(path===prefix+'/historical-prompts'){
    const params=new URL(req.url??'', 'http://localhost').searchParams;
    const offset=Math.max(0,Number.parseInt(params.get('offset')??'0',10)||0);
    const items=(await sourceIndex()).historical.get(params.get('topic')??'')??[];
    json(res,200,{total:items.length,items:items.slice(offset,offset+12)});return;
   }
   if(path===prefix){json(res,200,{resources:[...data.entries.values()].map(e=>e.extension==='.pdf'?{...e.resource,url:undefined}:e.resource),questions:data.questions,notice:data.paperWarning});return;}
   const id=path?.match(/^\/api\/workspace-library\/(files|text)\/([a-f0-9]{24})$/);
   const entry=id&&data.entries.get(id[2]);
   if(!id||!entry||entry.extension==='.pdf'){json(res,404,{error:'Study resource not found.'});return;}
   if(id[1]==='text'){
    const sections=(await sourceIndex()).byResource.get(entry.resource.id);
    if(!sections){json(res,404,{error:'Text is unavailable for this resource.'});return;}
    const text=sections.map(section=>'# '+section.title+'\n'+section.text).join('\n\n');
    json(res,200,{text,format:entry.extension});return;
   }
   await streamFile(req,res,entry,entry.sourceRoot??data.root);
  })().catch(()=>{if(!res.headersSent)json(res,404,{error:'The local study folder or file is unavailable.'});else res.destroy();});
 }
 return {name:'forge-local-study-library',tutorMaterials,configureServer(server){server.middlewares.use(serve);},configurePreviewServer(server){server.middlewares.use(serve);}};
}

