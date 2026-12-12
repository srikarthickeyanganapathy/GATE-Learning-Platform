"""Turn local page OCR into source-attributed, review-only study material."""

from collections import defaultdict
from dataclasses import dataclass
import hashlib
import json
from pathlib import PurePosixPath
import re


@dataclass(frozen=True)
class SourceProfile:
    subject: str
    title: str
    topic: str = ""
    kind: str = "notes"


@dataclass(frozen=True)
class OCRPage:
    origin: str
    number: int
    text: str
    source: SourceProfile


# These names identify course material. Application documents, account records,
# answer-key-only volumes and exam-administration pages are never public inputs.
COURSE_NOTES = {
    "009": ("db", "Practice Questions on Keys", "normal"),
    "012": ("toc", "Formal Language Fundamentals", "automata"),
    "032": ("toc", "DFA University Exercises", "automata"),
    "044": ("toc", "Context-Sensitive Languages", "cfg"),
    "046": ("toc", "Chomsky Hierarchy", "cfg"),
    "049": ("db", "Decomposition and the Chase Test", "normal"),
    "072": ("toc", "Regular Expressions and Finite Automata", "automata"),
    "077": ("db", "Relational Algebra PYQs", "ra"),
    "094": ("db", "SQL Summary and PYQs", "sql"),
    "101": ("toc", "Every Regular Language Is Context-Free", "cfg"),
    "110": ("db", "SQL Questions and Analysis", "sql"),
    "127": ("toc", "PDA Acceptance by Empty Stack", "cfg"),
    "149": ("toc", "Non-Closure of Regular Languages", "closure"),
    "153": ("toc", "PDA, CFG and Closure Exercises", "cfg"),
    "165": ("toc", "Deciders and Decidable Languages", "tm"),
    "172": ("toc", "Languages and Decision Problems", "tm"),
    "214": ("toc", "Countability Questions", "tm"),
    "217": ("toc", "Formal Language Exercises", "automata"),
    "218": ("toc", "UC San Diego Theory Practice", "automata"),
}
EXERCISE_NOTES = {"012", "032", "072", "077", "094", "110", "153", "214", "217", "218"}
WORKBOOKS = {
    "COMPILER DESIGN.pdf": ("compiler", "Compiler Design Practice"),
    "DIGITAL LOGIC.pdf": ("digital", "Digital Logic Practice"),
    "PROGRAMMING AND DSA.pdf": ("prog", "Programming and Data Structures Practice"),
}
ADMIN_TOC = "Admin_TOC_P_CS_L2_to_L17_Batch_Live_2026_5th_Sep_TOC_"
NOTEBOOK = "Forge Study Pack/GATE Forge Study Notebook.pdf"
NOTEBOOK_SUBJECTS = {
    2: "ga", 3: "ga", 4: "math", 5: "math", 6: "digital", 7: "digital",
    8: "coa", 9: "coa", 10: "prog", 11: "prog", 12: "algo", 13: "algo", 14: "algo",
    15: "toc", 16: "toc", 17: "compiler", 18: "compiler", 19: "os", 20: "os",
    21: "db", 22: "db", 23: "db", 24: "net", 25: "net", 26: "net",
}
METHOD_SUBJECTS = dict(enumerate(("math", "prog", "coa", "algo", "toc", "compiler", "os", "db", "db", "net"), 1))
METHOD_LAB = re.compile(r"^\s*Lab[ \t]+([1-9]\d?)\b[^\n]*$", re.I | re.M)
ARCHIVE = re.compile(r"Gate (?:2025/volume[12]|2026/filter1_volume[123])\.pdf")
ARCHIVE_QUESTION = re.compile(
    r"^[ \t]*(\d+\s*\.\s*\d+\s*\.\s*\d+)[ \t]+([^\n:]{4,100}):[ \t]*"
    r"((?:GATE|TIFR|UGC|ISRO|NET|NIELIT|DRDO|BARC)[^\n]*)$", re.M | re.I,
)
QUESTION_LABEL = re.compile(
    r"(?:(?<![\w.])Q(?:uestion)?[ .:#]*|^[ \t]*[O0]\.[ \t]*)(\d{1,3}|[IilO0]{1,3})(?:[.:](?!\d)|\b)[ \t]*",
    re.I | re.M,
)
NUMBERED_START = re.compile(r"^[ \t]*(\d{1,3})[.)][ \t]+(?=[A-Z])", re.M)
OPTION_LABEL = re.compile(r"(?<!\w)(?:\(([A-Da-d])\)|([A-Da-d])[.)](?=\s))\s*")
ANSWER = re.compile(r"\b(?:answer(?:\s+key)?|ans)\s*[:.]\s*", re.I)
SOLUTION = re.compile(r"\b(?:solution|explanation|feedback)\s*:\s*", re.I)
QUESTION_START = re.compile(
    r"^(?:which|what|given|let|consider|suppose|assume|for|if|the number|how|choose|select|find|"
    r"in the|in a|a |an |is |can |does |identify|determine|state|prove|show|construct|design|"
    r"match|convert|explain|true or false|select all)\b", re.I,
)
SET_LABEL = re.compile(r"\b(?:GATE|TIFR|UGC(?:NET)?|ISRO|NET|NIELIT|DRDO|BARC|ESE|IES)\s*[-:–]?\s*((?:19|20)\d{2})\b", re.I)
TEST_QUESTION = re.compile(
    r"^(?:Q[ \t]*[#.]?[ \t]*\d*[ \t]*(?:\n[ \t]*)?)?"
    r"(Multiple Choice|Multiple Select|Numerical(?: Answer)?)\s+Type\b[^\n]*$", re.I | re.M,
)
TEST_META = re.compile(r"^[ \t]*(?:Your Answer|Correct Answer|Not Attempted|Time taken|Discuss)\b.*$", re.I | re.M)
FOOTERS = re.compile(
    r"https?://[^\s]+|www\.[^\s]+|\b(?:o\s+)?Copyright\s*:?\s*$|"
    r"^\s*Telegram\s*:\s*@\w+.*$|^\s*Aim\s*:\s*Free Education to All.*$",
    re.I | re.M,
)


