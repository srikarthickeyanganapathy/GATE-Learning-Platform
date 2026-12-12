"""Assemble the PDF lecture index for Forge from cached public metadata."""
from pathlib import Path
import json
import re

PROJECT = Path(__file__).resolve().parents[1]
CACHE = PROJECT / ".workspace-index/youtube-review"
LABELS = {
    "Operating System":"os","Computer Organization and Architecture (COA)":"coa",
    "Computer Network (CN)":"net","Compiler Design (CD)":"compiler","Theory of Computation (TOC)":"toc",
    "C-Programming":"prog","Data Structures (DS)":"prog","Algorithms":"algo","Algorithm":"algo",
    "Digital Logic":"digital","Database Management System (DBMS)":"db","Discrete Mathematics":"math",
    "Linear Algebra (LA)":"math","Probability":"math","Calculus":"math","Aptitude":"ga",
}
DIRECT = {
    "zb6vXpZVo1E":"sql","Yp8AcoLAO_o":"automata","PjoTWbeUygM":"automata","tdrGbsjQmDQ":"closure",
    "0eq9n5Yzyfo":"closure","BYnZ6T2bHJI":"automata","pIm7BPt-bJ4":"automata","7vdSWFVKzZg":"linear",
    "_nuQwy9DGmw":"prob","PLIPZ2_p3RNHjweUdD-fgcdD-oMiylqE9t":"normal","PLIPZ2_p3RNHgXosiQv-gL1PvJkcHokW1p":"tm",
}
EXTRA = {
    "automata":"finite automata|Kleene star|string concatenation|language operations|Arden|minimisation|minimization",
    "closure":"pumping lemma|non closure|complement of language|closure properties",
    "tm":"Rice|countability|Cantor|halting problem|diagonalization|language hierarchy",
    "normal":"functional dependency|normal forms|candidate key|lossless|Armstrong|chase",
    "tx":"conflict serializability|view serializability|two phase locking|recoverable schedule",
    "vm":"page table|page fault|paging|page replacement|page size|virtual memory",
    "ipc":"critical section|producer consumer|Peterson|semaphore|race condition",
    "pointers":"pointer arithmetic|recursion in c|programming in c|call by value",
    "cache":"direct mapping|cache memory|set associative|memory hierarchy",
    "transport":"congestion control|slow start|transport layer|udp|tcp",
    "ip":"classless addressing|subnet mask|longest prefix|fragmentation",
    "linear":"eigenvector|determinant|linear transformation|vector space|basis|gaussian elimination",
    "discrete":"propositional logic|predicate logic|recurrence relations|combinatorics|group theory|graph theory|set theory|onto functions",
    "prob":"random variable|conditional probability|Markov inequality|expectation|Bayes",
    "calculus":"calculus|derivative|continuity|integration|integrals|mean value",
    "boolean":"boolean algebra|K map|minterms|maxterms|Karnaugh",
    "combinational":"multiplexer|decoder|combinational circuit|adder",
    "sequential":"flip flop|counter design|sequential circuit|latch",
}
NOT_SUBJECT = {"@anjc24","7bT7_h3atZQ","9HAxjug36wA","PLIPZ2_p3RNHjAbV4FsxJLaNaeor4obdV9"}
OVERRIDE_MATH = re.compile(r"discrete mathematics|propositional logic|group theory|set theory|combinatorics|graph theory|recurrence relations",re.I)


def norm(text):
    return " "+" ".join(re.findall(r"[a-z0-9]+",text.lower()))+" "


def syllabus():
    topics = {}
    for line in (PROJECT/"src/syllabus.ts").read_text(encoding="utf-8").splitlines():
        s = re.match(r" \['(\w+)','",line)
        if s:
            subject=s[1]
        t = re.match(r"  '(\w+)\|([^|]+)\|([^|]+)\|([^']+)'",line)
        if t:
            topic,title,subs,aliases=t.groups()
            terms=[title,*subs.split(";"),*aliases.split(","),*EXTRA.get(topic,"").split("|")]
            topics[topic]=(subject,[norm(term) for term in terms if len(term.strip())>=3])
    return topics


TOPICS=syllabus()


