type Segment = {at:number;title:string;notes:string[]};
type LectureNotes = {segments:Segment[];check:{question:string;answer:string}};
const part=(at:number,title:string,...notes:string[]):Segment=>({at,title,notes});
export const nptelNotes:Record<string,LectureNotes> = {
 ratLX4bQwe8:{
  segments:[
   part(0,'Precedence determines grouping','The lecture begins with assignment and addition. Read a = b + c as a = (b + c) because addition binds more tightly. Parenthesize the expression before tracing values.'),
   part(186,'Associativity breaks grouping ties','Multiplication, division and remainder have the same precedence. Their left associativity means d * e / f groups as (d * e) / f. Addition and subtraction are a lower group and also associate left to right. C assignment groups right to left.'),
   part(372,'Work from operators to a parse','List the operators, group the highest-precedence ones first, and break ties by associativity. Then apply value and type rules inside each group. Grouping still does not specify that C evaluates unrelated operands in a particular order.',
    'Example: with integer arithmetic, 4 + 7 * 3 % 5 becomes 4 + ((7 * 3) % 5), so the answer is 5. Treat % as a multiplicative-level operator even though its name is different.'),
  ],
  check:{question:'How does C group a = b = c + 1?',answer:'a = (b = (c + 1)). The addition binds before assignment, and assignments associate rightward.'},
 },
 qSGZzPZDs_M:{
  segments:[
   part(0,'Expressions can both compute and change state','The lecture separates an expression’s result from any update it performs. An assignment stores a value in its left operand and yields the assigned value. For a = 1, that means a becomes 1 and the expression has value 1. A comparison such as a == 1 instead checks equality.'),
   part(374,'Assignments inside conditions','Assignment expressions can deliberately be used where their values are tested, but it is easy to write one when you meant equality. To trace a condition, first apply its side effects, then check whether the resulting value is zero. The left operand of assignment must designate an object that can be modified.'),
   part(748,'Comma operator and sequencing','The comma operator evaluates its left operand, discards that value, then evaluates and yields its right operand. In (i+2, sum=sum−1), evaluating i+2 does not increment i. The assignment on the right changes sum and supplies the whole expression’s value.',
    'The lecture also uses commas to combine operations in loop clauses. Distinguish an actual comma expression from a comma separating arguments or declarations; the operator’s sequencing guarantee does not transfer to separators.'),
  ],
  check:{question:'If i=2 and s=8, what happens in (i+2, s=s−1)?',answer:'i is still 2. s becomes 7, and the complete comma expression evaluates to 7.'},
 },
 rNC9SSfQHDg:{
  segments:[
   part(0,'Set up the subtraction method for GCD','The lecture returns to Euclid’s algorithm for two positive integers. Subtracting the smaller from the larger preserves their common divisors. At each loop iteration the code needs the quantities in the expected order.'),
   part(115,'Swap without overwriting the old value','If a is smaller than b, put the old a in a temporary variable, assign b to a, and then move the temporary to b. Writing a=b and then b=a would leave both variables with the old value of b.'),
   part(345,'Trace and prove the loop','The lecture traces 16 and 9. Subtraction and reordering lead through pairs with the same gcd: (16,9), (9,7), (7,2), (5,2), (3,2), (2,1), then equal values at 1. Each subtraction strictly reduces the sum of the two positive inputs. The invariant is that their gcd remains unchanged. When the values coincide, that common value is the gcd.'),
  ],
  check:{question:'Why does subtracting b from a preserve gcd(a,b)?',answer:'A divisor of a and b divides a−b; a divisor of a−b and b also divides (a−b)+b=a.'},
 },
 '8TsCAWdf3qY':{
  segments:[
   part(0,'Arguments, local variables and returns','The lecture illustrates function execution with factorial. A function definition supplies the body and parameter names. Each call binds its own argument value and has local variables. Those locals are separate from the variables in its caller.'),
   part(306,'Trace the binomial-coefficient example','The demonstration computes factorial(n), factorial(k), and factorial(n−k) separately. Record which call is active, the argument, the loop counter, the running product and the return destination. In the example factorial(4) returns 24; each factorial(2) returns 2, giving 24/(2×2)=6.'),
   part(459,'Control transfer and resume','During a call the caller is paused. The callee updates its own state and returns a result. Control resumes at the caller’s saved continuation and the return value can be stored in a temporary. The lecture illustrates this by tracking what is active at each point in the sequence of calls.'),
  ],
  check:{question:'Does changing a factorial function’s local counter also change a same-named counter in its caller?',answer:'No. The calls have distinct local variables. The caller receives the value explicitly returned by factorial.'},
 },
 kQKpJ4bD8TA:{
  segments:[
   part(0,'Pages and physical frames','The lecture splits RAM into equal-sized page frames and the process address space into blocks of the same size. The operating system keeps a separate translation table for each process. Consecutive process pages can occupy nonconsecutive physical frames.',
    'The frame mapping changes the page-number portion of an address; the byte position within the page stays the same. That is how a program can keep using the same virtual address even when the operating system chooses different physical locations.'),
   part(230,'Translation overhead and sharing RAM','Looking up a page-table entry can add memory work before the intended load or store. A translation lookaside buffer caches recent translations. The lecture uses several resident processes to show how their physical frames can coexist and how translation must use the currently running process’s mappings.'),
   part(575,'Demand paging and the present bit','The whole process need not be loaded before it starts. In the illustrated scheme a nonresident block is backed by swap storage. A reference to such a block faults. The OS brings the block into a frame, records the frame number in the table, and sets the present bit.',
    'Trace the first reference to block 5 as illustrated: the entry initially says absent. The handler places it in frame 1 and changes the entry to present. The next legal reference can use frame 1 while the block remains resident. A TLB miss can occur even when a page is present.'),
   part(920,'Replacement and the dirty bit','When no frame is free, the OS must choose a victim and account for the old page’s mappings. A dirty victim’s backing copy is stale, so its updated contents must be written before the frame is reused. An unchanged victim backed by disk can often be discarded without a write.',
    'The page table also records permissions. The fact that a page exists in RAM does not make a write legal. Separate translation, residency, and permissions when explaining a fault.'),
  ],
  check:{question:'A translation misses in the TLB. The page-table entry says present and writable. Must the OS read the disk?',answer:'No. The translation can be obtained from the page table. A page fault for nonresidency is a different event.'},
 },
 hhKRbc1QAjs:{
  segments:[
   part(0,'From executable to virtual addresses','The lecture starts with how an executable gives the OS information about the process layout. The OS sets up the virtual address space, and the MMU translates the virtual addresses issued by the CPU. The page-table pointer identifies which process’s translation structures to use.'),
   part(460,'Single-level lookup','The worked address split uses a 32-bit virtual address with 4 KiB pages. An offset requires 12 bits, leaving a 20-bit page number. Index the process’s table, read the physical frame number, then combine it with the original 12-bit offset.',
    'A flat 20-bit table has 1,048,576 entries even when only a small fraction of the virtual space is used. With 4-byte entries that is 4 MiB per full table.'),
   part(575,'Two-level lookup','The lecture splits the page number into a directory index and a page-table index, ten bits apiece in the example. The directory entry points to one second-level table; the second entry gives the physical frame. The last 12 bits select the byte.',
    'A directory or second-level table with 1,024 four-byte entries fits on one 4 KiB page. The second-level tables can be allocated for used regions and need not be physically contiguous with each other. Each one covers 4 MiB of virtual addresses.'),
   part(805,'First reference and restart','The OS can create a process with incomplete mappings and little or none of its data resident. If the MMU faults, the handler checks whether the address is legal, obtains a frame and loads or prepares the page, and updates the entry. The CPU then reissues the instruction so translation can succeed.'),
  ],
  check:{question:'How many bytes does a flat page table require in the lecture’s 32-bit, 4 KiB-page example if entries are four bytes?',answer:'There are 2²⁰ entries. The table needs 2²² bytes, or 4 MiB.'},
 },
 GoI8xYCESiw:{
  segments:[
   part(0,'Segment selector and offset','Segmentation groups an address space into logical regions such as code and data. A logical address names a segment and an offset within it. A descriptor gives information such as where the segment starts and how large it is.'),
   part(115,'Descriptor lookup','Use the selector to find the descriptor in the segment descriptor table. Check permissions and the segment limit, then add the segment base to the offset to get a linear address. A numerically plausible base-plus-offset result does not excuse an out-of-bounds offset.'),
   part(345,'Segmentation followed by paging','In the x86 example, segmentation produces a linear address. Paging then translates that address to a physical address. The code-segment selector is associated with CS; selectors used for other segments tell the processor which descriptor to consult.',
    'Work the two stages separately in a problem. First compute base plus offset. Then use the linear address’s directory and table indices to find the frame; preserve the offset within the page.'),
  ],
  check:{question:'When segmentation and paging are both enabled in the lecture’s x86 example, does adding the segment base directly give the RAM address?',answer:'No. It gives a linear address. Paging still has to translate that address.'},
 },
 '2OobPx246zg':{
  segments:[
   part(0,'The xv6 segmentation setup','The 32-bit x86 xv6 example sets up kernel code, kernel data, user code and user data descriptors. Kernel and user entries have different privilege levels and access attributes. Their broad, base-zero mappings leave most address-space organization to paging.'),
   part(460,'Installing the descriptor table and translating pages','The OS loads the GDT register so the processor can find the descriptors. The discussion then returns to two-level paging: directory index, page-table index, in-page offset. Keep the descriptor-table register separate from the page-directory register.'),
   part(575,'Kernel virtual-address regions','The lecture walks through xv6’s split between user addresses and kernel addresses. For directly mapped physical RAM the kernel can use an offset from the kernel base to convert between addresses. Kernel text and writable data have different permission requirements. The device region is mapped separately.'),
   part(1150,'Creating mappings and allocating pages','The page-directory walk locates the relevant second-level table and can allocate it if permitted and absent. The mapping routine fills entries with physical addresses and permissions. Free physical pages are maintained as a linked list; allocation removes a page and freeing puts it back.'),
  ],
  check:{question:'What differs between a page-directory walk and the free-page allocator?',answer:'The walk navigates translation tables and can request a page for a missing table. The allocator supplies or reclaims physical pages from the free list.'},
 },
 a2LQbb82EZM:{
  segments:[
   part(0,'Process cloning and fork return values','The operating system creates a child from the parent. The child receives process bookkeeping, its own page-table mapping and kernel stack, and becomes eligible to run. Execution can resume after the same fork call in two processes. In the parent the call returns the child PID; in the child it returns zero.'),
   part(460,'Shared pages and copy-on-write','The lecture contrasts a process’s virtual layout with its physical backing. Initially the parent and child can share pages. To maintain isolated address spaces, a first write to a copy-on-write page triggers creation of a private copy. A change to a child’s ordinary variable does not change the corresponding value in the parent.'),
   part(805,'exec and the process tree','In the shown fork-then-exec pattern the child takes the zero-return branch. A successful exec loads a different program into that process’s address space and starts it at its entry point. It keeps the child’s identity. The system’s process tree grows through process creation, while exec changes what a process runs.'),
   part(1265,'Exit, wait, zombies and orphans','A process can terminate voluntarily or in response to a signal. The terminating process leaves enough metadata for its parent to collect the result. A zombie has exited and has not been reaped. An orphan may still be running after its parent exits; the lecture’s xv6 example has init adopt it and arrange for collection later.'),
  ],
  check:{question:'After a successful fork followed by exec in the child, how many process identities are present?',answer:'Two, assuming neither exits. The successful exec replaces the child’s program image and keeps the child’s PID.'},
 },
 pdmDeWCHaH0:{
  segments:[
   part(0,'CPU utilization and blocking','Running one job until completion leaves the CPU idle if the job has to wait for input. Switching to another ready process during the wait gives useful work to the CPU. The blocked process can resume where it left off when its event arrives.'),
   part(460,'Time sharing and multiple processors','A time-sharing system allocates short quanta so several processes can make progress during the same interval. On one core only one executes at an instant. On a multiprocessor, different cores can actually execute different work at the same time.'),
   part(920,'Synchronization and scheduling goals','Concurrent tasks can simultaneously need a shared resource. Locks limit access while another task uses it. The scheduler also balances goals such as responsiveness and priority; always favoring high-priority work can delay low-priority work indefinitely.'),
   part(1380,'Isolation and mediated access','The lecture distinguishes user and kernel privileges. User applications invoke system calls for protected services, such as device access. The OS must isolate processes and check which users can read, write, or execute resources. File permission and CPU execution mode address different parts of that design.'),
  ],
  check:{question:'Can two processes be concurrent on a single core?',answer:'Yes. Time sharing allows their work to overlap in elapsed time, even though only one runs on the core at an instant.'},
 },
 cTSV4bYoxIw:{
  segments:[
   part(0,'First normal form','Examine each attribute against the domain used by the data model. A field holding a repeating collection or nested relation violates the normal form discussed here. A field may have internal structure and still count as one value if the model treats it as atomic.'),
   part(256,'Full dependence and partial dependence','Test whether every attribute in a candidate key is needed to determine a nonprime attribute. If a proper subset of a candidate key can already determine it, the relation fails 2NF. The lecture contrasts partial dependence with a chain such as roll number determining department and department determining its head.'),
   part(640,'The ID and project example','Use the composite key (ID, project ID) as the unit of analysis. A person’s name depends on ID alone, so adding the project ID to that determinant is redundant. Moving the person facts out of the project-participation rows avoids repeating the same name for each project.'),
  ],
  check:{question:'R(S,P,N) has candidate key SP and dependency S→N. Why does it fail 2NF?',answer:'N is nonprime and S is a proper subset of the candidate key SP.'},
 },
 td7RnhbKBPU:{
  segments:[
   part(0,'Transitive dependence','The lecture moves from partial dependencies to chains through an intermediate attribute. If the key identifies a project ID and project ID identifies project name, the project name can be stored once with its own identifier rather than repeated with every record carrying that project.'),
   part(234,'Decompose and identify the new keys','Write the dependencies before decomposition. Split the repeated project details from the rows that identify people and their projects. Verify the relevant keys in each resulting relation; the old key need not be the key of both new relations.'),
   part(468,'Exam checklist','First check the attributes for atomicity. Then check whether a key subset determines a nonprime attribute. Finally use the 3NF criterion for each nontrivial dependency X→A: either X is a superkey or A is prime. The formal criterion handles overlapping candidate keys more reliably than a slogan about transitive dependence.'),
  ],
  check:{question:'Can a 3NF relation have a nontrivial dependency whose determinant is not a superkey?',answer:'Yes, if the dependent attribute is prime. BCNF would reject that dependency.'},
 },
 BajbVVTlSJg:{
  segments:[
   part(0,'The tighter BCNF condition','For every nontrivial functional dependency X→Y, BCNF requires X to be a superkey. This removes the prime-attribute exception allowed by 3NF. Determine keys by attribute closure before deciding whether a given determinant is allowed.'),
   part(194,'Decompose on a violating dependency','The lecture uses ID, lot area and district to discuss splitting on a nonkey determinant. The standard binary split for a violation X→Y is X∪Y and R−(Y−X). Their intersection contains X, which determines the first component. That is why this particular split is lossless.'),
   part(291,'Lossless join and preservation are separate','The lecture compares candidate splits and warns that design goals can conflict. Test the join of each split independently from whether the original dependencies can be enforced without joins. Standard BCNF decomposition can be made lossless; it need not preserve every dependency. Do not infer either property solely from the normal form of the individual tables.'),
   part(485,'Anomalies outside simple dependencies','The course-and-teacher discussion motivates why normalization by functional dependencies alone can leave redundancy. If two facts can vary independently for a key, a relation may repeat their combinations. The next lesson treats multivalued dependencies.'),
  ],
  check:{question:'For the standard BCNF split on X→Y, what makes that particular split lossless?',answer:'The shared attributes include X, and X functionally determines X∪Y, the first component.'},
 },
 '7mrfiGf69fA':{
  segments:[
   part(0,'Transactions and ACID','The lecture uses a transfer between two balances as one logical action. Atomicity makes debit and credit succeed together or be undone. Consistency means a correct transaction preserves application invariants, such as the sum of balances. Isolation governs interaction with concurrently executing transactions; durability protects committed results after failures.'),
   part(322,'Conflicting operations','A named database item can have different granularities. Operations of different transactions conflict on the same item when at least one is a write: write–read, read–write and write–write. Two reads of the same item can commute.'),
   part(644,'Lost updates and temporary updates','A lost update can occur when both transactions compute from the same old value and a later write overwrites the other result. A temporary update becomes a dirty read when another transaction observes the change before commit. If the writer aborts, the reader used a value that should no longer exist.'),
   part(966,'Failure and recovery responsibilities','The lecture distinguishes system crashes and other transaction failures. Recovery must determine which effects belong to completed work and which need reversal. Keep failure handling distinct from concurrency control, even though both influence the actions permitted on a schedule.'),
  ],
  check:{question:'Which ACID properties cover a half-applied transfer and a committed transfer lost after a crash?',answer:'Atomicity covers the first. Durability covers the second.'},
 },
 SHO9eeWxPxY:{
  segments:[
   part(0,'Flow control versus congestion control','The network can have less spare capacity than the receiving application’s buffer suggests. The receive window protects the receiver from overflow. The congestion window limits outstanding data based on evidence about the path. A sender obeys both bounds.'),
   part(319,'Congestion feedback and AIMD','A TCP sender sees acknowledgments and loss signals from end to end. In the usual model, sustained successful delivery allows additive window increases. A congestion indication causes a multiplicative reduction. The goal is to use available capacity without continuing to overload queues.'),
   part(957,'How slow start reaches a useful window','A linear increase from one segment can take too long on a high-capacity path. Slow start grows rapidly while the window is small, roughly doubling per RTT in the simple exam model. Then congestion avoidance grows more slowly. Example: one segment grows to 2, 4, and 8 over three successful slow-start rounds.'),
   part(1276,'Loss, duplicate ACKs and retransmission','A receiver that gets packets beyond a missing piece repeats the ACK for the next expected sequence position. Several duplicate ACKs can give the sender evidence to retransmit before its timer expires. A single duplicate can result from reordering, so it is weaker evidence.'),
   part(1595,'Recovery around a gap','TCP uses cumulative ACKs. When the missing segment arrives and closes the gap, an ACK can advance over data the receiver already buffered. In a Tahoe or Reno exam question, identify the specified variant and event before assigning the new window or threshold.'),
  ],
  check:{question:'A TCP receiver repeats an ACK while receiving later bytes. What does that repeated ACK number mean?',answer:'It indicates the next byte still expected in sequence, so it identifies the start of the gap in cumulative delivery.'},
 },
};