def profile_for(origin, number):
    if origin == NOTEBOOK and number in NOTEBOOK_SUBJECTS:
        return SourceProfile(NOTEBOOK_SUBJECTS[number], "Forge Study Notebook", kind="notebook")
    if ARCHIVE.fullmatch(origin):
        return SourceProfile("_archive", "Past Questions", kind="archive")
    if origin.startswith("GATE Full resource/GO CLASSES DA TEST SERIES.zip!/GO CLASSES DA TEST SERIES/"):
        name = PurePosixPath(origin).name
        if re.fullmatch(r"(?:DSA-\d+|Data Structure and Algorithm Test \d+)\.pdf", name):
            return SourceProfile("algo", "Data Structures and Algorithms Supplemental Test", kind="test-report")
        if re.fullmatch(r"Fundamental_Course_\+_Linear_Algebra_[^/]+\.pdf", name):
            return SourceProfile("math", "Linear Algebra Supplemental Test", "linear", "test-report")
    path = PurePosixPath(origin)
    if len(path.parts) != 2 or path.parts[0] != "GATE Full resource":
        return None
    filename = path.name
    if filename in WORKBOOKS:
        return SourceProfile(*WORKBOOKS[filename], kind="exercise")
    if filename.startswith(ADMIN_TOC):
        if filename.endswith("CPQ_pdf.pdf"):
            return SourceProfile("toc", "Theory of Computation Concept Practice", kind="exercise")
        lecture = re.fullmatch(r"Lecture_(\d+)(?:_Notes)?\.pdf", filename.removeprefix(ADMIN_TOC))
        if lecture:
            return SourceProfile("toc", f"Theory of Computation Lecture {lecture[1]}")
    match = re.match(r"(\d{3})[_.]", filename)
    if match and match[1] in COURSE_NOTES:
        return SourceProfile(*COURSE_NOTES[match[1]], kind="exercise" if match[1] in EXERCISE_NOTES else "notes")
    return None


