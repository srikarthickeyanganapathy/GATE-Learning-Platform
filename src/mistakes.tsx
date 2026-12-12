import {useState} from 'react';
import {Zap,BookmarkCheck,Search} from 'lucide-react';
import type {StudyState} from './data';
import {subjects,subjectMap,topicMap} from './syllabus';
import {tags} from './engine';
import {QuestionReview} from './question-content';
import type {RunStart} from './topic';

const reasons=[...tags,'Marked for review','Untagged'];
const views=[['due','Due now'],['scheduled','Scheduled'],['mastered','Mastered']] as const;
type ReviewView=typeof views[number][0];

export default function Mistakes({state,topic,start,update}:{state:StudyState;topic?:string;start:RunStart;update:(fn:(s:StudyState)=>StudyState)=>void}){
 const [subject,setSubject]=useState(''),[view,setView]=useState<ReviewView>('due'),[limit,setLimit]=useState(6),[query,setQuery]=useState('');
 const byId=new Map(state.questions.map(q=>[q.id,q]));
 const now=Date.now(), term=query.trim().toLowerCase();
 const notes=Object.values(state.mistakes).flatMap(m=>{
  const q=byId.get(m.question);
  if(!q||topic&&q.topic!==topic||subject&&topicMap[q.topic]?.subject!==subject)return [];
  if(term&&![q.title,q.stem,m.tag].join(' ').toLowerCase().includes(term))return [];
  const status:ReviewView=!m.active?'mastered':m.due<=now?'due':'scheduled';
  return [{m,q,status}];
 }).sort((a,b)=>a.m.due-b.m.due);
 const due=notes.filter(note=>note.status==='due').map(note=>note.q);
 const visible=notes.filter(note=>note.status===view);
 return <div className="mistakes">
  <div className="review-toolbar">
   <div><h2>{topic?'Review this topic':'Review queue'}</h2><p>Two correct re-tests move a question to Mastered.</p></div>
   <button className="btn primary" disabled={!due.length} onClick={()=>start('Mistake re-test',due,Math.max(5,due.length*2),true,'exam')}><Zap size={16}/> Re-test due questions</button>
  </div>
  <div className="review-controls">
   <div className="actions" role="group" aria-label="Review status">
    {views.map(([id,label])=><button className="btn outline" aria-pressed={view===id} key={id} onClick={()=>{setView(id);setLimit(6);}}>{label} <span>{notes.filter(note=>note.status===id).length}</span></button>)}
   </div>
   {!topic&&<select aria-label="Filter mistakes by subject" value={subject} onChange={e=>{setSubject(e.target.value);setLimit(6);}}><option value="">All subjects</option>{subjects.map(s=><option key={s.id} value={s.id}>{s.label}</option>)}</select>}
  </div>
  <label className="search-box review-search"><Search size={16}/><input type="search" aria-label="Search mistakes" placeholder="Search questions or mistake reasons" value={query} onChange={event=>{setQuery(event.target.value);setLimit(6);}}/></label>
  {visible.length===0?<div className="review-empty"><BookmarkCheck size={21}/><h3>{term?'No matching mistakes':view==='due'?'No questions due':view==='scheduled'?'Nothing scheduled':'No mastered questions yet'}</h3><p>Missed questions and review flags from submitted drills appear here.</p></div>:
   visible.slice(0,limit).map(({m,q,status})=><section className="review-item" key={q.id}>
    <div className="review-item-meta">
     <span>{[subjectMap[topicMap[q.topic]?.subject]?.label,topicMap[q.topic]?.label].filter(Boolean).join(' / ')}</span>
     <strong>{status==='scheduled'?'Due '+new Date(m.due).toLocaleDateString():status==='due'?'Due now':'Mastered'} · {m.wins}/2 correct</strong>
     <select aria-label={'Mistake reason for '+q.title} value={m.tag} onChange={event=>{
      const tag=event.target.value;
      update(s=>({...s,mistakes:{...s.mistakes,[q.id]:{...s.mistakes[q.id],tag}}}));
     }}>{reasons.map(reason=><option key={reason}>{reason}</option>)}</select>
    </div>
    <QuestionReview question={q} start={()=>start(q.title,[q],5,false,'quiz')}/>
   </section>)}
  {visible.length>limit&&<button className="btn outline" onClick={()=>setLimit(limit+6)}>Show more questions</button>}
 </div>;
}
