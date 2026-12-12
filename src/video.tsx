import {useEffect,useRef,useState} from 'react';
import {BookmarkPlus,Play} from 'lucide-react';
import {getFile,youtubeId} from './library';
import {clock} from './engine';
import type {Bookmark,Resource} from './data';
type Player={getCurrentTime:()=>number;seekTo:(n:number,allow:boolean)=>void;setPlaybackRate:(n:number)=>void;destroy:()=>void};
type YouTube={Player:new(element:HTMLElement,options:object)=>Player};
const browser=window as Window & {YT?:YouTube;onYouTubeIframeAPIReady?:()=>void};
let apiPromise:Promise<YouTube>|undefined;
function api(){
 if(browser.YT?.Player)return Promise.resolve(browser.YT);
 apiPromise??=new Promise<YouTube>((resolve,reject)=>{
  const script=document.createElement('script');script.src='https://www.youtube.com/iframe_api';
  const timeout=window.setTimeout(()=>{script.remove();reject(new Error('YouTube timed out'));},12000);
  browser.onYouTubeIframeAPIReady=()=>{clearTimeout(timeout);if(browser.YT)resolve(browser.YT);};
  script.onerror=()=>{clearTimeout(timeout);script.remove();reject(new Error('YouTube unavailable'));};document.head.append(script);
 }).catch(error=>{apiPromise=undefined;throw error;});
 return apiPromise;
}
export default function Video({resource,bookmarks,add}:{resource?:Resource;bookmarks:Bookmark[];add:(seconds:number,text:string)=>void}){
 const host=useRef<HTMLDivElement>(null),local=useRef<HTMLVideoElement>(null),yt=useRef<Player|null>(null);
 const [url,setUrl]=useState(''),[playing,setPlaying]=useState(false),[error,setError]=useState(''),[ready,setReady]=useState(false),[label,setLabel]=useState('');
 const id=youtubeId(resource?.url??'');
 const direct=resource?.source==='Local Folder';
 useEffect(()=>{
  if(!resource||!direct||!playing)return;
  if(resource.workspace&&resource.url){setUrl(resource.url);return;}
  let live=true,object='';
  getFile(resource.id).then(file=>{if(live&&file){object=URL.createObjectURL(file);setUrl(object);}else if(live)setError('Select the local folder again to access this video.');}).catch(()=>{if(live)setError('The local video could not be opened.');});
  return()=>{live=false;if(object)URL.revokeObjectURL(object);};
 },[resource,direct,playing]);
 useEffect(()=>{
  if(!id||!playing||!host.current)return;
  const element=document.createElement('div');host.current.append(element);
  let live=true;
  api().then(service=>{if(!live)return;yt.current=new service.Player(element,{videoId:id,playerVars:{autoplay:1,origin:location.origin},events:{onReady:()=>{if(live)setReady(true);},onError:()=>{if(live)setError('Playback is unavailable for this video.');}}});}).catch(()=>{if(live)setError('YouTube could not load.');});
  return()=>{live=false;yt.current?.destroy();yt.current=null;element.remove();};
 },[id,playing]);
 function speed(value:string){if(local.current)local.current.playbackRate=Number(value);if(ready)yt.current?.setPlaybackRate(Number(value));}
 function seek(seconds:number){if(local.current)local.current.currentTime=seconds;if(ready)yt.current?.seekTo(seconds,true);}
 return <div className="video-area"><div className="video-screen">
 {playing&&direct&&url?<video ref={local} src={url} controls autoPlay onError={()=>setError('This browser cannot decode the video.')}/>:
 playing&&id?<div className="youtube-host" ref={host}/>:
 <div className="video-placeholder"><button className="play-circle" disabled={!resource||!direct&&!id} aria-label="Play lecture" onClick={()=>setPlaying(true)}><Play size={24} fill="currentColor"/></button><b>{resource?'Topic lecture':'Add a topic lecture'}</b><span>{resource?.title??'Import a local video or add a YouTube link.'}</span></div>}
 </div>{error&&<p className="warning" role="status">{error}</p>}
 {(id||direct)&&playing&&<div className="bookmark-form"><select aria-label="Playback speed" defaultValue="1" onChange={e=>speed(e.target.value)}>{[1,1.25,1.5,1.75,2].map(s=><option key={s} value={s}>{s}× speed</option>)}</select><input aria-label="Bookmark label" placeholder="Bookmark label" value={label} onChange={e=>setLabel(e.target.value)}/><button className="btn outline" disabled={!ready&&!url||!label.trim()} onClick={()=>{const seconds=local.current?.currentTime??yt.current?.getCurrentTime()??0;add(seconds,label.trim());setLabel('');}}><BookmarkPlus size={16}/> Save</button></div>}
 {bookmarks.map(b=><button className="text-button bookmark" key={b.id} disabled={!playing} onClick={()=>seek(b.seconds)}>{clock(b.seconds)} · {b.text}</button>)}</div>;
}

