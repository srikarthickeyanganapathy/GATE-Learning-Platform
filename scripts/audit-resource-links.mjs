import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {resolve,basename} from 'node:path';
import {fileURLToPath} from 'node:url';
import {getDocument} from 'pdfjs-dist/legacy/build/pdf.mjs';

const project=fileURLToPath(new URL('../',import.meta.url));
const root=resolve(project,'../GATE');
const output=resolve(project,'.workspace-index');
const inventoryScript=resolve(project,'scripts/workspace-inventory.py');
const python=process.env.FORGE_PYTHON||'python';
const input=JSON.parse(execFileSync(python,[inventoryScript],{encoding:'utf8',maxBuffer:5*1024**2}));
const guide='GATE CS Free Resourcs.pdf';
const sources=[], resources=new Map(), digests=new Map(), unavailable=[];
const sectionOrder=new Set(['Operating System','Computer Organization and Architecture (COA)','Computer Network (CN)','Compiler Design (CD)','Theory of Computation (TOC)','C-Programming','Data Structures (DS)','Algorithms','Algorithm','Digital Logic','Database Management System (DBMS)','Discrete Mathematics','Linear Algebra (LA)','Probability','Calculus','Aptitude','Notes','Full Length Mock Tests','FREE MOCK TESTS','GATE exam']);
const sectionFor=(name)=>[...sectionOrder].find(item=>item.toLowerCase()===name.trim().replace(/:$/,'').toLowerCase());

