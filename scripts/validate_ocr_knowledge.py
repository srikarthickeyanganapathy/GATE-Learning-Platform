"""Validate OCR page coverage and additive updates to the Forge knowledge base."""

import argparse
from collections import Counter
import hashlib
import json
from pathlib import Path, PurePosixPath
import re
import sys
from zipfile import ZipFile

PROJECT = Path(__file__).resolve().parents[1]
OCR_DIR = PROJECT / ".workspace-index/full-ocr"
PRIVATE_PDF = re.compile(r"(?:admit\s*card|score\s*card|application\s*form|payment)", re.I)


def read_json(path):
    return json.loads(path.read_text(encoding="utf-8-sig"))


def fingerprint(value):
    payload = json.dumps(value, ensure_ascii=False, sort_keys=True, separators=(",", ":"))
    return hashlib.sha256(payload.encode()).hexdigest()


def load_subjects(folder):
    return {path.stem: read_json(path) for path in sorted(folder.glob("*.json"))
            if not path.name.startswith("_")}


def snapshot(subjects):
    return {
        "schemaVersion": 1,
        "subjects": {
            subject: {
                "lessons": {lesson["topic"]: list(map(fingerprint, lesson["sections"]))
                            for lesson in data["lessons"]},
                "sharedSections": list(map(fingerprint, data["sharedSections"])),
                "questions": {q["id"]: {"fingerprint": fingerprint(q), "graded": not q.get("reviewReason")}
                              for q in data["questions"]},
            }
            for subject, data in subjects.items()
        },
    }


def pdf_inventory(root, companion):
    local_dependencies = PROJECT / ".workspace-index/audit-deps"
    if local_dependencies.is_dir():
        sys.path.insert(0, str(local_dependencies))
    import pymupdf

    counts = {}
    for folder, prefix in ((root, ""), (companion, "Forge Study Pack/")):
        if folder is None:
            continue
        if not folder.is_dir():
            raise FileNotFoundError(f"PDF source folder not found: {folder}")
        for path in sorted(folder.rglob("*")):
            if not path.is_file() or path.suffix.lower() not in {".pdf", ".zip"}:
                continue
            relative = prefix + path.relative_to(folder).as_posix()
            with path.open("rb") as stream:
                signature = stream.read(5)
            if path.suffix.lower() == ".pdf" or signature == b"%PDF-":
                with pymupdf.open(path) as document:
                    counts[relative] = document.page_count
            elif signature.startswith(b"PK"):
                with ZipFile(path) as archive:
                    for member in archive.infolist():
                        if member.is_dir() or Path(member.filename).suffix.lower() != ".pdf":
                            continue
                        member_path = relative + "!/" + member.filename.replace("\\", "/")
                        with pymupdf.open(stream=archive.read(member), filetype="pdf") as document:
                            counts[member_path] = document.page_count
    return counts


def inspect_pages(path, expected, errors):
    successful = set()
    seen = set()
    counts = Counter()
    files = Counter()
    with path.open(encoding="utf-8-sig") as stream:
        for line_number, line in enumerate(stream, 1):
            if not line.strip():
                continue
            try:
                row = json.loads(line)
                source, page, status, text, chars = (row[key] for key in ("path", "page", "status", "text", "chars"))
                if (not isinstance(source, str) or type(page) is not int or page < 1
                        or status not in {"ok", "empty", "error"} or not isinstance(text, str)
                        or type(chars) is not int or chars != len(text)):
                    raise ValueError("invalid page data")
            except (KeyError, TypeError, ValueError) as error:
                errors.append(f"OCR line {line_number}: {error}")
                continue
            source = source.replace("\\", "/")
            key = source, page
            if key in seen:
                errors.append(f"Duplicate OCR row: {source} page {page}")
                continue
            seen.add(key)
            counts[status] += 1
            if source not in expected or page > expected[source]:
                errors.append(f"OCR row outside the PDF inventory: {source} page {page}")
                continue
            files[source] += 1
            if status == "error":
                errors.append(f"OCR failed: {source} page {page}")
            elif status == "ok" and text.strip():
                successful.add(key)
            elif status == "ok" or text.strip():
                errors.append(f"OCR text/status mismatch: {source} page {page}")
    for source, pages in expected.items():
        if files[source] != pages:
            errors.append(f"Missing OCR pages: {source} ({files[source]}/{pages} rows)")
    print(f"OCR: {len(files)}/{len(expected)} PDFs, {sum(files.values())}/{sum(expected.values())} pages "
          f"({counts['ok']} with text, {counts['empty']} empty, {counts['error']} failed)")
    return successful


