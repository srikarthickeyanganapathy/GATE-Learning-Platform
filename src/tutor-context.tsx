import {createContext,useContext} from 'react';
import {MessageCircleQuestion} from 'lucide-react';
import type {Question} from './data';
import type {TutorSource} from './tutor-material';

export type TutorContext={key:string;title:string;text:string;topic?:string;questionId?:string};
export type TutorMessage={role:'user'|'assistant';content:string;sources?:TutorSource[]};
export type TutorChat={id:string;title:string;context:TutorContext;messages:TutorMessage[];updated:number};

export const AskDoubtContext=createContext<(context:TutorContext)=>void>(()=>{});

export function AskQuestionButton({question:q}:{question:Pick<Question,'id'|'title'|'stem'|'topic'|'choices'|'code'|'formula'>}){
 const ask=useContext(AskDoubtContext);
 return <button className="btn ghost" onClick={()=>ask({
  key:'question:'+q.id,title:q.title,topic:q.topic,questionId:q.id,
  text:[q.title,q.stem,q.formula,q.code,q.choices?.map((choice,i)=>String.fromCharCode(65+i)+'. '+choice).join('\n')].filter(Boolean).join('\n\n').slice(0,4000),
 })}><MessageCircleQuestion size={16}/> Ask about this question</button>;
}

