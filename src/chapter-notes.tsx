import {useState} from 'react';
import type {KnowledgeLessonSection} from './data';
import {InlineText} from './inline-text';

export function ChapterNotes({notes,layers,label}:{notes:KnowledgeLessonSection[];layers:KnowledgeLessonSection['layer'][];label?:string}){
 const [limit,setLimit]=useState(8);
 const relevant=notes.filter(note=>layers.includes(note.layer));
 if(!relevant.length)return null;
 return <div className="chapter-notes">
  {label&&<h3>{label}</h3>}
  {relevant.slice(0,limit).map((note,i)=><article className="chapter-note" key={i}>
   <h4>{note.title}</h4><InlineText text={note.text}/>
  </article>)}
  {relevant.length>limit&&<button className="btn outline" onClick={()=>setLimit(limit+8)}>Show more notes</button>}
 </div>;
}
