import {useEffect,useState} from 'react';
import {ArrowRight,Check,Search} from 'lucide-react';
import {studyOrder} from './curriculum';
import {subjects,subjectMap,topicMap} from './syllabus';
import type {KnowledgeCatalog,StudyState} from './data';

type Props={
 state:StudyState;resume:string;open:(id:string)=>void;
 workbook:()=>void;quick:()=>void;review:()=>void;tests:()=>void;library:()=>void;resources:()=>void;
};

export default function CourseHome({state,resume,open,workbook,quick,review,tests,library,resources}:Props){
 const [query,setQuery]=useState(''),[selected,setSelected]=useState('');
 const [coverage,setCoverage]=useState<KnowledgeCatalog>();
 useEffect(()=>{
  const abort=new AbortController();
  fetch(import.meta.env.BASE_URL+'data/_catalog.json',{signal:abort.signal}).then(async response=>{
   if(response.ok&&response.headers.get('Content-Type')?.includes('application/json')){
    const catalog=await response.json() as KnowledgeCatalog;
    if(!abort.signal.aborted)setCoverage(catalog);
   }
  }).catch(()=>{});
  return()=>abort.abort();
 },[]);
 const completed=new Set(state.completed);
 const suggested=topicMap[resume]&&!completed.has(resume)?resume:studyOrder.find(id=>!completed.has(id))??studyOrder[0];
 const next=topicMap[suggested];
 const words=query.trim().toLowerCase().split(/\s+/).filter(Boolean);
 const catalog=subjects.map(subject=>({...subject,topics:subject.topics.filter(topic=>{
  const text=[subject.label,topic.label,...topic.sub,...topic.aliases,...(coverage?.topics[topic.id]?.headings??[])].join(' ').toLowerCase();
  return words.every(word=>text.includes(word));
 })})).filter(subject=>subject.topics.length);

 return <section className="content course-home reading-home">
  <header className="reader-start">
   <h1>Study for GATE CS</h1>
   <p>Read one concept. Work through an example. Try it from memory.</p>
   <div className="reader-next">
    <div><span>{subjectMap[next.subject].label}</span><h2>{next.label}</h2></div>
    <button className="btn primary" onClick={()=>open(next.id)}>{resume===suggested?'Continue lesson':'Start learning'} <ArrowRight size={17}/></button>
   </div>
  </header>
  <nav className="actions home-study-nav" aria-label="Study tools"><button className="btn outline" onClick={tests}>Sample tests</button><button className="btn outline" onClick={review}>Mistake Notebook</button><button className="btn outline" onClick={resources}>Lecture Theater</button></nav>
  <section id="course-catalog" className="reader-index">
   <div className="reader-index-heading"><h2>Browse subjects</h2><span>{completed.size} of {studyOrder.length} lessons complete</span></div>
   <label className="search-box"><Search size={17}/><input type="search" aria-label="Search study lessons" placeholder="Find a lesson or concept" value={query} onChange={event=>setQuery(event.target.value)}/></label>
   {catalog.length===0&&<p className="muted reader-empty" role="status">No lessons match this search.</p>}
   {!words.length&&<nav className="actions subject-picker" aria-label="Choose a subject">
    {subjects.map(subject=><button className="btn outline" key={subject.id} aria-pressed={(selected||next.subject)===subject.id} onClick={()=>setSelected(subject.id)}>{subject.label}</button>)}
   </nav>}
   {catalog.filter(subject=>words.length>0||subject.id===(selected||next.subject)).map(subject=><section className="reader-subject" key={subject.id}>
    <h3>{subject.label}</h3>
    <ul>{subject.topics.map(topic=><li key={topic.id}>
     <button onClick={()=>open(topic.id)} aria-label={'Study '+topic.label}>
      {topic.label}{completed.has(topic.id)?<Check size={15} aria-label="Complete"/>:<ArrowRight size={15}/>}
     </button>
    </li>)}</ul>
   </section>)}
  </section>
  <section className="reader-tools home-extra">
   <h2>More practice</h2>
   <div className="actions">
    <button className="btn outline" onClick={quick}>Quick Practice</button>
    <button className="btn outline" onClick={workbook}>Workbook drill</button>
    <button className="btn outline" onClick={library}>Source Library</button>
   </div>
  </section>
 </section>;
}
