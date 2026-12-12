"""Build subject JSON from the local GATE extracts."""
import argparse
from bisect import bisect_right
import hashlib
import json
from pathlib import Path
import re

from knowledge_ocr import archive_questions, load_pages as load_ocr_pages, supplements as ocr_supplements

PROJECT = Path(__file__).resolve().parents[1]
ORDER = ("os", "db", "prog", "algo", "coa", "net", "toc", "compiler", "digital", "math", "ga")
NOTES = dict(zip(ORDER, ((9,), (10,), (5,), (6,), (4,), (11,), (7,), (8,), (3,), (1, 2), (12,))))
# Topic ordering follows the numbered concept sections and exercises in each source.
THEORY = {
    1: "linear linear linear linear linear calculus calculus calculus calculus calculus prob prob prob prob",
    2: "discrete " * 21,
    3: "number number boolean boolean combinational combinational sequential sequential sequential sequential",
    4: "machine machine alu alu pipeline pipeline cache cache cache io io",
    5: "pointers pointers pointers pointers stacks stacks arrays trees trees trees trees",
    6: "complexity complexity divide sorting sorting greedy greedy dp dp dp traverse traverse paths paths",
    7: "automata automata automata automata closure cfg cfg cfg cfg closure closure tm tm tm tm",
    8: "lex parse parse parse sdt ir ir ir opt",
    9: "process schedule ipc ipc ipc deadlock vm vm fs schedule",
    10: "er ra sql normal normal normal tx tx tx indexes indexes",
    11: "layers link link link ip ip routing transport transport application",
    12: "quant quant quant spatial spatial analytical verbal",
}
EXERCISES = {
    1: "linear linear calculus prob linear calculus prob linear linear linear linear calculus prob prob prob",
    2: "discrete " * 12,
    3: "number boolean combinational sequential combinational number sequential boolean combinational sequential number sequential",
    4: "machine pipeline cache alu pipeline cache machine cache cache io",
    5: "pointers trees trees sorting pointers trees trees pointers arrays trees",
    6: "complexity greedy traverse dp paths sorting paths complexity greedy traverse",
    7: "automata cfg tm cfg closure automata tm automata cfg automata",
    8: "lex parse parse opt parse sdt ir parse ir ir",
    9: "process schedule vm deadlock ipc vm deadlock fs vm schedule",
    10: "normal normal tx indexes tx sql normal normal indexes ra",
    11: "link ip routing transport link transport ip link link ip",
    12: "verbal quant analytical spatial quant verbal spatial quant quant spatial",
}
BOOK_SUBJECTS = {
    "discrete mathematics": "math", "engineering mathematics": "math", "general aptitude": "ga",
    "algorithms": "algo", "co and architecture": "coa", "co architecture": "coa",
    "compiler design": "compiler", "computer networks": "net", "databases": "db",
    "digital logic": "digital", "operating system": "os", "programming and ds": "prog",
    "programming": "prog", "theory of computation": "toc",
}
EXTRA = {
    "process":"fork,thread,system calls,process management", "schedule":"disk scheduling,srtf,sjf,fcfs,seek time",
    "ipc":"critical section,peterson,concurrency,readers writers", "deadlock":"bankers algorithm,safe state",
    "vm":"memory management,segmentation,emat", "fs":"file allocation", "normal":"relational model,normal forms,dependency,3nf",
    "tx":"recoverability,locking,schedules", "indexes":"b plus tree,b trees", "pointers":"programming in c,operator precedence,storage class",
    "trees":"binary tree,priority queue,catalan", "complexity":"asymptotic analysis,function growth", "divide":"master s theorem",
    "greedy":"huffman,fractional knapsack", "dp":"matrix chain,0 1 knapsack,longest common subsequence",
    "traverse":"graph algorithms,topological,edge classification", "paths":"minimum spanning trees,bellman ford",
    "pipeline":"stall,speedup,data dependency", "cache":"amat,memory interleaving", "io":"disk drive,disk performance,io handling",
    "automata":"arden,myhill nerode", "closure":"pumping lemma,decision properties", "cfg":"cnf,chomsky,pushdown",
    "tm":"decidability,computability,rice,halting,post correspondence", "runtime":"storage allocation,symbol table",
    "parse":"parser,first and follow,lr parsing,left recursion", "ir":"basic block,dag,three address", "opt":"liveness,dataflow",
    "number":"number systems,arithmetic,ieee", "sequential":"clock skew", "combinational":"adder,mux",
    "layers":"network performance,delays", "link":"bit stuffing,random access,sliding window,flow control",
    "transport":"congestion control", "application":"protocol architecture", "linear":"rank,trace equals,vector independence",
    "prob":"memoryless,random variables,descriptive statistics", "quant":"percentages,work and time,speed,arithmetic geometric",
    "analytical":"critical reasoning,syllogism", "spatial":"cube net,rotations", "verbal":"grammar,vocabulary",
}
PAGE = re.compile(r"^--- Page (\d+) ---[ \t]*\n", re.M)
HEAD = re.compile(r"^(#{2,6})[ \t]+(.+)$", re.M)
NOTE_Q = re.compile(r"^####[ \t]+Q(\d+)[ \t]+\[([^\]\n]+)\][ \t]*$", re.M)
MARKED = re.compile(r"^[ \t]*\*{0,2}(Answer(?:\s+Key)?|Ans|Solution|Explanation)\s*:\*{0,2}[ \t]*(.*)$", re.I | re.M)
NUM = r"[+-]?(?:\d+(?:\.\d*)?|\.\d+)"
BOOK_CHAPTER = re.compile(r"^[ \t]*(\d+)[ \t]{5,}([^\n]+?)[ \t]+\(\d+\)[ \t]*$", re.M)
BOOK_Q = re.compile(r"^[ \t]*(\d+(?:\.\d+){2,})[ \t]+([^\n:]+):[ \t]*((?:GATE|TIFR|UGC|ISRO|NET|NIELIT|DRDO|BARC)[^\n]*)$", re.M | re.I)
BOOK_KEY = re.compile(rf"(?<!\S)(\d+\.\d+\.\d+)[ \t]{{2,}}(N/A|MTA|True|False|[A-D](?:[;,]\s*[A-D])*|{NUM}(?:[ \t]*:[ \t]*{NUM})?)(?=[ \t]{{2,}}\d+\.\d+\.\d+|[ \t]*$)", re.M | re.I)
MASTER_Q = re.compile(r"^[ \t]*Q\.(\d+)(?:[ \t]+(?=[^\s–-])|[ \t]*$)", re.M)
MASTER_KEY = re.compile(r"^[ \t]*(\d+)[ \t]+\d+[ \t]+(MCQ|MSQ|NAT)[ \t]+(?:GA|CS-1)[ \t]+(.+?)[ \t]+([12])[ \t]*$", re.M)
LAYERS = {2: "theory", 3: "formula", 4: "formula", 5: "trap", 6: "trap", 8: "trace"}


