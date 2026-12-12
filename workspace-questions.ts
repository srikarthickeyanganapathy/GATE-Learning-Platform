import {readFile} from 'node:fs/promises';
import type {Question,QuestionFigure,Resource} from './src/data';

const masterTopics=(
 'verbal spatial quant analytical analytical quant spatial quant analytical quant '+
 'prob discrete linear machine machine pipeline complexity transport application linear '+
 'boolean number trees sorting cfg automata pointers alu deadlock normal '+
 'normal calculus trees pointers deadlock number sequential cache arrays trees '+
 'paths opt ra transport link calculus discrete boolean paths traverse '+
 'automata cfg sdt vm discrete ip discrete prob fs pipeline '+
 'pointers trees process schedule normal'
).split(' ');
const masterFigures:Record<number,QuestionFigure[]>={
 2:[{file:'cs1-2026-q02-patterns.png',alt:'Two four-tile patterns: a 2 × 2 square and a 1 × 4 strip'},{file:'cs1-2026-q02-options.png',alt:'Choices A through D: rectangles with 2 × 4, 3 × 4, 3 × 5, and 4 × 5 tiles, respectively'}],
 7:[{file:'cs1-2026-q07.png',alt:'Panel I front and top views, and Panel II structures i through iv'}],
 8:[{file:'cs1-2026-q08.png',alt:'Graph of N(S): zero through S = 10, rising in a straight line to N(S) = 10 at S = 20, then flat'}],
 42:[{file:'cs1-2026-q42.png',alt:'Control flow graph: B1 assigns a = b + i and branches to B2 and B3. B2 assigns a = g × k, f = d − f, a = c × 4. B3 assigns t = g × k, b = c + m. Both branches join at B4, which assigns x = g × k and y = b + i. B5 assigns z = c + m before the exit.'}],
};
const questionHeaders=/^[ \t]*Q\.[ \t]*(\d{1,2})[ \t]+/gm;
const optionHeaders=/^[ \t]*\(([A-D])\)[ \t]*/gm;
const number='[+-]?(?:\\d+(?:\\.\\d+)?|\\.\\d+)';

function removePageLabels(text:string){
 return text.replace(/Organizing Institute:[^\r\n]*/gi,'').replace(/(?:Computer Science & Information Technology \(CS1\)|Page\s+\d+\s+of\s+\d+)/gi,'').trim();
}
function splitOptions(text:string){
 const markers=[...text.matchAll(optionHeaders)];
 return {stem:text.slice(0,markers[0]?.index??text.length).trim(),
  choices:Array.from({length:4},(_,i)=>{
   const marker=markers.findIndex(m=>m[1]==='ABCD'[i]);
   if(marker<0)return 'Option '+'ABCD'[i]+' · text unavailable';
   const start=markers[marker].index+markers[marker][0].length;
   return text.slice(start,markers[marker+1]?.index??text.length).trim()||'Option '+'ABCD'[i]+' · text unavailable';
  })};
}
async function readPages(path:string){
 const {getDocument}=await import('pdfjs-dist/legacy/build/pdf.mjs');
 const task=getDocument({data:new Uint8Array(await readFile(path)),verbosity:0});
 try{
  const pdf=await task.promise, pages:string[]=[];
  for(let n=1;n<=pdf.numPages;n++){
   const page=await pdf.getPage(n);
   const content=await page.getTextContent();
   pages.push(content.items.map(item=>'str' in item?item.str+(item.hasEOL?'\n':' '):'').join(''));
  }
  return pages;
 }finally{await task.destroy();}
}
export async function paperQuestions(paper:{path:string;resource:Resource},key:{path:string;resource:Resource}):Promise<Question[]>{
 const [paperPages,keyPages]=await Promise.all([readPages(paper.path),readPages(key.path)]);
 const answerRows=new Map<number,{type:Question['type'];answer:number[];marks:1|2}>();
 const keyRows=/^\s*(\d+)\s+\d+\s+(MCQ|MSQ|NAT)\s+(?:GA|CS-1)\s+(.+?)\s+([12])\s*$/gm;
 for(const [,question,kind,value,marks] of keyPages.join('\n').matchAll(keyRows)){
  const type=kind as Question['type'];
  const range=type==='NAT'?value.match(new RegExp('^('+number+')\\s+to\\s+('+number+')$')):null;
  const answer=type==='NAT'?(range?[Number(range[1]),Number(range[2])]:[]):(value.match(/[A-D]/g)??[]).map(c=>c.charCodeAt(0)-65);
  if(answer.length&&value!=='MTA')answerRows.set(Number(question),{type,answer,marks:marks==='2'?2:1});
 }
 const items=new Map<number,{text:string}>();
 for(const page of paperPages){
  const original=removePageLabels(page).replace(/Q\.\s*\d+\s*[–-]\s*Q\.\s*\d+\s+Carry\s+(?:ONE|TWO)\s+marks?\s+Each/gi,'');
  const headers=[...original.matchAll(questionHeaders)];
  const previous=[...items.values()].at(-1);
  const before=original.slice(0,headers[0]?.index??original.length).trim().replace(/^General Aptitude \(GA\)$/i,'');
  if(previous&&before&&/^\([A-D]\)/.test(before))previous.text+='\n'+before;
  for(const [i,header] of headers.entries()){
   const n=Number(header[1]);
   if(!answerRows.has(n)||items.has(n))continue;
   const text=original.slice(header.index+header[0].length,headers[i+1]?.index??original.length).trim();
   if(text&&text!=='–')items.set(n,{text});
  }
 }
 return [...answerRows].sort(([a],[b])=>a-b).flatMap(([n,row])=>{
  const item=items.get(n),topic=masterTopics[n-1];
  if(!item||!topic)return [];
  const parsed=row.type==='NAT'?{stem:item.text,choices:undefined}:splitOptions(item.text);
  if(n===2)parsed.choices=['Pattern A','Pattern B','Pattern C','Pattern D'];
  return [{...row,...parsed,id:'workspace:master-2026-cs1-q'+n,topic,title:'GATE 2026 CS-1 · Q'+n,
   difficulty:row.marks===1?'Easy':'Medium',steps:[],
   source:'Local Folder',origin:paper.resource.title,fileId:paper.resource.id,figures:masterFigures[n],
   format:'PYQ',year:2026} satisfies Question];
 });
}

