import type {Answer,Question,StudyState} from './data';
export const tags=['Conceptual Gap','Calculation / Trace Error','Misread Question','Time Pressure'];
export const filled=(answer:Answer|undefined)=>Array.isArray(answer)?answer.length>0:typeof answer==='string'&&/^-?(?:\d+(?:\.\d*)?|\.\d+)$/.test(answer.trim())&&Number.isFinite(Number(answer));
export function grade(q:Question,answer:Answer|undefined){
 if(!filled(answer))return {answered:false,correct:false,points:0};
 const correct=q.type==='NAT'?Number(answer)>=q.answer[0]&&Number(answer)<=q.answer[1]:
  Array.isArray(answer)&&answer.length===q.answer.length&&q.answer.every(i=>answer.includes(String(i)));
 return {answered:true,correct,points:correct?q.marks:q.type==='MCQ'?-q.marks/3:0};
}
export function shuffle<T>(items:T[]){
 const copy=[...items];
 for(let i=copy.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[copy[i],copy[j]]=[copy[j],copy[i]];}
 return copy;
}
export type Run={id:string;title:string;questions:Question[];minutes:number;retest?:boolean;mode?:'quiz'|'exam'};
export type Response={answer?:Answer;review?:boolean;seen?:boolean;seconds?:number;tag?:string;revealed?:boolean};
export function recordRun(state:StudyState,run:Run,results:Record<string,Response>,now:number):StudyState{
 if(state.attempts.some(a=>a.id.startsWith(run.id+':'))) return state;
 const attempts=[...state.attempts], mistakes={...state.mistakes};
 for(const q of run.questions){
  const response=results[q.id]??{};
  const result=grade(q,response.answer);
  if(!response.seen&&!result.answered&&!response.review)continue;
  attempts.push({...result,id:run.id+':'+q.id,question:q.id,topic:q.topic,at:now,seconds:response.seconds??0});
  const old=mistakes[q.id];
  const flagged=response.review||result.answered&&!result.correct;
  if(flagged||run.retest&&old?.active&&result.answered&&!response.revealed){
   const wins=flagged?0:Math.min(2,(old?.wins??0)+1);
   mistakes[q.id]={question:q.id,tag:response.tag??old?.tag??(response.review?'Marked for review':'Untagged'),active:wins<2,
    wins,updated:now,due:now+(wins===1?3:run.retest?1:0)*86400000};
  }
 }
 return {...state,attempts,mistakes};
}
export function metrics(state:StudyState,ids:string[]){
 const matches=state.attempts.filter(a=>ids.includes(a.topic)&&a.answered);
 const correct=matches.filter(a=>a.correct).length;
 return {count:matches.length,accuracy:matches.length?Math.round(correct*100/matches.length):null,
  seconds:matches.length?Math.round(matches.reduce((n,a)=>n+a.seconds,0)/matches.length):null,
  files:state.resources.filter(r=>r.topic&&ids.includes(r.topic)&&r.source==='Local Folder').length};
}
export const dateKey=(millis:number)=>new Date(millis).toLocaleDateString('en-CA');
export function streak(attempts:StudyState['attempts']){
 const days=new Set(attempts.filter(a=>a.answered).map(a=>dateKey(a.at)));
 const day=new Date();
 if(!days.has(dateKey(+day)))day.setDate(day.getDate()-1);
 let count=0;
 while(days.has(dateKey(+day))){count++;day.setDate(day.getDate()-1);}
 return count;
}
export function clock(n:number){const seconds=Math.max(0,Math.floor(n));return Math.floor(seconds/60).toString().padStart(2,'0')+':'+(seconds%60).toString().padStart(2,'0');}


