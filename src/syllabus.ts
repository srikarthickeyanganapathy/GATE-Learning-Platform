export type Topic = { id:string; label:string; sub:string[]; aliases:string[]; subject:string };
export const subjects = [
 ['ga','General Aptitude','15 marks',[
  'verbal|Verbal Aptitude|Grammar;Vocabulary;Reading comprehension;Narrative sequencing|verbal,english,idioms,synonyms,analogies',
  'quant|Quantitative Aptitude|Data interpretation and estimation;Ratios and percentages;Powers, logarithms and series;Permutations and combinations;Mensuration and geometry;Elementary statistics and probability|quantitative,aptitude',
  'analytical|Analytical Aptitude|Deduction and induction;Analogy;Numerical reasoning|reasoning,analytical',
  'spatial|Spatial Aptitude|2D and 3D patterns;Translation, rotation, mirroring and scaling;Assembly, grouping, folding and cutting|spatial']],
 ['math','Engineering Mathematics','13 marks',[
  'discrete|Discrete Mathematics|Propositional and first-order logic;Sets, relations and functions;Partial orders and lattices;Monoids and groups;Connectivity, matching and colouring;Counting, recurrences and generating functions|discrete,combinatorics,predicate,propositional,lattice',
  'linear|Linear Algebra|Matrices and determinants;Rank;Linear systems;Eigenvalues and eigenvectors;LU decomposition|linear algebra,matrix,eigenvalue',
  'calculus|Calculus|Limits and continuity;Differentiability;Maxima and minima;Mean value theorem;Integration|calculus,differentiation,integration',
  'prob|Probability & Statistics|Mean, median, mode and standard deviation;Conditional probability and Bayes;Random variables;Uniform, normal, exponential, Poisson and binomial distributions|probability,bayes,statistics']],
 ['digital','Digital Logic','',[
  'boolean|Boolean Algebra & K-Maps|Boolean identities;Gate implementations;Karnaugh maps and tabular minimization|kmap,k map,boolean,digital logic',
  'combinational|Combinational Circuits|Adders;Multiplexers and decoders|combinational,multiplexer',
  'sequential|Sequential Circuits|Flip-flops;Registers;Counters|flip flop,counter,sequential',
  'number|Number Representation|Fixed-point arithmetic;Floating-point arithmetic and IEEE-754|ieee 754,floating point,number representation']],
 ['coa','Computer Organization & Architecture','',[
  'machine|Machine Instructions & Addressing|Instruction formats;Addressing modes|addressing,assembly',
  'alu|ALU & Control Unit|Datapath;Hardwired and microprogrammed control|alu,datapath,microprogrammed',
  'pipeline|Pipelining & Hazards|Instruction pipelining;Data, structural and control hazards|pipeline,pipelining,hazard',
  'cache|Memory Hierarchy & Cache|Cache mapping and performance;Memory interfacing;Main and secondary memory|cache,memory hierarchy',
  'io|I/O & Interrupts|Interrupt-driven I/O;DMA|interrupt,dma']],
 ['prog','Programming & Data Structures','',[
  'pointers|C Pointers & Recursion|Pointers and arrays;Recursion;Storage classes and scoping|pointer,recursion,c programming,programming and dsa',
  'arrays|Arrays & Linked Lists|Arrays;Singly and doubly linked lists|array,linked list',
  'stacks|Stacks & Queues|Stacks;Queues|stack,queue',
  'trees|Trees, BSTs & Binary Heaps|Tree traversal;Binary search trees;Binary heaps|binary search tree,heap,bst',
  'graphs|Graph Representations|Adjacency lists and matrices|graph representations,adjacency']],
 ['algo','Algorithms','',[
  'complexity|Asymptotic Complexity|Worst-case time and space;Recurrences|asymptotic,complexity,recurrence',
  'sorting|Sorting, Searching & Hashing|Sorting;Searching;Hash tables and collisions|sorting,searching,hashing',
  'divide|Divide & Conquer|Recursion trees;Divide-and-conquer algorithms|divide and conquer',
  'greedy|Greedy Algorithms|Greedy choice;Exchange arguments|greedy',
  'dp|Dynamic Programming|Optimal substructure;Memoization and tabulation|dynamic programming',
  'traverse|Graph Traversals|BFS;DFS|graph traversal,bfs,dfs',
  'paths|MST & Shortest Paths|Minimum spanning trees;Shortest paths|mst,dijkstra,shortest path,spanning tree']],
 ['toc','Theory of Computation','',[
  'automata|Regular Languages & Finite Automata|Regular expressions;DFA and NFA;Regular languages|dfa,nfa,automata,regular expression',
  'cfg|Grammars & Pushdown Automata|Context-free grammars;Context-free languages;PDA|cfg,pda,context free,chomsky',
  'closure|Pumping Lemmas & Closure|Regular and context-free pumping lemmas;Closure properties|closure,pumping',
  'tm|Turing Machines & Undecidability|Turing machines;Decidability and undecidability|decider,decidable,undecidability,turing,countability']],
 ['compiler','Compiler Design','',[
  'lex|Lexical Analysis|Tokens;Lexers|lexical,lexer',
  'parse|Parsing|LL(1);LR(0), SLR, LALR and CLR|parsing,ll1,lalr,slr',
  'sdt|Syntax-Directed Translation|Attributes;Translation schemes|sdt,syntax directed',
  'runtime|Runtime Environments|Activation records;Runtime storage|runtime,activation record',
  'ir|Intermediate Code Generation|Three-address code|intermediate code,three address',
  'opt|Optimization & Data Flow|Local optimization;Liveness;Constant propagation;Common subexpression elimination|optimization,data flow,liveness']],
 ['os','Operating Systems','',[
  'process|System Calls, Processes & Threads|System calls;Process lifecycle;Threads|system call,process,thread',
  'schedule|CPU & I/O Scheduling|FCFS, SJF and round robin;I/O scheduling|scheduling,round robin',
  'ipc|IPC & Synchronization|Inter-process communication;Semaphores and mutexes|semaphore,mutex,synchronization',
  'deadlock|Deadlocks|Detection, avoidance and prevention|deadlock,banker',
  'vm|Virtual Memory & Page Replacement|Paging and page tables;TLBs and effective access time;FIFO, LRU and OPT;Belady’s anomaly|virtual memory,virtualmemory,page replacement,paging,tlb,belady',
  'fs|File Systems|Allocation;Directories and inodes|file system,inode']],
 ['db','Databases','',[
  'er|ER Model|Entities and relationships;Mapping to relations|er model,entity relationship',
  'ra|Relational Algebra & Calculus|Relational algebra;Tuple relational calculus|relational algebra,relational calculus',
  'sql|SQL Queries|Joins;Aggregation;Subqueries|sql',
  'normal|Integrity & Normalization|Keys and integrity constraints;Functional dependencies;1NF through BCNF;Decomposition|normalization,bcnf,chase,keys',
  'indexes|File Organization & Indexing|File organization;B trees and B+ trees|file organization,indexing,b tree,b plus tree',
  'tx|Transactions & Concurrency Control|Conflict and view serializability;Two-phase locking;Timestamp ordering|transaction,serializability,2pl,concurrency control']],
 ['net','Computer Networks','',[
  'layers|Layering & Switching|OSI and TCP/IP;Packet, circuit and virtual-circuit switching;Network performance metrics|osi,switching,layering',
  'link|Data Link Layer|Framing;CRC and error detection;MAC, CSMA/CD and Ethernet;Bridging|framing,crc,ethernet,csma,data link',
  'routing|Routing|Shortest path;Flooding;Distance vector and link state|routing,distance vector,link state',
  'ip|IP Addressing & Support|IPv4, subnetting, CIDR and fragmentation;ARP, DHCP, ICMP;NAT|ipv4,subnet,cidr,fragmentation',
  'transport|Transport Layer|UDP and TCP;Flow control, congestion control and sliding window|transport,sliding window,congestion,tcp,udp',
  'application|Application Layer & Sockets|DNS, HTTP, SMTP and FTP;Email;Socket API|dns,http,smtp,ftp,socket']]
].map(([id,label,weight,entries]) => ({id:id as string,label:label as string,weight:weight as string,topics:(entries as string[]).map(entry=>{
 const [key,title,children,aliases]=entry.split('|');
 return {id:key,label:title,sub:children.split(';'),aliases:aliases.split(','),subject:id as string};
})}));
export const topics = subjects.flatMap(s=>s.topics);
export const topicMap = Object.fromEntries(topics.map(t=>[t.id,t])) as Record<string,Topic>;
export const subjectMap = Object.fromEntries(subjects.map(s=>[s.id,s]));