// A reviewed subset of the Markdown questions. The remaining questions stay in the original notes.
const noteTopics:Record<string,Record<number,string>>={
 '01':{3:'calculus',4:'prob',6:'calculus',11:'linear',12:'calculus',13:'prob',15:'prob'},
 '02':{2:'discrete',3:'discrete',4:'discrete',5:'discrete',9:'discrete',10:'discrete',11:'discrete',12:'discrete'},
 '03':{1:'number',2:'boolean',3:'combinational',4:'sequential',10:'sequential',12:'sequential'},
 '04':{1:'machine',2:'pipeline',9:'cache'},
 '05':{2:'trees',3:'trees',9:'arrays',10:'trees'},
 '06':{2:'greedy',3:'traverse',8:'complexity'},
 '07':{1:'automata',4:'cfg',8:'automata',9:'cfg',10:'automata'},
 '08':{4:'opt',8:'parse'},
 '09':{2:'schedule',3:'vm',5:'ipc',8:'fs',9:'vm'},
 '10':{2:'normal',3:'tx',6:'sql',9:'indexes',10:'ra'},
 '11':{2:'ip',4:'transport',9:'link',10:'ip'},
 '12':{2:'quant',8:'quant',9:'quant',10:'spatial'}
};
export function noteQuestions(text:string,resource:Resource):Question[]{
 const subject=resource.title.match(/^Subject_(\d{2})_/i)?.[1];
 if(!subject||!noteTopics[subject])return [];
 const headings=[...text.matchAll(/^#### Q(\d+) \[([^\]\r\n]+)\][ \t]*\r?$/gm)];
 return headings.flatMap((heading,i)=>{
  const n=Number(heading[1]),topic=noteTopics[subject][n];
  if(!topic)return [];
  const block=text.slice(heading.index+heading[0].length,headings[i+1]?.index??text.length);
  const key=block.match(/^\s*\*+Answer:\*+\s+\*\*([^\r\n*]+)\*\*([^\r\n]*)/m);
  if(!key||key.index===undefined)return [];
  let body=block.slice(0,key.index).trim();
  const code=body.match(/^\x60{3}(\w*)\s*\r?\n([\s\S]+?)^\x60{3}\s*$/m);
  if(code)body=body.replace(code[0],'').trim();
  const answerText=key[1].trim();
  const values=[...answerText.matchAll(/\(([A-D])\)/g)].map(([,letter])=>letter.charCodeAt(0)-65);
  const type:Question['type']=heading[2].includes('NAT')?'NAT':heading[2].includes('MSQ')?'MSQ':'MCQ';
  const range=key[2].match(new RegExp('Accept range:\\s*('+number+')\\s+to\\s+('+number+')','i'));
  const scalar=Number(answerText.replace(/,/g,''));
  const answer=type==='NAT'?(range?[Number(range[1]),Number(range[2])]:[scalar,scalar]):values;
  if(!answer.length||answer.some(value=>!Number.isFinite(value))||type==='MCQ'&&answer.length!==1)return [];
  const parsed=type==='NAT'?{stem:body,choices:undefined}:splitOptions(body);
  if(parsed.choices?.some(choice=>choice.endsWith('see the inline question layout')))return [];
  const solution=block.slice(key.index+key[0].length).match(/^\s*\*+Solution:\*+\s*([\s\S]+?)(?=\r?\n(?:---|#{2,4} )|$)/m)?.[1];
  return [{...parsed,answer,topic,type,id:resource.id+':Q'+n,title:heading[2].split(' - ')[0]+' · Q'+n,
   marks:/2 Marks?/i.test(heading[2])?2:1,difficulty:/2 Marks?/i.test(heading[2])?'Medium':'Easy',
   steps:solution?[solution.trim()]:[],source:'Local Folder',format:'DPP',origin:resource.title,
   fileId:resource.id,code:code?.[2],language:code?.[1]} satisfies Question];
 });
}

