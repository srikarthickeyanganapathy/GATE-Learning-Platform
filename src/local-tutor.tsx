import {useEffect,useMemo,useRef,useState,type FormEvent} from 'react';
import {History,PanelRightClose,Plus,Send} from 'lucide-react';
import type {StudyState} from './data';
import {isPdfSource} from './data';
import {loadTutorChats,saveTutorChat} from './library';
import {splitStudyText} from './source-content';
import {buildTutorIndex,passages,questionMaterial,tutorExcerpt,type TutorMaterial,type TutorSource} from './tutor-material';
import type {TutorChat,TutorContext,TutorMessage} from './tutor-context';
import {InlineText} from './inline-text';

export type TutorLaunch={context:TutorContext;request:number};

function RelatedSources({sources}:{sources:TutorSource[]}){
 return <section className="tutor-sources" aria-label="Study sources">
  <h3>Study sources</h3>
  {sources.map((source,i)=><details key={i}>
   <summary><span>[{i+1}] {source.title}</span><small>{source.origin}</small></summary>
   <InlineText text={source.text}/>
  </details>)}
 </section>;
}

export default function LocalTutor({open,close,launch,current,resources,questions}:{open:boolean;close:()=>void;launch?:TutorLaunch;current:TutorContext;resources:StudyState['resources'];questions:StudyState['questions']}){
 const transcript=useRef<HTMLDivElement>(null),input=useRef<HTMLTextAreaElement>(null);
 const inFlight=useRef<AbortController|undefined>(undefined);
 const handled=useRef(0);
 const [chats,setChats]=useState<TutorChat[]>([]),[loaded,setLoaded]=useState(false),[storageError,setStorageError]=useState(false);
 const [activeId,setActive]=useState(''),[draftContext,setDraftContext]=useState<TutorContext>();
 const [view,setView]=useState<'chat'|'history'>('chat'),[search,setSearch]=useState('');
 const [question,setQuestion]=useState(''),[pending,setPending]=useState('');
 const [model,setModel]=useState(''),[error,setError]=useState(''),[offline,setOffline]=useState(false);
 const active=chats.find(chat=>chat.id===activeId);
 const context=active?.context??draftContext??current;
 const matchedChats=search.trim()?chats.filter(chat=>[chat.title,chat.context.title,...chat.messages.map(m=>m.content)].join(' ').toLowerCase().includes(search.trim().toLowerCase())):chats;
 const localMaterials=useMemo(()=>{
  if(!open)return [];
  const notes=resources.filter(r=>!r.workspace&&r.text&&!isPdfSource(r.title)).flatMap(r=>
   splitStudyText(r.text!,r.subject,r.topic).flatMap((chunk,i)=>passages({
    id:r.id+':'+i,kind:'note',title:chunk.title,origin:r.title,topic:r.topic??chunk.topics[0],text:chunk.text,
   })));
  const graded=questions.flatMap(q=>questionMaterial(q)??[]);
  return [...notes,...graded];
 },[open,resources,questions]);
 const searchLocal=useMemo(()=>buildTutorIndex(localMaterials),[localMaterials]);

 useEffect(()=>{
  let live=true;
  loadTutorChats().then(history=>{
   if(live){setChats(history);setActive(history[0]?.id??'');setLoaded(true);}
  }).catch(()=>{if(live){setStorageError(true);setLoaded(true);}});
  return()=>{live=false;};
 },[]);
 useEffect(()=>{
  if(!loaded||!launch||launch.request===handled.current)return;
  handled.current=launch.request;
  const existing=chats.find(chat=>chat.context.key===launch.context.key);
  inFlight.current?.abort();
  setActive(existing?.id??'');setDraftContext(launch.context);setQuestion('');setError('');setView('chat');
  input.current?.focus();
 },[launch,loaded,chats]);
 useEffect(()=>{
  if(!open)return;
  const controller=new AbortController();
  fetch('/api/local-tutor',{signal:controller.signal}).then(async response=>{
   if(!response.ok)throw new Error('Unavailable');
   const data=await response.json() as {model?:string};
   if(!controller.signal.aborted){setModel(data.model??'');setOffline(false);}
  }).catch(()=>{if(!controller.signal.aborted){setOffline(true);setModel('');}});
  return()=>controller.abort();
 },[open]);
 useEffect(()=>()=>inFlight.current?.abort(),[]);
 useEffect(()=>{if(open&&view==='chat'&&transcript.current)transcript.current.scrollTop=transcript.current.scrollHeight;},[open,view,active,pending,error]);

 function switchChat(chat?:TutorChat){
  inFlight.current?.abort();
  setActive(chat?.id??'');setDraftContext(undefined);setQuestion('');setError('');setView('chat');
 }
 async function send(event:FormEvent){
  event.preventDefault();
  const prompt=question.trim();
  if(!prompt||!loaded||inFlight.current)return;
  const controller=new AbortController();
  inFlight.current=controller;
  const id=active?.id??crypto.randomUUID();
  const previous=active?.messages??[];
  const history=previous.slice(-4).map(({role,content})=>({role,content:content.slice(0,role==='assistant'?1600:1200)}));
  const exact=localMaterials.find(doc=>doc.kind==='question'&&doc.id===context.questionId);
  const related=searchLocal(prompt,history.at(-2)?.content??context.title,context.topic,12);
  const notes=related.filter(doc=>doc.kind==='note').slice(0,3);
  const bank=related.filter(doc=>doc.kind==='question'&&doc.id!==exact?.id).slice(0,3);
  const materials: TutorMaterial[]=[...(exact?[exact]:[]),...notes,...bank].map(doc=>({...doc,text:tutorExcerpt(doc.text,2100)}));
  setPending(prompt);setQuestion('');setError('');
  try{
   const response=await fetch('/api/local-tutor',{
    method:'POST',headers:{'Content-Type':'application/json'},signal:controller.signal,
    body:JSON.stringify({context:context.text,topic:context.topic,questionId:context.questionId,materials,messages:[...history,{role:'user',content:prompt}]}),
   });
   const data=await response.json().catch(()=>null) as {model?:string;answer?:string;error?:string;sources?:TutorSource[]}|null;
   if(!response.ok||!data?.answer)throw new Error(data?.error??'The local tutor is unavailable. Try again.');
   const answer:TutorMessage={role:'assistant',content:data.answer,sources:data.sources};
   const chat:TutorChat={id,title:active?.title??prompt.replace(/\s+/g,' ').slice(0,90),context,messages:[...previous,{role:'user',content:prompt},answer],updated:Date.now()};
   setChats(old=>[chat,...old.filter(item=>item.id!==id)]);
   setActive(id);setModel(data.model??'');setOffline(false);
   void saveTutorChat(chat).catch(()=>setStorageError(true));
  }catch(reason){
   if(!controller.signal.aborted){
    setError(reason instanceof Error?reason.message:'Could not reach the local tutor.');
    setQuestion(current=>current||prompt);
   }
  }finally{
   inFlight.current=undefined;
   setPending('');
  }
 }
 return <aside className="tutor-dock" id="local-tutor" aria-label="Local AI tutor" hidden={!open}>
  <header className="tutor-dock-heading">
   <div><h2>Local AI tutor</h2><p className="small muted">{model||'Study notes & question bank'}</p></div>
   <button type="button" className="icon-btn" onClick={close} aria-label="Collapse tutor"><PanelRightClose size={19}/></button>
  </header>
  <div className="tutor-toolbar" role="group" aria-label="Tutor views">
   <button className="btn ghost" aria-pressed={view==='chat'} onClick={()=>setView('chat')}>Chat</button>
   <button className="btn ghost" aria-pressed={view==='history'} onClick={()=>setView('history')}><History size={16}/> History</button>
   <button className="btn outline tutor-new" onClick={()=>switchChat()}><Plus size={16}/> New chat</button>
  </div>
  {storageError&&<p className="tutor-feedback warning" role="status">Browser storage is unavailable. History may only last for this session.</p>}
  {view==='history'?<div className="tutor-history">
   <input type="search" value={search} onChange={event=>setSearch(event.target.value)} aria-label="Search chat history" placeholder="Search conversations"/>
   {!matchedChats.length&&<p className="muted">{search?'No conversations match.':'Saved conversations will appear here.'}</p>}
   {matchedChats.map(chat=><button className="tutor-thread" key={chat.id} onClick={()=>switchChat(chat)}>
    <strong>{chat.title}</strong><small>{chat.context.title||'General study'} · {new Date(chat.updated).toLocaleDateString()}</small>
   </button>)}
  </div>:<>
   {context.title&&<p className="tutor-reference"><strong>Context</strong> {context.title}</p>}
   {offline&&!error&&<p className="tutor-feedback warning" role="status">The local server is offline. Start it, then send your question.</p>}
   <div className="tutor-transcript" ref={transcript} role="log" aria-label="Tutor conversation">
    {!active?.messages.length&&!pending&&!error&&<p className="muted">Ask for a hint, a worked example, or a step-by-step explanation.</p>}
    {active?.messages.map((message,i)=><article className={'tutor-message tutor-'+message.role} key={i}>
     <strong>{message.role==='user'?'You':'Tutor'}</strong>
     {message.role==='assistant'?<InlineText text={message.content}/>:<p>{message.content}</p>}
     {!!message.sources?.length&&<RelatedSources sources={message.sources}/>}
    </article>)}
    {pending&&<article className="tutor-message tutor-user"><strong>You</strong><p>{pending}</p></article>}
    {pending&&<p className="muted" role="status">Finding study material and consulting your local model…</p>}
    {error&&<p className="tutor-feedback warning" role="alert">{error}</p>}
   </div>
   <form className="tutor-form" onSubmit={send}>
    <label className="sr-only" htmlFor="tutor-question">Your question</label>
    <textarea id="tutor-question" ref={input} rows={2} maxLength={2000} value={question} onChange={event=>setQuestion(event.target.value)}
     placeholder="What are you stuck on?" onKeyDown={event=>{
      if((event.ctrlKey||event.metaKey)&&event.key==='Enter'){event.preventDefault();event.currentTarget.form?.requestSubmit();}
     }}/>
    {pending?<button type="button" className="btn outline" onClick={()=>{inFlight.current?.abort();setQuestion(question||pending);}}>Stop</button>:
     <button className="btn primary" disabled={!loaded||!question.trim()}><Send size={16}/> Ask</button>}
   </form>
  </>}
 </aside>;
}
