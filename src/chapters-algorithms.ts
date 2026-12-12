export const algorithmsChapters=String.raw`@complexity
I¦Count how work grows when input doubles. The number of loops says little on its own. Inspect the work done at each index, then sum. Recursive calls also use stack memory, measured by the longest active chain rather than the total call count.¦Code → cost per index → sum → tight bound\nCalls → maximum active frames → stack space
F¦Asymptotic bounds¦asymptotic;big O;big theta;worst case¦$f\in O(g)$ if $0\le f(n)\le cg(n)$ eventually. Reverse the comparison for $\Omega$ and require both for $\Theta$. Worst-case running time maximizes over all inputs of a given size.¦Choose an input size threshold.¦Bound the dominant terms using constants.¦Establish both directions for a tight bound.
F¦Loop and recurrence sums¦harmonic sum;recurrences;recurrence relation¦$\sum_{i=1}^n i=\Theta(n^2)$ and $\sum_{i=1}^n 1/i=\Theta(\log n)$. Expand $T(n)=T(n-b)+f(n)$ over decreasing arguments until reaching a base.¦Write the inner count for each outer index.¦Sum over the actual range of indices.¦For recursive code, include each toll and any cost of the leaf calls.
C¦Outer values¦Work each¦Total
C¦1,…,n¦i¦$\Theta(n^2)$
C¦1,…,n¦$\lfloor n/i\rfloor$¦$\Theta(n\log n)$
C¦1,2,4,…¦i¦$\Theta(n)$
T¦Double i starting at 1 for n=8. The inner loop takes i iterations.¦i=1: cumulative 1.¦i=2: cumulative 3.¦i=4: cumulative 7.¦i=8: cumulative 15, a geometric sum.
X¦O is only an upper bound. Amortized cost bounds a sequence, while average cost depends on an input distribution.¦For serial recursive calls, space depends on active frames, including temporary storage still live while a child runs.
P¦Dependent loops¦The inner limit depends on i.¦Count per index.¦Write the resulting sum.¦Bound using a standard series.¦For i=1..n and j=i,2i,…≤n, count executions.¦Each i gives $\lfloor n/i\rfloor$.¦Total lies between $nH_n-n$ and $nH_n$.¦Both bounds imply $\Theta(n\log n)$.
P¦Decrease-by-one recurrence¦The child argument is n−1.¦Expand to the base.¦List each toll once.¦Simplify the sum.¦T(1)=1, T(n)=T(n−1)+2n.¦Expansion gives $1+2\sum_{i=2}^n i$.¦Summing integers gives $1+n(n+1)-2$.¦Thus $T(n)=n(n+1)-1$ and grows quadratically.
P¦Recursive space¦Two or more calls run sequentially.¦Find maximum active depth.¦Sum frame sizes along the active path.¦Include live auxiliary allocations.¦Two half-size calls, each frame constant space. Find peak stack.¦A path halves argument each step.¦There are $\Theta(\log n)$ frames at peak.¦Thus stack space is $\Theta(\log n)$ even with $\Theta(n)$ total calls.
R¦Is $n\log n$ in $O(n^2)$?¦Yes.
R¦What can prove a lower bound on worst case?¦A family of inputs meeting the bound for all sufficiently large sizes.
R¦Can an exponential call tree use linear stack?¦Yes, with sequential siblings and linear depth.
@divide
I¦Divide-and-conquer splits a large instance and combines solutions. Think of each tree level as an invoice. Some algorithms pay mostly for the root, some pay the same on all levels, and some pay mostly for the leaves.¦Level i → a^i calls of size n/b^i\nLeaves → n^(log_b a)
F¦Master theorem¦master theorem;recursion tree;divide and conquer¦For $T(n)=aT(n/b)+f(n)$ put $d=\log_ba$. If $f=O(n^{d-\epsilon})$, $T=\Theta(n^d)$. If $f=\Theta(n^d\log^k n)$ with $k\ge0$, $T=\Theta(n^d\log^{k+1}n)$. If $f=\Omega(n^{d+\epsilon})$ and $af(n/b)\le cf(n)$ eventually for $c<1$, $T=\Theta(f(n))$.¦Compute the $a^i$-call cost per level.¦For polynomial toll the ratio of levels is constant.¦Leaves, equal-level sum and root respectively dominate the three cases.
F¦Merge cross-pair counting¦merge sort;merge;inversions¦An inversion has $i<j$ and $A_i>A_j$. When a right-half element precedes the smallest remaining left element in a sort merge, add the remaining left length.¦Partition into left, right and crossing pairs.¦Count inside the halves recursively.¦Sorted halves allow one comparison to certify a whole suffix of left inversions.
C¦2 calls on n/2, toll¦Trend¦Growth
C¦1¦Leaves dominate¦$\Theta(n)$
C¦n¦Equal levels¦$\Theta(n\log n)$
C¦$n^2$¦Root dominates¦$\Theta(n^2)$
T¦Trace merge inversion counting on [4,1,3,2].¦Left sorts to [1,4], count 1.¦Right sorts to [2,3], count 1.¦Emit 1, then 2 and 3 both add a crossing inversion with 4. Total 4.
X¦Unequal subproblems fall outside standard Master form. A logarithmic factor is not a polynomial gap.¦Ties add no strict inversion. Selecting the left element first on ties preserves stability.
P¦Choose Master case¦Uniform child sizes and specified toll.¦Identify a,b,f.¦Compare toll with $n^{\log_b a}$.¦Apply the matching conditions.¦$T(n)=4T(n/2)+n^2\log n$.¦Critical exponent is 2.¦Toll is critical polynomial times log, so k=1.¦Result $\Theta(n^2\log^2 n)$.
P¦Bound unequal splits¦Different fractions but total work conserved.¦Bound each level's work.¦Count full levels for a lower bound.¦Use longest path for an upper bound.¦$T(n)=T(n/4)+T(3n/4)+n$. Ignore rounding.¦Sum of active sizes is at most n at each level.¦It equals n on the first $\Theta(\log n)$ full levels.¦Longest depth is also logarithmic, so $\Theta(n\log n)$.
P¦Count merge inversions¦Two sorted halves are given.¦Scan each half from its start.¦On a smaller right element count all remaining left values.¦Skip equal values in inversion tally.¦Find crossings for [1,4,6] and [2,4,5].¦2 is below 4 and 6, adding 2.¦Right 4 is below 6 only, adding 1.¦5 is below 6, adding 1. Total 4.
R¦How many leaves in a balanced a-way recursion?¦$\Theta(n^{\log_b a})$ for shrink factor b and a constant base.
R¦What must hold in Master case 3?¦A polynomially larger toll and regularity inequality.
R¦How can merge sort be stable?¦Choose left items first on equal keys.
@dp
I¦Name each recurring decision using just the information that changes the feasible choices ahead. Solve each named state once. A valid recurrence partitions all feasible solutions by a decision, and a valid evaluation order solves every dependency first.¦State meaning → optimal choice → earlier state\nBase cases → evaluation order → answer
F¦Optimal substructure and cost¦dynamic programming;optimal substructure;memoization;tabulation¦A recurrence combines optimal subsolutions. Overlap lets distinct decision paths share a computed state. Runtime sums transition work over visited states.¦Define the state before writing its recurrence.¦Partition feasible solutions by their first or last decision.¦Use a decreasing measure so dependencies terminate.
F¦0/1 and unbounded knapsack¦knapsack;0/1 knapsack;unbounded knapsack¦$D_i(w)=\max(D_{i-1}(w),v_i+D_{i-1}(w-w_i))$ when the item fits. Space can be one row with descending capacity. Time is $O(nW)$, pseudo-polynomial.¦Skip the item or take it once.¦If taken, read from the previous row.¦Visit larger w first so the smaller source is still old. Ascending order permits reuse.
F¦Prefix and interval DP¦longest common subsequence;matrix chain multiplication¦LCS uses $L[i,j]=1+L[i-1,j-1]$ for equal final characters, or $\max(L[i-1,j],L[i,j-1])$ otherwise. For matrix chains, $M[i,j]=\min_k(M[i,k]+M[k+1,j]+p_{i-1}p_kp_j)$.¦Use empty prefixes as zero bases for LCS; deleting one last symbol suffices when they differ.¦For matrix chains, enumerate the last multiplication's split k.¦Fill smaller intervals first; a single matrix has cost zero.
C¦Problem¦State¦Time
C¦Knapsack¦Items × capacities¦$O(nW)$
C¦LCS¦Two prefix lengths¦$O(mn)$
C¦Matrix chain¦Endpoints¦$O(n^3)$
T¦Trace capacity 5, items (weight,value) (2,3),(3,4), one row.¦After first item row is [0,0,3,3,3,3].¦At w=5, second item reads old D[2]=3 so value becomes 7.¦At w=4 and w=3 it reads D[1] and D[0] respectively, giving 4.¦Final row [0,0,3,4,4,7].
X¦Exact-weight maximization needs impossible states, usually $-\infty$. At-most-weight can permit selecting nothing.¦LCS allows gaps. Matrix-chain order changes computation cost, while matrix order stays fixed.
P¦Compressed loop direction¦Old versus new item row.¦Write the dependency.¦Check which source slot the update reads.¦Choose order preserving source semantics.¦One item weight 2 value 5, capacity 4. Compare update orders.¦Descending w=4 sees old D[2]=0.¦Ascending w=4 sees new D[2]=5.¦Descending yields 5; ascending reuses the item and yields 10.
P¦LCS table and reconstruction¦Two strings and a subsequence request.¦Initialize zero borders.¦Fill by trailing-character cases.¦Backtrack a valid sequence.¦Find an LCS of ABC and BAC.¦Row A over B,BA,BAC is 0,1,1.¦Rows AB and ABC are 1,1,1 and 1,1,2.¦Match C, then choose A or B. AC and BC have length 2.
P¦Matrix-chain split¦Compatible multiplications and dimensions.¦Write dimension endpoints.¦Compare last splits.¦Preserve the cheapest parenthesization.¦Dimensions 10×30,30×5,5×60. Minimum scalar operations?¦(AB)C costs 1500+3000=4500.¦A(BC) costs 9000+18000=27000.¦Use (AB)C for 4500.
R¦Does optimal substructure imply greedy choice?¦No. Multiple candidate transitions may need comparison.
R¦Why is O(nW) pseudo-polynomial?¦W can be exponential in its bit length.
R¦What fill order works for matrix chains?¦Increasing interval length.
@traverse
I¦A traversal maintains a boundary between discovered vertices and unvisited neighbors. BFS uses a queue to expand layers. DFS uses a stack to follow a branch, finishing each vertex only after its descendants are processed.¦BFS → discover at enqueue → expand layers\nDFS → enter → descend → finish
F¦BFS shortest paths¦BFS;breadth first search;unweighted shortest path¦A first discovery from u sets $d[v]=d[u]+1$. FIFO exposes vertices in nondecreasing distance for unweighted edges.¦Start source at distance 0.¦All distance-d vertices expand before distance d+1.¦A shorter path would have discovered the target from an earlier layer.
F¦DFS and topological order¦DFS;depth first search;topological sort;back edge¦Discovery/finish intervals are nested or disjoint. A back edge to an active ancestor in a directed graph witnesses a cycle. Reverse finish order is topological for a DAG.¦Mark active at entry.¦An edge to an active ancestor closes a tree path into a cycle.¦When there are no back edges every edge points to an earlier-finishing vertex.
C¦Representation¦All-vertex traversal
C¦Adjacency list¦$O(V+E)$
C¦Adjacency matrix¦$O(V^2)$
T¦BFS from A with A→B,C; B→D; C→D,E.¦Pop A and enqueue B,C at distance 1.¦Pop B and enqueue D at distance 2.¦Pop C, skip discovered D, enqueue E at 2.¦Pop D then E. Visit order A,B,C,D,E.
X¦Neighbor order can change the traversal or BFS parent without changing BFS distances.¦In undirected DFS ignore the reverse of the tree-parent edge for cycle detection.
P¦Distance and path¦Unweighted graph with a source.¦Enqueue and mark source.¦Set distance and parent on each first discovery.¦Follow parents back.¦Using the graph above, give the selected path to D.¦A discovers B before C.¦B discovers D, setting d[D]=2.¦D keeps B as parent, yielding A,B,D.
P¦Cycle via DFS¦Directed edges and active-stack states.¦Mark active when entering.¦Find edge to an active ancestor.¦Close the tree path with that edge.¦A→B, B→C, C→B. Topological order?¦DFS from A follows B then C.¦C→B sees B active.¦Cycle B→C→B rules out an order.
P¦Count topological orders¦Several zero-indegree choices.¦Compute indegrees.¦Branch on each eligible next vertex.¦Count complete removals.¦A→C, B→C, C→D. How many orders?¦A and B can occur in either order.¦C needs both, then D needs C.¦Two valid orders.
R¦Does BFS solve weighted shortest paths?¦Equal positive weights suffice. Unequal weights can invalidate a BFS path.
R¦Why mark on enqueue?¦It prevents duplicate queue entries and preserves first discovery.
R¦What DFS test gives a directed cycle?¦An edge to an active ancestor.
@paths
I¦Shortest paths minimize distance from a source. An MST minimizes total weight spent connecting every vertex. Relaxation improves a known route. A cut argument certifies that a cheap edge crossing between components can belong to an optimum spanning tree.¦Shortest paths → relax d[u]+w(u,v)\nMST → cut → cheapest safe edge → merge components
F¦Weighted shortest paths¦Dijkstra;Bellman Ford;shortest path;Floyd Warshall;negative cycle¦Relax by $d[v]\gets\min(d[v],d[u]+w(u,v))$. Dijkstra requires nonnegative weights. Bellman–Ford guarantees paths with up to k edges after k full passes. An extra improvement after V−1 passes detects a reachable negative cycle. Floyd–Warshall admits allowed intermediates one at a time.¦Each finite estimate is a real path or walk.¦Nonnegative weights justify settling the minimum estimate.¦For Bellman–Ford, simple paths have at most V−1 edges when no reachable negative cycle is needed.
F¦Cut and cycle properties¦minimum spanning tree;Kruskal;Prim;cut property¦The lightest edge across a cut respecting already chosen edges is safe. A unique heaviest edge of a cycle belongs to no MST. Distinct edge weights imply uniqueness.¦Add the light edge to an MST lacking it.¦The new cycle has some other edge crossing that cut.¦Swap it out. Cost does not increase and the result spans.
C¦Algorithm¦Typical time¦Model
C¦Dijkstra¦$O((V+E)\log V)$¦Binary heap, nonnegative weights
C¦Bellman–Ford¦$O(VE)$¦Detect reachable negative cycles
C¦Kruskal¦$O(E\log E)$¦Undirected edges, sort then union
C¦Floyd–Warshall¦$O(V^3)$¦All vertex pairs
T¦Dijkstra: S→A=5, S→B=2, B→A=1, A→C=3, B→C=8.¦Settle S; estimates A=5, B=2.¦Settle B; A drops to 3 and C becomes 10.¦Settle A; C drops to 6.¦Settle C at 6. Follow parents S→B→A→C.
X¦A negative edge can invalidate Dijkstra even without a cycle. Both Prim and Kruskal allow negative weights.¦Repeated weights alone do not imply nonunique MSTs, and MST paths can differ from shortest paths.
P¦Trace shortest distances¦Weighted source graph.¦Initialize source.¦Repeatedly settle and relax.¦Follow target predecessors.¦S→A=8, S→B=1, B→A=2, B→T=9, A→T=3. Find d[T].¦S then B settle, yielding A=3 and T=10.¦A settles and improves T to 6.¦Path S,B,A,T costs 6.
P¦Kruskal tree¦Undirected weighted edges.¦Sort by edge weight.¦Join different components only.¦Stop at V−1 and sum.¦AB=1, BC=2, AC=3, CD=4, AD=5.¦Add AB and BC.¦Skip AC because it closes a cycle.¦Add CD. Total weight 7.
P¦Negative-edge counterexample¦A late negative edge reaches a settled vertex.¦Run the nonnegative greedy order.¦Find the ignored improvement.¦Compute the true path cost.¦S→A=2, S→B=5, B→A=−4. Why does settlement fail?¦A settles at 2 before B.¦B offers cost $5-4=1$ to A.¦The true cost 1 is found by relaxing after reaching B, as Bellman–Ford does.
R¦What does Bellman–Ford's extra pass check?¦Whether a reachable estimate still improves.
R¦How many edges in an MST?¦V−1 for a connected graph.
R¦How are shortest paths found in a weighted DAG?¦Process vertices in topological order, relaxing each outgoing edge once.`;