def normalize(value):
    return " ".join(re.findall(r"[a-z0-9]+", value.lower().replace("+", " plus ")))


def read(path):
    return path.read_text(encoding="utf-8-sig")


def syllabus():
    subjects = {}
    for line in read(PROJECT / "src/syllabus.ts").splitlines():
        group = re.match(r" \['(\w+)','([^']+)'", line)
        if group:
            current = group[1]
            subjects[current] = {}
        topic = re.match(r"  '(\w+)\|([^|]+)\|([^|]+)\|([^']+)'", line)
        if topic:
            key, title, subtopics, aliases = topic.groups()
            subjects[current][key] = (title, [title, *subtopics.split(";"), *aliases.split(","), *EXTRA.get(key, "").split(",")])
    return subjects


def topic_for(topics, title, body=""):
    name, text = f" {normalize(title)} ", f" {normalize(body)} "
    scored = []
    for topic, (_, terms) in topics.items():
        phrases = {normalize(term) for term in terms if len(normalize(term)) > 2}
        score = max((4 * len(term) if f" {term} " in name else len(term) if f" {term} " in text else 0
                     for term in phrases), default=0)
        if score:
            scored.append((score, topic))
    scored.sort(reverse=True)
    return scored[0][1] if scored and (len(scored) == 1 or scored[0][0] > scored[1][0]) else ""


