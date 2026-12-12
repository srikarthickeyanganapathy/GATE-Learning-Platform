export type Source = 'Local Folder' | 'Network Search';
export type QuestionType = 'MCQ' | 'MSQ' | 'NAT';
export type Answer = string[] | string;
export const isPdfSource=(name:string)=>/\.pdf$/i.test(name);
export type QuestionFigure = {file:string;alt:string};
export type Question = {
 id:string; topic:string; type:QuestionType; marks:1|2; difficulty:'Easy'|'Medium'|'Hard'; title:string; stem:string;
 choices?:string[]; answer:number[]; steps:string[]; shortcut?:string; distractors?:string[]; code?:string; language?:string; formula?:string;
 source:Source; origin:string; format:'DPP'|'PYQ'; year?:number; fileId?:string; figures?:QuestionFigure[];
};
type KnowledgeProvenance = {method?:'ocr';page?:number};
export type KnowledgeLessonSection = KnowledgeProvenance & {title:string;text:string;file:string;layer:'intuition'|'theory'|'formula'|'trace'|'trap'};
export type KnowledgeLesson = {topic:string;title:string;sections:KnowledgeLessonSection[]};
export type KnowledgeQuestion = KnowledgeProvenance & Omit<Question,'type'|'marks'> & {
 type:QuestionType|null;marks:1|2|null;sourceKey:string;reviewReason?:string;
};
export type SubjectKnowledge = {schemaVersion:1;subject:string;lessons:KnowledgeLesson[];sharedSections:KnowledgeLessonSection[];questions:KnowledgeQuestion[]};
type Coverage = {sections:number;pastQuestions:number};
export type KnowledgeCatalog = {subjects:Record<string,Coverage>;topics:Record<string,Coverage & {headings:string[]}>};
export function gradedKnowledge(data:SubjectKnowledge):Question[]{
 return data.questions.flatMap(question=>question.method==='ocr'||question.reviewReason||!question.type||!question.marks||!question.topic||!question.answer.length
  ?[]:[{...question,type:question.type,marks:question.marks}]);
}
const knowledgeRequests=new Map<string,Promise<SubjectKnowledge>>();
export function fetchSubjectKnowledge(subject:string):Promise<SubjectKnowledge>{
 const previous=knowledgeRequests.get(subject);
 if(previous)return previous;
 const request=fetch(import.meta.env.BASE_URL+'data/'+encodeURIComponent(subject)+'.json').then(async response=>{
  if(!response.ok||!response.headers.get('Content-Type')?.includes('application/json'))throw new Error('The subject knowledge base is unavailable.');
  const data=await response.json() as SubjectKnowledge;
  if(data.schemaVersion!==1||data.subject!==subject||!Array.isArray(data.lessons)||!Array.isArray(data.questions)||!Array.isArray(data.sharedSections)){
   throw new Error('The subject knowledge base has an unsupported format.');
  }
  return data;
 }).catch(error=>{knowledgeRequests.delete(subject);throw error;});
 knowledgeRequests.set(subject,request);
 return request;
}
export type Resource = {id:string; topic?:string; subject?:string; title:string; kind:'note'|'video'|'paper'; source:Source; origin:string; text?:string; url?:string; notice?:string; size?:number; folder?:string; workspace?:boolean};
export type MappedStudyLink = {title:string;subject?:string;topic?:string;url:string;from:string;page:number;sourceUrl:string};
export type LocalLecture = MappedStudyLink & {id:string;video?:string;playlist?:string;concept?:string;takeaway?:string};
export type SourceEvidence = {concept:string;sections:number;files:number;examples:{file:string;heading:string;page?:number;method:'text'|'OCR'|'workbook';match?:string}[]};
export type SourceUnit = {source:string;title:string;topics:string[];items:{number:number;title:string}[]};
export type TopicPattern = {questions:number;years:number[];themes:string[]};
export type StudySources = {lectures:LocalLecture[];practice:MappedStudyLink[];units:SourceUnit[];supplementary:string[];patterns:Record<string,TopicPattern>;synthesis?:Record<string,SourceEvidence[]>;stats:{pdfs:number;pages:number;textPages:number;ocrPages:number;uniqueLectures:number}};
export type Attempt = {id:string; question:string; topic:string; at:number; seconds:number; correct:boolean; points:number; answered:boolean};
export type Mistake = {question:string; tag:string; due:number; wins:number; active:boolean; updated:number};
export type Bookmark = {id:string; video:string; seconds:number; text:string};
export type StudyState = {resources:Resource[]; questions:Question[]; attempts:Attempt[]; mistakes:Record<string,Mistake>; bookmarks:Bookmark[]; completed:string[]};
export const emptyState:StudyState={resources:[],questions:[],attempts:[],mistakes:{},bookmarks:[],completed:[]};
const localFiles:Record<string,string>={vm:'virtual_memory_drill.md',tx:'transaction_schedules_drill.md',pointers:'c_pointers_drill.md'};
const q=(topic:string,id:string,title:string,type:QuestionType,marks:1|2,difficulty:Question['difficulty'],stem:string,answer:number[],steps:string[],extra:Partial<Question>={}):Question=>({
 topic,id,title,type,marks,difficulty,stem,answer,steps,source:'Local Folder',origin:localFiles[topic],format:'DPP',...extra
});
export const sampleQuestions=[
 q('vm','vm1','Effective memory access time','NAT',2,'Medium','The TLB lookup costs 10 ns and each main-memory access costs 100 ns. With a single-level page table, a 90% TLB hit rate and no page faults, what is the effective access time in ns?', [120,120],['A hit takes 10 + 100 = 110 ns.','A miss takes 10 + 100 + 100 = 210 ns.','The weighted average is 0.9 × 110 + 0.1 × 210 = 120 ns.'],{shortcut:'Start with hit cost, then add miss probability times the extra memory read.'}),
 q('vm','vm2','Belady’s anomaly','MSQ',2,'Medium','Which statements about demand paging are true?', [0,2],['FIFO can fault more often after adding frames.','LRU and OPT are stack algorithms and have the inclusion property.'],{choices:['FIFO can exhibit Belady’s anomaly.','LRU can exhibit Belady’s anomaly.','The set of pages in an LRU cache with k frames is contained in the set with k + 1 frames.','OPT can exhibit Belady’s anomaly.'],distractors:['LRU and OPT cannot exhibit the anomaly because inclusion prevents a hit in a smaller cache becoming a miss in a larger one.']}),
 q('vm','vm3','Two-level page table size','MCQ',2,'Hard','A 32-bit virtual address uses a 10-bit directory index, a 10-bit page-table index, and a 12-bit offset. Every directory and second-level entry is 4 bytes. If exactly two second-level tables are allocated, what is the total allocated page-table memory?', [2],['Each table has 2¹⁰ entries × 4 bytes = 4 KiB.','Count the root directory and both second-level tables.','The three tables occupy 12 KiB.'],{choices:['4 KiB','8 KiB','12 KiB','16 KiB'],distractors:['4 KiB counts the directory alone. 8 KiB omits the directory. 16 KiB counts one extra table.']}),
 q('vm','vm4','Finding the TLB hit ratio','NAT',1,'Easy','A TLB hit takes 105 ns and a miss takes 205 ns. Effective access time is 125 ns. Enter the hit rate as a percentage.',[80,80],['Let h be the hit rate.','105h + 205(1 − h) = 125.','100h = 80, so h = 0.8 or 80%.']),
 q('tx','tx1','Building a precedence graph','MCQ',2,'Medium','Consider the following schedule. Which serial order is conflict equivalent?', [1],['w₁(X) precedes r₂(X), creating 1 → 2.','w₂(Y) precedes r₃(Y), creating 2 → 3.','The only topological order is T1, T2, T3.'],{code:'w1(X)  r2(X)  w2(Y)  r3(Y)  w3(Z)',language:'plaintext',choices:['T2 → T1 → T3','T1 → T2 → T3','T3 → T2 → T1','No serial order exists'],distractors:['The other orders reverse at least one conflict. The graph is acyclic.']}),
 q('tx','tx2','Strict 2PL guarantees','MSQ',2,'Medium','Which properties are guaranteed by strict two-phase locking, where exclusive locks are held until commit or abort?', [0,1],['Two-phase locking guarantees conflict serializability.','Holding write locks until commit prevents dirty reads, which prevents cascading aborts.'],{choices:['Conflict serializability','Cascadeless schedules','Freedom from deadlocks','A unique serial order for every schedule'],distractors:['Cyclic waits can occur. Independent transactions can admit multiple topological orders.']}),
 q('tx','tx3','Blind writes and view equivalence','MCQ',2,'Hard','Classify this schedule consisting only of blind writes.', [2],['The first two writes imply T1 → T2. The final pair implies T2 → T1.','Conflict serializability fails because the graph contains a cycle.','There are no reads, and the last writer is T1. The serial order T2, T1 preserves the final write.'],{code:'w1(X)  w2(X)  w1(X)',language:'plaintext',choices:['Conflict serializable only','Neither view nor conflict serializable','View serializable but not conflict serializable','Both view and conflict serializable']}),
 q('tx','tx4','Timestamp ordering','NAT',1,'Medium','Basic timestamp ordering uses RTS(X) = 18 and WTS(X) = 12. Transactions with timestamps 10, 15, 18, and 20 each try to write X independently against that initial state. How many writes are allowed?', [2,2],['A write fails if its timestamp is below either recorded timestamp.','10 and 15 are below RTS(X).','18 and 20 are allowed because equality is permitted.']),
 q('pointers','c1','Tracing a static variable','NAT',2,'Medium','What is the value returned by f(3)?',[9,9],['The static x is shared by every call.','Descending calls set x to 3, then 5, then 6. The base returns 6.','Each of the three suspended calls adds 1, giving 9.'],{code:'int f(int n) {\n    static int x = 0;\n    if (!n) return x;\n    x += n;\n    return f(n - 1) + 1;\n}',language:'c'}),
 q('pointers','c2','Pointer arithmetic in a 2D array','MCQ',1,'Easy','If a is a 3 × 4 array of int, what does *(*(a + 2) + 1) denote?', [2],['a + 2 advances by two rows.','Dereferencing gives the third row. In the next addition it decays to a pointer to that row’s first element.','The outer dereference selects column index 1 of row index 2.'],{choices:['a[1][2]','a[2][0]','a[2][1]','a[1][0]'],distractors:['The first increment moves across rows. Index 1 selects the second element within the third row.']}),
 q('pointers','c3','Recurrence with logarithmic work','MCQ',2,'Hard','Assume T(1) = Θ(1) and n is a power of two. What is the asymptotic running time?', [2],['At depth i, the total nonrecursive work is n(log₂n − i).','Sum the decreasing sequence over log₂n levels.','The sum is Θ(n log² n). The leaves add only Θ(n).'],{formula:'T(n)=2T(n/2)+n\\log_2 n',choices:['Θ(n)','Θ(n log n)','Θ(n log² n)','Θ(n²)'],distractors:['The log term makes each level more expensive than a linear-work recurrence. Balanced splitting avoids quadratic work.']}),
 q('pointers','c4','Building and extracting from a heap','MSQ',2,'Medium','Which bounds hold for binary min-heaps represented by arrays in the comparison model?', [0,2,3],['Bottom-up heapify is linear because most nodes are near the leaves.','Extract-min repairs one root-to-leaf path in logarithmic worst-case time.','Reading the root takes constant time.'],{choices:['Bottom-up heap construction takes Θ(n).','A single extract-min takes Θ(1) worst-case time.','Repeated extract-min after construction can take Θ(n log n) total time in the worst case.','Reading the current minimum takes Θ(1).'],distractors:['Extraction replaces the root and may sift downward through the height of the heap.']})
];
export const lessons:Record<string,{intro:string;points:string[];formulas:[string,string][];trap:string;course:string;courseName:string;query:string;video?:string}> = {
 vm:{intro:'Translate virtual addresses, quantify TLB performance, and compare the policies that choose which page to evict.',points:['Split a virtual address into a virtual page number and offset. Translation changes the page number; the offset stays fixed.','A TLB miss is a translation-cache miss. A page fault occurs when a referenced page must be brought into memory.','FIFO evicts the oldest resident page. LRU evicts the least recently used page. OPT evicts the page whose next use is furthest away.'],formulas:[['Effective access time','EAT=h(t_{TLB}+m)+(1-h)(t_{TLB}+2m)'],['Page offset bits','b=\\log_2(\\text{page size in bytes})']],trap:'Include the root directory in multi-level page-table size. The effective-access formula assumes one page-table level, serial lookup, and no faults.',course:'https://nptel.ac.in/courses/106106144',courseName:'NPTEL · Introduction to Operating Systems',query:'GATE operating systems virtual memory page replacement TLB'},
 tx:{intro:'Turn schedules into graphs, spot blind writes, and identify the guarantees provided by locking protocols.',points:['Conflicts are pairs of operations on the same item by different transactions with at least one write.','A schedule is conflict serializable exactly when its precedence graph has no directed cycle.','View equivalence preserves reads of initial values, reads-from relationships, and the final writer. Blind writes can separate view and conflict serializability.'],formulas:[['Conflict edge','T_i\\to T_j\\quad (o_i(X)\\prec o_j(X))'],['Timestamp write test','TS(T_i)\\ge\\max(RTS(X),WTS(X))']],trap:'Strict 2PL prevents dirty reads through write locks held to commit or abort. Deadlocks are still possible.',course:'https://nptel.ac.in/courses/106105175',courseName:'NPTEL · Database Management System',query:'GATE DBMS conflict view serializability strict 2PL'},
 pointers:{intro:'Trace recursive calls without losing track of storage duration, pointer types, or algorithmic cost.',points:['Every call has its own automatic locals. A block-scope static object is shared across invocations.','A pointer increment advances by the size of its pointed-to type. For int a[R][C], a + 1 advances one full row.','Sum work by recurrence depth. For heapify, weight the work by the number of nodes at each height.'],formulas:[['Row-major byte offset','(iC+j)\\cdot\\mathrm{sizeof}(\\texttt{int})'],['Recurrence from the drill','T(n)=2T(n/2)+n\\log n=\\Theta(n\\log^2 n)']],trap:'An array expression often decays to a pointer. sizeof applied directly to an array gives the size of the array.',course:'https://nptel.ac.in/courses/106106127',courseName:'NPTEL · Programming, Data Structures and Algorithms using C',query:'GATE C pointers pointer arithmetic recursion trace'}
};
const lectureVideos:Record<string,{title:string;url:string;origin:string}>={
 vm:{title:'Operating System · Virtual Memory',url:'https://www.youtube.com/watch?v=hoBLxlcxhXs',origin:'YouTube · GATE 2026 crash course'},
 tx:{title:'Schedules · Introduction to Database Systems',url:'https://www.youtube.com/watch?v=14GE2Z21Xgs',origin:'YouTube · NPTEL-NOC IITM'}
};
export const sampleResources:Resource[]=Object.keys(lessons).flatMap(topic=>[
 {id:'demo-note-'+topic,topic,title:'Topic drill notes',kind:'note',source:'Local Folder',origin:localFiles[topic],text:lessons[topic].points.join('\n\n')},
 ...(lectureVideos[topic]?[{id:'demo-video-'+topic,topic,kind:'video' as const,source:'Network Search' as const,...lectureVideos[topic]}]:[]),
 {id:'demo-course-'+topic,topic,title:lessons[topic].courseName,kind:'video',source:'Network Search',origin:'NPTEL',url:lessons[topic].course}
]);