def is_private(path):
    parts = PurePosixPath(path.replace("\\", "/")).parts
    if not parts:
        return False
    return parts[0].lower() in {"application", "gate 2027"} or bool(PRIVATE_PDF.search(parts[-1]))


def check_provenance(row, source, label, successful, errors):
    if not isinstance(source, str) or not source.strip():
        errors.append(f"Missing source path: {label}")
        return
    if is_private(source):
        errors.append(f"Private source exposed in public JSON: {label}")
    if row.get("method") != "ocr":
        return
    page = row.get("page")
    if type(page) is not int or page < 1:
        errors.append(f"Missing OCR page provenance: {label}")
    elif successful is not None and (source.replace("\\", "/"), page) not in successful:
        errors.append(f"No OCR text for {label}: {source} page {page}")


def check_questions(data, subject, successful, errors):
    counts = Counter()
    questions = set()
    for question in data["questions"]:
        key = question["id"]
        if key in questions:
            errors.append(f"Duplicate question ID in {subject}: {key}")
        questions.add(key)
        check_provenance(question, question.get("origin"), key, successful, errors)
        graded = not question.get("reviewReason")
        counts["graded"] += graded
        counts["keys"] += bool(question.get("answer"))
        counts["worked"] += bool(question.get("steps"))
        if question.get("method") == "ocr":
            counts["ocr"] += 1
            if graded:
                errors.append(f"Unverified OCR question is ready for timed grading: {key}")
            if not question.get("stem", "").strip():
                errors.append(f"Empty OCR question stem: {key}")
        if not graded:
            continue
        answer = question.get("answer", [])
        kind = question.get("type")
        choices = question.get("choices") or []
        if kind == "NAT":
            valid = len(answer) == 2 and all(type(value) in {int, float} for value in answer) and answer[0] <= answer[1]
        else:
            valid = bool(answer) and all(type(value) is int and 0 <= value < len(choices) for value in answer)
            valid = valid and (kind == "MSQ" or kind == "MCQ" and len(answer) == 1)
        if not valid or not question.get("stem") or not question.get("topic") or question.get("marks") not in {1, 2}:
            errors.append(f"Invalid graded question: {key}")
    return counts


def check_catalog(folder, subjects, errors):
    catalog = read_json(folder / "_catalog.json")
    for subject, data in subjects.items():
        past = [q for q in data["questions"] if q["format"] == "PYQ"]
        counts = Counter(q.get("topic") for q in past)
        if catalog["subjects"].get(subject) != {
            "sections": sum(len(lesson["sections"]) for lesson in data["lessons"]),
            "pastQuestions": len(past),
        }:
            errors.append(f"Stale subject catalog: {subject}")
        for lesson in data["lessons"]:
            topic = lesson["topic"]
            coverage = catalog["topics"].get(topic)
            if coverage != {"sections": len(lesson["sections"]), "pastQuestions": counts[topic],
                            "headings": list(dict.fromkeys(section["title"] for section in lesson["sections"]))}:
                errors.append(f"Stale topic catalog: {topic}")


def compare_baseline(before, after, errors):
    for subject, previous in before["subjects"].items():
        if subject not in after["subjects"]:
            errors.append(f"Missing baseline subject: {subject}")
            continue
        current = after["subjects"][subject]
        for topic, sections in previous["lessons"].items():
            if topic not in current["lessons"]:
                errors.append(f"Missing baseline lesson: {subject}/{topic}")
            elif Counter(sections) - Counter(current["lessons"][topic]):
                errors.append(f"Original sections missing or changed: {subject}/{topic}")
        if Counter(previous["sharedSections"]) - Counter(current["sharedSections"]):
            errors.append(f"Original shared sections missing or changed: {subject}")
        missing = previous["questions"].keys() - current["questions"].keys()
        changed = [key for key in previous["questions"].keys() & current["questions"].keys()
                   if previous["questions"][key] != current["questions"][key]]
        if missing:
            errors.append(f"{subject}: {len(missing)} baseline question IDs missing; examples: {', '.join(sorted(missing)[:4])}")
        if changed:
            errors.append(f"{subject}: {len(changed)} baseline questions changed; examples: {', '.join(sorted(changed)[:4])}")