def match_topics(text, subjects):
    hay=norm(text)
    scores=[]
    for topic,(subject,terms) in TOPICS.items():
        if subjects and subject not in subjects:
            continue
        score=max((len(term) for term in terms if term in hay),default=0)
        if score:
            scores.append((score,topic))
    return [t for score,t in sorted(scores,key=lambda item:-item[0])[:3] if score>=5]


def clip_title(title):
    return " ".join(title.split()).strip()


def video(data, source_title, subjects, key):
    title=clip_title(data.get("title") or source_title or key)
    markers=data.get("chapters",[])
    matched=match_topics(title,subjects) or match_topics(" ".join(item["title"] for item in markers),subjects)
    if key in DIRECT:
        matched=[DIRECT[key],*filter(lambda t:t!=DIRECT[key],matched)]
    entry=dict(id=key,title=title,topics=matched,metadataChecked=bool(data.get("title")),
               available=data.get("reason")=="Request failed" or data.get("status")!="Unavailable")
    if data.get("seconds"):
        entry["seconds"]=data["seconds"]
    if data.get("creator"):
        entry["creator"]=data["creator"]
    if data.get("published"):
        entry["published"]=data["published"].split("T")[0]
    if markers:
        entry["chapters"]=[dict(seconds=m["seconds"],title=clip_title(m["title"]),topics=match_topics(m["title"],subjects)) for m in markers]
    if data.get("captionStatus"):
        entry["captionStatus"]=data["captionStatus"]
    return entry


def main():
    sources=json.loads((CACHE/"sources.json").read_text(encoding="utf-8"))
    report=[]
    videos={}
    for source in sources:
        refs=source["references"]
        hints=[LABELS[r["section"]] for r in refs if r.get("section") in LABELS]
        title=source.get("title") or ""
        files=" ".join(r["file"] for r in refs)
        if source["key"] in NOT_SUBJECT:
            hints=[]
        elif OVERRIDE_MATH.search(title):
            hints=["math"]
        elif "Non-Binary Decomposition" in files or "Relational Algebra" in files or "SQL -" in files:
            hints=["db"]
        elif re.search(r"Homework|Countability",files,re.I):
            hints=["toc"]
        subject=list(dict.fromkeys(hints))[:1]
        if source["key"] in DIRECT:
            subject=[TOPICS[DIRECT[source["key"]]][0]]
        key=source["key"]
        members=source.get("items",[])
        entry=dict(id=key,kind=source["kind"],url=source["url"],title=clip_title(title or "Incomplete playlist link"),
                   available=source["status"]=="Available",subject=subject[0] if subject else "",
                   references=refs,topics=match_topics(title,subject),members=[m["id"] for m in members])
        if source.get("creator"):
            entry["creator"]=source["creator"]
        if source.get("declaredVideos") is not None:
            entry["declaredVideos"]=source["declaredVideos"]
        if source["kind"]=="video":
            videos[key]=video(source,title,subject,key)
        else:
            for member in members:
                mid=member["id"]
                path=CACHE/f"video-{mid}.json"
                checked=json.loads(path.read_text(encoding="utf-8")) if path.exists() else {}
                item=video(checked,member["title"],subject,mid)
                previous=videos.setdefault(mid,item)
                previous["topics"]=list(dict.fromkeys(previous["topics"]+item["topics"]))[:4]
        report.append(entry)
    out=PROJECT/"public/data/lecture-guide.json"
    for path in (CACHE/"nptel").glob("*.json"):
        evidence=json.loads(path.read_text(encoding="utf-8"))
        if evidence["videoId"] in videos and evidence.get("cues"):
            videos[evidence["videoId"]]["transcriptSource"]=evidence["lesson"]
    out.write_text(json.dumps(dict(sources=report,videos=videos),ensure_ascii=False,separators=(",",":")),encoding="utf-8")
    print(f"{len(report)} PDF destinations | {sum(r['available'] for r in report)} available | {len(videos)} distinct videos | "
          f"{sum(v['metadataChecked'] for v in videos.values())} watch pages checked with metadata | "
          f"{sum(bool(v.get('chapters')) for v in videos.values())} with chapters | "
          f"{sum('transcriptSource' in v for v in videos.values())} official instructor transcripts matched")


if __name__=="__main__":
    main()
