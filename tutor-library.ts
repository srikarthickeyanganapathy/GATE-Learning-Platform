import {readFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {subjects} from './src/syllabus';
import {curriculum} from './src/curriculum';
import {masteryChapters} from './src/lesson-details';
import {isPdfSource,type SubjectKnowledge} from './src/data';
import {buildTutorIndex,passages,questionMaterial,tutorExcerpt,type TutorMaterial,type TutorSource} from './src/tutor-material';

export function createTutorLibrary(dataDir:string,workspace:()=>Promise<TutorMaterial[]>){
 let index:ReturnType<typeof load>|undefined;
 async function load(){
  const connected=workspace().catch(()=>[]);
  const corpus:TutorMaterial[]=[];
  for(const subject of subjects){
   const kb=await readFile(resolve(dataDir,subject.id+'.json'),'utf8').then(text=>JSON.parse(text) as SubjectKnowledge).catch(()=>undefined);
   for(const topic of subject.topics){
    const lesson=curriculum[topic.id], chapter=masteryChapters[topic.id];
    const origin='GATE Forge · '+subject.label;
    if(lesson)corpus.push({id:'lesson:'+topic.id,kind:'note',title:topic.label,origin,topic:topic.id,text:[
     lesson.concept,lesson.example,lesson.trap,
    ].filter(Boolean).join('\n')});
    for(const [i,rule] of (chapter?.theory??[]).entries())corpus.push({
     id:'theory:'+topic.id+':'+i,kind:'note',title:rule.name,origin,topic:topic.id,text:[rule.rule,...rule.proof].join('\n'),
    });
    for(const [i,pattern] of (chapter?.patterns??[]).entries())corpus.push({
     id:'pattern:'+topic.id+':'+i,kind:'note',title:pattern.name,origin,topic:topic.id,text:[pattern.recognize,...pattern.recipe,pattern.question,...pattern.solution].join('\n'),
    });
   }
   if(!kb)continue;
   const lessons=[...(kb.lessons??[]),{topic:undefined,sections:kb.sharedSections??[]}];
   for(const lesson of lessons)for(const [i,section] of lesson.sections.entries()){
    if(isPdfSource(section.file))continue;
    const origin=section.file.split(/[/\\]/).at(-1)??section.file;
    corpus.push(...passages({id:subject.id+':'+(lesson.topic??'shared')+':'+i,kind:'note',title:section.title,origin,topic:lesson.topic,text:section.text}));
   }
   for(const q of kb.questions??[]){
    const doc=questionMaterial(q);
    if(doc)corpus.push(doc);
   }
  }
  corpus.push(...await connected);
  const unique=new Map(corpus.map(doc=>[doc.kind+' '+doc.origin+' '+doc.title+' '+doc.text,doc]));
  const documents=[...unique.values()];
  return {search:buildTutorIndex(documents),exact:new Map(documents.filter(doc=>doc.kind==='question').map(doc=>[doc.id,doc]))};
 }
 return async function retrieve(question:string,previous:string,topic:string|undefined,exactId:string|undefined,local:TutorMaterial[]):Promise<TutorSource[]>{
  index??=load().catch(error=>{index=undefined;throw error;});
  const {search,exact:knownQuestions}=await index;
  const extra=buildTutorIndex(local);
  const exact=exactId?(local.find(doc=>doc.kind==='question'&&doc.id===exactId)??knownQuestions.get(exactId)):undefined;
  const found=search(question,previous,topic,16), imported=extra(question,previous,topic,10);
  const candidates=[...imported.slice(0,2),...found.slice(0,4),...imported.slice(2),...found.slice(4)];
  const material:TutorMaterial[]=exact?[exact]:[];
  const selected=new Set<string>();
  if(exact)selected.add(exact.title+' '+exact.origin);
  for(const kind of ['note','question'] as const){
   const matching=candidates.filter(doc=>doc.kind===kind);
   const cap=kind==='note'?3:exact?1:2;
   let count=0;
   for(const doc of matching){
    const key=doc.title+' '+doc.origin;
    if(selected.has(key)||!doc.text.trim())continue;
    material.push(doc);selected.add(key);
    if(++count===cap)break;
   }
  }
  return material.map(({kind,title,origin,topic,text})=>({kind,title,origin,topic,text:tutorExcerpt(text)}));
 };
}