def inspect_knowledge(subjects, baseline, successful, errors):
    seen_topics = set()
    seen_questions = set()
    totals = Counter()
    print("Subject | Lessons | OCR sections | Questions | Added | Graded | OCR questions")
    for subject, data in subjects.items():
        if data.get("subject") != subject or data.get("schemaVersion") != 1:
            errors.append(f"Unexpected subject or schemaVersion in {subject}.json")
        sections = 0
        for lesson in data["lessons"]:
            topic = lesson["topic"]
            if topic in seen_topics:
                errors.append(f"Duplicate lesson topic: {topic}")
            seen_topics.add(topic)
            for section in lesson["sections"]:
                check_provenance(section, section.get("file"), topic, successful, errors)
                sections += section.get("method") == "ocr"
        for section in data["sharedSections"]:
            check_provenance(section, section.get("file"), subject, successful, errors)
            sections += section.get("method") == "ocr"
        stats = check_questions(data, subject, successful, errors)
        ids = {q["id"] for q in data["questions"]}
        if seen_questions & ids:
            errors.append(f"Question IDs repeated across subjects: {', '.join(sorted(seen_questions & ids)[:4])}")
        seen_questions.update(ids)
        added = len(ids - baseline["subjects"].get(subject, {}).get("questions", {}).keys())
        total = len(data["questions"])
        totals.update(stats)
        totals["added"] += added
        totals["sections"] += sections
        print(f"{subject} | {len(data['lessons'])} | {sections} | {total} | {added} | {stats['graded']} | {stats['ocr']}")
    print(f"Total | {len(seen_topics)} | {totals['sections']} | {len(seen_questions)} | {totals['added']} | "
          f"{totals['graded']} | {totals['ocr']}")
    print(f"Recovered answer keys: {totals['keys']}. Worked solutions: {totals['worked']}.")
    if successful is not None and not totals["sections"] and not totals["ocr"]:
        errors.append("The public knowledge base contains no OCR-derived material.")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--pages", type=Path, default=OCR_DIR / "pages.jsonl")
    parser.add_argument("--baseline", type=Path, default=OCR_DIR / "baseline.json")
    parser.add_argument("--data", type=Path, default=PROJECT / "public/data")
    parser.add_argument("--study-root", type=Path, default=PROJECT.parent / "GATE")
    parser.add_argument("--companion", type=Path)
    parser.add_argument("--skip-ocr", action="store_true", help="Validate the knowledge base without checking OCR progress.")
    parser.add_argument("--capture-baseline", action="store_true", help="Save a new baseline. Fails if the file already exists.")
    args = parser.parse_args()
    subjects = load_subjects(args.data)
    current = snapshot(subjects)
    if args.capture_baseline:
        args.baseline.parent.mkdir(parents=True, exist_ok=True)
        with args.baseline.open("x", encoding="utf-8") as stream:
            json.dump(current, stream, ensure_ascii=False, separators=(",", ":"))
            stream.write("\n")
        print(f"Saved baseline: {args.baseline}")
        return 0
    baseline = read_json(args.baseline)
    errors = []
    successful = None
    if not args.skip_ocr:
        companion = args.companion
        if companion is None:
            default_companion = args.study_root.parent / "GATE Forge Study Pack"
            companion = default_companion if default_companion.is_dir() else None
        successful = inspect_pages(args.pages, pdf_inventory(args.study_root, companion), errors)
    compare_baseline(baseline, current, errors)
    inspect_knowledge(subjects, baseline, successful, errors)
    check_catalog(args.data, subjects, errors)
    if errors:
        for error in errors[:30]:
            print(error, file=sys.stderr)
        print(f"Validation failed with {len(errors)} issues.", file=sys.stderr)
        return 1
    print("Validation passed.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