def note_sections(text, number, file, topics):
    chapter, theory_index, part = 0, 0, ""
    headings = list(HEAD.finditer(text))
    for i, match in enumerate(headings):
        level, title = len(match[1]), match[2].strip()
        if level == 2:
            ordinal = re.match(r"(\d+)\.", title)
            chapter = int(ordinal[1]) if ordinal else 0
            part = ""
        if level == 3 and chapter == 2:
            part = title
        if chapter not in LAYERS:
            continue
        body = text[match.end():headings[i + 1].start() if i + 1 < len(headings) else len(text)].strip()
        body = re.sub(r"(?:^|\n)[ \t]*---[ \t]*$", "", body).rstrip()
        if not body:
            continue
        assigned = ""
        if chapter == 2 and level == 4:
            mapped = THEORY[number].split()
            assigned = mapped[theory_index] if theory_index < len(mapped) else ""
            theory_index += 1
        if chapter == 2:
            assigned = assigned or topic_for(topics, title + " " + part, body)
        elif level > 2:
            assigned = topic_for(topics, title, body)
        layer = "intuition" if chapter == 2 and level <= 3 else LAYERS[chapter]
        yield assigned, dict(title=title, text=body, file=file, layer=layer)


def split_options(text):
    boundary = r"(?:^[ \t]*|(?<=[ \t]{2}))"
    markers = list(re.finditer(boundary + r"(?:\(([A-D])\)|([A-D])[.)])[ \t]*", text, re.M))
    letters = [m[1] or m[2] for m in markers]
    if letters != list("ABCD")[:len(letters)] or len(letters) < 2:
        return text.strip(), []
    return text[:markers[0].start()].strip(), [
        text[marker.end():markers[i + 1].start() if i + 1 < len(markers) else len(text)].strip()
        for i, marker in enumerate(markers)
    ]


def decode_key(key):
    clean = re.sub(r"[*$]", "", key).strip()
    letters = re.findall(r"\(([A-D])\)", clean)
    if not letters and re.fullmatch(r"[A-D](?:\s*[,;]\s*[A-D])*", clean):
        letters = re.findall(r"[A-D]", clean)
    if letters:
        return ("MSQ" if len(letters) > 1 else "MCQ"), [ord(letter) - ord("A") for letter in letters]
    bounds = re.search(rf"(?i)accept range:\s*({NUM})\s+to\s+({NUM})", clean)
    bounds = bounds or re.fullmatch(rf"({NUM})\s*(?:(?:[:–]|\bto\b)\s*({NUM}))?", clean)
    if bounds:
        lo, hi = bounds.groups()
        return "NAT", sorted([float(lo), float(hi or lo)])
    return None, []


def parse_body(text):
    marks = list(MARKED.finditer(text))
    prompt = text[:marks[0].start()].strip() if marks else text.strip()
    key, solutions = "", []
    for i, match in enumerate(marks):
        end = marks[i + 1].start() if i + 1 < len(marks) else len(text)
        content = (match[2] + text[match.end():end]).strip()
        content = re.sub(r"\n[ \t]*---[ \t]*$", "", content).strip()
        if match[1].lower() in {"solution", "explanation"}:
            solutions.append(content)
        else:
            key = content
    code = re.search(r"^\x60{3}([^\n]*)\n([\s\S]*?)^\x60{3}[ \t]*$", prompt, re.M)
    if code:
        prompt = (prompt[:code.start()] + prompt[code.end():]).strip()
    stem, choices = split_options(prompt)
    return stem, choices, key, solutions, code


def prior_question_maps():
    config = read(PROJECT / "workspace-questions.ts")
    part = config.split("const noteTopics", 1)[1].split("export function noteQuestions", 1)[0]
    reviewed = {(int(group), int(number)): topic for group, rows in re.findall(r"'(\d+)':\{([^}]+)\}", part)
                for number, topic in re.findall(r"(\d+):'(\w+)'", rows)}
    master = config.split("const masterTopics=(", 1)[1].split(").split", 1)[0]
    return reviewed, "".join(re.findall(r"'([^']*)'", master)).split()