def pages_from(origin, number, text):
    if origin == NOTEBOOK and 27 <= number <= 31:
        labels = list(METHOD_LAB.finditer(text))
        for i, label in enumerate(labels):
            lab = int(label[1])
            if lab not in METHOD_SUBJECTS:
                continue
            end = labels[i + 1].start() if i + 1 < len(labels) else len(text)
            profile = SourceProfile(METHOD_SUBJECTS[lab], f"Forge Study Notebook · Lab {lab}", kind="lab")
            yield OCRPage(origin, number, text[label.end():end].strip(), profile)
        return
    profile = profile_for(origin, number)
    if profile:
        yield OCRPage(origin, number, text, profile)


def load_pages(path):
    """Read a resumable JSONL journal. The last successful row wins per page."""
    grouped = defaultdict(dict)
    if path is None:
        return grouped
    with path.open(encoding="utf-8-sig") as handle:
        for line_number, line in enumerate(handle, 1):
            if not line.strip():
                continue
            try:
                row = json.loads(line)
            except json.JSONDecodeError as error:
                # An interrupted final append may leave an unterminated row.
                if not line.endswith("\n"):
                    break
                raise ValueError(f"{path}:{line_number}: invalid OCR row") from error
            if not isinstance(row, dict) or row.get("status", "ok") != "ok":
                continue
            origin, number, text = (row.get(key) for key in ("path", "page", "text"))
            if not isinstance(origin, str) or type(number) is not int or number < 1 or not isinstance(text, str):
                continue
            origin = origin.replace("\\", "/")
            if ".." in PurePosixPath(origin).parts:
                continue
            for page in pages_from(origin, number, text):
                grouped[page.source.subject][origin, number, page.source.title] = page
    return {
        subject: [pages[key] for key in sorted(pages, key=lambda k: (k[0].casefold(), k[1], k[2]))]
        for subject, pages in grouped.items()
    }


def learning_text(value):
    cleaned = FOOTERS.sub("", value)
    cleaned = re.sub(r"\b(?:GO\s+Classes|THEORY OF COMPUTATION|MADE EASY PUBLICATIONS)\b", "", cleaned, flags=re.I)
    paragraphs = re.split(r"\r?\n[ \t]*\r?\n|\s*•\s*", cleaned)
    return "\n\n".join(part.strip() for part in paragraphs if part.strip())


def readable(text):
    words = re.findall(r"[A-Za-z]{2,}", text)
    prose = re.findall(r"\b(?:the|an?|is|in|to|or|and|of|be|will|each|for|from|when|which|with|as|then|if)\b", text, re.I)
    return (len(text) >= 120 and len(words) >= 18 and len(prose) >= 4
            and not re.search(r"\b(?:IISc Offer|pinned message|admit card|scorecard|payment receipt)\b", text, re.I)
            and not re.match(r"^\s*(?:Contents\b|Instructor:|Theory of Computation Complete Course:)", text, re.I))


def question_options(text):
    matches = list(OPTION_LABEL.finditer(text))
    # Two-column scans often yield interleaved choices. Only isolate complete groups.
    if "".join((m[1] or m[2]).lower() for m in matches) == "abcd":
        choices = [text[m.end():matches[i + 1].start() if i < 3 else len(text)].strip() for i, m in enumerate(matches)]
        if all(choices):
            return text[:matches[0].start()].strip(), choices
    return text.strip(), []


def normalize_number(label):
    return int(label.translate(str.maketrans("IilOo", "11100")))


