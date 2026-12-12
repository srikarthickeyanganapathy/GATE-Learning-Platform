import {useDeferredValue,useMemo,useState} from 'react';
import {Search,Timer} from 'lucide-react';
import type {KnowledgeQuestion,Question,SubjectKnowledge} from './data';
import type {Topic} from './syllabus';
import {QuestionReview} from './question-content';
import {hasSourceKey,ReviewQuestion} from './historical-questions';
import type {RunStart} from './topic';

type Entry={question:Question|KnowledgeQuestion;graded?:Question;support:'timed'|'solution'|'key'|'prompt'};
const EMPTY={query:'',scope:'topic',year:'',type:'',support:'',origin:'',marks:'',difficulty:'',extraction:''};

export default function QuestionBank({topic,format,bank,knowledge,knowledgeError,start}:{topic:Topic;format:'PYQ'|'DPP';bank:Question[];knowledge?:SubjectKnowledge;knowledgeError:string;start:RunStart}){
 const [filters,setFilters]=useState(EMPTY),[page,setPage]=useState(0);
 const [advanced,setAdvanced]=useState(false);
 const pageSize=format==='PYQ'?5:1;
 const deferred=useDeferredValue(filters);
 const topicIds=useMemo(()=>new Set(knowledge?.lessons.map(lesson=>lesson.topic)??[topic.id]),[knowledge,topic.id]);
 const entries=useMemo(()=>{
  const graded=new Map(bank.filter(q=>q.format===format&&topicIds.has(q.topic)).map(q=>[q.id,q]));
  const result:Entry[]=[...graded.values()].map(q=>({question:q,graded:q,support:'timed'}));
  for(const q of knowledge?.questions??[]){
   if(q.format===format&&!graded.has(q.id))result.push({question:q,support:q.steps.length?'solution':hasSourceKey(q)?'key':'prompt'});
  }
  return result.sort((a,b)=>Number(Boolean(b.graded))-Number(Boolean(a.graded))||(b.question.year??0)-(a.question.year??0));
 },[bank,format,knowledge,topicIds]);
 const scoped=entries.filter(({question})=>deferred.scope==='subject'||(deferred.scope==='unmapped'?!topicIds.has(question.topic):question.topic===topic.id));
 const years=[...new Set(scoped.flatMap(({question})=>question.year?[question.year]:[]))].sort((a,b)=>b-a);
 const terms=deferred.query.normalize('NFKC').trim().toLowerCase().split(/\s+/).filter(Boolean);
 const results=scoped.filter(({question:q,support})=>{
  if(deferred.year&&String(q.year)!==deferred.year||deferred.type&&(q.type??'unknown')!==deferred.type||
   deferred.support&&support!==deferred.support||deferred.origin&&q.source!==deferred.origin||
   deferred.marks&&String(q.marks)!==deferred.marks||deferred.difficulty&&(support!=='timed'||q.difficulty!==deferred.difficulty)||
   deferred.extraction==='ocr'&&(!('method' in q)||q.method!=='ocr'))return false;
  if(!terms.length)return true;
  const content=[q.title,q.stem,q.code,q.origin,...q.choices??[]].join(' ').normalize('NFKC').toLowerCase();
  return terms.every(word=>content.includes(word));
 });
 const graded=results.flatMap(entry=>entry.graded?[entry.graded]:[]);
 const pages=Math.max(1,Math.ceil(results.length/pageSize)), index=Math.min(page,pages-1);
 const visible=results.slice(index*pageSize,(index+1)*pageSize);
 function filter<K extends keyof typeof EMPTY>(field:K,value:string){
  setFilters(current=>({...current,[field]:value,...(field==='scope'?{year:''}:{})}));
  setPage(0);
 }
 function drill(picks:Question[],title:string,mode:'quiz'|'exam'){
  start(title,picks,Math.max(5,Math.ceil(picks.reduce((time,q)=>time+q.marks*1.8,0))),false,mode);
 }
 return <section className="question-bank" aria-label={format==='PYQ'?'Past question bank':'Practice question bank'}>
  <div className="row-between bank-heading">
   <h2>{format==='PYQ'?'Past questions':'Topic practice'}</h2>
   <div className="actions">
    {format==='DPP'&&<button className="btn primary" disabled={!graded.length||deferred!==filters} onClick={()=>drill(graded,topic.label+' · Topic quiz','quiz')}>Start topic quiz</button>}
    <button className={'btn '+(format==='PYQ'?'primary':'outline')} disabled={!graded.length||deferred!==filters} onClick={()=>drill(graded,topic.label+' · Timed practice','exam')}><Timer size={16}/> Start timed drill{graded.length?' · '+graded.length:''}</button>
   </div>
  </div>
  <div className="question-controls">
   <label className="search-box"><Search size={16}/><input type="search" aria-label="Search questions" placeholder="Search questions" value={filters.query} onChange={e=>filter('query',e.target.value)}/></label>
   <div className="actions question-scope" role="group" aria-label="Question scope">
    <button className="btn outline" aria-pressed={filters.scope==='topic'} onClick={()=>filter('scope','topic')}>This topic</button>
    <button className="btn outline" aria-pressed={filters.scope==='subject'} onClick={()=>filter('scope','subject')}>Whole subject</button>
    <button className="btn ghost" aria-expanded={advanced} onClick={()=>setAdvanced(!advanced)}>{advanced?'Hide filters':'Filters'}</button>
   </div>
  </div>
  {advanced&&<div className="bank-filters">
   <label className="actions small"><input type="checkbox" checked={filters.scope==='unmapped'} onChange={e=>filter('scope',e.target.checked?'unmapped':'topic')}/> Unmapped questions</label>
   {format==='PYQ'&&<select aria-label="Question year" value={filters.year} onChange={e=>filter('year',e.target.value)}><option value="">All years</option>{years.map(year=><option key={year}>{year}</option>)}</select>}
   <select aria-label="Question type" value={filters.type} onChange={e=>filter('type',e.target.value)}><option value="">All types</option>{['MCQ','MSQ','NAT'].map(type=><option key={type}>{type}</option>)}<option value="unknown">Type unclassified</option></select>
   <select aria-label="Question marks" value={filters.marks} onChange={e=>filter('marks',e.target.value)}><option value="">All marks</option><option value="1">1 mark</option><option value="2">2 marks</option></select>
   <select aria-label="Graded question difficulty" value={filters.difficulty} onChange={e=>filter('difficulty',e.target.value)}><option value="">All difficulties</option>{['Easy','Medium','Hard'].map(value=><option key={value}>{value}</option>)}</select>
   <select aria-label="Answer availability" value={filters.support} onChange={e=>filter('support',e.target.value)}><option value="">Any answer availability</option><option value="timed">Timed grading</option><option value="solution">Worked solution for review</option><option value="key">Source key for review</option><option value="prompt">Prompt only</option></select>
   <select aria-label="Resource origin" value={filters.origin} onChange={e=>filter('origin',e.target.value)}><option value="">All sources</option><option>Local Folder</option><option>Network Search</option></select>
   {entries.some(({question:q})=>'method' in q&&q.method==='ocr')&&<label className="actions small"><input type="checkbox" checked={filters.extraction==='ocr'} onChange={e=>filter('extraction',e.target.checked?'ocr':'')}/> OCR questions only</label>}
   {filters!==EMPTY&&<button className="btn ghost" onClick={()=>{setFilters(EMPTY);setPage(0);}}>Clear filters</button>}
  </div>}
  <div className="bank-results" aria-busy={deferred!==filters}>
   <p className="small muted" role="status">{results.length.toLocaleString()} matches · {graded.length.toLocaleString()} ready for timed grading{!knowledge?' · '+(knowledgeError||'Loading subject archive…'):''}</p>
   {visible.map(({question:q,graded:item})=>{
    if(item)return <QuestionReview key={q.id} question={item} start={()=>drill([item],item.title,'quiz')}/>;
    const extracted=q as KnowledgeQuestion;
    return <ReviewQuestion key={q.id} question={extracted}/>;
   })}
   {!visible.length&&knowledge&&<p className="bank-empty">No questions match these filters.</p>}
  </div>
  {pages>1&&<nav className="bank-pagination" aria-label="Question pages"><button className="btn outline" disabled={index===0} onClick={()=>setPage(index-1)}>Previous</button><span className="small muted">{format==='PYQ'?'Page':'Question'} {index+1} of {pages}</span><button className="btn outline" disabled={index+1===pages} onClick={()=>setPage(index+1)}>Next</button></nav>}
 </section>;
}