function candidates(text){
 const clean=String(text).replace(/&amp;/gi,'&').replace(/&#(?:x26|38);/gi,'&')
  .replace(/(https?:)\/\s+\//gi,'$1//').replace(/(https?:\/\/[^\s?<>]+)\?\s+(?=(?:list|v|id)=)/gi,'$1?')
  .replace(/(?<=https?:\/\/)[ \t]+/gi,'');
 return [...clean.matchAll(/(?:https?:\/\/|(?<![\w./])www\.)[A-Za-z0-9._~:/?#[\]@!$&'()*+,;=%-]+/gi)]
  .map(match=>({url:match[0].replace(/[),.;\]]+$/,''),start:match.index}));
}
function recoverAnnotation(value){
 const usual=candidates(value);
 if(usual.length||!value)return usual;
 const swapped=Buffer.from(Buffer.from(value,'latin1').toString('utf8'),'utf16le').toString('latin1');
 return candidates(swapped);
}
function normalized(value){
 try{
  const u=new URL(/^www\./i.test(value)?'https://'+value:value);
  if(!['http:','https:'].includes(u.protocol)||!u.hostname.includes('.')||u.username||u.password)return;
  const h=u.hostname.toLowerCase().replace(/^(?:www|m)\./,'');
  if(!h.includes('.'))return;
  if(h==='example.com'||h==='example.org'||h==='example.net'||h.endsWith('.example'))return;
  if(/^(?:youtu\.be|youtube\.com|youtube-nocookie\.com)$/.test(h)){
   const v=h==='youtu.be'?u.pathname.split('/')[1]:u.searchParams.get('v')??u.pathname.match(/^\/(?:embed|shorts|live|v)\/([\w-]+)/)?.[1];
   const list=u.searchParams.get('list');
   const time=u.searchParams.get('t')??u.searchParams.get('start');
   if(v&&/^[\w-]{11}$/.test(v)){
    const validList=list&&/^[\w-]{10,}$/.test(list)?list:undefined;
    const url='https://www.youtube.com/watch?v='+v+(validList?'&list='+validList:'')+(time?'&t='+encodeURIComponent(time):'');
    return {url,kind:'video',video:v,playlist:validList};
   }
   if(list&&/^[\w-]{10,}$/.test(list))return {url:'https://www.youtube.com/playlist?list='+list,kind:'playlist',playlist:list};
   if(/^\/(?:@[\w.-]+|(?:channel|user|c)\/[\w.-]+)(?:\/(?:videos|featured|playlists|streams|about))?\/?$/.test(u.pathname)){
    return {url:'https://www.youtube.com'+u.pathname.replace(/\/$/,''),kind:'channel'};
   }
   return;
  }
  for(const key of [...u.searchParams.keys()])if(/^(?:utm_|si$|fbclid$|gclid$)/i.test(key))u.searchParams.delete(key);
  const url=u.toString();
  const kind=/(?:fonts\.gstatic\.com|fonts\.googleapis\.com|drive-thirdparty\.googleusercontent\.com|cdnjs\.cloudflare\.com|cdn\.jsdelivr\.net)$/.test(h)||h==='gateoverflow.in'&&/^\/(?:tag|questions)(?:\/|$)/.test(u.pathname)?'embedded':
   h==='gateoverflow.in'&&/^\/(?:exam|test)\/\d+/.test(u.pathname)?'practice':
   h==='gateoverflow.in'&&/^\/\d+(?:\/|$)/.test(u.pathname)?'discussion':
   /(?:nptel\.ac\.in|swayam2?\.ac\.in|edx\.org|khanacademy\.org)$/.test(h)?'course':
   /(?:linkedin\.com|telegram\.me|t\.me|instagram\.com)$/.test(h)||h==='gateoverflow.in'&&/^\/user\//.test(u.pathname)?'profile':
   /(?:github\.com|drive\.google\.com|docs\.google\.com|probabilitycourse\.com|\.pdf$)/.test(h+u.pathname)?'reading':'other';
  return {url,kind};
 }catch{return;}
}
function add(value,row,page,label,section,method){
 const item=normalized(value);
 if(!item)return false;
 const old=resources.get(item.url)??{...item,sources:[]};
 const name=row.displayPath??row.path;
 const found=old.sources.find(o=>o.file===name&&o.page===page&&o.section===section);
 if(found){if(!found.methods.includes(method))found.methods.push(method);if(label&&!found.label)found.label=label;}
 else old.sources.push({file:name,page,label:label||undefined,section:section||undefined,methods:[method]});
 resources.set(item.url,old);
 return true;
}
function groupedLines(items){
 const lines=[];
 for(const i of items){
  if(!('str' in i)||!i.str.trim())continue;
  const y=i.transform[5], last=lines.at(-1);
  if(!last||last.end||Math.abs(last.y-y)>3)lines.push({text:i.str.trim(),y,end:i.hasEOL});
  else{last.text+=' '+i.str.trim();last.end=i.hasEOL;}
 }
 return lines;
}
function textScan(rawLines,row,page,section){
 let number=0,previous='';
 for(const line of rawLines){
  const heading=row.path===guide?sectionFor(line):undefined;
  if(heading)section=heading;
  for(const hit of candidates(line)){
   const label=line.slice(0,hit.start).trim().replace(/[:–-]+$/,'').slice(0,100);
   if(add(hit.url,row,page,label||previous,section,'text'))number++;
  }
  const text=line.trim();
  if(text.length>4&&text.length<=95&&!/https?:|www\./i.test(text)&&/[a-z]{3,}/i.test(text))previous=text;
 }
 return {number,section};
}
function getBytes(row){
 if(row.archive)return new Uint8Array(execFileSync(python,[inventoryScript,row.archive,row.member],{maxBuffer:100*1024**2}));
 return readFile(resolve(root,row.path));
}
let scannedPages=0, guideAnnotations=0, guideUnresolved=0;
await mkdir(output,{recursive:true});
for(const row of input.sort((a,b)=>Number(b.path===guide)-Number(a.path===guide)||a.path.localeCompare(b.path))){
 if(row.path.match(/^G\d+Z\d+-CS26S\d+-(questionPaper|answerKey)\.pdf$/i))row.displayPath='GATE 2026 CS-1 '+(/questionPaper/i.test(row.path)?'Master Question Paper.pdf':'Master Answer Key.pdf');
 const source={file:row.displayPath??row.path,kind:row.kind,archive:row.archive,size:row.size,scan:'inventory',links:0};
 sources.push(source);
 let section='';
 try{
  if(row.kind==='pdf'){
   const bytes=await getBytes(row);
   const digest=createHash('sha256').update(bytes).digest('hex');
   if(digests.has(digest)){source.scan='duplicate';source.duplicateOf=digests.get(digest);continue;}
   digests.set(digest,source.file);
   const task=getDocument({data:new Uint8Array(bytes),verbosity:0});
   try{
    const pdf=await task.promise;
    source.pages=pdf.numPages;source.scan='text + annotations';
    for(let pageNo=1;pageNo<=pdf.numPages;pageNo++){
     const page=await pdf.getPage(pageNo);
     const [contents,annotations]=await Promise.all([page.getTextContent(),page.getAnnotations()]);
     const lines=groupedLines(contents.items);
     const beforePage=section;
     const result=textScan(lines.map(l=>l.text),row,pageNo,section);
     section=result.section;
     for(const annotation of annotations){
      if(annotation.subtype!=='Link')continue;
      if(row.path===guide)guideAnnotations++;
      if(!annotation.url&&!annotation.unsafeUrl)continue;
      const hits=recoverAnnotation(annotation.url??annotation.unsafeUrl);
      const y=annotation.rect?.[3]??0;
      const previousHead=lines.filter(line=>line.y>=y-3&&sectionFor(line.text)).at(-1);
      const annotatedSection=row.path===guide?(previousHead?sectionFor(previousHead.text):beforePage):undefined;
      const nearby=lines.filter(line=>Math.abs(line.y-y)<35&&!/https?:|www\./i.test(line.text)).sort((a,b)=>Math.abs(a.y-y)-Math.abs(b.y-y))[0]?.text;
      let registered=false;
      for(const hit of hits)registered=add(hit.url,row,pageNo,nearby?.slice(0,100),annotatedSection,'annotation')||registered;
      if(!registered&&row.path===guide)guideUnresolved++;
     }
     scannedPages++;page.cleanup();
    }
   }finally{await task.destroy();}
  }else if(row.kind==='xlsx'){
   for(const value of row.texts??[])textScan(value.split('\n'),row,undefined,section);
   source.scan='cells + hyperlink relationships';
  }else if(['md','txt','html','csv','tsv','json'].includes(row.kind)){
   const bytes=await getBytes(row);
   const text=Buffer.from(bytes).toString('utf8');
   textScan(text.split(/\r?\n/),row,undefined,section);
   source.scan='text';
  }else if(row.kind==='zip')source.scan='members inventoried separately';
  else if(['mp4','webm','mkv'].includes(row.kind))source.scan='media inventoried';
 }catch(error){source.scan='unavailable';unavailable.push({file:source.file,error:String(error.message??error)});}
}
const links=[...resources.values()];
for(const link of links)for(const file of new Set(link.sources.map(s=>s.file))){
 const source=sources.find(s=>s.file===file);if(source)source.links++;
}
for(const source of sources.filter(s=>s.scan==='duplicate'))source.links=sources.find(s=>s.file===source.duplicateOf)?.links??0;
const guideLinks=links.filter(link=>link.sources.some(s=>s.file===guide));
const types=items=>Object.fromEntries([...new Set(items.map(x=>x.kind))].map(kind=>[kind,items.filter(x=>x.kind===kind).length]));
const stats={files:sources.filter(s=>!s.archive).length,archiveEntries:sources.filter(s=>s.archive).length,
 pdfs:sources.filter(s=>s.pages).length,scannedPages,uniqueLinks:links.length,byKind:types(links),
 guide:{file:guide,pages:sources.find(s=>s.file===guide)?.pages??0,linkAnnotations:guideAnnotations,unresolvedAnnotations:guideUnresolved,uniqueLinks:guideLinks.length,byKind:types(guideLinks),
  pagesWithLinks:Array.from({length:sources.find(s=>s.file===guide)?.pages??0},(_,i)=>guideLinks.filter(l=>l.sources.some(s=>s.file===guide&&s.page===i+1)).length)},
 unavailable};
await writeFile(resolve(output,'resource-links.json'),JSON.stringify({stats,sources,links}));
console.log(JSON.stringify(stats,null,2));

