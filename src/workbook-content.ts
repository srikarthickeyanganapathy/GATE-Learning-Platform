import type {Question} from './data';

export const workbookQuestions:Question[]=[
 {
  "id": "workbook:Q01",
  "topic": "verbal",
  "type": "MCQ",
  "marks": 1,
  "difficulty": "Easy",
  "title": "Q01 · Agreement with a quantifier",
  "stem": "Choose the correct completion. “Neither of the two proposed schedules ___ every deadline.”",
  "choices": [
   "meets",
   "meet",
   "have met",
   "are meeting"
  ],
  "answer": [
   0
  ],
  "steps": [
   "The singular head neither takes meets. Of the two proposed schedules modifies the head. Check the subject before looking at the nearest noun."
  ],
  "source": "Local Folder",
  "origin": "GATE Forge Practice Workbook · Core",
  "format": "DPP"
 },
 {
  "id": "workbook:Q02",
  "topic": "quant",
  "type": "NAT",
  "marks": 2,
  "difficulty": "Medium",
  "title": "Q02 · Net percentage and unit rate",
  "stem": "A subscription price is increased by 25% and then discounted by 12%. What is the net percentage increase over the original price? Enter the percentage as a number.",
  "answer": [
   9.999999,
   10.000001
  ],
  "steps": [
   "Use one base of 100. Multiply 100 by 1.25 and then 0.88 to get 110. The net increase is 10%."
  ],
  "source": "Local Folder",
  "origin": "GATE Forge Practice Workbook · Core",
  "format": "DPP"
 },
 {
  "id": "workbook:Q03",
  "topic": "analytical",
  "type": "MCQ",
  "marks": 1,
  "difficulty": "Easy",
  "title": "Q03 · Constraint placement",
  "stem": "Five tasks P, Q, R, S and T each occupy one position. P comes before Q, R comes immediately after S, and T is first. Which listed order is feasible?",
  "choices": [
   "T Q P S R",
   "T P S R Q",
   "T R S P Q",
   "S R T P Q"
  ],
  "answer": [
   1
  ],
  "steps": [
   "Check the independent constraints. Only B puts T first, P before Q, and R immediately after S."
  ],
  "source": "Local Folder",
  "origin": "GATE Forge Practice Workbook · Core",
  "format": "DPP"
 },
 {
  "id": "workbook:Q04",
  "topic": "spatial",
  "type": "NAT",
  "marks": 2,
  "difficulty": "Medium",
  "title": "Q04 · Painted blocks",
  "stem": "A solid 6 × 6 × 6 cube is painted on all six faces, then cut into unit cubes. How many unit cubes have exactly one painted face?",
  "answer": [
   95.999999,
   96.000001
  ],
  "steps": [
   "Exclude the edges from each face. Each face has (6−2)² = 16 interior squares. The six disjoint interiors give 96."
  ],
  "source": "Local Folder",
  "origin": "GATE Forge Practice Workbook · Core",
  "format": "DPP"
 },
 {
  "id": "workbook:Q05",
  "topic": "discrete",
  "type": "NAT",
  "marks": 2,
  "difficulty": "Medium",
  "title": "Q05 · Counting relations",
  "stem": "How many relations on a set of five labeled elements are both symmetric and irreflexive?",
  "answer": [
   1023.999999,
   1024.000001
  ],
  "steps": [
   "Loops are forbidden. Each unordered pair has two independent choices: include both directions or omit both. There are 10 pairs, giving 2^10."
  ],
  "source": "Local Folder",
  "origin": "GATE Forge Practice Workbook · Core",
  "format": "DPP"
 },
 {
  "id": "workbook:Q06",
  "topic": "linear",
  "type": "MSQ",
  "marks": 2,
  "difficulty": "Medium",
  "title": "Q06 · Rank and affine solution space",
  "stem": "A real 4 × 5 matrix A has rank 3. Ax = b is consistent. Select every claim that follows.",
  "choices": [
   "Nullity is 2",
   "The solution is unique",
   "Rank of [A b] is 3",
   "A has five independent columns"
  ],
  "answer": [
   0,
   2
  ],
  "steps": [
   "Rank–nullity gives 5−3 = 2. Consistency puts b in the column space and preserves rank. Two free variables rule out uniqueness."
  ],
  "source": "Local Folder",
  "origin": "GATE Forge Practice Workbook · Core",
  "format": "DPP"
 },
 {
  "id": "workbook:Q07",
  "topic": "calculus",
  "type": "NAT",
  "marks": 2,
  "difficulty": "Medium",
  "title": "Q07 · Endpoint check",
  "stem": "For f(x) = x³ − 3x on [0,2], enter the maximum value of f, not the maximizing x.",
  "answer": [
   1.999999,
   2.000001
  ],
  "steps": [
   "Set f′(x)=3x²−3, giving x=1 inside the interval. f(0)=0, f(1)=−2, and f(2)=2. Compare all candidates."
  ],
  "source": "Local Folder",
  "origin": "GATE Forge Practice Workbook · Core",
  "format": "DPP"
 },
 {
  "id": "workbook:Q08",
  "topic": "prob",
  "type": "NAT",
  "marks": 2,
  "difficulty": "Medium",
  "title": "Q08 · Bayes denominator",
  "stem": "Line A produces 70% of parts with a 2% defect rate. Line B produces 30% with a 5% defect rate. Given a defective part, enter the probability it came from B as a percentage rounded to two decimals.",
  "answer": [
   51.719999,
   51.720000999999996
  ],
  "steps": [
   "The two defect contributions are 0.7×0.02=0.014 and 0.3×0.05=0.015. Divide 0.015 by 0.029 and convert to a percentage."
  ],
  "source": "Local Folder",
  "origin": "GATE Forge Practice Workbook · Core",
  "format": "DPP"
 },
 {
  "id": "workbook:Q09",
  "topic": "boolean",
  "type": "MCQ",
  "marks": 1,
  "difficulty": "Easy",
  "title": "Q09 · Grouping across a K map edge",
  "stem": "With A most significant and D least significant, simplify F(A,B,C,D) = Σm(0,2,8,10).",
  "choices": [
   "A′C′",
   "B′D′",
   "A′D′",
   "B′C′"
  ],
  "answer": [
   1
  ],
  "steps": [
   "The minterms are 0000, 0010, 1000, and 1010. Only B=0 and D=0 stay fixed."
  ],
  "source": "Local Folder",
  "origin": "GATE Forge Practice Workbook · Core",
  "format": "DPP"
 },
 {
  "id": "workbook:Q10",
  "topic": "combinational",
  "type": "MCQ",
  "marks": 1,
  "difficulty": "Easy",
  "title": "Q10 · Adder output",
  "stem": "A full adder gets A=1, B=0, and carry-in=1. What is (sum, carry-out)?",
  "choices": [
   "(1,0)",
   "(1,1)",
   "(0,1)",
   "(0,0)"
  ],
  "answer": [
   2
  ],
  "steps": [
   "The arithmetic total is 2, whose binary digits are carry 1 and sum 0."
  ],
  "source": "Local Folder",
  "origin": "GATE Forge Practice Workbook · Core",
  "format": "DPP"
 },
 {
  "id": "workbook:Q11",
  "topic": "sequential",
  "type": "NAT",
  "marks": 2,
  "difficulty": "Medium",
  "title": "Q11 · Clock limit",
  "stem": "Clock-to-Q delay is 3 ns, critical-path logic delay is 12 ns and setup is 5 ns. Assume zero skew. Enter maximum clock frequency in MHz.",
  "answer": [
   49.999999,
   50.000001
  ],
  "steps": [
   "The minimum period is 3+12+5=20 ns. Invert and convert to MHz: 1000/20=50."
  ],
  "source": "Local Folder",
  "origin": "GATE Forge Practice Workbook · Core",
  "format": "DPP"
 },
 {
  "id": "workbook:Q12",
  "topic": "number",
  "type": "MSQ",
  "marks": 2,
  "difficulty": "Medium",
  "title": "Q12 · Overflow and sign",
  "stem": "Add signed 8-bit two’s-complement 100 and 40 with wraparound. Select all true statements.",
  "choices": [
   "Mathematical result is 140",
   "Result bit pattern represents −116",
   "Signed overflow occurs",
   "Carry out must be 1"
  ],
  "answer": [
   0,
   1,
   2
  ],
  "steps": [
   "140 exceeds 127. The 8-bit result is 10001100, giving 140−256=−116. The unsigned sum 140 is below 256, so carry out is zero."
  ],
  "source": "Local Folder",
  "origin": "GATE Forge Practice Workbook · Core",
  "format": "DPP"
 },
 {
  "id": "workbook:Q13",
  "topic": "machine",
  "type": "NAT",
  "marks": 1,
  "difficulty": "Easy",
  "title": "Q13 · Effective address",
  "stem": "An instruction uses base register 4200 and signed displacement −28 in a byte-addressed machine. Enter the effective byte address.",
  "answer": [
   4171.999999,
   4172.000001
  ],
  "steps": [
   "Add the displacement to the specified base. No operand fetch or word-size scaling is part of the address computation."
  ],
  "source": "Local Folder",
  "origin": "GATE Forge Practice Workbook · Core",
  "format": "DPP"
 },
 {
  "id": "workbook:Q14",
  "topic": "alu",
  "type": "NAT",
  "marks": 1,
  "difficulty": "Easy",
  "title": "Q14 · Control encoding",
  "stem": "Each control word encodes one of nine mutually exclusive ALU actions or no action in one field. What is the minimum field width in bits?",
  "answer": [
   3.999999,
   4.000001
  ],
  "steps": [
   "Ten codes are needed. Three bits encode eight states and four bits encode sixteen."
  ],
  "source": "Local Folder",
  "origin": "GATE Forge Practice Workbook · Core",
  "format": "DPP"
 },
 {
  "id": "workbook:Q15",
  "topic": "pipeline",
  "type": "NAT",
  "marks": 2,
  "difficulty": "Medium",
  "title": "Q15 · Throughput with stalls",
  "stem": "A six-stage pipeline retires 20 instructions. The stage clock is 1.5 ns and there are three extra stall cycles. Enter total time in ns.",
  "answer": [
   41.999999,
   42.000001
  ],
  "steps": [
   "Ideal cycle count is 6+20−1=25. Add three stalls for 28 cycles. Multiply by 1.5 ns."
  ],
  "source": "Local Folder",
  "origin": "GATE Forge Practice Workbook · Core",
  "format": "DPP"
 },
 {
  "id": "workbook:Q16",
  "topic": "cache",
  "type": "NAT",
  "marks": 2,
  "difficulty": "Medium",
  "title": "Q16 · Set and tag widths",
  "stem": "A 64 KiB four-way cache has 64-byte blocks and 32-bit byte addresses. Enter the tag width in bits.",
  "answer": [
   17.999999,
   18.000001
  ],
  "steps": [
   "There are 65536/(4×64)=256 sets, requiring eight index bits. Offset is six bits. Tag width is 32−8−6=18."
  ],
  "source": "Local Folder",
  "origin": "GATE Forge Practice Workbook · Core",
  "format": "DPP"
 },
 {
  "id": "workbook:Q17",
  "topic": "io",
  "type": "MSQ",
  "marks": 1,
  "difficulty": "Easy",
  "title": "Q17 · Interrupt versus DMA",
  "stem": "A controller supports programmed I/O and block DMA. Select every statement that normally holds for block DMA.",
  "choices": [
   "CPU can set up address and length",
   "CPU must execute one load per transferred byte",
   "DMA can contend for a memory bus",
   "Completion can interrupt CPU"
  ],
  "answer": [
   0,
   2,
   3
  ],
  "steps": [
   "The controller transfers data after CPU setup. Bus arbitration and a completion interrupt are compatible with CPU offloading."
  ],
  "source": "Local Folder",
  "origin": "GATE Forge Practice Workbook · Core",
  "format": "DPP"
 },
 {
  "id": "workbook:Q18",
  "topic": "pointers",
  "type": "NAT",
  "marks": 2,
  "difficulty": "Medium",
  "title": "Q18 · Two dimensional array stride",
  "stem": "In C, int a[4][5] starts at byte address 1000 and sizeof(int) is 4. Enter the byte address of a[2][3].",
  "answer": [
   1051.999999,
   1052.000001
  ],
  "steps": [
   "a+2 advances two complete rows: 2×5×4 bytes. Column 3 adds 12 bytes. Total address is 1052."
  ],
  "source": "Local Folder",
  "origin": "GATE Forge Practice Workbook · Core",
  "format": "DPP"
 },
 {
  "id": "workbook:Q19",
  "topic": "arrays",
  "type": "MCQ",
  "marks": 1,
  "difficulty": "Easy",
  "title": "Q19 · List update order",
  "stem": "Given predecessor p in a singly linked list, which sequence inserts a fresh node x immediately after p?",
  "choices": [
   "p.next=x then x.next=p.next",
   "x.next=p.next then p.next=x",
   "x.next=p then p=x",
   "p.next=x then x.next=NULL always"
  ],
  "answer": [
   1
  ],
  "steps": [
   "Save the original successor in x.next before redirecting p.next. A points x at itself."
  ],
  "source": "Local Folder",
  "origin": "GATE Forge Practice Workbook · Core",
  "format": "DPP"
 },
 {
  "id": "workbook:Q20",
  "topic": "stacks",
  "type": "NAT",
  "marks": 1,
  "difficulty": "Easy",
  "title": "Q20 · Queue capacity",
  "stem": "A circular queue uses an array of length 17 and always leaves one slot empty to distinguish full from empty. Enter its maximum occupancy.",
  "answer": [
   15.999999,
   16.000001
  ],
  "steps": [
   "The representation reserves one empty position, so 17−1 items fit."
  ],
  "source": "Local Folder",
  "origin": "GATE Forge Practice Workbook · Core",
  "format": "DPP"
 },
 {
  "id": "workbook:Q21",
  "topic": "trees",
  "type": "NAT",
  "marks": 1,
  "difficulty": "Easy",
  "title": "Q21 · Null child fields",
  "stem": "A binary tree has 31 nodes. Each node has two child pointer fields. How many fields are null?",
  "answer": [
   31.999999,
   32.000001
  ],
  "steps": [
   "There are 62 child fields and exactly 30 non-null edges. The difference is 32."
  ],
  "source": "Local Folder",
  "origin": "GATE Forge Practice Workbook · Core",
  "format": "DPP"
 },
 {
  "id": "workbook:Q22",
  "topic": "graphs",
  "type": "MSQ",
  "marks": 2,
  "difficulty": "Medium",
  "title": "Q22 · Adjacency matrix tradeoff",
  "stem": "Select the true claims for a simple undirected graph with n vertices and m edges stored without compression.",
  "choices": [
   "Adjacency matrix uses Θ(n²) slots",
   "A typical adjacency list stores 2m neighbor entries",
   "BFS with a matrix always takes O(n+m)",
   "A matrix supports constant-time edge adjacency lookup"
  ],
  "answer": [
   0,
   1,
   3
  ],
  "steps": [
   "Matrix traversal may scan a row for every visited vertex, taking Θ(n²) in the worst case. Lists store both endpoint directions."
  ],
  "source": "Local Folder",
  "origin": "GATE Forge Practice Workbook · Core",
  "format": "DPP"
 },
 {
  "id": "workbook:Q23",
  "topic": "complexity",
  "type": "MCQ",
  "marks": 2,
  "difficulty": "Medium",
  "title": "Q23 · Recurrence with logarithmic work",
  "stem": "T(n)=2T(n/2)+n log₂ n with T(1)=1 and n a power of two. Choose the asymptotic bound.",
  "choices": [
   "Θ(n)",
   "Θ(n log n)",
   "Θ(n log² n)",
   "Θ(n²)"
  ],
  "answer": [
   2
  ],
  "steps": [
   "Depth i contributes n(log₂ n−i). Sum over the logarithmic depth to obtain a triangular sum times n."
  ],
  "source": "Local Folder",
  "origin": "GATE Forge Practice Workbook · Core",
  "format": "DPP"
 },
 {
  "id": "workbook:Q24",
  "topic": "sorting",
  "type": "NAT",
  "marks": 2,
  "difficulty": "Medium",
  "title": "Q24 · Probing through wraparound",
  "stem": "An initially empty 7-slot table uses h(k)=k mod 7 and linear probing. Insert 13, 20, 27 in that order. Enter the slot of 27 with slots numbered 0 to 6.",
  "answer": [
   0.999999,
   1.000001
  ],
  "steps": [
   "All three keys hash to slot 6. The first occupies 6, the second wraps to 0, and the third takes 1."
  ],
  "source": "Local Folder",
  "origin": "GATE Forge Practice Workbook · Core",
  "format": "DPP"
 },
 {
  "id": "workbook:Q25",
  "topic": "divide",
  "type": "MCQ",
  "marks": 1,
  "difficulty": "Easy",
  "title": "Q25 · One branch versus two",
  "stem": "A recursive method follows one half-size branch and spends linear work at each level outside recursion. What is T(n)?",
  "choices": [
   "Θ(log n)",
   "Θ(n)",
   "Θ(n log n)",
   "Θ(n²)"
  ],
  "answer": [
   1
  ],
  "steps": [
   "The work is n+n/2+n/4+…; the geometric sum is Θ(n)."
  ],
  "source": "Local Folder",
  "origin": "GATE Forge Practice Workbook · Core",
  "format": "DPP"
 },
 {
  "id": "workbook:Q26",
  "topic": "greedy",
  "type": "MCQ",
  "marks": 1,
  "difficulty": "Easy",
  "title": "Q26 · Interval scheduling invariant",
  "stem": "To maximize the number of mutually non-overlapping unweighted intervals, which valid rule chooses the next interval?",
  "choices": [
   "Earliest start",
   "Longest duration",
   "Earliest finish",
   "Minimum number of endpoints"
  ],
  "answer": [
   2
  ],
  "steps": [
   "Replace the first chosen interval in an optimal schedule with the earliest-finishing feasible interval. That preserves feasibility for every later interval."
  ],
  "source": "Local Folder",
  "origin": "GATE Forge Practice Workbook · Core",
  "format": "DPP"
 },
 {
  "id": "workbook:Q27",
  "topic": "dp",
  "type": "NAT",
  "marks": 2,
  "difficulty": "Medium",
  "title": "Q27 · Subsequence versus substring",
  "stem": "What is the longest common subsequence length for strings ABCD and ACBD?",
  "answer": [
   2.999999,
   3.000001
  ],
  "steps": [
   "ABD or ACD gives length 3. Length 4 would require the complete strings to match, which they do not."
  ],
  "source": "Local Folder",
  "origin": "GATE Forge Practice Workbook · Core",
  "format": "DPP"
 },
 {
  "id": "workbook:Q28",
  "topic": "traverse",
  "type": "NAT",
  "marks": 1,
  "difficulty": "Easy",
  "title": "Q28 · BFS layer",
  "stem": "An undirected graph has edges S−A, S−B, A−C, C−D, and B−D. What BFS distance in edges is recorded for D from S?",
  "answer": [
   1.999999,
   2.000001
  ],
  "steps": [
   "The path S−B−D has two edges. S−A−C−D is longer."
  ],
  "source": "Local Folder",
  "origin": "GATE Forge Practice Workbook · Core",
  "format": "DPP"
 },
 {
  "id": "workbook:Q29",
  "topic": "paths",
  "type": "MSQ",
  "marks": 2,
  "difficulty": "Medium",
  "title": "Q29 · Negative edge and Dijkstra",
  "stem": "Which facts are true about the usual graph algorithms?",
  "choices": [
   "Kruskal works with negative edge weights",
   "Standard Dijkstra needs nonnegative weights for its guarantee",
   "Every shortest-path tree is an MST",
   "Bellman–Ford can detect reachable negative cycles"
  ],
  "answer": [
   0,
   1,
   3
  ],
  "steps": [
   "MST cut ordering is valid with negative weights. Dijkstra finalization can fail with a negative edge. SSSP and MST optimize different quantities."
  ],
  "source": "Local Folder",
  "origin": "GATE Forge Practice Workbook · Core",
  "format": "DPP"
 },
 {
  "id": "workbook:Q30",
  "topic": "automata",
  "type": "NAT",
  "marks": 2,
  "difficulty": "Medium",
  "title": "Q30 · Suffix memory",
  "stem": "Over {0,1}, how many states does a minimal complete DFA need to accept exactly the strings ending in 101?",
  "answer": [
   3.999999,
   4.000001
  ],
  "steps": [
   "Track the longest suffix that is a prefix of 101: ε,1,10,101. These four states are pairwise distinguishable by continuations."
  ],
  "source": "Local Folder",
  "origin": "GATE Forge Practice Workbook · Core",
  "format": "DPP"
 },
 {
  "id": "workbook:Q31",
  "topic": "cfg",
  "type": "NAT",
  "marks": 1,
  "difficulty": "Easy",
  "title": "Q31 · CNF production count",
  "stem": "A context-free grammar in Chomsky Normal Form derives a nonempty word of length 9. How many production steps occur?",
  "answer": [
   16.999999,
   17.000001
  ],
  "steps": [
   "There are nine variable-to-terminal rules and eight binary branching rules. The sum is 2×9−1=17."
  ],
  "source": "Local Folder",
  "origin": "GATE Forge Practice Workbook · Core",
  "format": "DPP"
 },
 {
  "id": "workbook:Q32",
  "topic": "closure",
  "type": "MSQ",
  "marks": 2,
  "difficulty": "Medium",
  "title": "Q32 · Two language classes",
  "stem": "Let L and M be context-free, and R regular. Which languages must be context-free?",
  "choices": [
   "L∪M",
   "L∩R",
   "Complement of L",
   "LM"
  ],
  "answer": [
   0,
   1,
   3
  ],
  "steps": [
   "CFLs are closed under union and concatenation, and under intersection with a regular language. They are not generally closed under complement."
  ],
  "source": "Local Folder",
  "origin": "GATE Forge Practice Workbook · Core",
  "format": "DPP"
 },
 {
  "id": "workbook:Q33",
  "topic": "tm",
  "type": "MCQ",
  "marks": 2,
  "difficulty": "Medium",
  "title": "Q33 · Direction of reduction",
  "stem": "HALT is undecidable. Which construction alone is sufficient to establish that a decision problem X is undecidable?",
  "choices": [
   "X maps to HALT",
   "HALT maps computably to X",
   "X is in NP",
   "X has a recognizer for yes instances"
  ],
  "answer": [
   1
  ],
  "steps": [
   "A decider for X would decide HALT after the reduction. Mapping X to HALT provides no such contradiction."
  ],
  "source": "Local Folder",
  "origin": "GATE Forge Practice Workbook · Core",
  "format": "DPP"
 },
 {
  "id": "workbook:Q34",
  "topic": "lex",
  "type": "NAT",
  "marks": 1,
  "difficulty": "Easy",
  "title": "Q34 · Longest match",
  "stem": "Count tokens in the C statement x += y++ + 2; using normal longest-match tokens. Ignore whitespace.",
  "answer": [
   6.999999,
   7.000001
  ],
  "steps": [
   "The sequence is x, +=, y, ++, +, 2, and semicolon. Compound operators are one token each."
  ],
  "source": "Local Folder",
  "origin": "GATE Forge Practice Workbook · Core",
  "format": "DPP"
 },
 {
  "id": "workbook:Q35",
  "topic": "parse",
  "type": "MCQ",
  "marks": 2,
  "difficulty": "Medium",
  "title": "Q35 · Predictive table entry",
  "stem": "For grammar S→Ab and A→aA or ε, what production for A is placed under lookahead b in the LL(1) table?",
  "choices": [
   "A→aA",
   "A→ε",
   "Both entries",
   "Error"
  ],
  "answer": [
   1
  ],
  "steps": [
   "FOLLOW(A) contains b because b appears immediately after A. Enter the nullable production under FOLLOW(A)."
  ],
  "source": "Local Folder",
  "origin": "GATE Forge Practice Workbook · Core",
  "format": "DPP"
 },
 {
  "id": "workbook:Q36",
  "topic": "sdt",
  "type": "MCQ",
  "marks": 1,
  "difficulty": "Easy",
  "title": "Q36 · Attribute evaluation",
  "stem": "A production sets parent.total equal to the sum of child totals. Which traversal directly evaluates these synthesized attributes?",
  "choices": [
   "Parent before children",
   "Postorder",
   "Random order",
   "BFS from the root only"
  ],
  "answer": [
   1
  ],
  "steps": [
   "Each parent depends on child values. Postorder evaluates dependencies first."
  ],
  "source": "Local Folder",
  "origin": "GATE Forge Practice Workbook · Core",
  "format": "DPP"
 },
 {
  "id": "workbook:Q37",
  "topic": "runtime",
  "type": "MCQ",
  "marks": 1,
  "difficulty": "Easy",
  "title": "Q37 · Static and dynamic link",
  "stem": "Nested routine G is declared inside F but called through H. In the ordinary static-link model, which record does G’s static link identify?",
  "choices": [
   "Its caller H",
   "Its lexical parent F",
   "Its own record G",
   "The topmost record by depth"
  ],
  "answer": [
   1
  ],
  "steps": [
   "The static link follows lexical declaration structure. The dynamic link follows the runtime caller."
  ],
  "source": "Local Folder",
  "origin": "GATE Forge Practice Workbook · Core",
  "format": "DPP"
 },
 {
  "id": "workbook:Q38",
  "topic": "ir",
  "type": "NAT",
  "marks": 2,
  "difficulty": "Medium",
  "title": "Q38 · Basic block leaders",
  "stem": "Instructions 1–12 contain a conditional jump 3→8, an unconditional jump 6→10 and a conditional jump 9→3. How many leaders are there?",
  "answer": [
   5.999999,
   6.000001
  ],
  "steps": [
   "Include first instruction 1, targets {8,10,3}, and successors {4,7,10}. The union is {1,3,4,7,8,10}."
  ],
  "source": "Local Folder",
  "origin": "GATE Forge Practice Workbook · Core",
  "format": "DPP"
 },
 {
  "id": "workbook:Q39",
  "topic": "opt",
  "type": "MSQ",
  "marks": 2,
  "difficulty": "Medium",
  "title": "Q39 · Common subexpression",
  "stem": "For t1=a+b; t2=a+b; a=c; t3=a+b, and assuming simple scalar variables without aliases, select every true claim.",
  "choices": [
   "t2 may reuse t1",
   "t3 always may reuse t1",
   "Assignment to a kills availability of a+b",
   "If no later use of t2 exists, t2 assignment may be dead"
  ],
  "answer": [
   0,
   2,
   3
  ],
  "steps": [
   "t1 and t2 use the same operand versions. Changing a kills the old expression. Unused pure assignments can be eliminated."
  ],
  "source": "Local Folder",
  "origin": "GATE Forge Practice Workbook · Core",
  "format": "DPP"
 },
 {
  "id": "workbook:Q40",
  "topic": "process",
  "type": "NAT",
  "marks": 2,
  "difficulty": "Medium",
  "title": "Q40 · Fork tree",
  "stem": "A single process executes three unconditional successful calls to fork. Every resulting process runs all code following its current call. How many processes reach the statement after the third call, including the original?",
  "answer": [
   7.999999,
   8.000001
  ],
  "steps": [
   "Each call doubles the number reaching that point: 1→2→4→8."
  ],
  "source": "Local Folder",
  "origin": "GATE Forge Practice Workbook · Core",
  "format": "DPP"
 },
 {
  "id": "workbook:Q41",
  "topic": "schedule",
  "type": "NAT",
  "marks": 2,
  "difficulty": "Medium",
  "title": "Q41 · Simultaneous arrival SJF",
  "stem": "Three jobs arrive together with CPU bursts 2, 5 and 9 ms. Under nonpreemptive SJF, enter total waiting time in ms.",
  "answer": [
   8.999999,
   9.000001
  ],
  "steps": [
   "Run 2, then 5, then 9. Waiting times are 0, 2 and 7, which sum to 9."
  ],
  "source": "Local Folder",
  "origin": "GATE Forge Practice Workbook · Core",
  "format": "DPP"
 },
 {
  "id": "workbook:Q42",
  "topic": "ipc",
  "type": "MCQ",
  "marks": 1,
  "difficulty": "Easy",
  "title": "Q42 · Bounded buffer initialization",
  "stem": "A bounded buffer of capacity 8 starts with three occupied slots. What are initial counts (empty, full, mutex) for a standard semaphore solution?",
  "choices": [
   "(8,0,1)",
   "(3,5,1)",
   "(5,3,1)",
   "(5,3,0)"
  ],
  "answer": [
   2
  ],
  "steps": [
   "Five slots remain. Three can be consumed. A free binary mutex starts with one permit."
  ],
  "source": "Local Folder",
  "origin": "GATE Forge Practice Workbook · Core",
  "format": "DPP"
 },
 {
  "id": "workbook:Q43",
  "topic": "deadlock",
  "type": "NAT",
  "marks": 2,
  "difficulty": "Medium",
  "title": "Q43 · Minimum resource guarantee",
  "stem": "Four processes each need at most three identical resource units. Enter the minimum total units that guarantee absence of deadlock under the standard single-resource-type model.",
  "answer": [
   8.999999,
   9.000001
  ],
  "steps": [
   "With eight units each might hold two and wait for a third. A ninth unit lets one finish and release resources: 4(3−1)+1."
  ],
  "source": "Local Folder",
  "origin": "GATE Forge Practice Workbook · Core",
  "format": "DPP"
 },
 {
  "id": "workbook:Q44",
  "topic": "vm",
  "type": "NAT",
  "marks": 2,
  "difficulty": "Medium",
  "title": "Q44 · Three level translation cost",
  "stem": "A serial TLB lookup costs 8 ns, a memory access 70 ns, and TLB hit rate is 90%. There are three page-table levels and no page faults. Enter effective access time in ns.",
  "answer": [
   98.999999,
   99.000001
  ],
  "steps": [
   "On hit use 8+70=78 ns. On miss use one lookup plus four memory accesses, 288 ns. Weighted result is 0.9×78+0.1×288=99."
  ],
  "source": "Local Folder",
  "origin": "GATE Forge Practice Workbook · Core",
  "format": "DPP"
 },
 {
  "id": "workbook:Q45",
  "topic": "fs",
  "type": "NAT",
  "marks": 2,
  "difficulty": "Medium",
  "title": "Q45 · Direct and indirect blocks",
  "stem": "Blocks are 1024 bytes and addresses use 4 bytes. An inode has 8 direct pointers and one single-indirect pointer. Enter its maximum payload in KiB.",
  "answer": [
   263.999999,
   264.000001
  ],
  "steps": [
   "The indirect block has 256 address slots. Total payload blocks are 8+256=264, each 1 KiB."
  ],
  "source": "Local Folder",
  "origin": "GATE Forge Practice Workbook · Core",
  "format": "DPP"
 },
 {
  "id": "workbook:Q46",
  "topic": "er",
  "type": "MCQ",
  "marks": 1,
  "difficulty": "Easy",
  "title": "Q46 · Total participation and foreign keys",
  "stem": "Every employee works in exactly one department, and a department can have multiple employees. Where does the non-null foreign key normally go?",
  "choices": [
   "Department carries employee ID",
   "Employee carries department ID",
   "Neither table",
   "Both must reference one another"
  ],
  "answer": [
   1
  ],
  "steps": [
   "Store the department identifier on the many side. Non-null enforces participation for each employee."
  ],
  "source": "Local Folder",
  "origin": "GATE Forge Practice Workbook · Core",
  "format": "DPP"
 },
 {
  "id": "workbook:Q47",
  "topic": "ra",
  "type": "NAT",
  "marks": 2,
  "difficulty": "Medium",
  "title": "Q47 · Set semantics and projection",
  "stem": "Relation R(A,B) contains (1,4), (1,5), (2,4), (2,6), (3,5). Apply selection B>4 and then relational-algebra projection onto A. How many tuples result?",
  "answer": [
   2.999999,
   3.000001
  ],
  "steps": [
   "Selection leaves (1,5),(2,6),(3,5). Projection removes duplicate projected values, and here the three A values are distinct."
  ],
  "source": "Local Folder",
  "origin": "GATE Forge Practice Workbook · Core",
  "format": "DPP"
 },
 {
  "id": "workbook:Q48",
  "topic": "sql",
  "type": "NAT",
  "marks": 2,
  "difficulty": "Medium",
  "title": "Q48 · Outer join and count",
  "stem": "A left join retains three customers. One has two matched order rows, one has a single match, and the third is unmatched. Order IDs are non-null for matches. Enter COUNT(order_id) of the joined result.",
  "answer": [
   2.999999,
   3.000001
  ],
  "steps": [
   "The output has four rows including one NULL-extended row. COUNT(order_id) ignores that row and counts the three matches."
  ],
  "source": "Local Folder",
  "origin": "GATE Forge Practice Workbook · Core",
  "format": "DPP"
 },
 {
  "id": "workbook:Q49",
  "topic": "normal",
  "type": "MSQ",
  "marks": 2,
  "difficulty": "Medium",
  "title": "Q49 · Lossless binary split",
  "stem": "R(A,B,C) has dependencies A→B and B→C. Consider split AB and BC. Select true claims.",
  "choices": [
   "Split is lossless",
   "B determines BC",
   "A→B and B→C each appear in one component",
   "Split is lossy because B does not determine A"
  ],
  "answer": [
   0,
   1,
   2
  ],
  "steps": [
   "Common attributes are {B}. B determines the entire BC component. Each given dependency is checked in one projection."
  ],
  "source": "Local Folder",
  "origin": "GATE Forge Practice Workbook · Core",
  "format": "DPP"
 },
 {
  "id": "workbook:Q50",
  "topic": "indexes",
  "type": "NAT",
  "marks": 2,
  "difficulty": "Medium",
  "title": "Q50 · Leaf capacity",
  "stem": "A B+ tree leaf has 2048 bytes, a 16-byte header and 8-byte sibling pointer. Each entry needs 12 key bytes and 8 record-pointer bytes. Enter the maximum number of entries.",
  "answer": [
   100.999999,
   101.000001
  ],
  "steps": [
   "Usable entry space is 2048−16−8=2024 bytes. Floor(2024/20)=101."
  ],
  "source": "Local Folder",
  "origin": "GATE Forge Practice Workbook · Core",
  "format": "DPP"
 },
 {
  "id": "workbook:Q51",
  "topic": "tx",
  "type": "MCQ",
  "marks": 2,
  "difficulty": "Medium",
  "title": "Q51 · Precedence edge cycle",
  "stem": "Schedule is w1(X), r2(X), w2(Y), r1(Y). How is it classified by conflict serializability?",
  "choices": [
   "Serializable as T1 then T2",
   "Serializable as T2 then T1",
   "Not conflict serializable",
   "No intertransaction conflicts"
  ],
  "answer": [
   2
  ],
  "steps": [
   "X gives T1→T2. Y gives T2→T1. The cycle rules out a topological order."
  ],
  "source": "Local Folder",
  "origin": "GATE Forge Practice Workbook · Core",
  "format": "DPP"
 },
 {
  "id": "workbook:Q52",
  "topic": "layers",
  "type": "NAT",
  "marks": 2,
  "difficulty": "Medium",
  "title": "Q52 · Transmission and propagation",
  "stem": "A 2000-bit packet crosses one 2 Mb/s link of length 300 km. Propagation speed is 2×10⁸ m/s. Ignore processing and queueing. Enter total time in milliseconds.",
  "answer": [
   2.499999,
   2.500001
  ],
  "steps": [
   "Transmission is 2000/(2×10⁶)=1 ms. Propagation is 300000/(2×10⁸)=1.5 ms."
  ],
  "source": "Local Folder",
  "origin": "GATE Forge Practice Workbook · Core",
  "format": "DPP"
 },
 {
  "id": "workbook:Q53",
  "topic": "link",
  "type": "NAT",
  "marks": 2,
  "difficulty": "Medium",
  "title": "Q53 · Media access timing",
  "stem": "A classic CSMA/CD link has bit rate 10 Mb/s and maximum one-way propagation delay 10 μs. Ignoring protocol-specific floors, enter the minimum frame length in bits.",
  "answer": [
   199.999999,
   200.000001
  ],
  "steps": [
   "A collision can take one round trip to be observed. Required time is 20 μs, giving 10⁷×20×10⁻⁶=200 bits."
  ],
  "source": "Local Folder",
  "origin": "GATE Forge Practice Workbook · Core",
  "format": "DPP"
 },
 {
  "id": "workbook:Q54",
  "topic": "routing",
  "type": "MCQ",
  "marks": 1,
  "difficulty": "Easy",
  "title": "Q54 · Longest prefix wins",
  "stem": "A route table contains 10.0.0.0/8→A, 10.2.0.0/16→B, 10.2.4.0/24→C and default→D. What next hop handles 10.2.4.5?",
  "choices": [
   "A",
   "B",
   "C",
   "D"
  ],
  "answer": [
   2
  ],
  "steps": [
   "The /8, /16 and /24 all match. The router selects the most specific matching prefix."
  ],
  "source": "Local Folder",
  "origin": "GATE Forge Practice Workbook · Core",
  "format": "DPP"
 },
 {
  "id": "workbook:Q55",
  "topic": "ip",
  "type": "NAT",
  "marks": 2,
  "difficulty": "Medium",
  "title": "Q55 · Fragment offset",
  "stem": "An IPv4 datagram has 3100 bytes of data, 20-byte headers and MTU 1500. What fragment offset field is used for the third fragment?",
  "answer": [
   369.999999,
   370.000001
  ],
  "steps": [
   "Each of the first two fragments carries 1480 bytes. Third offset is (1480+1480)/8=370."
  ],
  "source": "Local Folder",
  "origin": "GATE Forge Practice Workbook · Core",
  "format": "DPP"
 },
 {
  "id": "workbook:Q56",
  "topic": "transport",
  "type": "NAT",
  "marks": 1,
  "difficulty": "Easy",
  "title": "Q56 · Effective window",
  "stem": "TCP has cwnd=24 KiB, advertised rwnd=10 KiB and MSS=2 KiB. With no other limit, how many full segments can be outstanding?",
  "answer": [
   4.999999,
   5.000001
  ],
  "steps": [
   "Window is min(24,10)=10 KiB. Divide by 2 KiB per segment."
  ],
  "source": "Local Folder",
  "origin": "GATE Forge Practice Workbook · Core",
  "format": "DPP"
 },
 {
  "id": "workbook:Q57",
  "topic": "application",
  "type": "MSQ",
  "marks": 2,
  "difficulty": "Medium",
  "title": "Q57 · HTTP and DNS",
  "stem": "Select the correct claims.",
  "choices": [
   "A persistent TCP connection can carry several HTTP requests",
   "DNS gives a name-to-address result independently of the HTTP response cache",
   "A reused TCP connection always needs a new handshake per object",
   "Two clients can connect to the same server port"
  ],
  "answer": [
   0,
   1,
   3
  ],
  "steps": [
   "Connection reuse avoids another handshake on that connection. DNS and HTTP caching serve different purposes. Server listening ports support multiple connections."
  ],
  "source": "Local Folder",
  "origin": "GATE Forge Practice Workbook · Core",
  "format": "DPP"
 },
 {
  "id": "workbook:Q58",
  "topic": "quant",
  "type": "NAT",
  "marks": 2,
  "difficulty": "Medium",
  "title": "Q58 · Subject checkpoint Quantitative reasoning",
  "stem": "Two workers together complete a job in 6 days. Worker A alone takes 10 days. Enter how many days worker B needs alone, assuming constant rates.",
  "answer": [
   14.999999,
   15.000001
  ],
  "steps": [
   "Subtract rates: 1/6−1/10=1/15 per day. The reciprocal is 15 days."
  ],
  "source": "Local Folder",
  "origin": "GATE Forge Practice Workbook · Checkpoint",
  "format": "DPP"
 },
 {
  "id": "workbook:Q59",
  "topic": "prob",
  "type": "NAT",
  "marks": 2,
  "difficulty": "Medium",
  "title": "Q59 · Subject checkpoint Probability model",
  "stem": "Independent components fail with probabilities 0.1 and 0.2. Enter the probability that exactly one fails.",
  "answer": [
   0.25999900000000004,
   0.260001
  ],
  "steps": [
   "Use disjoint outcomes: first only has 0.1×0.8=0.08; second only has 0.9×0.2=0.18. Sum gives 0.26."
  ],
  "source": "Local Folder",
  "origin": "GATE Forge Practice Workbook · Checkpoint",
  "format": "DPP"
 },
 {
  "id": "workbook:Q60",
  "topic": "number",
  "type": "MCQ",
  "marks": 2,
  "difficulty": "Medium",
  "title": "Q60 · Subject checkpoint Arithmetic carry",
  "stem": "In signed 4-bit two’s-complement arithmetic, 0111+0011 wraps. Which statement is correct?",
  "choices": [
   "Result represents +10 with no overflow",
   "Result represents −6 with overflow",
   "Result represents −5 with no overflow",
   "Result represents −4 with overflow"
  ],
  "answer": [
   1
  ],
  "steps": [
   "Binary result is 1010. Its signed value is 10−16=−6. Adding two positive inputs yielded negative, so signed overflow occurred."
  ],
  "source": "Local Folder",
  "origin": "GATE Forge Practice Workbook · Checkpoint",
  "format": "DPP"
 },
 {
  "id": "workbook:Q61",
  "topic": "cache",
  "type": "NAT",
  "marks": 2,
  "difficulty": "Medium",
  "title": "Q61 · Subject checkpoint Address mapping",
  "stem": "A 16 KiB direct-mapped cache has 32-byte lines and byte addresses. What line index does byte address 16480 map to?",
  "answer": [
   2.999999,
   3.000001
  ],
  "steps": [
   "There are 512 lines. Block number is floor(16480/32)=515. Index 515 mod 512 is 3."
  ],
  "source": "Local Folder",
  "origin": "GATE Forge Practice Workbook · Checkpoint",
  "format": "DPP"
 },
 {
  "id": "workbook:Q62",
  "topic": "pointers",
  "type": "MCQ",
  "marks": 2,
  "difficulty": "Medium",
  "title": "Q62 · Subject checkpoint Pointer types",
  "stem": "For int a[3][4], which C expression has type pointer to an array of four int in the context shown?",
  "choices": [
   "a+1",
   "*(a+1)+1",
   "a[1][1]",
   "*(*(a+1)+1)"
  ],
  "answer": [
   0
  ],
  "steps": [
   "In a+1, a decays to a pointer to its first row (int (*)[4]). B is int pointer. C and D designate int elements."
  ],
  "source": "Local Folder",
  "origin": "GATE Forge Practice Workbook · Checkpoint",
  "format": "DPP"
 },
 {
  "id": "workbook:Q63",
  "topic": "paths",
  "type": "NAT",
  "marks": 2,
  "difficulty": "Medium",
  "title": "Q63 · Subject checkpoint MST versus shortest path",
  "stem": "Undirected edges A–B=2, B–C=2, A–C=3, C–D=1, A–D=9. Enter shortest path cost from A to D.",
  "answer": [
   3.999999,
   4.000001
  ],
  "steps": [
   "A→C→D costs 3+1=4. A→B→C→D costs 5. The direct A→D edge costs 9."
  ],
  "source": "Local Folder",
  "origin": "GATE Forge Practice Workbook · Checkpoint",
  "format": "DPP"
 },
 {
  "id": "workbook:Q64",
  "topic": "automata",
  "type": "MCQ",
  "marks": 2,
  "difficulty": "Medium",
  "title": "Q64 · Subject checkpoint Complement",
  "stem": "A DFA diagram omits the transition from one state on symbol b. To construct the complement over {a,b}, what is the reliable procedure?",
  "choices": [
   "Swap final states immediately",
   "Delete unreachable states only",
   "Complete with a nonaccepting sink, then swap final and nonfinal states",
   "Reverse every transition"
  ],
  "answer": [
   2
  ],
  "steps": [
   "The original machine must give a definite outcome on every input. Add a sink with loops for missing transitions, then complement acceptance."
  ],
  "source": "Local Folder",
  "origin": "GATE Forge Practice Workbook · Checkpoint",
  "format": "DPP"
 },
 {
  "id": "workbook:Q65",
  "topic": "opt",
  "type": "MCQ",
  "marks": 2,
  "difficulty": "Medium",
  "title": "Q65 · Subject checkpoint Liveness",
  "stem": "With no uses after the shown code, which assignment is dead in x=1; y=x+2; x=5; return y; ?",
  "choices": [
   "x=1 only",
   "y=x+2 only",
   "x=5 only",
   "None"
  ],
  "answer": [
   2
  ],
  "steps": [
   "The assignment x=5 reaches no use. The earlier x=1 supplies the live value used to compute y."
  ],
  "source": "Local Folder",
  "origin": "GATE Forge Practice Workbook · Checkpoint",
  "format": "DPP"
 },
 {
  "id": "workbook:Q66",
  "topic": "vm",
  "type": "NAT",
  "marks": 2,
  "difficulty": "Medium",
  "title": "Q66 · Subject checkpoint LRU trace",
  "stem": "Three frames start empty and use LRU. For references 1,2,3,1,4,1,2, how many page faults occur?",
  "answer": [
   4.999999,
   5.000001
  ],
  "steps": [
   "Faults at 1,2,3 initially, at 4 (evict 2), and at the final 2 (evict 3). The references to 1 after its first load are hits."
  ],
  "source": "Local Folder",
  "origin": "GATE Forge Practice Workbook · Checkpoint",
  "format": "DPP"
 },
 {
  "id": "workbook:Q67",
  "topic": "tx",
  "type": "MCQ",
  "marks": 2,
  "difficulty": "Medium",
  "title": "Q67 · Subject checkpoint Recovery ordering",
  "stem": "T2 reads a value written by T1 before T1 commits. T1 then commits, followed by T2. How should this dependency be classified?",
  "choices": [
   "Cascadeless and recoverable",
   "Recoverable but not cascadeless",
   "Nonrecoverable",
   "Strict because both commit"
  ],
  "answer": [
   1
  ],
  "steps": [
   "The writer commits before the dependent reader commits, so recovery ordering holds. The reader saw uncommitted data, so cascadelessness fails."
  ],
  "source": "Local Folder",
  "origin": "GATE Forge Practice Workbook · Checkpoint",
  "format": "DPP"
 },
 {
  "id": "workbook:Q68",
  "topic": "ip",
  "type": "NAT",
  "marks": 2,
  "difficulty": "Medium",
  "title": "Q68 · Subject checkpoint CIDR and hosts",
  "stem": "Using conventional IPv4 host counting, a /24 is split into eight equal subnets. Enter the count of usable host addresses per subnet.",
  "answer": [
   29.999999,
   30.000001
  ],
  "steps": [
   "Borrow three bits to obtain /27. Five host bits give 32 addresses. Excluding network and broadcast leaves 30."
  ],
  "source": "Local Folder",
  "origin": "GATE Forge Practice Workbook · Checkpoint",
  "format": "DPP"
 }
];

