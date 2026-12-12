import {useState} from 'react';
import {BookOpen,BookmarkCheck,ChevronRight,ClipboardList,FolderOpen,Globe,LibraryBig,Target} from 'lucide-react';
import type {Question,Resource,StudySources,StudyState,SubjectKnowledge} from './data';
import {subjectMap,topicMap,type Topic} from './syllabus';
import type {Run} from './engine';
import Mistakes from './mistakes';
import StudyLesson from './study-lesson';
import QuestionBank from './question-bank';
import {studyOrder} from './curriculum';
import {TopicSources} from './topic-sources';
import {LectureTheater} from './lecture-theater';
import {youtubeEmbed} from './youtube';

export type Tab='Learn & Summarize'|'DPP'|'PYQ Archive'|'Mistake Lab'|'References';
const tabs=[{label:'Learn & Summarize',text:'Study lesson',icon:BookOpen},{label:'DPP',text:'Practice',icon:ClipboardList},{label:'PYQ Archive',text:'Past questions',icon:LibraryBig},{label:'Mistake Lab',text:'Mistake Lab',icon:Target},{label:'References',text:'Notes & lectures',icon:LibraryBig}] as const;
export type RunStart=(title:string,q:Question[],minutes?:number,retest?:boolean,mode?:Run['mode'])=>void;
export function SourceBadge({source}:{source:Resource['source']}){
 const Icon=source==='Local Folder'?FolderOpen:Globe;
 return <span className={'pill source '+(source==='Local Folder'?'blue':'teal')}><Icon size={12}/>{source}</span>;
}

export default function TopicPage({topic,tab,setTab,state,update,start,onImport,study,knowledge,knowledgeError,onNext,initialVideo=''}:{topic:Topic;tab:Tab;setTab:(tab:Tab)=>void;state:StudyState;update:(fn:(s:StudyState)=>StudyState)=>void;start:RunStart;onImport:()=>void;study?:StudySources;knowledge?:SubjectKnowledge;knowledgeError:string;onNext:(id:string)=>void;initialVideo?:string}){
 const [referenceVideo,setReferenceVideo]=useState('');
 const [url,setUrl]=useState(''),[videoName,setVideoName]=useState(''),[notice,setNotice]=useState('');
 const open=state.completed.includes(topic.id);
 const questions=state.questions.filter(q=>q.topic===topic.id);
 const files=state.resources.filter(r=>r.topic===topic.id||!r.topic&&r.subject===topic.subject);
 const archive=tab==='PYQ Archive';
 const next=studyOrder[studyOrder.indexOf(topic.id)+1];
 const lectures=(study?.lectures??[]).filter(l=>l.url===initialVideo||(l.topic?l.topic===topic.id:l.subject===topic.subject))
  .sort((a,b)=>Number(b.topic===topic.id)-Number(a.topic===topic.id));
 const referenceLectures=[...lectures,...files.flatMap(r=>r.kind==='video'&&r.url&&youtubeEmbed(r.url)?[{url:r.url,title:r.title}]:[])].filter((item,i,all)=>all.findIndex(other=>youtubeEmbed(other.url)===youtubeEmbed(item.url))===i);
 function markComplete(){update(s=>s.completed.includes(topic.id)?s:{...s,completed:[...s.completed,topic.id]});}
 function saveLecture(){
  const clean=youtubeEmbed(url.trim());
  if(!clean){setNotice('Enter a YouTube video or playlist URL.');return;}
  const r:Resource={id:'youtube:'+topic.id+':'+clean,topic:topic.id,kind:'video',title:videoName.trim()||'Saved lecture',source:'Network Search',origin:'YouTube',url:clean};
  update(s=>({...s,resources:[...s.resources.filter(x=>x.id!==r.id),r]}));
  setUrl('');setVideoName('');setNotice('Lecture added to Notes & lectures.');
 }
 return <section className={'content topic-page '+(tab==='Learn & Summarize'?'lesson-page':'practice-page')}>
  <div className="breadcrumb">Syllabus <ChevronRight size={13}/> {subjectMap[topic.subject].label}</div>
  <div className="topic-heading"><h1>{topic.label}</h1>{open&&<span className="reader-complete"><BookmarkCheck size={15}/> Complete</span>}</div>
  <div className="tabs" role="tablist" aria-label="Topic workspace">{tabs.map(({label,text,icon:Icon})=><button role="tab" aria-selected={label===tab} key={label} className={label===tab?'selected':''} onClick={()=>setTab(label)}><Icon size={17}/>{text}</button>)}</div>
  {tab==='Mistake Lab'?<Mistakes state={state} topic={topic.id} start={start} update={update}/>:
   tab==='Learn & Summarize'?<>
    <StudyLesson topic={topic} knowledge={knowledge} knowledgeError={knowledgeError} questions={questions} completed={open} lectures={lectures} refs={files} initialVideo={initialVideo}
     nextLabel={topicMap[next]?.label}
     onPractice={()=>start(topic.label+' · Topic quiz',questions,undefined,false,'quiz')}
     onFinish={markComplete} onNext={()=>onNext(next)}/>
     {open&&<button className="btn ghost" onClick={()=>update(s=>({...s,completed:s.completed.filter(id=>id!==topic.id)}))}>Unmark completion</button>}
   </>:tab==='References'?<>
    <LectureTheater items={referenceLectures} selected={referenceVideo} onSelect={setReferenceVideo} onClose={()=>setReferenceVideo('')}/>
    <TopicSources topic={topic} refs={files} evidence={study?.synthesis?.[topic.id]??[]} lectures={referenceLectures} play={setReferenceVideo} importFolder={onImport}/>
    <section className="reader-tools original-resources">
     <h3>Add a YouTube lecture</h3>
     <form className="network-input" onSubmit={event=>{event.preventDefault();saveLecture();}}>
      <input aria-label="YouTube URL" placeholder="Video or playlist URL" value={url} onChange={event=>setUrl(event.target.value)} required/>
      <input aria-label="Lecture title" placeholder="Title" value={videoName} onChange={event=>setVideoName(event.target.value)}/>
      <button className="btn outline">Save to this topic</button>
     </form>
     {notice&&<p role="status">{notice}</p>}
    </section>
   </>:<QuestionBank key={tab} topic={topic} format={archive?'PYQ':'DPP'} bank={state.questions} knowledge={knowledge} knowledgeError={knowledgeError} start={start}/>}
 </section>;
}
