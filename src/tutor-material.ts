import type {KnowledgeQuestion,Question} from './data';

export type TutorMaterial={id:string;kind:'note'|'question';title:string;origin:string;topic?:string;text:string};
export type TutorSource=Omit<TutorMaterial,'id'>;
const stop=new Set('a an the of to in and or for is are was were be been on at by do does did with from this that these those it its i me my you your can could will would should why what how when if then so please explain calculate give tell about using use example question answer find show step part need help'.split(' '));

function terms(text:string){
 return (text.toLowerCase().normalize('NFKD').match(/[a-z0-9]+/g)??[])
  .filter(word=>word.length>1&&!stop.has(word))
  .map(word=>word.length>4?word.replace(/(?:ies|(?<!s)s)$/,(ending)=>ending==='ies'?'y':''):word);
}

export function passages(note:TutorMaterial){
 const lines=note.text.trim().split('\n');
 const chunks:TutorMaterial[]=[];
 let text='';
 function push(){
  if(!text.trim())return;
  chunks.push({...note,id:note.id+':'+chunks.length,text:text.trim()});text='';
 }
 for(const line of lines){
  if(text.length+line.length>1300)push();
  for(let start=0;start<line.length;start+=1300){
   if(start>0)push();
   text+=(text?'\n':'')+line.slice(start,start+1300);
  }
 }
 push();
 return chunks;
}

export function questionMaterial(q:Question|KnowledgeQuestion):TutorMaterial|undefined{
 if(!q.type||!q.stem?.trim()||!q.answer?.length||('method' in q&&q.method==='ocr')||('reviewReason' in q&&q.reviewReason))return;
 const choices=q.choices?.map((choice,i)=>String.fromCharCode(65+i)+'. '+choice).join('\n');
 const key=q.type==='NAT'?q.answer.join(' to '):q.answer.map(i=>String.fromCharCode(65+i)).join(', ');
 return {id:q.id,kind:'question',title:q.title,origin:q.origin,topic:q.topic,text:[
  q.stem,
  'Verified answer: '+key,
  q.steps?.length?'Worked solution:\n'+q.steps.map((step,i)=>(i+1)+'. '+step).join('\n'):'',
  choices,q.formula,q.code,
 ].filter(Boolean).join('\n\n')};
}

export function buildTutorIndex(documents:TutorMaterial[]){
 const frequency=new Map<string,number>();
 const entries=documents.map(doc=>{
  const heading=new Set(terms(doc.title));
  const body=new Set(terms(doc.text));
  for(const term of new Set([...heading,...body]))frequency.set(term,(frequency.get(term)??0)+1);
  return {doc,heading,body};
 });
 return (question:string,followUp:string,topic?:string,limit=8)=>{
  const primary=new Set(terms(question));
  const earlier=new Set(terms(followUp).slice(0,24));
  return entries.flatMap(({doc,heading,body})=>{
   let score=0,matched=0;
   for(const term of new Set([...primary,...earlier])){
    if(!heading.has(term)&&!body.has(term))continue;
    if(primary.has(term))matched++;
    if(!primary.has(term)&&primary.size>=3)continue;
    score+=(heading.has(term)?1.9:1)*(primary.has(term)?1:.48)*Math.log1p(entries.length/(1+(frequency.get(term)??1)));
   }
   const sameTopic=Boolean(topic&&doc.topic===topic);
   if(score===0||matched===0&&primary.size>=3)return [];
   return [{doc,score:score*(sameTopic?1.3:1)}];
  }).sort((a,b)=>b.score-a.score).slice(0,limit).map(({doc})=>doc);
 };
}

export function tutorExcerpt(text:string,limit=1400){
 if(text.length<=limit)return text;
 const cut=text.lastIndexOf('\n',limit);
 return text.slice(0,cut>limit*.65?cut:limit).trimEnd()+'…';
}
