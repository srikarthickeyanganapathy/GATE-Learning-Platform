import {useEffect,useMemo,useState} from 'react';
import {BookOpen,PlayCircle,Search} from 'lucide-react';
import {StudyCopy} from './rich';
import {subjects,subjectMap,topicMap} from './syllabus';
import {videoNotes} from './lecture-study-notes';
import {nptelNotes} from './nptel-lecture-notes';
import {LectureTheater,type LectureChoice} from './lecture-theater';
import {youtubeEmbed} from './youtube';

type Marker={seconds:number;title:string;topics:string[]};
type Video={id:string;title:string;topics:string[];metadataChecked:boolean;available:boolean;creator?:string;seconds?:number;published?:string;chapters?:Marker[];captionStatus?:string;transcriptSource?:string};
type Source={id:string;title:string;kind:'video'|'playlist'|'channel';url:string;available:boolean;subject:string;topics:string[];members:string[];creator?:string;declaredVideos?:number};
type Guide={sources:Source[];videos:Record<string,Video>};

function formatTime(seconds:number){
 const time=[Math.floor(seconds/3600),Math.floor(seconds/60)%60,seconds%60];
 return (time[0]?time:time.slice(1)).map((part,i)=>i?String(part).padStart(2,'0'):String(part)).join(':');
}
const playVideo=(video:Video,start=0):LectureChoice=>({
 title:video.title,url:'https://www.youtube.com/watch?v='+video.id+(start?'&t='+start:''),
});

function VideoReading({video,play,openTopic}:{video:Video;play:(item:LectureChoice)=>void;openTopic:(id:string)=>void}){
 const notes=videoNotes[video.id];
 const verified=video.transcriptSource&&nptelNotes[video.id];
 return <div className="pdf-lecture-reading">
  <p className="small muted">{[video.creator,video.seconds?formatTime(video.seconds):'',video.published].filter(Boolean).join(' · ')}</p>
  
  {verified&&<section aria-label="Transcript-based notes">
   <h4>Detailed notes from the NPTEL transcript</h4>
   <p className="small muted">Matched to the exact YouTube video. Timestamps point to the relevant part of the lecture.</p>
   {verified.segments.map(part=><article className="lecture-segment" key={part.at}>
    <h4>{part.title}</h4>
    {part.notes.map(note=><p key={note}><StudyCopy value={note}/></p>)}
    <button className="btn ghost" onClick={()=>play(playVideo(video,part.at))} aria-label={'Watch '+part.title+' at '+formatTime(part.at)}><PlayCircle size={15}/> {formatTime(part.at)}</button>
   </article>)}
   <div className="lesson-example"><h4>{verified.check.question}</h4><p>{verified.check.answer}</p></div>
  </section>}
  {!verified&&video.transcriptSource&&<p className="small muted">An exact NPTEL transcript is available. Detailed notes for this lesson have yet to be written.</p>}
  {notes&&<section><h4>Forge topic notes</h4><ul>{notes.map(note=><li key={note}><StudyCopy value={note}/></li>)}</ul></section>}
  {!!video.chapters?.length&&<section className="lecture-segment"><h4>YouTube chapters</h4><ol className="guide-timestamps">
   {video.chapters.map(marker=><li key={marker.seconds}><button className="btn outline" onClick={()=>play(playVideo(video,marker.seconds))}>{formatTime(marker.seconds)}</button><span>{marker.title}</span></li>)}
  </ol></section>}
  {!!video.topics.length&&<div className="actions">{video.topics.filter(id=>topicMap[id]).map(id=><button className="btn outline" key={id} onClick={()=>openTopic(id)}><BookOpen size={15}/> {topicMap[id].label}</button>)}</div>}
  {!verified&&!notes&&!video.chapters?.length&&<p className="muted">Written lecture notes are unavailable for this video.</p>}
 </div>;
}

