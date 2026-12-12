import {coreLessons} from './lessons-core';
import {systemLessons} from './lessons-systems';
import {topics} from './syllabus';
export type Lesson = {concept:string; example:string; trap:string; prompt:string; answer:string};
export const curriculum = Object.fromEntries((coreLessons+'\n'+systemLessons).trim().split('\n').map(row=>{
 const [id,concept,example,trap,prompt,answer]=row.split('¦');
 return [id,{concept,example,trap,prompt,answer}];
})) as Record<string,Lesson>;
export const studyOrder=['vm','ipc','normal','tx','pointers','trees','complexity','divide','dp','traverse','paths','pipeline','cache','ip','transport','closure','tm',...topics.map(t=>t.id)]
 .filter((id,i,list)=>list.indexOf(id)===i);
export const applySkills:Record<string,string[]> = {
 math:['State which theorem or model applies.','Write the smallest equation that answers the question.','Check limiting cases and units.'],
 os:['Write down the state before the first event.','Trace each transition or access in order.','Count only the events or costs asked for.'],
 db:['State the constraint or rule that applies.','Trace the tuples, dependencies, or operations that matter.','Check for NULL, key, and concurrency edge cases.'],
 net:['Identify the layer, units, and assumptions.','Separate fixed delays from costs per packet or byte.','Check which endpoint or window imposes the limit.'],
 toc:['Identify whether the question asks about a machine, a language, or a decision problem.','Construct a witness or state the invariant.','Test empty input and the smallest counterexample.']
};

