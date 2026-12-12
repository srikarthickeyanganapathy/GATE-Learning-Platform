import {useMemo,useState,type ReactNode} from 'react';
import {ArrowRight,CheckCircle2,Timer,TriangleAlert} from 'lucide-react';
import {curriculum} from './curriculum';
import {masteryChapters} from './lesson-details';
import {Code,Formula,StudyCopy} from './rich';
import {isPdfSource} from './data';
import type {LocalLecture,Question,Resource,SubjectKnowledge} from './data';
import type {Topic} from './syllabus';
import {LectureTheater,type LectureChoice} from './lecture-theater';
import {youtubeEmbed} from './youtube';
import {ChapterNotes} from './chapter-notes';

const sections=[['intuition','The core idea'],['formulas','Theory & formulas'],['dry-run','Worked example'],['traps','Exam traps'],['patterns','PYQ patterns'],['recall','Active recall']] as const;
function Section({entry,children}:{entry:typeof sections[number];children:ReactNode}){
 return <section id={'lesson-'+entry[0]} className={'panel study-section mastery-section mastery-'+entry[0]}>
  <h2>{entry[1]}</h2>{children}
 </section>;
}
function Steps({items}:{items:readonly string[]}){
 return <ol className="mastery-steps">{items.map((step,i)=><li key={i}><StudyCopy value={step}/></li>)}</ol>;
}
type Props={
 topic:Topic;knowledge?:SubjectKnowledge;knowledgeError:string;questions:Question[];completed:boolean;lectures:LocalLecture[];refs:Resource[];
 initialVideo?:string;nextLabel?:string;onPractice:()=>void;onFinish:()=>void;onNext:()=>void;
};
export default function StudyLesson({topic,knowledge,knowledgeError,questions,completed,lectures,refs,initialVideo,nextLabel,onPractice,onFinish,onNext}:Props){
 const [rapid,setRapid]=useState(false),[selected,select]=useState(initialVideo??''),[answers,setAnswers]=useState<string[]>([]);
 const chapter=masteryChapters[topic.id];
 const overview=curriculum[topic.id];
 const sourceNotes=knowledge?.lessons.find(item=>item.topic===topic.id)?.sections??[];
 const notes=sourceNotes.filter(note=>!isPdfSource(note.file));
 const recall=chapter?.recall??(overview?.prompt?[{prompt:overview.prompt,answer:overview.answer}]:[]);
 const items=useMemo(()=>{
  const choices:LectureChoice[]=[...lectures,...refs.flatMap(r=>r.kind==='video'&&r.url?[{title:r.title,url:r.url}]:[])];
  return choices.filter((item,i)=>youtubeEmbed(item.url)&&choices.findIndex(other=>youtubeEmbed(other.url)===youtubeEmbed(item.url))===i);
 },[lectures,refs]);
 const lecture=items.find(item=>item.url===selected||youtubeEmbed(item.url)===youtubeEmbed(selected));
 const shared=knowledge?.sharedSections.filter(note=>!isPdfSource(note.file))??[];
 const hasTheory=Boolean(chapter||notes.some(note=>note.layer==='formula'||note.layer==='theory')||shared.some(note=>note.layer==='formula'||note.layer==='theory'));
 const hasTrace=Boolean(chapter||overview?.example||notes.some(note=>note.layer==='trace'));
 const hasTrap=Boolean(chapter||overview?.trap||[...notes,...shared].some(note=>note.layer==='trap'));
 const visible=sections.filter(([id])=>{
  if(rapid&&['intuition','dry-run','recall'].includes(id))return false;
  switch(id){
   case 'formulas': return hasTheory;
   case 'dry-run': return hasTrace;
   case 'traps': return hasTrap;
   case 'patterns': return Boolean(chapter);
   default: return true;
  }
 });
 return <>
  <LectureTheater items={items} selected={lecture?.url??''} onSelect={select} onClose={()=>select('')}/>
  {knowledgeError&&<p role="status" className="muted">{knowledgeError}</p>}
  <div className="chapter-layout">
   <nav className="chapter-index" aria-label="Chapter contents">
    {visible.map(([id,label])=><a href={'#lesson-'+id} key={id}>{label}</a>)}
    <button className="btn ghost" aria-pressed={rapid} onClick={()=>setRapid(!rapid)}>{rapid?'Full lesson':'Rapid revision'}</button>
   </nav>
   <article className="reader-chapter">
    {!rapid&&<Section entry={sections[0]}>{(chapter?.intuition||overview?.concept)&&<p className="study-paragraph reader-lead"><StudyCopy value={chapter?.intuition??overview.concept}/></p>}
     {!chapter&&!overview?.concept&&!notes.some(section=>section.layer==='intuition')&&<p className="study-paragraph">{topic.sub.join(' · ')}</p>}
     {chapter&&<Code value={chapter.map.replaceAll('\\n','\n')}/>}
     <ChapterNotes notes={notes} layers={['intuition']}/>
    </Section>}
    {hasTheory&&<Section entry={sections[1]}>
     {chapter?.theory.map(item=><article className="mastery-rule" key={item.name}><div className="row-between"><h3>{item.name}</h3><span className="pill violet">{item.priority}</span></div>
      {item.rule.startsWith('$$')&&item.rule.endsWith('$$')?<Formula value={item.rule.slice(2,-2)}/>:<p className="study-paragraph"><StudyCopy value={item.rule}/></p>}
      {!rapid&&<><h4>Derive it</h4><Steps items={item.proof}/></>}
     </article>)}
     {chapter&&<div className="mastery-table"><table><caption>Comparison at a glance</caption><thead><tr>{chapter.comparison.columns.map(cell=><th scope="col" key={cell}>{cell}</th>)}</tr></thead><tbody>{chapter.comparison.rows.map((row,i)=><tr key={i}>{row.map((cell,j)=>j===0?<th key={j} scope="row"><StudyCopy value={cell}/></th>:<td key={j}><StudyCopy value={cell}/></td>)}</tr>)}</tbody></table></div>}
     {!rapid&&<ChapterNotes notes={notes} layers={['theory','formula']}/>}
     {rapid&&!chapter&&<ChapterNotes notes={notes} layers={['formula']}/>}
     <ChapterNotes label="Subject reference" notes={shared} layers={['formula']}/>
    </Section>}
    {!rapid&&hasTrace&&<Section entry={sections[2]}>{chapter&&<><p className="study-paragraph"><StudyCopy value={chapter.trace.prompt}/></p><Steps items={chapter.trace.steps}/></>}{!chapter&&overview?.example&&<p className="study-paragraph"><StudyCopy value={overview.example}/></p>}<ChapterNotes notes={notes} layers={['trace']}/></Section>}
    {hasTrap&&<Section entry={sections[3]}>{chapter&&<div className="study-trap"><TriangleAlert size={19}/><div><strong>Conceptual Trap</strong><ul>{chapter.traps.map(trap=><li key={trap}><StudyCopy value={trap}/></li>)}</ul></div></div>}{!chapter&&overview?.trap&&<p className="study-paragraph"><StudyCopy value={overview.trap}/></p>}<ChapterNotes notes={[...notes,...shared]} layers={['trap']}/></Section>}
    {chapter&&<Section entry={sections[4]}>
     
     {chapter?.patterns.map(item=><article className="mastery-rule" key={item.name}><div className="row-between"><h3>{item.name}</h3><span className="pill blue">2-Marker Practice</span></div>
      <p><strong>Recognize it</strong> <StudyCopy value={item.recognize}/></p><Steps items={item.recipe}/>
      {!rapid&&<div className="lesson-example"><h4>Worked example</h4><p><StudyCopy value={item.question}/></p><Steps items={item.solution}/></div>}
     </article>)}
    </Section>}
    {!rapid&&<Section entry={sections[5]}>
     {recall.map((item,i)=><div className="recall-card" key={item.prompt}>
      <h3>{i+1}. <StudyCopy value={item.prompt}/></h3>
      <button className="btn ghost" aria-expanded={answers.includes(item.prompt)} onClick={()=>setAnswers(old=>old.includes(item.prompt)?old.filter(prompt=>prompt!==item.prompt):[...old,item.prompt])}>{answers.includes(item.prompt)?'Hide answer':'Check your answer'}</button>
      {answers.includes(item.prompt)&&<p><StudyCopy value={item.answer}/></p>}
     </div>)}
     <div className="actions mastery-recall-actions"><button className="btn outline" onClick={onFinish}><CheckCircle2 size={16}/> {completed?'Lesson complete':'Mark recall complete'}</button>
      <button className="btn outline" disabled={!questions.length} onClick={onPractice}><Timer size={16}/> Start Topic PYQ &amp; DPP Drill</button>
     </div>
    </Section>}
   {nextLabel&&<div className="reader-step-nav"><button className="btn outline" onClick={onNext}>Next lesson <ArrowRight size={17}/><span className="sr-only"> {nextLabel}</span></button></div>}
   </article>
  </div>
 </>;
}
