import {useEffect,useMemo,useState} from 'react';
import {BookOpen,Database,FileText,Film,FolderOpen,Search} from 'lucide-react';
import {isPdfSource} from './data';
import type {Question,Resource,StudyState} from './data';
import {getFile,workspaceText} from './library';
import {subjects,topicMap} from './syllabus';
import type {RunStart} from './topic';
import {InlineText} from './inline-text';
import {QuestionReview} from './question-content';
import {LectureTheater} from './lecture-theater';
import {youtubeEmbed} from './youtube';

function StudyResource({resource:r,questions,start,onTopic}:{resource:Resource;questions:Question[];start:RunStart;onTopic:()=>void}){
 const [text,setText]=useState<string>(),[open,setOpen]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState('');
 const [objectUrl,setObjectUrl]=useState(''),[playing,setPlaying]=useState(false),[limit,setLimit]=useState(12);
 useEffect(()=>()=>{if(objectUrl)URL.revokeObjectURL(objectUrl);},[objectUrl]);
 const video=r.kind==='video', embed=r.url&&youtubeEmbed(r.url);
 const localStream=r.url?.startsWith('/api/workspace-library/files/')?r.url:undefined;
 const Icon=video?Film:FileText;
 async function toggle(){
  if(open){setOpen(false);setObjectUrl('');setPlaying(false);return;}
  setOpen(true);setError('');
  if(embed)return;
  if(video&&!localStream&&!objectUrl){
   setBusy(true);
   try{
    const original=await getFile(r.id);
    if(original)setObjectUrl(URL.createObjectURL(original));
    else setError('The selected file is unavailable in this browser session.');
   }catch{setError('The selected file could not be read.');}
   finally{setBusy(false);}
   return;
  }
  if(video||text!==undefined)return;
  setBusy(true);
  try{setText(await workspaceText(r));}
  catch(e){setError((e as Error).message);}
  finally{setBusy(false);}
 }
 const media=localStream??objectUrl;
 return <article className="panel workspace-file">
  <div className="workspace-file-info"><span className={'tile '+(video?'lilac':r.kind==='paper'?'blue':'teal')}><Icon size={19}/></span><div><h3>{r.title}</h3><p className="small muted">{r.folder??r.source}{questions.length>0&&' · '+questions.length+' graded questions'}</p></div></div>
  <div className="actions">
   {r.topic&&<button className="btn ghost" onClick={onTopic}>Study topic</button>}
   <button className="btn outline" aria-expanded={open} disabled={busy} onClick={()=>void toggle()}>{open?'Close reader':video?'Play here':'Read here'}</button>
   {questions.length>0&&<button className="btn ghost" onClick={()=>start(r.title,questions,Math.max(5,questions.length*2))}>Start timed set</button>}
  </div>
  {open&&<div className="workspace-preview">
   {busy&&<p role="status">Loading source…</p>}
   {error&&<p role="status">{error}</p>}
   {video&&media&&<video className="lesson-embed" src={media} controls/>}
   {embed&&r.url&&<>{playing?<LectureTheater items={[{url:r.url,title:r.title}]} selected={r.url} onSelect={()=>{}} onClose={()=>setPlaying(false)}/>:<button className="btn primary" onClick={()=>setPlaying(true)}>Play lecture</button>}</>}
   {text&&<InlineText text={text}/>}
   {text===''&&<p className="small muted">This source has no indexed text.</p>}
   {r.notice&&<p className="small muted">{r.notice}</p>}
   {questions.length>0&&<section className="source-questions"><h3>Questions &amp; answers</h3>{questions.slice(0,limit).map(q=><QuestionReview question={q} key={q.id} start={()=>start(q.title,[q],5)}/>)}{questions.length>limit&&<button className="btn outline" onClick={()=>setLimit(limit+12)}>Show more questions</button>}</section>}
  </div>}
 </article>;
}

