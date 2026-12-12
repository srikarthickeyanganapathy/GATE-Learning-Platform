type Triple = [string,string,string];
export type Yield = 'High-Yield' | '2-Marker Practice' | 'Conceptual Trap' | 'Syllabus';
export type Concept = {name:string; terms:string[]; rule:string; proof:Triple; priority:Yield};
export type Archetype = {name:string; recognize:string; recipe:Triple; question:string; solution:Triple};
export type Chapter = {
 priority:Yield; intuition:string; map:string; theory:Concept[];
 comparison:{columns:string[]; rows:string[][]};
 trace:{prompt:string; steps:string[]};
 traps:string[];
 patterns:Archetype[];
 recall:{prompt:string; answer:string}[];
};

function triple(fields:string[],offset:number):Triple {
 return [fields[offset],fields[offset+1],fields[offset+2]];
}

export function parseChapters(text:string, priority:Yield):Record<string,Chapter> {
 return Object.fromEntries(text.trim().split(/^@/m).filter(Boolean).map(block=>{
  const [id,...lines]=block.trim().split(/\r?\n/);
  const rows=(key:string)=>lines.filter(line=>line.startsWith(key+'¦')).map(line=>line.split('¦').slice(1));
  const [intuition,map]=rows('I')[0];
  const theory=rows('F').map(row=>({name:row[0],terms:[row[0],...row[1].split(';')],rule:row[2],proof:triple(row,3),priority:(row[6]??priority) as Yield}));
  const [columns,...comparison]=rows('C');
  const [prompt,...steps]=rows('T').flat();
  const traps=rows('X').flat();
  const patterns=rows('P').map(row=>({name:row[0],recognize:row[1],recipe:triple(row,2),question:row[5],solution:triple(row,6)}));
  const recall=rows('R').map(([question,answer])=>({prompt:question,answer}));
  if(!intuition||!map||!theory.length||!comparison.length||comparison.some(row=>row.length!==columns.length)
   ||!prompt||steps.length<3||!traps.length||patterns.length<3||patterns.length>5||recall.length<3||recall.length>5
   ||theory.some(row=>!row.rule||row.proof.some(step=>!step))
   ||patterns.some(row=>!row.recognize||!row.question||[...row.recipe,...row.solution].some(step=>!step))
   ||recall.some(row=>!row.prompt||!row.answer)){
   throw new Error('Incomplete mastery chapter: '+id);
  }
  return [id,{priority,intuition,map,theory,comparison:{columns,rows:comparison},trace:{prompt,steps},traps,patterns,recall} satisfies Chapter];
 }));
}
