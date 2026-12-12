import {useEffect,useRef} from 'react';
import {PlayCircle,X} from 'lucide-react';
import {youtubeEmbed} from './youtube';

export type LectureChoice={url:string;title:string;concept?:string;takeaway?:string};

export function LectureTheater({items,selected,onSelect,onClose}:{items:LectureChoice[];selected:string;onSelect:(url:string)=>void;onClose:()=>void}){
 const viewport=useRef<HTMLElement>(null);
 const current=items.find(item=>item.url===selected);
 const src=current&&youtubeEmbed(current.url);
 useEffect(()=>{
  if(src){viewport.current?.scrollIntoView({block:'start'});viewport.current?.focus({preventScroll:true});}
 },[src]);
 if(!current||!src)return null;
 return <section ref={viewport} tabIndex={-1} className="panel study-section lecture-theater" aria-label="YouTube player theater">
  <div className="row-between"><h2>{current.title}</h2><button className="icon-btn" onClick={onClose} aria-label="Close theater"><X size={19}/></button></div>
  <div className="theater-grid">
   <div><iframe key={src} className="lesson-embed" title={current.title} src={src} sandbox="allow-scripts allow-same-origin allow-presentation" allow="encrypted-media; picture-in-picture; fullscreen" allowFullScreen referrerPolicy="strict-origin-when-cross-origin"/>
   {current.takeaway&&<p className="small muted">{current.takeaway}</p>}</div>
   <nav className="theater-switcher" aria-label="Switch lecture">
    {items.filter(item=>youtubeEmbed(item.url)).map(item=><button key={item.url} className={'btn '+(item.url===selected?'primary':'ghost')} aria-current={item.url===selected?'true':undefined} onClick={()=>onSelect(item.url)}><PlayCircle size={16}/><span>{item.concept??item.title}{item.concept&&<small>{item.title}</small>}</span></button>)}
   </nav>
  </div>
 </section>;
}
