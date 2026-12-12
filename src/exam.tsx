import {useEffect,useRef,useState,lazy,Suspense} from 'react';
import {ArrowLeft,ArrowRight,Calculator,Check,CheckCircle2,Clock3,Flag,RotateCcw,X} from 'lucide-react';
import {type Response,type Run,clock,filled,grade,shuffle,tags} from './engine';
import {type Question} from './data';
import {Code,Formula,StudyCopy} from './rich';
import {AskQuestionButton} from './tutor-context';
import {QuestionFigures} from './question-content';
const Scientific=lazy(()=>import('./scientific'));
const statuses=['Not visited','Not answered','Answered','Marked for review','Answered & marked'];
function status(response?:Response){
 if(response?.review)return filled(response.answer)?4:3;
 return filled(response?.answer)?2:response?.seen?1:0;
}
export function Solution({question:q}:{question:Question}){
 return <div className="solution"><strong>{q.type==='NAT'?(q.answer[0]===q.answer[1]?'Answer · '+q.answer[0]:'Accepted range · '+q.answer.join(' to ')):'Correct · '+q.answer.map(i=>q.choices?.[i]).join(' / ')}</strong>
 {q.steps.length>0&&<ol>{q.steps.map((step,i)=><li key={i}><StudyCopy value={step}/></li>)}</ol>}
 {q.shortcut&&<p><b>Shortcut</b> {q.shortcut}</p>}{q.distractors?.map((why,i)=><p key={i}><b>Distractors</b> {why}</p>)}</div>;
}
export default function Exam({run,onSubmit,onExit}:{run:Run;onSubmit:(results:Record<string,Response>)=>void;onExit:()=>void}){
 const [index,setIndex]=useState(0),[results,setResults]=useState<Record<string,Response>>({[run.questions[0].id]:{seen:true}}),
  [orders]=useState(()=>run.questions.map(q=>{const options=(q.choices??[]).map((_,i)=>i);return run.retest&&!q.figures?.length?shuffle(options):options;})),
  [now,setNow]=useState(Date.now),[deadline]=useState(()=>Date.now()+run.minutes*60000),[at,setAt]=useState(Date.now),[calc,setCalc]=useState(false),[finished,setFinished]=useState(false),[summaryIndex,setSummaryIndex]=useState(-1);
 const quiz=run.mode==='quiz', exam=run.mode==='exam';
 const q=run.questions[index], response=results[q.id]??{};
 const remaining=Math.max(0,Math.ceil((deadline-now)/1000)), seconds=(response.seconds??0)+Math.max(0,Math.round((now-at)/1000));
 const submitRef=useRef<()=>void>(()=>{});
 const update=(change:Partial<Response>)=>setResults(old=>({...old,[q.id]:{...old[q.id],...change}}));
 function go(next:number){
  if(next===index||next<0||next>=run.questions.length)return;
  setResults(old=>({...old,[q.id]:{...old[q.id],seconds},[run.questions[next].id]:{...old[run.questions[next].id],seen:true}}));
  const timestamp=Date.now();setIndex(next);setAt(timestamp);setNow(timestamp);
 }
 function submit(){
  if(finished)return;
  const final={...results,[q.id]:{...response,seconds}};
  setResults(final);setFinished(true);setCalc(false);onSubmit(final);
 }
 submitRef.current=submit;
 useEffect(()=>{if(finished)return;const timer=window.setInterval(()=>setNow(Date.now()),500);return()=>clearInterval(timer);},[finished]);
 useEffect(()=>{if(!quiz&&remaining===0&&!finished)submitRef.current();},[quiz,remaining,finished]);
 if(finished){
  const totals=run.questions.map(question=>grade(question,results[question.id]?.answer));
  const n=totals.filter(t=>t.correct).length,points=totals.reduce((sum,t)=>sum+t.points,0),max=run.questions.reduce((sum,question)=>sum+question.marks,0);
  return <section className="content exam-page"><button className="btn ghost" onClick={onExit}><ArrowLeft size={17}/> Back to study</button><div className="panel result-head"><CheckCircle2 size={34}/><h1>Drill complete</h1><p>{run.title}</p><div className="result-metrics"><div><strong>{Number(points.toFixed(2))} / {max}</strong><span>Marks earned</span></div><div><strong>{n} / {run.questions.length}</strong><span>Correct answers</span></div><div><strong>{totals.filter(t=>!t.answered).length}</strong><span>Unanswered</span></div></div></div>
  <h2>Review your answers</h2>{run.questions.map((question,i)=><div className="panel result-row" key={question.id}><button onClick={()=>setSummaryIndex(summaryIndex===i?-1:i)} className="row-button"><span className={'palette p'+(totals[i].correct?2:totals[i].answered?1:0)}>{i+1}</span><b>{question.title}</b><span className="muted">{totals[i].correct?'Correct':totals[i].answered?'Incorrect':'Unanswered'}</span></button>{summaryIndex===i&&<><p><StudyCopy value={question.stem}/></p><QuestionFigures key={question.id} question={question}/>{question.code&&<Code language={question.language} value={question.code}/>}<Solution question={question}/><AskQuestionButton question={question}/></>}</div>)}</section>;
 }
 const selected=Array.isArray(response.answer)?response.answer:[];
 const nat=typeof response.answer==='string'?response.answer:'';
 return <section className="content exam-page"><div className="exam-head"><div><button className="btn ghost" onClick={()=>{if(confirm('Leave without submitting this drill?'))onExit();}}><ArrowLeft size={17}/> Exit drill</button><h1>{run.title}</h1></div><div className="actions"><button className="btn outline" onClick={()=>setCalc(!calc)}><Calculator size={17}/> Calculator</button>{!quiz&&<span className="timer"><Clock3 size={17}/>{clock(remaining)}</span>}<button className="btn primary" onClick={()=>{if(confirm('Submit this drill and see your results?'))submit();}}>Submit drill</button></div></div>
 <div className="exam-layout"><div className="panel question"><div className="question-top"><div className="actions"><span className="pill violet">{q.type}</span><span className="pill">{q.marks} {q.marks===1?'mark':'marks'}</span><span className="pill">{q.difficulty}</span></div><span className={seconds>150?'warning timer':'muted timer'} title="Time on this question"><Clock3 size={15}/>{clock(seconds)}{seconds>150?' · over 2:30':''}</span></div>
 <div className="row-between question-meta"><div className="muted small">QUESTION {index+1} OF {run.questions.length}</div><span className="actions"><span className="pill">{q.source}</span></span></div><h2>{q.title}</h2><p><StudyCopy value={q.stem}/></p>{q.formula&&<Formula value={q.formula}/>} {q.code&&<Code value={q.code} language={q.language}/>}<QuestionFigures key={q.id} question={q}/>
 {q.type==='NAT'?<div className="nat"><label>Numerical answer<input inputMode="decimal" value={nat} readOnly={response.revealed} onChange={e=>{if(/^-?\d*\.?\d*$/.test(e.target.value))update({answer:e.target.value});}}/></label><div className="keypad">{['7','8','9','4','5','6','1','2','3','−','0','.','⌫','Clear'].map(key=><button key={key} className="btn outline" disabled={response.revealed} onClick={()=>{const next=key==='Clear'?'':key==='⌫'?nat.slice(0,-1):key==='−'?(nat.startsWith('-')?nat.slice(1):'-'+nat):nat+key;if(/^-?\d*\.?\d*$/.test(next))update({answer:next});}}>{key}</button>)}</div></div>:
 <div className="choices" role="group" aria-label={q.type==='MSQ'?'Select all correct options':'Select one option'}>{orders[index].map((choice,i)=>{
  const pressed=selected.includes(String(choice));
  const letter=String.fromCharCode(65+i);
  return <button key={choice} aria-pressed={pressed} disabled={response.revealed} className={'choice '+(pressed?'selected':'')} onClick={()=>update({answer:q.type==='MCQ'?[String(choice)]:pressed?selected.filter(id=>id!==String(choice)):[...selected,String(choice)]})}>
   <span className="choice-badge">{pressed?<><Check size={16} aria-hidden="true"/><span className="sr-only">{letter}</span></>:letter}</span>
   <span className="choice-text"><StudyCopy value={q.choices?.[choice]??''}/></span>
  </button>;
 })}</div>}
 <div className="question-actions"><button className="btn outline" onClick={()=>update({review:!response.review})}><Flag size={16}/>{response.review?'Remove review flag':'Mark for review'}</button><button className="btn ghost" disabled={response.revealed} onClick={()=>update({answer:q.type==='NAT'?'':[]})}><RotateCcw size={16}/> Clear</button>{!run.retest&&!exam&&<button className="btn outline" disabled={!filled(response.answer)||response.revealed} onClick={()=>update({revealed:true})}>Check answer</button>}</div>
 {response.revealed&&<><p className={grade(q,response.answer).correct?'positive':'warning'}><b>{grade(q,response.answer).correct?'Correct answer':'Incorrect answer'}</b></p><Solution question={q}/><AskQuestionButton question={q}/>{!grade(q,response.answer).correct&&<label className="tag-label">What went wrong?<select value={response.tag??''} onChange={e=>update({tag:e.target.value})}><option value="">Choose a mistake tag</option>{tags.map(t=><option key={t}>{t}</option>)}</select></label>}</>}
 <div className="question-footer"><button className="btn outline" disabled={!index} onClick={()=>go(index-1)}><ArrowLeft size={16}/> Previous</button><button className="btn primary" onClick={()=>index+1===run.questions.length?submit():go(index+1)}>{index+1===run.questions.length?'Finish drill':'Save & next'}<ArrowRight size={16}/></button></div></div>
 <aside className="panel palette-panel"><h3>Question palette</h3><div className="palette-grid">{run.questions.map((item,i)=><button key={item.id} aria-label={'Question '+(i+1)+', '+statuses[status(results[item.id])]} aria-current={i===index?'step':undefined} className={'palette p'+status(results[item.id])} onClick={()=>go(i)}>{i+1}</button>)}</div><div className="status-key">{statuses.map((s,i)=><div key={s}><i className={'p'+i}/>{s}</div>)}</div><p className="small muted">MCQ errors cost one third of the question’s marks. MSQ and NAT carry no penalty.</p></aside></div>
 {calc&&<Suspense fallback={<div className="calculator panel"><button className="icon-btn" onClick={()=>setCalc(false)} aria-label="Close calculator"><X size={20}/></button> Loading calculator…</div>}><Scientific close={()=>setCalc(false)}/></Suspense>}
 </section>;
}

