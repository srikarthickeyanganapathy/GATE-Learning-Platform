import {useEffect,useMemo,useState} from 'react';
import {isPdfSource} from './data';
import type {Resource,SourceEvidence} from './data';
import type {LectureChoice} from './lecture-theater';
import {InlineText} from './inline-text';
import {splitStudyText} from './source-content';
import type {Topic} from './syllabus';

const PAGE_SIZE=12;
type Excerpt={file:string;title:string;text:string;page?:number;method?:string};

function sourceLabel({file,page,method}:Pick<Excerpt,'file'|'page'|'method'>){
 return [file,page?'Page '+page:'',method==='OCR'?'OCR':''].filter(Boolean).join(' · ');
}

function ExcerptRow({item}:{item:Excerpt}){
 return <article className="resource-preview">
  <h3>{item.title}</h3>
  <InlineText text={item.text}/>
  <small className="resource-attribution">{sourceLabel(item)}</small>
 </article>;
}

function SourceBrowser({topic,refs,importFolder}:{topic:Topic;refs:Resource[];importFolder:()=>void}){
 const [offset,setOffset]=useState(0);
 const [result,setResult]=useState<{offset:number;items:Excerpt[];total:number}|null>(null);
 const [failure,setFailure]=useState<number|null>(null);
 const local=useMemo(()=>refs.filter(r=>!r.workspace&&!isPdfSource(r.title)&&r.text).flatMap(resource=>splitStudyText(resource.text!,resource.subject,resource.topic)
  .filter(chunk=>chunk.topics.includes(topic.id)).map(chunk=>({...chunk,file:resource.title}))),[refs,topic.id]);
 const [localLimit,setLocalLimit]=useState(PAGE_SIZE);

 useEffect(()=>{
  const controller=new AbortController();
  const params=new URLSearchParams({topic:topic.id,offset:String(offset)});
  fetch('/api/workspace-library/topic-content?'+params,{signal:controller.signal})
   .then(response=>{
    if(!response.ok||!response.headers.get('Content-Type')?.includes('application/json'))throw new Error('Source text is unavailable.');
    return response.json() as Promise<{items:Excerpt[];total:number}>;
   })
   .then(data=>{if(!controller.signal.aborted){setResult({...data,offset});setFailure(null);}})
   .catch(()=>{if(!controller.signal.aborted)setFailure(offset);});
  return()=>controller.abort();
 },[topic.id,offset]);

 const current=result?.offset===offset?result:null;
 const error=failure===offset&&!current;
 return <div className="resource-group-body">
  {local.length>0&&<section className="resource-imported">
   <h3>Imported notes</h3>
   {local.slice(0,localLimit).map((item,i)=><ExcerptRow key={i} item={item}/>)}
   {local.length>localLimit&&<button className="btn ghost" onClick={()=>setLocalLimit(localLimit+PAGE_SIZE)}>Show more imported notes</button>}
  </section>}
  {error&&<p role="status" className="muted">Connected source text is unavailable.</p>}
  {!current&&!error&&<p role="status" className="muted">Loading source sections…</p>}
  {current?.items.map((item,i)=><ExcerptRow key={offset+i} item={item}/>)}
  {current?.total===0&&local.length===0&&<p className="muted">There are no source sections for this lesson yet.</p>}
  {!!result&&result.total>PAGE_SIZE&&<div className="resource-pagination">
   <button className="btn outline" disabled={!offset||!current&&!error} onClick={()=>setOffset(offset-PAGE_SIZE)}>Previous</button>
   <span role="status">{current?offset+1+'–'+Math.min(offset+PAGE_SIZE,current.total)+' of '+current.total:''}</span>
   <button className="btn outline" disabled={!current||offset+PAGE_SIZE>=result.total} onClick={()=>setOffset(offset+PAGE_SIZE)}>Next</button>
  </div>}
  <button className="btn ghost resource-import" onClick={importFolder}>Import study folder</button>
 </div>;
}

export function TopicSources({topic,refs,evidence,lectures,play,importFolder}:{topic:Topic;refs:Resource[];evidence:SourceEvidence[];lectures:LectureChoice[];play:(url:string)=>void;importFolder:()=>void}){
 const [active,setActive]=useState(''),[mode,setMode]=useState<'concept'|'notes'|'lectures'>('concept');
 const concept=evidence.find(item=>item.concept===active)??evidence[0];
 const examples=concept?.examples.filter(example=>!isPdfSource(example.file))??[];
 return <section className="topic-references">
  <div className="actions question-scope" role="group" aria-label="Reference view">
   <button className="btn outline" aria-pressed={mode==='concept'} onClick={()=>setMode('concept')}>By concept</button>
   <button className="btn outline" aria-pressed={mode==='notes'} onClick={()=>setMode('notes')}>Full notes</button>
   <button className="btn outline" aria-pressed={mode==='lectures'} onClick={()=>setMode('lectures')}>Related lectures</button>
  </div>
  {mode==='concept'&&<>
   <nav className="actions question-scope reference-concepts" aria-label="Concepts">
    {evidence.map(item=><button key={item.concept} className="btn ghost" aria-pressed={concept?.concept===item.concept} onClick={()=>setActive(item.concept)}>{item.concept}</button>)}
   </nav>
   {concept&&<h2>{concept.concept}</h2>}
   {!examples.length&&<p className="muted">No connected note excerpts are available here. See Study lesson for the chapter.</p>}
   {examples.map((example,i)=><article className="resource-preview" key={i}>
    <h3>{example.heading}</h3>{example.match&&<InlineText text={example.match}/>}
    <small className="resource-attribution">{sourceLabel(example)}</small>
   </article>)}
  </>}
  {mode==='notes'&&<SourceBrowser topic={topic} refs={refs} importFolder={importFolder}/>}
  {mode==='lectures'&&(lectures.length?lectures.map(item=><article className="resource-lecture" key={item.url}>
   <div><h3>{item.concept??item.title}</h3>{item.concept&&<p>{item.title}</p>}{item.takeaway&&<p className="muted">{item.takeaway}</p>}</div>
   <button className="btn outline" onClick={()=>play(item.url)}>Play here</button>
  </article>):<p className="muted">No lectures are mapped to this topic.</p>)}
 </section>;
}
