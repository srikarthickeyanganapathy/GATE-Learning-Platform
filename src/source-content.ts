import {topicMap,topics} from './syllabus';

export type NoteLayer='theory'|'formula'|'trace'|'trap'|'reference';
export type ContentChunk={title:string;text:string;topics:string[];page?:number;layer?:NoteLayer};
export const normalizeEvidence=(text:string)=>' '+text.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g,' ').trim()+' ';
export const containsTerm=(normalized:string,term:string)=>term.trim().length>1&&normalized.includes(normalizeEvidence(term));

export function contentTopics(title:string,text:string,subject?:string){
 const heading=normalizeEvidence(title), body=normalizeEvidence(text);
 return topics.filter(topic=>(!subject||topic.subject===subject)&&[topic.label,...topic.aliases,...topic.sub].some(term=>
  containsTerm(heading,term)||(term.length>=5&&containsTerm(body,term))
 )).map(topic=>topic.id);
}

export function splitStudyText(text:string,subject?:string,topic?:string):ContentChunk[]{
 if(text.includes('\f'))return text.split('\f').flatMap((page,i)=>splitStudyText(page,subject,topic).map(chunk=>({
  ...chunk,title:chunk.title==='Introduction'?'Page '+(i+1):chunk.title,page:i+1,
 })));
 const chunks:ContentChunk[]=[];
 let title='Introduction', lines:string[]=[], fence=false;
 const parents:string[]=[];
 const flush=()=>{
  const body=lines.join('\n').trim();
  const context=parents.join(' · ');
  const layer:NoteLayer=/concept notes/i.test(context)?'theory':/formula sheet|important derivations/i.test(context)?'formula':
   /solved example/i.test(context)?'trace':/common traps|shortcuts and tricks/i.test(context)?'trap':'reference';
  if(body)chunks.push({title,text:body,layer,topics:topic&&topicMap[topic]?[topic]:contentTopics(context,body,subject)});
  lines=[];
 };
 for(const line of text.split(/\r?\n/)){
  if(/^\s*\x60{3}/.test(line))fence=!fence;
  const heading=!fence&&line.match(/^\s*(#{1,6})\s+(.+)$/);
  if(heading){flush();title=heading[2].trim();parents.length=heading[1].length-1;parents.push(title);}
  else lines.push(line);
 }
 flush();
 return chunks;
}
