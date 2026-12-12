import type {Question} from './data';
const vm:Question={
 id:'pyq-2022-64',topic:'vm',title:'LRU page fault rate',type:'NAT',marks:2,difficulty:'Medium',year:2022,format:'PYQ',source:'Network Search',origin:'https://www.geeksforgeeks.org/questions/1-202/',
 stem:'Four page frames start empty and use LRU. For the reference sequence below, enter the fraction of references that fault, rounded to one decimal place.',code:'7  2  7  3  2  5  3  4  6  7  7  1  5  6  1',answer:[0.6,0.6],
 steps:['Track the most recently used order, moving hits to the front.','Faults occur on requests 1, 2, 4, 6, 8, 9, 10, 12 and 13.','9 faults in 15 references gives 0.6.']
};
const tx:Question={
 id:'pyq-2024-1-36',topic:'tx',title:'Equivalent serial schedules',type:'MSQ',marks:2,difficulty:'Medium',year:2024,format:'PYQ',source:'Network Search',origin:'https://db.gateoverflow.in/422806/gate-cse-2024-set-1-question-36',
 stem:'Select the serial orders that preserve the conflicts in this schedule. Subscripts identify transactions.',code:'r1(z)  w1(z)  r2(x)  r3(y)  w3(y)  r2(y)  w2(x)  w2(y)',
 choices:['T1 → T2 → T3','T1 → T3 → T2','T3 → T2 → T1','T3 → T1 → T2'],answer:[1,2,3],steps:['Only T2 and T3 share an item, y.','Their conflicting operations impose T3 before T2.','T1 can occupy any remaining position.']
};
const c:Question={
 id:'pyq-2021-2-49',topic:'pointers',title:'Counting recursive base cases',type:'NAT',marks:2,difficulty:'Hard',year:2021,format:'PYQ',source:'Network Search',origin:'https://db.gateoverflow.in/357488/gate-cse-2021-set-2-question-49',
 stem:'What value does f(15, 15) produce? This version substitutes the constant step size into the original recursive routine.',
 code:'int f(int x, int y) {\n    if (x <= 0 && y <= 0) return 10;\n    if (x <= 0) return f(x, y - 10);\n    if (y <= 0) return f(x - 10, y);\n    return f(x, y - 10) + f(x - 10, y);\n}',language:'c',answer:[60,60],
 steps:['Each coordinate needs two decrements to reach a nonpositive value.','The recursion counts all interleavings of two x and two y decrements.','There are six interleavings. Each leaf contributes 10, for 60.']
};
export const pyqs=[vm,tx,c];
