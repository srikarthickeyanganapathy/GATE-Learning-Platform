import {useEffect,useMemo,useState} from 'react';
import {Clock3,FileText,Shuffle} from 'lucide-react';
import {fetchSubjectKnowledge,gradedKnowledge,type Question,type StudyState} from './data';
import {shuffle} from './engine';
import {subjects,topicMap} from './syllabus';
import type {RunStart} from './topic';

function balance(questions:Question[],count:number){
 const queues=subjects.map(subject=>questions.filter(q=>topicMap[q.topic]?.subject===subject.id));
 const result:Question[]=[];
 while(result.length<count&&queues.some(queue=>queue.length)){
  for(const queue of queues){
   const question=queue.shift();
   if(question)result.push(question);
   if(result.length===count)break;
  }
 }
 return result;
}

function mockPaper(bank:Question[]){
 const stable=[...bank].sort((a,b)=>a.id.localeCompare(b.id));
 const apt=(q:Question)=>topicMap[q.topic]?.subject==='ga';
 const aptitude=[...stable.filter(q=>apt(q)&&q.marks===1).slice(0,5),...stable.filter(q=>apt(q)&&q.marks===2).slice(0,5)];
 const core=stable.filter(q=>!apt(q));
 const one=balance(core.filter(q=>q.marks===1),25);
 const two=balance(core.filter(q=>q.marks===2),30);
 return aptitude.length===10&&one.length===25&&two.length===30?[...aptitude,...one,...two]:[];
}

export default function TestCenter({state,start,previous,setPrevious}:{state:StudyState;start:RunStart;previous:string[];setPrevious:(ids:string[])=>void}){
 const [catalog,setCatalog]=useState<Question[]>(),[missing,setMissing]=useState(0);
 useEffect(()=>{
  let live=true;
  Promise.allSettled(subjects.map(async subject=>gradedKnowledge(await fetchSubjectKnowledge(subject.id)))).then(results=>{
   if(!live)return;
   setCatalog(results.flatMap(result=>result.status==='fulfilled'?result.value:[]));
   setMissing(results.filter(result=>result.status==='rejected').length);
  });
  return()=>{live=false;};
 },[]);
 const bank=useMemo(()=>{
  const unique=new Map<string,Question>();
  for(const q of [...state.questions,...catalog??[]]){
   if(!topicMap[q.topic]||!q.stem.trim()||!q.answer.length)continue;
   const key=(q.stem+' '+(q.choices??[]).join(' ')).normalize('NFKC').toLowerCase().replace(/\s+/g,' ').trim();
   if(!unique.has(key))unique.set(key,q);
  }
  return [...unique.values()];
 },[state.questions,catalog]);
 const paper=useMemo(()=>mockPaper(catalog??[]),[catalog]);
 function shortTest(){
  const recent=new Set(previous);
  const fresh=balance(shuffle(bank.filter(q=>!recent.has(q.id))),12);
  const fill=balance(shuffle(bank.filter(q=>recent.has(q.id))),12-fresh.length);
  const picked=shuffle([...fresh,...fill]);
  setPrevious(picked.map(q=>q.id));
  start('Mixed sample test',picked,25,false,'exam');
 }
 return <section className="content tests-page">
  <div className="page-intro"><h1>Sample tests</h1><p>Practice with timed questions from your study bank. Review your score and mistakes after submitting.</p></div>
  {!catalog&&<p role="status">Loading the subject question banks…</p>}
  {missing>0&&<p role="status">{missing} subject {missing===1?'bank is':'banks are'} unavailable. Available questions can still be used for the mixed test.</p>}
  <div className="test-options">
   <article className="panel test-option">
    <FileText size={23}/><h2>Full sample paper</h2>
    <p>65 questions · 100 marks · 180 minutes</p>
    <p>A fixed mixed-subject paper with General Aptitude first. Retake the same set to measure improvement.</p>
    {catalog&&!paper.length&&<p className="muted">The bank has too few graded questions for this format.</p>}
    <button className="btn primary" disabled={!paper.length} onClick={()=>start('Full sample paper',paper,180,false,'exam')}>Start sample paper</button>
   </article>
   <article className="panel test-option">
    <Shuffle size={23}/><h2>Mixed sample test</h2>
    <p>12 questions · <Clock3 size={15}/> 25 minutes</p>
    <p>Draw a fresh mix across subjects each time.</p>
    <button className="btn primary" disabled={!catalog||bank.length<12} onClick={shortTest}>Start mixed test</button>
   </article>
  </div>
 </section>;
}
