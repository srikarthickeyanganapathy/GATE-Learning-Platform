"""Audit a GATE study tree and write complete UTF-8 text extracts."""

from __future__ import annotations

import argparse
import codecs
import os
from pathlib import Path
import sys
from xml.etree import ElementTree as ET
from zipfile import BadZipFile, ZipFile


PROJECT = Path(__file__).resolve().parents[1]
LOCAL_DEPS = PROJECT / ".workspace-index" / "audit-deps"
if LOCAL_DEPS.is_dir():
    sys.path.insert(0, str(LOCAL_DEPS))

import pymupdf as fitz


STUDY_TYPES = {".pdf", ".md", ".txt", ".docx"}
OCR_THRESHOLD = 100
WORD = "{http://schemas.openxmlformats.org/wordprocessingml/2006/main}"


def read_pdf(path: Path) -> list[str]:
    with fitz.open(path) as document:
        if document.needs_pass:
            raise ValueError("PDF requires a password")
        return [page.get_text("text", sort=True) for page in document]


def read_plain_text(path: Path) -> list[str]:
    data = path.read_bytes()
    if data.startswith((codecs.BOM_UTF32_LE, codecs.BOM_UTF32_BE)):
        return data.decode("utf-32").split("\f")
    if data.startswith((codecs.BOM_UTF16_LE, codecs.BOM_UTF16_BE)):
        return data.decode("utf-16").split("\f")
    for encoding in ("utf-8-sig", "cp1252", "latin-1"):
        try:
            return data.decode(encoding).split("\f")
        except UnicodeDecodeError:
            continue
    raise ValueError("Unable to decode text")


def read_docx(path: Path) -> tuple[list[str], str]:
    with ZipFile(path) as archive:
        root = ET.fromstring(archive.read("word/document.xml"))
        cached_pages = None
        if "docProps/app.xml" in archive.namelist():
            properties = ET.fromstring(archive.read("docProps/app.xml"))
            cached_pages = properties.findtext("{*}Pages")
        body = root.find(WORD + "body")
        if body is None:
            raise ValueError("DOCX has no document body")
        has_rendered_breaks = body.find(".//" + WORD + "lastRenderedPageBreak") is not None
        pages: list[list[str]] = [[]]
        for paragraph in body.iter(WORD + "p"):
            page_before = paragraph.find(WORD + "pPr/" + WORD + "pageBreakBefore")
            if not has_rendered_breaks and page_before is not None and pages[-1]:
                if page_before.get(WORD + "val", "true") not in {"false", "off", "0"}:
                    pages.append([])
            for node in paragraph.iter():
                if node.tag == WORD + "t":
                    pages[-1].append(node.text or "")
                elif node.tag == WORD + "tab":
                    pages[-1].append("\t")
                elif node.tag == WORD + "lastRenderedPageBreak":
                    pages.append([])
                elif node.tag == WORD + "br":
                    page_break = node.get(WORD + "type") == "page"
                    if page_break and not has_rendered_breaks:
                        pages.append([])
                    elif not page_break:
                        pages[-1].append("\n")
            pages[-1].append("\n")
        page_count = (
            str(len(pages)) if has_rendered_breaks
            else (cached_pages + " (cached)" if cached_pages else "Unpaginated")
        )
        return ["".join(parts) for parts in pages], page_count


def study_files(root: Path, output: Path) -> list[Path]:
    def fail(error: OSError) -> None:
        raise error

    found = []
    for folder, directories, names in os.walk(root, onerror=fail):
        current = Path(folder)
        directories[:] = [name for name in directories if (current / name).resolve() != output]
        found.extend(current / name for name in names if Path(name).suffix.lower() in STUDY_TYPES)
    return sorted(found, key=lambda path: path.relative_to(root).as_posix().casefold())


def write_extract(destination: Path, pages: list[str], label: str) -> None:
    destination.parent.mkdir(parents=True, exist_ok=True)
    with destination.open("w", encoding="utf-8", newline="\n") as handle:
        for number, text in enumerate(pages, 1):
            handle.write(f"--- {label} {number} ---\n")
            handle.write(text)
            if not text.endswith("\n"):
                handle.write("\n")
            handle.write("\n")


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("study_folder", type=Path, nargs="?", default=PROJECT.parent / "GATE")
    parser.add_argument("--output", type=Path, default=PROJECT / "extracted_text")
    args = parser.parse_args()
    root, output = args.study_folder.resolve(), args.output.resolve()
    if not root.is_dir() or root == output:
        parser.error("Use an existing study folder and a separate output directory.")

    files = study_files(root, output)
    output.mkdir(parents=True, exist_ok=True)
    table = ["Filename | Total Pages | Extracted Characters | Status"]
    ocr = []
    errors = []
    for file in files:
        relative = file.relative_to(root)
        name = relative.as_posix()
        extension = file.suffix.lower()
        try:
            label = "Page"
            if extension == ".pdf":
                pages = read_pdf(file)
                total = str(len(pages))
            elif extension == ".docx":
                pages, total = read_docx(file)
                if total != str(len(pages)):
                    label = "Text section"
            else:
                pages = read_plain_text(file)
                total = str(len(pages))

            short = [
                (number, len(text.strip()))
                for number, text in enumerate(pages, 1)
                if extension == ".pdf" and len(text.strip()) < OCR_THRESHOLD
            ]
            status = "SCANNED_IMAGE_NEEDS_OCR" if short else "TEXT_OK"
            if short:
                details = ", ".join(f"{number} ({length} chars)" for number, length in short)
                ocr.append(f"{name} | {len(short)}/{len(pages)} pages | {details}")

            destination = output / relative.parent / (relative.name + ".txt")
            write_extract(destination, pages, label)
            table.append(f"{name} | {total} | {sum(map(len, pages))} | {status}")
        except (OSError, ValueError, RuntimeError, KeyError, ET.ParseError, BadZipFile) as error:
            errors.append(f"{name} | {type(error).__name__} | {error}")
            table.append(f"{name} | Unknown | Unknown | EXTRACTION_ERROR")

    report = "\n".join(table) + "\n"
    (output / "_audit_report.txt").write_text(report, encoding="utf-8")
    ocr_header = "Filename | Flagged pages / Total pages | Page number (stripped characters)"
    (output / "_ocr_required.txt").write_text("\n".join([ocr_header, *ocr]) + "\n", encoding="utf-8")
    if errors:
        (output / "_extraction_errors.txt").write_text("\n".join(errors) + "\n", encoding="utf-8")
    print(report, end="")
    return bool(errors)


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8")
    raise SystemExit(main())