def question(id_, topic, title, stem, choices, kind, answer, key, steps, origin, format_, marks, reason=None, **extra):
    row = dict(id=id_, topic=topic, title=title, stem=stem, choices=choices, type=kind, answer=answer,
               sourceKey=key, steps=steps, origin=origin, source="Local Folder", format=format_, marks=marks,
               difficulty="Easy" if marks == 1 else "Medium", **extra)
    if reason:
        row["reviewReason"] = reason
    return row


def note_questions(text, number, file, reviewed):
    matches = list(NOTE_Q.finditer(text))
    file_id = "workspace:" + hashlib.sha256(file.encode()).hexdigest()[:24]
    mapping = EXERCISES[number].split()
    for i, match in enumerate(matches):
        n, label = int(match[1]), match[2]
        body = text[match.end():matches[i + 1].start() if i + 1 < len(matches) else len(text)]
        body = re.split(r"^#{2,3}[ \t]", body, maxsplit=1, flags=re.M)[0]
        stem, choices, key, steps, code = parse_body(body)
        detected, answer = decode_key(key)
        kind = "NAT" if "NAT" in label else "MSQ" if "MSQ" in label else "MCQ"
        topic = reviewed.get((number, n), mapping[n - 1] if n <= len(mapping) else "")
        valid = detected == kind or kind == "MSQ" and detected == "MCQ"
        reason = None if (number, n) in reviewed and valid and steps and (
            kind == "NAT" or len(choices) == 4 and all(choices)
        ) else "The printed key or solution needs review before timed grading."
        row = question(f"{file_id}:Q{n}", topic, f"{label.split(' - ')[0]} · Q{n}", stem, choices, kind,
                       answer, key, steps, file, "DPP", 2 if re.search(r"\b2 Marks?\b", label, re.I) else 1,
                       reason, fileId=file_id)
        if code:
            row.update(code=code[2].rstrip(), language=code[1].strip())
        yield row


def master_questions(root, topics, assigned):
    paper = next(root.glob("G*-questionPaper.pdf.txt"), None)
    key = next(root.glob("G*-answerKey.pdf.txt"), None)
    if paper is None or key is None:
        return
    content = read(paper)
    offsets = [match.start() for match in PAGE.finditer(content)]
    keys = {int(m[1]): (m[2], m[3].strip(), int(m[4])) for m in MASTER_KEY.finditer(read(key))}
    starts = {int(m[1]): m for m in MASTER_Q.finditer(content)}
    for n, (kind, printed, marks) in keys.items():
        topic = assigned[n - 1] if n <= len(assigned) else ""
        if topic not in topics or n not in starts:
            continue
        match = starts[n]
        end = starts[n + 1].start() if n + 1 in starts else len(content)
        body = PAGE.sub("", content[match.end():end])
        # The centered Q.31 label sorts between the first and second stem lines.
        if n in (30, 31):
            line = re.search(r"In the context of[^\n]+", content[starts[30].end():starts[31].start()])
            if line:
                body = body.replace(line[0], "") if n == 30 else line[0] + " " + body.lstrip()
        body = re.sub(r"(?im)^[ \t]*(?:Organizing Institute:[^\n]*|Computer Science & Information Technology \(CS1\)|Q\.\s*\d+\s*[–-]\s*Q\.\s*\d+\s+Carry (?:ONE|TWO) marks Each)[ \t]*$", "", body)
        stem, choices = (body.strip(), []) if kind == "NAT" else split_options(body)
        _, answer = decode_key(printed)
        layout = kind != "NAT" and (len(choices) < 4 or not all(choices)) or bool(re.search(r"\b(?:figure|diagram|graph|table) (?:below|above|shown)\b", stem, re.I))
        reason = "The official question requires its original figures or option layout." if layout else None
        if not answer:
            reason = "The official key has no graded answer for this question."
        yield question(f"workspace:master-2026-cs1-q{n}", topic, f"GATE 2026 CS-1 · Q{n}", stem, choices,
                       kind, answer, printed, [], paper.name.removesuffix(".txt"), "PYQ", marks, reason,
                       year=2026, page=bisect_right(offsets, match.start()))


