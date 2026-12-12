import {useState} from 'react';
import type {KnowledgeQuestion} from './data';
import {InlineText} from './inline-text';
import {Code} from './rich';
import {AskQuestionButton} from './tutor-context';
import {QuestionFigures} from './question-content';

export function hasSourceKey(question:KnowledgeQuestion){
 const key=question.sourceKey.trim();
 return Boolean(key&&!/^(?:N\/A|NA)$/i.test(key));
}

export function ReviewQuestion({question:q}:{question:KnowledgeQuestion}){
 const [answerOpen,setAnswerOpen]=useState(false);
 return <article className="question-card">
  <div className="question-card-label">{q.type? q.type+' · ':''}{q.method==='ocr'?'OCR review':'Source review'}</div>
  <h3>{q.title}</h3>
  {q.stem?<div className="question-prompt"><InlineText text={q.stem}/></div>:<p className="muted">Only the question heading was recovered.</p>}
  {q.code&&<Code value={q.code} language={q.language}/>}
  <QuestionFigures question={q}/>
  {!!q.choices?.length&&<ol className="question-options" type="A">{q.choices.map((choice,i)=><li key={i}><InlineText text={choice}/></li>)}</ol>}
  <AskQuestionButton question={q}/>
  {(hasSourceKey(q)||q.steps.length>0)&&<button className="btn outline" aria-expanded={answerOpen} onClick={()=>setAnswerOpen(!answerOpen)}>{answerOpen?'Hide source answer':'Show source answer'}</button>}
  {answerOpen&&<div className="question-answer">
   {hasSourceKey(q)&&<InlineText text={q.sourceKey}/>}
   {q.steps.length?q.steps.map((step,i)=><InlineText text={step} key={i}/>):<p className="muted">Answer key only.</p>}
  </div>}
  {q.method==='ocr'&&<p className="small muted">The recovered text may contain transcription errors.</p>}
 </article>;
}