type Entry={id:string;title:string;subjects:string[];keywords:string;video?:Video;source?:Source};
export default function PdfLectureGuide({openTopic}:{openTopic:(id:string)=>void}){
 const [data,setData]=useState<Guide>(),[error,setError]=useState(false);
 const [query,setQuery]=useState(''),[subject,setSubject]=useState(''),[mode,setMode]=useState<'videos'|'playlists'>('videos');
 const [selection,setSelection]=useState(''),[playing,play]=useState<LectureChoice>(),[limit,setLimit]=useState(18);
 useEffect(()=>{
  const request=new AbortController();
  fetch(import.meta.env.BASE_URL+'data/lecture-guide.json',{signal:request.signal}).then(response=>{
   if(!response.ok)throw new Error('Lecture guide unavailable');
   return response.json() as Promise<Guide>;
  }).then(result=>{if(!request.signal.aborted)setData(result);}).catch(()=>{if(!request.signal.aborted)setError(true);});
  return()=>request.abort();
 },[]);
 const {videos,playlists}=useMemo(()=>{
  if(!data)return {videos:[],playlists:[]};
  const memberships=new Map<string,Set<string>>();
  for(const source of data.sources){
   if(!source.subject)continue;
   for(const id of [source.id,...source.members]){
    const ids=memberships.get(id)??new Set<string>();
    ids.add(source.subject);memberships.set(id,ids);
   }
  }
  const videos:Entry[]=Object.values(data.videos).filter(video=>video.available).map(video=>{
   const ids=[...new Set([...video.topics.map(id=>topicMap[id]?.subject).filter(Boolean),...memberships.get(video.id)??[]])];
   return {id:video.id,title:video.title,subjects:ids,video,keywords:[video.title,...video.topics.map(id=>topicMap[id]?.label),...video.chapters?.map(marker=>marker.title)??[]].join(' ').toLowerCase()};
  });
  videos.sort((a,b)=>Number(Boolean(b.video?.transcriptSource&&nptelNotes[b.id]))-Number(Boolean(a.video?.transcriptSource&&nptelNotes[a.id])));
  const playlists:Entry[]=data.sources.filter(source=>source.kind==='playlist'&&source.available&&youtubeEmbed(source.url)).map(source=>({
   id:source.id,title:source.title,subjects:[source.subject],keywords:source.title.toLowerCase(),source,
  }));
  return {videos,playlists};
 },[data]);

 const words=query.toLowerCase().trim().split(/\s+/).filter(Boolean);
 const results=(mode==='videos'?videos:playlists).filter(item=>(!subject||item.subjects.includes(subject))&&words.every(word=>item.keywords.includes(word)));
 const active=results.find(item=>item.id===selection)??results[0];
 const activePlayer=playing&&(active?.video?playing.url.includes('v='+active.id):playing.url===active?.source?.url)?playing:undefined;
 function select(id:string){
  setSelection(id);play(undefined);
  if(window.matchMedia('(max-width: 760px)').matches)document.getElementById('lecture-reading-title')?.scrollIntoView({block:'start'});
 }
 if(!data)return <p role="status">{error?'The lecture guide could not load.':'Loading lectures…'}</p>;
 return <section aria-label="Lecture study guide">
  <div className="lecture-controls">
   <label className="search-box"><Search size={16}/><input type="search" aria-label="Search lecture guide" placeholder="Find a lecture or concept" value={query} onChange={event=>{setQuery(event.target.value);setLimit(18);play(undefined);}}/></label>
   <select aria-label="Filter lectures by subject" value={subject} onChange={event=>{setSubject(event.target.value);setLimit(18);play(undefined);}}><option value="">All subjects</option>{subjects.map(item=><option key={item.id} value={item.id}>{item.label}</option>)}</select>
   <div className="actions" role="group" aria-label="Lecture type">
    <button className="btn outline" aria-pressed={mode==='videos'} onClick={()=>{setMode('videos');setLimit(18);play(undefined);}}>Videos</button>
    <button className="btn outline" aria-pressed={mode==='playlists'} onClick={()=>{setMode('playlists');setLimit(18);play(undefined);}}>Playlists</button>
   </div>
  </div>
  {!active?<p className="muted" role="status">No lectures match this search.</p>:<div className="lecture-desk">
   <nav className="lecture-list" aria-label={mode==='videos'?'Videos':'Playlists'}>
    {results.slice(0,limit).map(item=><button key={item.id} aria-current={active.id===item.id?'true':undefined} onClick={()=>select(item.id)}>
     <span>{item.title}</span>
     <small>{item.video?.transcriptSource&&nptelNotes[item.id]?'Transcript notes':item.subjects.map(id=>subjectMap[id]?.label).filter(Boolean).slice(0,1).join('')}</small>
    </button>)}
    {results.length>limit&&<button className="btn ghost" onClick={()=>setLimit(limit+18)}>Show more {mode}</button>}
   </nav>
   <article className="lecture-reading-pane">
    <h2 id="lecture-reading-title">{active.title}</h2>
    {!activePlayer&&<button className="btn primary" onClick={()=>play(active.video?playVideo(active.video):{url:active.source!.url,title:active.title})}><PlayCircle size={16}/> {active.video?'Play lecture':'Play playlist'}</button>}
    {activePlayer&&<LectureTheater items={[activePlayer]} selected={activePlayer.url} onSelect={()=>{}} onClose={()=>play(undefined)}/>}
    {active.video&&<VideoReading key={active.id} video={active.video} play={play} openTopic={openTopic}/>}
    {active.source&&<div className="lecture-segment"><h3>Videos in this playlist</h3>
     {active.source.members.filter(id=>data.videos[id]?.available).map(id=><button key={id} className="text-button playlist-video" onClick={()=>{setMode('videos');setQuery('');setSubject('');select(id);}}>{data.videos[id].title}</button>)}
    </div>}
   </article>
  </div>}
 </section>;
}
