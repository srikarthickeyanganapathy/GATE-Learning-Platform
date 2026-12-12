import {getDocument} from 'pdfjs-dist/legacy/build/pdf.mjs';
import {readdir,readFile,writeFile,mkdir} from 'node:fs/promises';
import {resolve,relative,sep} from 'node:path';
import {fileURLToPath} from 'node:url';

const project=fileURLToPath(new URL('../',import.meta.url));
const root=resolve(project,'../GATE');
const output=resolve(project,'.workspace-index');
const paths=['Gate 2025','Gate 2026','GATE Full resource','Notes'];
const rootFiles=['Computer Science Syllabus.pdf','GATE CS Free Resourcs.pdf','Application/CS_2026_Syllabus.pdf'];
const files=rootFiles.map(name=>resolve(root,name));
const notebook=resolve(project,'../GATE Forge Study Pack/GATE Forge Study Notebook.pdf');
if(await readFile(notebook).then(()=>true).catch(()=>false))files.push(notebook);
for(const folder of paths){
 for(const item of await readdir(resolve(root,folder),{withFileTypes:true})){
  if(item.isFile()&&item.name.toLowerCase().endsWith('.pdf'))files.push(resolve(root,folder,item.name));
 }
}
for(const item of await readdir(root,{withFileTypes:true})){
 if(item.isFile()&&/^G\d+Z\d+-CS26S\d+-(questionPaper|answerKey)\.pdf$/i.test(item.name))files.push(resolve(root,item.name));
}
function youtube(value){
 try{
  const url=new URL(value.replace(/&amp;/g,'&').replace(/[\s)>.,;]+$/g,''));
  const host=url.hostname.toLowerCase().replace(/^(?:www|m)\./,'');
  if(!['youtube.com','youtu.be','youtube-nocookie.com'].includes(host))return;
  const video=host==='youtu.be'?url.pathname.split('/')[1]:url.searchParams.get('v')??url.pathname.match(/^\/(?:embed|shorts|live)\/([\w-]+)/)?.[1];
  const playlist=url.searchParams.get('list');
  const validVideo=video&&/^[\w-]{11}$/.test(video)?video:'';
  const validList=playlist&&/^[\w-]{10,}$/.test(playlist)?playlist:'';
  if(validVideo)return {url:'https://www.youtube.com/watch?v='+validVideo,video:validVideo};
  if(validList)return {url:'https://www.youtube.com/playlist?list='+validList,playlist:validList};
 }catch{/* Non-URL text. */}
}
function pageLines(items){
 const lines=[];
 for(const item of items){
  if(!('str' in item)||!item.str.trim())continue;
  const y=Math.round(item.transform[5]);
  let line=lines.at(-1);
  if(!line||line.ended||Math.abs(line.y-y)>3){line={text:'',y,ended:false};lines.push(line);}
  line.text+=(line.text&&' ')+item.str.trim();
  line.ended=item.hasEOL;
 }
 return lines;
}
function meaningful(s){return s.length>=5&&s.length<190&&!/https?:|youtube\.com|youtu\.be/i.test(s)&&/[a-z]{3,}/i.test(s);}
const docIndex=[];
let totalPages=0,images=0;
await mkdir(output,{recursive:true});
for(const file of files){
 const path=file===notebook?'GATE Forge Study Notebook.pdf':relative(root,file).split(sep).join('/');
 let document;
 try{
  document=getDocument({data:new Uint8Array(await readFile(file)),verbosity:0});
  const pdf=await document.promise;
 const pages=[], links=[];
 let guideSection='';
  for(let pageNumber=1;pageNumber<=pdf.numPages;pageNumber++){
   const page=await pdf.getPage(pageNumber);
   const [content,annotations]=await Promise.all([page.getTextContent(),page.getAnnotations()]);
   const lines=pageLines(content.items);
   const body=lines.map(line=>line.text).join('\n');
   const pageLinks=new Map();
   for(const annotation of annotations){
    const link=youtube(annotation.url??annotation.unsafeUrl??'');
    if(!link)continue;
    const y=annotation.rect?.[3]??0;
    const nearby=lines.filter(line=>line.y>y-15&&line.y<y+115&&meaningful(line.text)).sort((a,b)=>Math.abs(a.y-y)-Math.abs(b.y-y));
    pageLinks.set(link.url,{...link,page:pageNumber,title:nearby[0]?.text??'',context:nearby.slice(0,6).map(line=>line.text).join(' · ')});
   }
   const flat=body.replace(/(https?:)\/\s+\//gi,'$1//').replace(/(https?:\/\/(?:www\.)?(?:youtube\.com|youtu\.be)\/[^\s?]+)\?\s+(?=(?:list|v)=)/gi,'$1?');
   const guide=path==='GATE CS Free Resourcs.pdf';
   if(guide){
    const heading=/^(Operating System|Computer Organization and Architecture \(COA\)|Computer Network \(CN\)|Compiler Design \(CD\)|Theory of Computation \(TOC\)|C-Programming|Data Structures \(DS\)|Algorithms?|Digital Logic|Database Management System \(DBMS\)|Discrete Mathematics|Linear Algebra \(LA\)|Probability|Calculus|Aptitude|Notes|Free Mock Tests)[ \t]*$/i;
    for(const line of flat.split('\n')){
     if(heading.test(line.trim()))guideSection=line.trim();
     for(const match of line.matchAll(/https?:\/\/(?:www\.|m\.)?(?:youtube\.com|youtu\.be)\/[^\s<>]+/gi)){
      const link=youtube(match[0]);if(!link)continue;
      const label=line.slice(0,match.index).trim();
      pageLinks.set(link.url,{...link,page:pageNumber,title:label||guideSection,context:guideSection,section:guideSection});
     }
    }
   }
   for(const match of flat.matchAll(/https?:\/\/(?:www\.|m\.)?(?:youtube\.com|youtu\.be)\/[^\s<>]+/gi)){
    const link=youtube(match[0]);if(!link||pageLinks.has(link.url))continue;
    const preceding=flat.slice(Math.max(0,match.index-270),match.index).split('\n').filter(meaningful);
    pageLinks.set(link.url,{...link,page:pageNumber,title:preceding.at(-1)??'',context:preceding.slice(-4).join(' · ')});
   }
   links.push(...pageLinks.values());pages.push(body);
   if(body.replace(/\s/g,'').length<10)images++;
   totalPages++;page.cleanup();
  }
  docIndex.push({path,pageCount:pdf.numPages,textPages:pages.filter(body=>body.replace(/\s/g,'').length>=10).length,links,pages});
 }catch(error){
  docIndex.push({path,pageCount:0,textPages:0,links:[],pages:[],error:String(error.message??error)});
 }finally{await document?.destroy();}
}
await writeFile(resolve(output,'pdf-index.json'),JSON.stringify({documents:docIndex}));
const linked=docIndex.filter(doc=>doc.links.length);
console.log(JSON.stringify({pdfs:docIndex.length,pages:totalPages,pagesWithoutText:images,youtubeLinks:new Set(linked.flatMap(doc=>doc.links.map(link=>link.url))).size,linkSources:linked.map(doc=>({file:doc.path,count:doc.links.length,examples:doc.links.slice(0,4).map(({title,url,page})=>({title,url,page}))}))},null,2));