def book_questions(root, subject, topics):
    for path in sorted(root.glob("Gate 202[56]/*.pdf.txt")):
        text = read(path)
        origin = path.relative_to(root).as_posix().removesuffix(".txt")
        chapters = {m[1]: m[2] for m in BOOK_CHAPTER.finditer(text)
                    if BOOK_SUBJECTS.get(normalize(m[2].split(":")[0])) == subject}
        if not chapters:
            continue
        keys = dict(BOOK_KEY.findall(text))
        offsets = [match.start() for match in PAGE.finditer(text)]
        matches = list(BOOK_Q.finditer(text))
        for i, match in enumerate(matches):
            index, theme, citation = match.groups()
            chapter = chapters.get(index.split(".")[0])
            if chapter is None:
                continue
            end = matches[i + 1].start() if i + 1 < len(matches) else len(text)
            raw = PAGE.sub("", text[match.end():end])
            block = re.split(r"^[ \t]*(?:Answer key\s*☟|Answer Keys[ \t]*$|gate(?:cse|it|aptitude)?[ -]?\d{4}\b)", raw, maxsplit=1, flags=re.I | re.M)[0]
            stem, choices, inline_key, steps, _ = parse_body(block)
            printed = keys.get(index, inline_key)
            detected, answer = decode_key(printed)
            tags = re.split(r"^[ \t]*Answer key", raw, maxsplit=1, flags=re.I | re.M)[0]
            tags = "\n".join(re.findall(r"^[ \t]*gate[^\n]+$", tags, re.I | re.M))
            kind = ("NAT" if re.search(r"numerical-answers|\bnat\b", tags, re.I) else
                    "MSQ" if re.search(r"multiple-select|\bmsq\b", tags, re.I) else detected or ("MCQ" if choices else None))
            marks = (2 if re.search(r"\b(?:2|two)-marks?\b", tags, re.I) else
                     1 if re.search(r"\b(?:1|one)-mark\b", tags, re.I) else None)
            topic = topic_for(topics, theme) or topic_for(topics, chapter)
            if not topic and subject == "prog" and re.search(r"Programming in C|: Programming$", chapter):
                topic = "pointers"
            year = re.search(r"(?:19|20)\d{2}", citation)
            title = re.sub(r"[ \t]*\|[ \t]*(?:GA[ \t]+)?Question:[ \t]*", " · Q", citation).strip(" |")
            reason = ("Archive text and key require layout verification before timed grading." if answer else
                      "No machine-readable answer key was recovered for this archive question.")
            yield question(f"kb:book:{path.name}:{index}", topic, f"{theme} · {title}",
                           stem, choices, kind, answer, printed, steps, origin, "PYQ", marks, reason,
                           year=int(year[0]) if year else None, page=bisect_right(offsets, match.start()))


def book_sections(root, subject, topics):
    for path in sorted(root.glob("Gate 2026/*.pdf.txt")):
        text = read(path)
        chapters = list(BOOK_CHAPTER.finditer(text))
        for i, chapter in enumerate(chapters):
            if BOOK_SUBJECTS.get(normalize(chapter[2].split(":")[0])) != subject:
                continue
            end = chapters[i + 1].start() if i + 1 < len(chapters) else len(text)
            first = BOOK_Q.search(text, chapter.end(), end)
            if first is None:
                continue
            intro = PAGE.sub("", text[chapter.end():first.start()]).strip()
            intro = re.split(r"^[ \t]*\d+\.\d+[ \t]{3,}", intro, maxsplit=1, flags=re.M)[0]
            # Short standalone headings precede the exact explanations in the archive.
            headings = list(re.finditer(r"(?m)^(?<=\n)([A-Z][A-Za-z0-9 ',/&+()–-]{2,80})[ \t]*\n[ \t]*\n", intro))
            bounds = [(0, 0, chapter[2])] + [(h.start(), h.end(), h[1].strip()) for h in headings]
            inherited = topic_for(topics, chapter[2])
            if subject == "prog" and "Programming in C" in chapter[2]:
                inherited = "pointers"
            file = path.relative_to(root).as_posix().removesuffix(".txt")
            for j, (_, start, title) in enumerate(bounds):
                stop = bounds[j+1][0] if j+1 < len(bounds) else len(intro)
                body = intro[start:stop].strip()
                if not body:
                    continue
                layer = "trap" if re.search(r"pitfalls|shortcuts", title, re.I) else "theory"
                yield topic_for(topics, title, body) or inherited, dict(title=title, text=body, file=file, layer=layer)