export const reviewedSources=[
 {
  "subject": "ga",
  "title": "Reasoning and verbal judgement",
  "source": "GATE 2027 General Aptitude syllabus",
  "url": "https://gate2027.iitm.ac.in/static/doc/GATE2027_Syllabus/GA_GATE2027_Syllabus.pdf",
  "access": "Official syllabus and workspace aptitude notes",
  "takeaway": "Separate language rules, quantitative models, logical necessity and spatial transforms. For necessary conclusions, search for one counterexample that satisfies the premises. For changes in percentage, convert each step to a multiplier on its own base.",
  "apply": "Use Analytical Aptitude first, then test the claim by building a countermodel before checking any options."
 },
 {
  "subject": "math",
  "title": "Bayes and distribution selection",
  "source": "Pishro-Nik open textbook Bayes rule and special distributions",
  "url": "https://www.probabilitycourse.com/chapter1/1_4_3_bayes_rule.php",
  "access": "Read the linked textbook and its worked derivation",
  "takeaway": "Bayes reverses a conditional by expressing the same joint event two ways. Compute the observed outcome across every branch first. Choose a distribution from what the experiment counts: fixed trials, waiting for the first success, a count in an interval, or a waiting time.",
  "apply": "Write a two-row table of priors, likelihoods and joint contributions before dividing. See the independent supplier example in the method labs."
 },
 {
  "subject": "math",
  "title": "Geometric view of linear algebra",
  "source": "Essence of linear algebra by 3Blue1Brown",
  "url": "https://www.3blue1brown.com/topics/linear-algebra",
  "access": "Read the chapter index and used the local Day 01 rank derivation",
  "takeaway": "A matrix transforms vectors. Independent pivot columns count the dimensions retained. The kernel collects inputs mapped to zero. An eigenvector keeps its direction up to scaling, so use the kernel of A minus λI to count independent eigenvectors.",
  "apply": "For any linear system, reduce the coefficient and augmented matrices. Rank difference detects inconsistency, and nullity counts free variables when the system is consistent."
 },
 {
  "subject": "digital",
  "title": "Minimization to implementation",
  "source": "NPTEL Digital Circuits and Systems",
  "url": "https://www.nptel.ac.in/courses/117106086",
  "access": "Reviewed the public course outline and the local Digital Logic workbook",
  "takeaway": "Start with a truth table, then choose minterms or maxterms, then implement. K-map neighbours differ in one coordinate. Eliminate changing variables inside each group. Carry, signed overflow, and clock timing are distinct checks.",
  "apply": "Use the Boolean and Number Representation drills consecutively, then explain why an unsigned carry bit cannot diagnose signed overflow."
 },
 {
  "subject": "coa",
  "title": "Timing a pipeline and mapping a cache",
  "source": "COA 2.0 Vishvadeep Gothi and the local architecture reference",
  "url": "https://www.youtube.com/playlist?list=PLG9aCp4uE-s0xddCBjwMDnEVyc523WbA2",
  "access": "Playlist title checked, with technical details from local COA notes",
  "takeaway": "Draw producer and consumer times before counting stalls. Then translate cycles to time with the actual pipelined clock. For caches, capacity determines sets only after block size and associativity are applied.",
  "apply": "Write the stage timing table, then solve a cache problem by writing offset, index and tag in that order."
 },
 {
  "subject": "prog",
  "title": "C pointer stride and scope",
  "source": "NPTEL Programming using arrays and pointers by Satyadev Nandakumar",
  "url": "https://nptel.ac.in/courses/106104128/lesson/333626",
  "access": "Reviewed the public lecture sequence and local Day 01 pointer experiments",
  "takeaway": "Declaring a pointer establishes its stride. An int pointer advances by one int and an int (*)[C] pointer advances by one row of C ints. Keeping a table of frame-local variables and shared static state makes recursion traces reproducible.",
  "apply": "Derive an address before running the tiny C example. Use the C trace lab to check whether the observed change is an element stride or row stride."
 },
 {
  "subject": "algo",
  "title": "Recurrence and algorithm selection",
  "source": "Design and Analysis of Algorithms playlist and local Algorithms notes",
  "url": "https://www.youtube.com/playlist?list=PL7DC83C6B3312DF1E",
  "access": "Playlist identity checked with recurrence patterns reviewed in the local notes and PYQ volume headings",
  "takeaway": "Choose the objective first: a minimum spanning tree minimizes tree cost, a shortest-path tree minimizes root distances. For recurrences, count calls and per-call work by depth before naming a theorem. A logarithmic factor at a polynomial tie must still be summed.",
  "apply": "Solve the recurrence drill with a level table, then choose a graph algorithm by testing its assumptions."
 },
 {
  "subject": "toc",
  "title": "Completing and complementing automata",
  "source": "GO Classes automata playlist and local TOC course index",
  "url": "https://www.youtube.com/playlist?list=PLIPZ2_p3RNHhXeEdbXsi34ePvUjL8I-Q9",
  "access": "Playlist metadata checked, with local TOC notes and the mistake log reviewed",
  "takeaway": "A DFA state needs an invariant about the prefix. A complement over the same alphabet requires a complete machine. Route missing transitions to a rejecting sink before swapping acceptance; the sink then accepts in the complement.",
  "apply": "Before complementing, run ε and a word that takes a missing transition. In decidability proofs, reduce the known hard problem to the proposed decider."
 },
 {
  "subject": "compiler",
  "title": "Predictive parsing and data flow",
  "source": "GATE Overflow parsing test and the linked code optimization course",
  "url": "https://gateoverflow.in/exam/139/go2019-compiler1-parsing",
  "access": "Read the public test outline and used the workspace compiler worked examples",
  "takeaway": "When a right side is nullable, fill the predictive table using FOLLOW. For data flow, decide what a fact means and whether it moves backward or forward. Liveness moves backward because later uses matter.",
  "apply": "Construct FIRST, FOLLOW and the table for a nullable grammar, then list leaders of a small three-address program."
 },
 {
  "subject": "os",
  "title": "One time line for memory access and eviction",
  "source": "GATE Overflow LRU problem with trace and NPTEL OS sequence",
  "url": "https://gateoverflow.in/371882/gate-cse-2022-question-54?show=371969",
  "access": "Read the linked PYQ discussion and checked its LRU reasoning against the local OS notes",
  "takeaway": "LRU updates recency on a hit. A TLB miss can do a page walk with no page fault. For serial lookup, list the hit and miss memory accesses separately, then weight them. A disk page fault belongs to a separate part of the model.",
  "apply": "Trace a fresh reference string in the method lab, then solve a three-level translation question closed-book."
 },
 {
  "subject": "db",
  "title": "Relational queries and schedule reasoning",
  "source": "GO Classes DBMS summary and GATE Overflow transaction schedule",
  "url": "https://db.gateoverflow.in/422806/gate-cse-2024-set-1-question-36",
  "access": "Checked playlist scope, read the selected schedule discussion and the local SQL and DBMS index",
  "takeaway": "A join creates rows before grouping. COUNT(column) ignores NULL, while COUNT(*) counts rows. For conflict serializability, add a directed edge for ordered conflicts on the same item. An isolated transaction can appear in any position allowed by the remaining ordering.",
  "apply": "For SQL, write surviving rows and group counts. For concurrency, draw the graph and list all topological orders rather than guessing one."
 },
 {
  "subject": "net",
  "title": "Separate network and transport constraints",
  "source": "Kurose and Ross lectures and knowledge checks",
  "url": "https://gaia.cs.umass.edu/kurose_ross/online_lectures.htm",
  "access": "Read the instructor materials and checked the local Networks notes and fragmentation error log",
  "takeaway": "Transmission delay depends on packet bits and link bit rate. Propagation depends on path length and signal speed. TCP combines a receiver limit and a congestion limit. IPv4 fragment offset counts earlier payload in eight-byte units.",
  "apply": "Compute both delays before adding them. For fragmentation, keep packet length, payload length, offset and more-fragments flag in separate columns."
 }
];
