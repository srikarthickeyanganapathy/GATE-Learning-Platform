import {useMemo,useState} from 'react';
import {PlayCircle,Search} from 'lucide-react';
import type {Resource,StudySources} from './data';
import {subjects,subjectMap} from './syllabus';
import {LectureTheater,type LectureChoice} from './lecture-theater';
import {youtubeEmbed} from './youtube';
import PdfLectureGuide from './pdf-lecture-guide';

export default function ResourceLinks({study,resources,onTopic}:{study?:StudySources;resources:Resource[];onTopic:(id:string)=>void}){
 const [selected,select]=useState(''),[query,setQuery]=useState(''),[subject,setSubject]=useState('');
 const [mode,setMode]=useState<'guide'|'player'>('guide');
 const items=useMemo(()=>{
  const choices:(LectureChoice&{subject?:string})[]=[...study?.lectures??[],
   ...resources.flatMap(r=>r.kind==='video'&&r.url?[{title:r.title,url:r.url,subject:r.subject}]:[])];
  return choices.filter((item,i)=>youtubeEmbed(item.url)&&choices.findIndex(other=>youtubeEmbed(other.url)===youtubeEmbed(item.url))===i);
 },[study,resources]);
 const words=query.toLowerCase().trim().split(/\s+/);
 const results=items.filter(item=>(!subject||item.subject===subject)&&words.every(word=>[item.title,item.concept,item.takeaway].join(' ').toLowerCase().includes(word)));
 return <section className="content lectures-page">
  <div className="page-intro"><h1>Lecture Theater</h1></div>
  <div className="actions lecture-view" role="group" aria-label="Lecture view"><button className={'btn '+(mode==='guide'?'primary':'outline')} aria-pressed={mode==='guide'} onClick={()=>setMode('guide')}>Lecture study guide</button><button className={'btn '+(mode==='player'?'primary':'outline')} aria-pressed={mode==='player'} onClick={()=>setMode('player')}>Saved lectures</button></div>
  {mode==='guide'?<>
   <PdfLectureGuide openTopic={onTopic}/>
  </>:<>
  <LectureTheater selected={selected} items={results.some(item=>item.url===selected)?results:items} onSelect={select} onClose={()=>select('')}/>
  <div className="panel catalog-controls"><label className="search-box"><Search size={16}/><input aria-label="Find a lecture" value={query} onChange={event=>setQuery(event.target.value)}/></label>
   <select aria-label="Lecture subject" value={subject} onChange={event=>setSubject(event.target.value)}><option value="">All subjects</option>{subjects.map(item=><option key={item.id} value={item.id}>{item.label}</option>)}</select>
  </div>
  {results.map(item=><article className="panel catalog-lecture" key={item.url}><span className="tile lilac"><PlayCircle size={20}/></span><div><h3>{item.title}</h3><p className="small muted">{item.concept??subjectMap[item.subject??'']?.label}</p>{item.takeaway&&<p>{item.takeaway}</p>}</div><button className="btn outline" onClick={()=>select(item.url)}>Play here</button></article>)}
  {!results.length&&<p className="panel empty">No playable lectures match this view.</p>}
  </>}
 </section>;
}