def verbal_questions(root):
    for path in sorted((root / "GATE Full resource").glob("Verbal Ability *.pdf.txt")):
        text = read(path)
        offsets = [m.start() for m in PAGE.finditer(text)]
        starts = list(re.finditer(r"^[ \t]*(\d{1,3})\.[ \t]+(?=[A-Z])", text, re.M))
        origin = path.relative_to(root).as_posix().removesuffix(".txt")
        for i, start in enumerate(starts):
            end = starts[i + 1].start() if i + 1 < len(starts) else len(text)
            raw = PAGE.sub("", text[start.end():end])
            if not re.search(r"\b(?:Solution|Answer)\s*:", raw, re.I):
                continue
            stem, choices, explicit, steps, _ = parse_body(raw)
            conclusion = re.findall(r"correct (?:option|answer)\s+(?:is\s+)?\(?([A-D])\)?", "\n".join(steps), re.I)
            key = explicit or (conclusion[-1].upper() if conclusion else "")
            _, answer = decode_key(key)
            year = re.search(r"\bGATE\s+(20\d{2})", stem, re.I)
            yield question(f"kb:verbal:{path.name}:{start[1]}:{i}", "verbal", f"{path.name.split('. ', 1)[-1].split('.pdf')[0].strip()} · Q{start[1]}",
                           stem, choices, "MCQ", answer, key, steps, origin, "PYQ" if year else "DPP", None,
                           "Check the workbook option layout and marks before timed grading.",
                           page=bisect_right(offsets, start.start()), year=int(year[1]) if year else None)