def question_blocks(text):
    labels = list(QUESTION_LABEL.finditer(text))
    if not labels:
        labels = list(NUMBERED_START.finditer(text))
    for i, label in enumerate(labels):
        raw = text[label.end():labels[i + 1].start() if i + 1 < len(labels) else len(text)].strip(" \n:-")
        if len(raw) < 30 or not QUESTION_START.search(raw):
            continue
        answer, solution = ANSWER.search(raw), SOLUTION.search(raw)
        end = min(m.start() for m in (answer, solution) if m) if answer or solution else len(raw)
        stem, choices = question_options(raw[:end])
        if len(stem) < 25 or not (choices or "?" in stem or "___" in stem
                                  or re.match(r"^(?:prove|show|construct|design|find|determine|convert|explain)\b", stem, re.I)):
            continue
        source_key = raw[answer.end():solution.start() if solution and solution.start() > answer.start() else len(raw)].strip() if answer else ""
        steps = [raw[solution.end():].strip()] if solution and raw[solution.end():].strip() else []
        citation = SET_LABEL.search(stem + " " + " ".join(choices))
        year = int(citation[1]) if citation else None
        yield normalize_number(label[1]), stem, choices, source_key, steps, year


def notebook_sections(page, text, topics, topic_for):
    blocks = list(re.finditer(r"^(.+)\n[ \t]*Workbook\s+[QO]\s*\d+\b[ \t]*$", text, re.M | re.I))
    for i, match in enumerate(blocks):
        end = blocks[i + 1].start() if i + 1 < len(blocks) else len(text)
        title = match[1].strip()
        body = text[match.end():end].strip()
        if readable(body):
            yield topic_for(topics, title, body), dict(
                title=title, text=body, file=page.origin, layer="theory", page=page.number, method="ocr",
            )


def test_questions(page, topics, topic_for, make_question, decode_key):
    text = page.text
    labels = list(TEST_QUESTION.finditer(text))
    file_key = hashlib.sha256(page.origin.encode()).hexdigest()[:16]
    for i, label in enumerate(labels):
        end = labels[i + 1].start() if i + 1 < len(labels) else len(text)
        block = text[label.end():end]
        # Grade information is visible in these exports. Never include attempt
        # lines or complete report pages in published material.
        key = re.search(r"^[ \t]*Correct Answer[ \t]*:[ \t]*(.+)$", block, re.M | re.I)
        meta = TEST_META.search(block)
        prompt = block[:meta.start() if meta else len(block)].strip()
        start = next((n for n, line in enumerate(prompt.splitlines()) if QUESTION_START.search(line.strip())), None)
        if start is None:
            continue
        prompt = "\n".join(prompt.splitlines()[start:])
        if len(prompt) < 35:
            continue
        if page.source.topic == "linear" and not re.search(
            r"Linear Algebra|vectors?|span|matrix|matrices|determinant|eigen|independent",
            label[0] + " " + block[:meta.start() if meta else len(block)], re.I,
        ):
            continue
        stem, choices = question_options(prompt)
        kind = {"multiple choice": "MCQ", "multiple select": "MSQ"}.get(label[1].lower(), "NAT")
        printed = key[1].strip() if key else ""
        _, answer = decode_key(printed)
        subject_topic = page.source.topic or topic_for(topics, stem)
        yield make_question(
            f"kb:ocr:{file_key}:{page.number}:test{i + 1}", subject_topic,
            f"{page.source.title} · Page {page.number}, item {i + 1}", stem, choices, kind, answer, printed, [],
            page.origin, "DPP", None,
            "OCR question. Compare the transcription and answer with the original page before grading.",
            page=page.number, method="ocr",
        )


