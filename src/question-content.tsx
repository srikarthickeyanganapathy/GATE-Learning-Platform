import {useState} from 'react';
import type {Question} from './data';
import {Code,Formula,StudyCopy} from './rich';
import {AskQuestionButton} from './tutor-context';
import {InlineText} from './inline-text';

export function QuestionFigures({question}:{question:Pick<Question,'figures'>}){
 return question.figures?.map(figure=><img className="question-figure" key={figure.file}
  src={import.meta.env.BASE_URL+'question-figures/'+figure.file} alt={figure.alt} loading="lazy"/>);
}

export function QuestionReview({question:q,start}:{question:Question;start:()=>void}){
 const [answerOpen,setAnswerOpen]=useState(false);
 const answer=q.type==='NAT'?(q.answer[0]===q.answer[1]?String(q.answer[0]):q.answer.join(' to ')):q.answer.map(i=>String.fromCharCode(65+i)+'. '+q.choices?.[i]).join(' / ');
 return <article className="question-card">
  <div className="question-card-label">{q.type} · {q.marks} {q.marks===1?'mark':'marks'}</div>
  <h3>{q.title}</h3>
  <div className="question-prompt"><InlineText text={q.stem}/></div>
  {q.formula&&<Formula value={q.formula}/>}
  {q.code&&<Code value={q.code} language={q.language}/>}
  <QuestionFigures question={q}/>
  {q.type!=='NAT'&&<ol className="question-options" type="A">{q.choices?.map((choice,i)=><li key={i}><StudyCopy value={choice}/></li>)}</ol>}
  <div className="actions">
   <button className="btn outline" onClick={start}>Solve in quiz</button>
   <AskQuestionButton question={q}/>
   <button className="btn ghost" aria-expanded={answerOpen} onClick={()=>setAnswerOpen(!answerOpen)}>{answerOpen?'Hide solution':'Show answer & solution'}</button>
  </div>
  {answerOpen&&<div className="question-answer" aria-label="Answer and solution">
   <p><strong><StudyCopy value={answer}/></strong></p>
   {q.steps.length>0?<ol className="mastery-steps">{q.steps.map((step,i)=><li key={i}><InlineText text={step}/></li>)}</ol>:<p className="muted">Answer key only.</p>}
  </div>}
 </article>;
}