def build_subject(root, output, subject, topics, reviewed, master_topics, ocr_pages=(), ocr_archive_pages=()):
    notes = root / "GATE_CS" / "04_Study_Material"
    lessons = {topic: dict(topic=topic, title=title, sections=[]) for topic, (title, _) in topics.items()}
    shared, questions = [], []
    for number in NOTES[subject]:
        file = next(notes.glob(f"Subject_{number:02d}_*.md.txt"), None)
        if file is None:
            raise FileNotFoundError(f"Missing extracted subject notes {number:02d}")
        content = PAGE.sub("", read(file))
        origin = file.relative_to(root).as_posix().removesuffix(".txt")
        for topic, section in note_sections(content, number, origin, topics):
            (lessons[topic]["sections"] if topic else shared).append(section)
        questions.extend(note_questions(content, number, origin, reviewed))
    for topic, section in book_sections(root, subject, topics):
        (lessons[topic]["sections"] if topic else shared).append(section)
    if subject == "prog" and not lessons["graphs"]["sections"]:
        # The Algorithms archive has the graph representation explanation missing from the C/DS notes.
        for _, section in book_sections(root, "algo", syllabus()["algo"]):
            if section["title"] == "Graph Algorithms" and "Adjacency matrix, adjacency list" in section["text"]:
                lessons["graphs"]["sections"].append(section)
    questions.extend(master_questions(root, topics, master_topics))
    questions.extend(book_questions(root, subject, topics))
    if subject == "ga":
        questions.extend(verbal_questions(root))
    recovered_sections, recovered_questions = ocr_supplements(
        ocr_pages, topics, topic_for, question, decode_key,
    )
    if ocr_archive_pages:
        chapters = {}
        for path in sorted(root.glob("Gate 202[56]/*.pdf.txt")):
            native = read(path)
            names = {m[1]: m[2] for m in BOOK_CHAPTER.finditer(native)
                     if BOOK_SUBJECTS.get(normalize(m[2].split(":")[0])) == subject}
            if names:
                chapters[path.relative_to(root).as_posix().removesuffix(".txt")] = (names, dict(BOOK_KEY.findall(native)))
        known_records = [*questions, *recovered_questions]
        recovered_questions.extend(archive_questions(
            ocr_archive_pages, chapters, {q["id"] for q in known_records},
            {re.sub(r"[^a-z\d]+", "", q["stem"].casefold()) for q in known_records},
            topics, topic_for, question, decode_key,
        ))
    for topic, section in recovered_sections:
        (lessons[topic]["sections"] if topic else shared).append(section)
    existing = {normalize(q["stem"]) for q in questions}
    new_questions = [q for q in recovered_questions if normalize(q["stem"]) not in existing]
    questions.extend(new_questions)
    # Cross-listed note exercises retain their source subject and can appear under its shared questions.
    graded = sum(not item.get("reviewReason") for item in questions)
    section_count = sum(len(lesson["sections"]) for lesson in lessons.values())
    lesson_count = sum(bool(lesson["sections"]) for lesson in lessons.values())
    payload = dict(schemaVersion=1, subject=subject, lessons=list(lessons.values()), sharedSections=shared, questions=questions)
    target = output / f"{subject}.json"
    temporary = target.with_suffix(".json.tmp")
    serialized = json.dumps(payload, ensure_ascii=False, indent=2) + "\n"
    try:
        temporary.write_text(serialized, encoding="utf-8")
        try:
            temporary.replace(target)
        except PermissionError:
            # Some Windows workspace mounts allow file writes but reject replacement renames.
            target.write_text(serialized, encoding="utf-8")
    finally:
        temporary.unlink(missing_ok=True)
    relative = target.relative_to(PROJECT) if target.is_relative_to(PROJECT) else target
    print(f"{relative} | {lesson_count}/{len(lessons)} lessons with topic sections | {section_count} topic sections | "
          f"{len(shared)} shared sections | {len(questions)} questions | {graded} graded | {len(questions)-graded} review | "
          f"OCR: {len(recovered_sections)} source sections + {len(new_questions)} review questions", flush=True)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--subject", choices=ORDER)
    parser.add_argument("--input", type=Path, default=PROJECT / "extracted_text")
    parser.add_argument("--output", type=Path, default=PROJECT / "public/data")
    parser.add_argument("--ocr", type=Path, help="Page-level OCR JSONL journal. Defaults to .workspace-index/full-ocr/pages.jsonl when present.")
    args = parser.parse_args()
    topics = syllabus()
    reviewed, master_topics = prior_question_maps()
    default_ocr = PROJECT / ".workspace-index" / "full-ocr" / "pages.jsonl"
    ocr_path = args.ocr or (default_ocr if default_ocr.is_file() else None)
    page_groups = load_ocr_pages(ocr_path)
    output = args.output.resolve()
    output.mkdir(parents=True, exist_ok=True)
    for subject in (args.subject,) if args.subject else ORDER:
        build_subject(args.input.resolve(), output, subject, topics[subject], reviewed, master_topics,
                      page_groups.get(subject, []), page_groups.get("_archive", []))
    catalog = {"subjects": {}, "topics": {}}
    for subject in ORDER:
        path = output / f"{subject}.json"
        if not path.is_file():
            continue
        data = json.loads(read(path))
        questions = [q for q in data["questions"] if q["format"] == "PYQ"]
        catalog["subjects"][subject] = {
            "pastQuestions": len(questions), "sections": sum(len(l["sections"]) for l in data["lessons"]),
        }
        for lesson in data["lessons"]:
            catalog["topics"][lesson["topic"]] = {
                "sections": len(lesson["sections"]),
                "pastQuestions": sum(q["topic"] == lesson["topic"] for q in questions),
                "headings": list(dict.fromkeys(section["title"] for section in lesson["sections"])),
            }
    (output / "_catalog.json").write_text(json.dumps(catalog, ensure_ascii=False) + "\n", encoding="utf-8")


if __name__ == "__main__":
    main()
