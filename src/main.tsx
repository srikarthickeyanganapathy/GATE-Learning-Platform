import {StrictMode,useEffect,useMemo,useRef,useState,lazy,Suspense} from 'react';
import {createRoot} from 'react-dom/client';
import {Activity,ArrowRight,BookOpen,Braces,ChevronDown,ChevronRight,CircuitBoard,ClipboardList,CodeXml,Cpu,Database,FolderInput,FolderOpen,GitBranch,GraduationCap,LayoutDashboard,LibraryBig,Menu,PanelRightOpen,Monitor,Moon,Network,Search,Sigma,Sun,Target,X,Zap} from 'lucide-react';
import Dashboard,{Ring} from './dashboard';
import {emptyState,isPdfSource,sampleResources,fetchSubjectKnowledge,gradedKnowledge,type Question,type StudySources,type StudyState,type SubjectKnowledge} from './data';
import CourseHome from './course-home';
import {curriculum} from './curriculum';
import type {TutorLaunch} from './local-tutor';
import {AskDoubtContext,type TutorContext} from './tutor-context';
import {workbookQuestions} from './workbook-content';
import {directoryPicker,listFolder,loadStudy,loadWorkspace,saveStudy,scanFolder,type FolderEntry} from './library';
import {metrics,recordRun,shuffle,type Run} from './engine';
import {subjects,topicMap,topics} from './syllabus';
import type {Tab} from './topic';
import './style.css';
import './reader.css';
const LocalTutor=lazy(()=>import('./local-tutor'));
const TopicPage=lazy(()=>import('./topic'));
const TestCenter=lazy(()=>import('./test-center'));
const Mistakes=lazy(()=>import('./mistakes'));
const Exam=lazy(()=>import('./exam'));
const WorkspaceLibrary=lazy(()=>import('./workspace'));
const ResourceLinks=lazy(()=>import('./resource-links'));
const icons={ga:GraduationCap,math:Sigma,digital:CircuitBoard,coa:Cpu,prog:CodeXml,algo:GitBranch,toc:Braces,compiler:BookOpen,os:Monitor,db:Database,net:Network};
const nav=[{id:'dashboard',label:'Study Course',icon:LayoutDashboard},{id:'tests',label:'Sample tests',icon:ClipboardList},{id:'resources',label:'Lecture Theater',icon:Network},{id:'review',label:'Mistake Notebook',icon:Target},{id:'analytics',label:'Analytics',icon:Activity},{id:'library',label:'Source Library',icon:LibraryBig}];
type Page='tests'|'dashboard'|'library'|'review'|'analytics'|'topic'|'resources';
function initialState(state:StudyState):StudyState {
 return {...emptyState,...state,resources:[...sampleResources.filter(r=>!state.resources.some(x=>x.id===r.id)),...state.resources],
  questions:[...workbookQuestions.filter(r=>!state.questions.some(x=>x.id===r.id)),...state.questions]};
}
function mergeQuestions(previous:Question[],incoming:Question[]){
 const bank=new Map(previous.map(question=>[question.id,question]));
 for(const question of incoming)bank.set(question.id,{...bank.get(question.id),...question});
 return [...bank.values()];
}
function App(){
 const [state,setState]=useState(()=>initialState(emptyState)),[loaded,setLoaded]=useState(false),[page,setPage]=useState<Page>(()=>(new URLSearchParams(location.search).get('view')==='resources'?'resources':new URLSearchParams(location.search).get('view')==='tests'?'tests':'dashboard')),[topic,setTopic]=useState('vm'),[tab,setTab]=useState<Tab>('Learn & Summarize'),[expanded,setExpanded]=useState<string[]>([]),[children,setChildren]=useState<string[]>([]),[mobile,setMobile]=useState(false);
 const [tutor,setTutor]=useState<TutorLaunch>(),[tutorOpen,setTutorOpen]=useState(()=>window.matchMedia('(min-width: 1160px)').matches);
 const [testHistory,setTestHistory]=useState<string[]>([]);
 const [workspaceNotice,setWorkspaceNotice]=useState(''),[topicVideo,setTopicVideo]=useState('');
 const [study,setStudy]=useState<StudySources>(),[resume,setResume]=useState(()=>localStorage.getItem('forge-current-lesson')??'');
 const [knowledge,setKnowledge]=useState<SubjectKnowledge>(),[failedSubject,setFailedSubject]=useState('');
 const [dark,setDark]=useState(()=>localStorage.getItem('forge-theme')==='dark'),[view,setView]=useState<'import'|'queue'|null>(null),[query,setQuery]=useState(''),[search,setSearch]=useState(false),[run,setRun]=useState<Run|null>(null),[scanning,setScanning]=useState(false),[progress,setProgress]=useState(''),[toast,setToast]=useState(''),[mapping,setMapping]=useState<Record<string,string>>({});
 const directory=useRef<HTMLInputElement>(null),modal=useRef<HTMLDialogElement>(null),searchRef=useRef<HTMLInputElement>(null),writeQueue=useRef(Promise.resolve());
 const completed=Math.min(100,Math.round(state.completed.length*100/topics.length));
 const unassigned=state.resources.filter(r=>!r.topic&&!r.workspace), active=Object.values(state.mistakes).filter(m=>m.active).length;
 useEffect(()=>{let alive=true;loadStudy().then(saved=>{if(alive){setState(initialState(saved));setLoaded(true);}}).catch(()=>{if(alive){setLoaded(true);setToast('Browser storage is unavailable. Progress will last for this session.');}});return()=>{alive=false;};},[]);
 useEffect(()=>{
  if(!loaded)return;
  let alive=true;
  loadWorkspace().then(data=>{
   if(!alive)return;
   setWorkspaceNotice(data.notice??'');
   setState(s=>{
    const old=new Map(s.resources.filter(r=>r.workspace).map(r=>[r.id,r]));
    return {...s,resources:[...s.resources.filter(r=>!r.workspace),...data.resources.map(r=>{
     const saved=old.get(r.id);
     return saved?.topic?{...r,topic:saved.topic,subject:saved.subject}:r;
    })],questions:mergeQuestions(s.questions,data.questions)};
   });
  }).catch(()=>{if(alive)setWorkspaceNotice('The local study folder could not be loaded.');});
  return()=>{alive=false;};
 },[loaded]);
 const subject=topicMap[topic].subject;
 useEffect(()=>{
  if(page!=='topic'||!loaded)return;
  let live=true;
  setFailedSubject('');
  fetchSubjectKnowledge(subject).then(data=>{
   if(!live)return;
   setKnowledge(data);
   const extracted=gradedKnowledge(data);
   setState(s=>({...s,questions:mergeQuestions(s.questions,extracted)}));
  }).catch(()=>{if(live)setFailedSubject(subject);});
  return()=>{live=false;};
 },[page,subject,loaded]);
 useEffect(()=>{if(!loaded)return;writeQueue.current=writeQueue.current.catch(()=>{}).then(()=>saveStudy(state)).catch(()=>setToast('Could not save your latest changes to this browser.'));},[state,loaded]);
 useEffect(()=>{
  const controller=new AbortController();
  fetch('/api/workspace-library/learning',{signal:controller.signal}).then(result=>{
   if(!result.ok||!result.headers.get('Content-Type')?.includes('application/json'))return;
   return result.json() as Promise<StudySources>;
  }).then(content=>{if(content&&!controller.signal.aborted)setStudy(content);}).catch(()=>{});
  return()=>controller.abort();
 },[]);
 useEffect(()=>{document.documentElement.dataset.theme=dark?'dark':'light';localStorage.setItem('forge-theme',dark?'dark':'light');},[dark]);
 useEffect(()=>{if(!toast)return;const id=window.setTimeout(()=>setToast(''),5500);return()=>clearTimeout(id);},[toast]);
 useEffect(()=>{if(directory.current)directory.current.setAttribute('webkitdirectory','');},[]);
 useEffect(()=>{const dialog=modal.current;if(view&&!dialog?.open)dialog?.showModal();if(!view&&dialog?.open)dialog.close();},[view]);
 useEffect(()=>{function shortcut(e:KeyboardEvent){if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='k'){e.preventDefault();searchRef.current?.focus();}if(e.key==='Escape'){setSearch(false);setMobile(false);}}window.addEventListener('keydown',shortcut);return()=>window.removeEventListener('keydown',shortcut);},[]);
 const searchResults=useMemo<{key:string;title:string;topic:string;sub:string;question?:Question}[]>(()=>{
  const term=query.trim().toLowerCase();if(!term)return [];
  const matches=(text:string)=>term.split(/\s+/).every(word=>text.toLowerCase().includes(word));
  return [...topics.filter(t=>matches([t.label,...t.aliases,...t.sub,subjectMapName(t.subject)].join(' '))).map(t=>({key:t.id,title:t.label,topic:t.id,sub:subjectMapName(t.subject)})),
   ...state.questions.filter(q=>q.topic&&matches([q.title,q.stem,q.code,q.type,q.year,q.origin].join(' '))).map(q=>({key:q.id,title:q.title,topic:q.topic,sub:q.year?'GATE '+q.year:'Practice question',question:q})),
   ...state.resources.filter(r=>r.topic&&!isPdfSource(r.title)&&matches(r.title+' '+r.origin)).map(r=>({key:r.id,title:r.title,topic:r.topic!,sub:r.source}))].slice(0,9);
 },[query,state.questions,state.resources]);
 function subjectMapName(id:string){return subjects.find(s=>s.id===id)?.label??'';}
 function navigate(next:Page){setPage(next);setRun(null);setMobile(false);window.scrollTo(0,0);}
 function open(id:string,drill=false,video=''){const t=topicMap[id];if(!t)return;setTopic(id);setTopicVideo(video);setTab(drill?'DPP':'Learn & Summarize');setExpanded(prev=>prev.includes(t.subject)?prev:[...prev,t.subject]);navigate('topic');
  setResume(id);localStorage.setItem('forge-current-lesson',id);
  if(drill){
   const current=state.questions.filter(q=>q.topic===id);
   if(current.length)start(t.label+' · Topic Drill',current,15);
  }
 }
 function start(title:string,questions:Question[],minutes=15,retest=false,mode?:Run['mode']){if(!questions.length){setToast('Import or add questions to start this drill.');return;}setState(s=>({...s,questions:mergeQuestions(s.questions,questions)}));setRun({id:crypto.randomUUID(),title,questions:retest?shuffle(questions):questions,minutes,retest,mode});setMobile(false);window.scrollTo(0,0);}
 function quick(){const bank=state.questions.filter(q=>q.topic);const local=bank.filter(q=>q.id.startsWith('workspace:'));const picks=(local.length>=10?shuffle(local):shuffle(bank)).slice(0,10);start('Quick Practice · Random '+picks.length,picks,25);}
 function setTopicMapping(id:string,next:string){if(!topicMap[next])return;setState(s=>({...s,resources:s.resources.map(r=>r.id===id?{...r,topic:next,subject:topicMap[next].subject}:r),questions:s.questions.map(q=>q.fileId===id?{...q,topic:q.topic||next}:q)}));setToast('File mapped to '+topicMap[next].label+'.');}
 async function pickFolder(){
  if(!directoryPicker){directory.current?.click();return;}
  try{const folder=await directoryPicker();await importFiles(await listFolder(folder));}
  catch(error){if((error as Error).name!=='AbortError')directory.current?.click();}
 }
 async function importFiles(files:(File|FolderEntry)[]){
  if(!files.length||scanning)return;
  setScanning(true);setProgress('Indexing folder…');
  try{const result=await scanFolder(files,setProgress);const ids=new Set(result.resources.map(r=>r.id));
   setState(prev=>{const existing=new Map(prev.resources.map(r=>[r.id,r]));const resources=result.resources.map(r=>{const original=existing.get(r.id);return original?.topic?{...r,topic:original.topic,subject:original.subject}:r;});
    return {...prev,resources:[...prev.resources.filter(r=>!ids.has(r.id)),...resources],questions:[...prev.questions.filter(q=>!q.fileId||!ids.has(q.fileId)),...result.questions.map(q=>({...q,topic:q.topic||resources.find(r=>r.id===q.fileId)?.topic||''}))]};});
   setProgress(result.resources.length+' files indexed · '+result.questions.length+' questions extracted · '+result.skipped+' skipped');setToast('Folder scan complete.');
  }catch(error){setProgress('Folder scan failed. '+(error as Error).message);}
  finally{setScanning(false);}
 }
 const current=topicMap[topic];
 function askDoubt(context:TutorContext){
  setTutor(old=>({context,request:(old?.request??0)+1}));setTutorOpen(true);
 }
 const lesson=curriculum[current.id];
 const tutorContext:TutorContext=page==='topic'&&!run?{
  key:'topic:'+current.id,title:current.label,topic:current.id,
  text:[current.label,current.sub.join(', '),lesson?.concept,lesson?.example,lesson?.trap].filter(Boolean).join('\n\n').slice(0,4000),
 }:{key:'general',title:'',text:''};
 return <AskDoubtContext.Provider value={askDoubt}><div className={'app'+(mobile?' mobile-menu':'')+(tutorOpen?' tutor-open':'')}>
 {mobile&&<button aria-label="Close syllabus" className="mobile-scrim" onClick={()=>setMobile(false)}/>}
 <aside id="syllabus" className="sidebar" aria-label="Workspace menu" inert={!mobile}>
 <div className="brand-row"><b>Study menu</b><button className="side-toggle icon-btn" onClick={()=>setMobile(false)} aria-label="Close study menu"><X size={19}/></button></div>
 <div className="side-scroll"><div className="side-label">WORKSPACE</div>{nav.map(({id,label,icon:Icon})=><button className={'side-nav '+(page===id&&!run?'active':'')} key={id} title={label} onClick={()=>navigate(id as Page)}><Icon size={18}/><span>{label}</span>{id==='review'&&active>0&&<small>{active}</small>}</button>)}
 <div className="side-divider"/><div className="side-label syllabus-label"><span>GATE CS SYLLABUS</span><span>11</span></div>
 <div className="tree">{subjects.map(s=>{const Icon=icons[s.id as keyof typeof icons];const isOpen=expanded.includes(s.id);const done=Math.round(s.topics.filter(t=>state.completed.includes(t.id)).length*100/s.topics.length);
  return <div key={s.id}><button title={s.label} aria-expanded={isOpen} className={'subject '+(page==='topic'&&current.subject===s.id?'active-subject':'')} onClick={()=>{setExpanded(prev=>prev.includes(s.id)?prev.filter(id=>id!==s.id):[...new Set([...prev,s.id])]);}}><Icon size={16}/><span>{s.label}</span>{s.weight&&<small className="weight">{s.weight}</small>}{done>0&&<Ring size={13} value={done}/>}<ChevronDown className={isOpen?'chevron open':'chevron'} size={13}/></button>
  {isOpen&&<div className="sub-tree">{s.topics.map(t=>{const resources=state.resources.filter(r=>r.topic===t.id&&r.source==='Local Folder');const results=metrics(state,[t.id]);const vids=resources.filter(r=>r.kind==='video').length;const status=results.accuracy!==null&&results.accuracy>=80?'Mastered':results.count?'Practicing':'Not Started';
   return <div key={t.id} onDragOver={e=>e.preventDefault()} onDrop={e=>{e.preventDefault();setTopicMapping(e.dataTransfer.getData('text/forge-resource'),t.id);}}><div className={'tree-topic '+(page==='topic'&&topic===t.id?'selected':'')}><button onClick={()=>open(t.id)}><b>{t.label}</b><small>{status}{vids?' · '+vids+' vids':''}</small></button><button aria-label={'Toggle subtopics for '+t.label} aria-expanded={children.includes(t.id)} onClick={()=>setChildren(old=>old.includes(t.id)?old.filter(id=>id!==t.id):[...old,t.id])}><ChevronRight size={13}/></button></div>{children.includes(t.id)&&<ul>{t.sub.map(item=><li key={item}><button onClick={()=>open(t.id)}>{item}</button></li>)}</ul>}</div>;})}</div>}</div>;})}</div></div>
 <div className="side-bottom"><button className="side-nav" onClick={()=>{setMobile(false);setView('import');}}><FolderInput size={17}/><span>Import study folder</span></button><div className="side-bottom-copy"><span>Syllabus progress</span><b>{completed}%</b></div><div className="progressbar"><i style={{width:completed+'%'}}/></div><small>{state.completed.length} of {topics.length} topics complete</small></div></aside>
 <div className="main-shell"><header className="topbar"><div className="reader-brand-group"><button className="icon-btn mobile-toggle" onClick={()=>setMobile(!mobile)} aria-label="Study menu" aria-controls="syllabus" aria-expanded={mobile}><Menu size={20}/></button>
 <button className="reader-brand" onClick={()=>navigate('dashboard')}>GATE Forge CS</button></div><div className="search-wrap"><div className="search-box"><Search size={18}/><input ref={searchRef} value={query} placeholder="Quick search" aria-label="Quick search" onFocus={()=>setSearch(true)} onChange={e=>{setQuery(e.target.value);setSearch(true);}} onKeyDown={e=>{if(e.key==='Enter'&&searchResults[0]){const first=searchResults[0];open(first.topic);if(first.question)setTab(first.question.format==='PYQ'?'PYQ Archive':'DPP');setSearch(false);setQuery('');}}} onBlur={()=>setSearch(false)}/><kbd>Ctrl K</kbd></div>
 {search&&query.trim()&&<div className="search-results panel">{searchResults.length?searchResults.map(r=><button key={r.key} onMouseDown={e=>e.preventDefault()} onClick={()=>{open(r.topic);if(r.question)setTab(r.question.format==='PYQ'?'PYQ Archive':'DPP');setSearch(false);setQuery('');}}><span><b>{r.title}</b><small>{r.sub}</small></span><ArrowRight size={15}/></button>):<div className="empty">No matching topics or questions.</div>}</div>}</div>
 <div className="top-actions"><button className="icon-btn theme-toggle" onClick={()=>setDark(!dark)} aria-label={dark?'Switch to light mode':'Switch to dark mode'}>{dark?<Sun size={19}/>:<Moon size={19}/>}</button></div></header>
 <main>{run?<Suspense fallback={<div className="content">Loading drill…</div>}><Exam key={run.id} run={run} onExit={()=>{setRun(null);window.scrollTo(0,0);}} onSubmit={results=>setState(s=>recordRun(s,run,results,Date.now()))}/></Suspense>:page==='topic'?<Suspense fallback={<div className="content">Loading topic…</div>}><TopicPage key={topic+topicVideo} initialVideo={topicVideo} topic={current} study={study} knowledge={knowledge?.subject===subject?knowledge:undefined} knowledgeError={failedSubject===subject?'Could not load this subject’s knowledge base.':''} onNext={open} tab={tab} setTab={setTab} state={state} update={setState} start={start} onImport={()=>setView('import')}/></Suspense>:page==='tests'?<Suspense fallback={<div className="content">Loading tests…</div>}><TestCenter state={state} start={start} previous={testHistory} setPrevious={setTestHistory}/></Suspense>:page==='resources'?<Suspense fallback={<div className='content'>Loading resource links…</div>}><ResourceLinks study={study} resources={state.resources} onTopic={open}/></Suspense>:page==='library'?<Suspense fallback={<div className='content'>Loading study library…</div>}><WorkspaceLibrary state={state} onTopic={(id,video)=>open(id,false,video)} start={start} notice={workspaceNotice}/></Suspense>:page==='review'?<section className="content mistakes-page"><div className="page-intro"><h1>Mistake Notebook</h1></div><Suspense fallback={<p>Loading review…</p>}><Mistakes state={state} start={start} update={setState}/></Suspense></section>:page==='dashboard'?<CourseHome state={state} resume={resume} open={open} workbook={()=>start('Forge Workbook · Timed Practice',workbookQuestions.slice(0,12),25)} quick={quick} review={()=>navigate('review')} tests={()=>navigate('tests')} library={()=>navigate('library')} resources={()=>navigate('resources')}/>:<Dashboard key={page} state={state} analyticsOnly={page==='analytics'} open={open} quick={quick} importFolder={()=>setView('import')} showMistakes={()=>navigate('review')} showLibrary={()=>navigate('library')}/>}</main>
 </div>
 <input hidden ref={directory} type="file" multiple onChange={e=>{void importFiles(Array.from(e.target.files??[]));e.target.value='';}}/>
 <dialog ref={modal} className="sheet-dialog" onCancel={e=>{e.preventDefault();setView(null);}} onClick={e=>{if(e.target===modal.current)setView(null);}}>
 {view&&<div className="sheet"><div className="row-between"><div className="tile lilac">{view==='import'?<FolderOpen size={22}/>:<LibraryBig size={22}/>}</div><button className="icon-btn" onClick={()=>setView(null)} aria-label="Close importer"><X size={22}/></button></div>
 {view==='import'?<><h2>Import your study folder</h2><p>Import questions, notes, and lectures from your study folder. PDFs are used for question extraction.</p><button className="btn primary" disabled={scanning} onClick={()=>void pickFolder()}><FolderOpen size={17}/> Select My Local Folder</button><button className="btn outline" onClick={()=>{setState(initialState);setProgress('Demo library loaded · 3 topics, 12 practice questions, 3 PYQ adaptations');}}><Zap size={16}/> Load Demo Folder</button><div className="import-drop" onDragOver={e=>e.preventDefault()} onDrop={e=>{e.preventDefault();void importFiles(Array.from(e.dataTransfer.files));}}><FileInputIcon/><b>Drop individual study files</b><span>PDF, MP4, MKV, WebM, MD, TXT, HTML, JSON, CSV</span></div>{progress&&<p aria-live="polite" className="pill violet import-progress">{progress}</p>}<button className="btn outline" onClick={()=>setView('queue')}>Unmapped Files Queue <span className="pill">{unassigned.length}</span></button></>:
 <><h2>Unmapped files queue</h2><p>Assign a topic using the menu or drag a file onto its topic in the mapping list.</p><button className="btn ghost" onClick={()=>setView('import')}>Back to import</button>
 {unassigned.length===0?<div className="empty panel">All imported files are mapped.</div>:unassigned.map(r=><div className="panel unmapped" key={r.id} draggable onDragStart={e=>e.dataTransfer.setData('text/forge-resource',r.id)}><b>{r.title}</b><small className="origin">{r.origin}</small><div className="actions"><select aria-label={'Map '+r.title} value={mapping[r.id]??''} onChange={e=>setMapping(old=>({...old,[r.id]:e.target.value}))}><option value="">Choose topic</option>{subjects.map(s=><optgroup label={s.label} key={s.id}>{s.topics.map(t=><option value={t.id} key={t.id}>{t.label}</option>)}</optgroup>)}</select><button className="btn primary" disabled={!mapping[r.id]} onClick={()=>setTopicMapping(r.id,mapping[r.id])}>Assign</button></div></div>)}
 {!!unassigned.length&&<details><summary>Topic drop targets</summary><div className="drop-targets">{subjects.map(s=><div key={s.id}><b>{s.label}</b>{s.topics.map(t=><div key={t.id} onDragOver={e=>e.preventDefault()} onDrop={e=>{e.preventDefault();setTopicMapping(e.dataTransfer.getData('text/forge-resource'),t.id);}}>{t.label}</div>)}</div>)}</div></details>}</>}
 </div>}
 </dialog>
 {!tutorOpen&&<button className="tutor-rail btn outline" onClick={()=>setTutorOpen(true)} aria-label="Open local AI tutor" aria-controls="local-tutor"><PanelRightOpen size={18}/> <span>AI tutor</span></button>}
 <Suspense fallback={null}><LocalTutor open={tutorOpen} close={()=>setTutorOpen(false)} launch={tutor} current={tutorContext} resources={state.resources} questions={state.questions}/></Suspense>{toast&&<div className="toast" role="status">{toast}<button className="icon-btn" aria-label="Dismiss notification" onClick={()=>setToast('')}><X size={16}/></button></div>}</div></AskDoubtContext.Provider>;
}
function FileInputIcon(){return <FolderInput size={24}/>;}
createRoot(document.getElementById('root')!).render(<StrictMode><App/></StrictMode>);