def archive_questions(pages, chapters, known_ids, known_stems, topics, topic_for, make_question, decode_key):
    for page in pages:
        index = chapters.get(page.origin)
        if index is None:
            continue
        chapter_titles, keys = index
        text = learning_text(page.text)
        matches = list(ARCHIVE_QUESTION.finditer(text))
        for i, match in enumerate(matches):
            label, theme, citation = match.groups()
            label = re.sub(r"\s+", "", label)
            chapter = chapter_titles.get(label.split(".")[0])
            if chapter is None:
                continue
            legacy_id = f"kb:book:{PurePosixPath(page.origin).name}.txt:{label}"
            if legacy_id in known_ids:
                continue
            end = matches[i + 1].start() if i + 1 < len(matches) else len(text)
            raw = text[match.end():end].strip()
            raw = re.split(r"\bAnswer\s+key\b|^\s*gate\w*-\d+", raw, maxsplit=1, flags=re.M | re.I)[0]
            stem, choices = question_options(raw)
            fingerprint = re.sub(r"[^a-z\d]+", "", stem.casefold())
            if len(fingerprint) < 35 or fingerprint in known_stems:
                continue
            known_ids.add(legacy_id)
            known_stems.add(fingerprint)
            topic = topic_for(topics, theme) or topic_for(topics, chapter)
            key = keys.get(label, "")
            kind, answer = decode_key(key)
            year = re.search(r"(?:19|20)\d{2}", citation)
            yield make_question(
                legacy_id + ":ocr", topic, f"{theme} · {citation.strip(' |')}", stem, choices,
                kind, answer, key, [], page.origin, "PYQ", None,
                "OCR question. Compare the transcription and answer with the original page before grading.",
                page=page.number, method="ocr", year=int(year[0]) if year else None,
            )


def supplements(pages, topics, topic_for, make_question, decode_key):
    sections, questions = [], []
    seen_sections, seen_questions = set(), set()
    for page in pages:
        source = page.source
        if source.kind == "test-report":
            questions.extend(test_questions(page, topics, topic_for, make_question, decode_key))
            continue
        text = learning_text(page.text)
        if not readable(text):
            continue
        if text in seen_sections:
            continue
        seen_sections.add(text)
        if source.kind == "notebook":
            extracted = list(notebook_sections(page, text, topics, topic_for))
            if extracted:
                sections.extend(extracted)
                continue
        if source.kind == "lab":
            title = text.splitlines()[0].strip()
            topic = topic_for(topics, title, text)
            sections.append((topic, dict(title=title, text=text, file=page.origin,
                                         layer="trace", page=page.number, method="ocr")))
            continue
        inferred = topic_for(topics, source.title, text)
        topic = source.topic or inferred
        if source.kind == "exercise":
            for number, stem, choices, key, steps, year in question_blocks(text):
                fingerprint = re.sub(r"[^a-z\d]+", "", stem.casefold())
                identity = (page.origin, page.number, number)
                if fingerprint in seen_questions or identity in seen_questions:
                    continue
                seen_questions.update((fingerprint, identity))
                subject_topic = topic_for(topics, stem) or topic
                kind, answer = decode_key(key)
                if kind is None and choices:
                    kind = "MSQ" if re.search(r"select all|multiple select", stem, re.I) else "MCQ"
                file_key = hashlib.sha256(page.origin.encode()).hexdigest()[:16]
                questions.append(make_question(
                    f"kb:ocr:{file_key}:{page.number}:{number}", subject_topic,
                    f"{source.title} · Q{number}", stem, choices, kind, answer, key, steps,
                    page.origin, "PYQ" if year else "DPP", None,
                    "OCR question. Compare the transcription and answer with the original page before grading.",
                    page=page.number, method="ocr", year=year,
                ))
        # Include the original transcription of teaching notes and mixed practice pages.
        # The reference is especially useful where layout prevents reliable splitting.
        layer = "theory" if source.kind == "notes" else "trace"
        if topic not in topics:
            topic = ""
        sections.append((topic, dict(title=f"{source.title} · Page {page.number}", text=text,
                                     file=page.origin, layer=layer, page=page.number, method="ocr")))
    return sections, questions