function QuestionCollection({title,questions,start}:{title:string;questions:Question[];start:RunStart}){
 const [limit,setLimit]=useState(2);
 if(!questions.length)return null;
 return <section className="workspace-question-set">
  <h2>{title} <span className="muted small">· {questions.length} questions</span></h2>
  {questions.slice(0,limit).map(q=><QuestionReview question={q} key={q.id} start={()=>start(q.title,[q],5,false,'quiz')}/>)}
  {questions.length>limit&&<button className="btn outline bank-open" onClick={()=>setLimit(limit+8)}>Show more questions</button>}
 </section>;
}

export default function WorkspaceLibrary({state,onTopic,start,notice}:{state:StudyState;onTopic:(topic:string,video?:string)=>void;start:RunStart;notice?:string}){
 const [query,setQuery]=useState(''),[folder,setFolder]=useState(''),[subject,setSubject]=useState(''),[limit,setLimit]=useState(24);
 const files=state.resources.filter(r=>!isPdfSource(r.title)&&(r.workspace||r.id.startsWith('local:')));
 const folderNames=[...new Set(files.flatMap(r=>r.folder?[r.folder]:[]))];
 const paper=state.questions.filter(q=>q.id.startsWith('workspace:master-2026-cs1-q'));
 const pdfIds=new Set(state.resources.filter(r=>isPdfSource(r.title)).map(r=>r.id));
 const imported=state.questions.filter(q=>q.fileId&&pdfIds.has(q.fileId)&&!q.id.startsWith('workspace:master-2026-cs1-q'));
 const graded=useMemo(()=>{
  const map=new Map<string,Question[]>();
  for(const question of state.questions){
   const id=question.fileId??(question.id.startsWith('workbook:')?'forge-workbook':'');
   if(!id)continue;
   const previous=map.get(id);
   if(previous)previous.push(question);else map.set(id,[question]);
  }
  return map;
 },[state.questions]);
 const term=query.toLowerCase().trim();
 const results=files.filter(r=>(!folder||r.folder===folder)&&(!subject||(r.subject??topicMap[r.topic??'']?.subject)===subject)&&[r.title,r.origin,topicMap[r.topic??'']?.label].join(' ').toLowerCase().includes(term));
 return <section className="content workspace-page">
  <div className="page-intro"><h1>My Study Library</h1><p>Read notes, watch lectures, or solve questions from your collection.</p></div>
  <div className="workspace-overview"><div className="panel callout"><span className="tile lilac"><FolderOpen size={21}/></span><div><h3>{files.length} study sources</h3><p>Notes, workbooks and recorded lessons</p></div></div>
   <div className="panel callout"><span className="tile blue"><BookOpen size={21}/></span><div><h3>GATE 2026 CS-1</h3><p>{paper.length} questions graded from the master key</p></div><button className="btn primary" disabled={!paper.length} onClick={()=>start('GATE 2026 CS-1 · Full Paper',paper,180,false,'exam')}>Start full paper</button></div></div>
  <QuestionCollection title="Read GATE 2026 CS-1 questions" questions={paper} start={start}/>
  <QuestionCollection title="Imported practice questions" questions={imported} start={start}/>
  {notice&&<p className="muted" role="status">{notice}</p>}
  <div className="filters workspace-filters"><label className="search-box"><Search size={17}/><input aria-label="Search study sources" value={query} onChange={e=>{setQuery(e.target.value);setLimit(24);}}/></label>
   <select aria-label="Filter by folder" value={folder} onChange={e=>{setFolder(e.target.value);setLimit(24);}}><option value="">All folders</option>{folderNames.map(name=><option key={name}>{name}</option>)}</select>
   <select aria-label="Filter by subject" value={subject} onChange={e=>{setSubject(e.target.value);setLimit(24);}}><option value="">All subjects</option>{subjects.map(s=><option value={s.id} key={s.id}>{s.label}</option>)}</select>
  </div>
  {results.slice(0,limit).map(r=><StudyResource key={r.id} resource={r} questions={graded.get(r.title==='GATE Forge Practice Workbook.xlsx'?'forge-workbook':r.id)??[]} start={start} onTopic={()=>{if(r.topic)onTopic(r.topic);}}/>)}
  {results.length>limit&&<button className="btn outline" onClick={()=>setLimit(limit+24)}>Show more sources</button>}
  {!results.length&&<div className="panel empty"><Database size={22}/><p>No study sources match this view.</p></div>}
 </section>;
}
