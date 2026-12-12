"""Run local Windows OCR on every page and checkpoint each completed PDF."""
from __future__ import annotations

import argparse
import base64
from concurrent.futures import ProcessPoolExecutor, as_completed
import hashlib
import json
from pathlib import Path
import subprocess
import sys
from zipfile import BadZipFile, ZipFile

from audit_and_extract import fitz, PROJECT


BRIDGE = r"""
$ErrorActionPreference='Stop'
$ProgressPreference='SilentlyContinue'
[Console]::InputEncoding=[Text.UTF8Encoding]::new($false)
[Console]::OutputEncoding=[Text.UTF8Encoding]::new($false)
Add-Type -AssemblyName System.Runtime.WindowsRuntime
$null=[Windows.Graphics.Imaging.BitmapDecoder,Windows.Graphics.Imaging,ContentType=WindowsRuntime]
$null=[Windows.Graphics.Imaging.SoftwareBitmap,Windows.Graphics.Imaging,ContentType=WindowsRuntime]
$null=[Windows.Media.Ocr.OcrEngine,Windows.Media.Ocr,ContentType=WindowsRuntime]
$null=[Windows.Media.Ocr.OcrResult,Windows.Media.Ocr,ContentType=WindowsRuntime]
$null=[Windows.Globalization.Language,Windows.Globalization,ContentType=WindowsRuntime]
$asTask=[System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object {$_.Name -eq 'AsTask' -and $_.IsGenericMethod -and $_.GetParameters().Length -eq 1 -and $_.GetParameters()[0].ParameterType.Name -like 'IAsyncOperation*'} | Select-Object -First 1
function Wait-Value($operation,[type]$resultType) {
 $job=$asTask.MakeGenericMethod($resultType).Invoke($null,@($operation))
 $job.GetAwaiter().GetResult()
}
$engine=[Windows.Media.Ocr.OcrEngine]::TryCreateFromLanguage([Windows.Globalization.Language]::new('en-US'))
if($null -eq $engine){throw 'English Windows OCR is unavailable.'}
[Console]::WriteLine('READY')
while($line=[Console]::ReadLine()){
 $image=$null
 $stream=$null
 $memory=$null
 try{
  $memory=[System.IO.MemoryStream]::new([Convert]::FromBase64String($line))
  $stream=[System.IO.WindowsRuntimeStreamExtensions]::AsRandomAccessStream($memory)
  $decoder=Wait-Value ([Windows.Graphics.Imaging.BitmapDecoder]::CreateAsync($stream)) ([Windows.Graphics.Imaging.BitmapDecoder])
  $image=Wait-Value ($decoder.GetSoftwareBitmapAsync()) ([Windows.Graphics.Imaging.SoftwareBitmap])
  $result=Wait-Value ($engine.RecognizeAsync($image)) ([Windows.Media.Ocr.OcrResult])
  $text=($result.Lines | ForEach-Object {$_.Text}) -join [char]10
  [Console]::WriteLine((@{text=$text} | ConvertTo-Json -Compress))
 }catch{[Console]::WriteLine((@{error=$_.Exception.Message} | ConvertTo-Json -Compress))}
 finally{if($image){$image.Dispose()};if($stream){$stream.Dispose()};if($memory){$memory.Dispose()}}
}
"""


class Engine:
    def __enter__(self):
        command = base64.b64encode(BRIDGE.encode("utf-16-le")).decode("ascii")
        self.process = subprocess.Popen(
            ["powershell.exe", "-NoProfile", "-EncodedCommand", command],
            stdin=subprocess.PIPE, stdout=subprocess.PIPE, text=True, encoding="utf-8",
            creationflags=subprocess.CREATE_NO_WINDOW,
        )
        if self.process.stdout.readline().strip() != "READY":
            self.process.wait()
            raise RuntimeError("Windows OCR engine did not initialize")
        return self

    def page(self, page, pixels):
        scale = pixels / max(page.rect.width, page.rect.height)
        pixmap = page.get_pixmap(matrix=fitz.Matrix(scale, scale), colorspace=fitz.csGRAY, alpha=False)
        self.process.stdin.write(base64.b64encode(pixmap.tobytes("png")).decode("ascii") + "\n")
        self.process.stdin.flush()
        reply = self.process.stdout.readline()
        if not reply:
            raise RuntimeError("Windows OCR engine exited during extraction")
        result = json.loads(reply)
        if result.get("error"):
            raise RuntimeError(result["error"])
        return result["text"].strip()

    def __exit__(self, *_):
        self.process.stdin.close()
        try:
            self.process.wait(timeout=10)
        except subprocess.TimeoutExpired:
            self.process.kill()
            self.process.wait()


def load_checkpoint(path):
    if not path.exists():
        return {}
    rows = {}
    with path.open(encoding="utf-8") as handle:
        for line in handle:
            try:
                row = json.loads(line)
            except json.JSONDecodeError:
                continue
            if row["status"] != "error":
                rows[row["page"]] = row
    return rows


def open_pdf(source, member):
    if member is None:
        return fitz.open(source)
    with ZipFile(source) as archive:
        return fitz.open(stream=archive.read(member), filetype="pdf")


def process_pdf(name, source, member, checkpoint, pixels, retry_empty):
    rows = load_checkpoint(checkpoint)
    with open_pdf(source, member) as pdf:
        if pdf.needs_pass:
            raise RuntimeError(f"Password required: {name}")
        missing = [page for page in range(1, len(pdf) + 1)
                   if page not in rows or retry_empty and rows[page]["status"] == "empty"]
        if missing:
            with Engine() as engine, checkpoint.open("a", encoding="utf-8") as saved:
                # Separate a potentially incomplete final line left by a stopped run.
                saved.write("\n")
                for page in missing:
                    try:
                        resolution = min(2500, max(pixels, int(pixels * 1.4))) if page in rows else pixels
                        text = engine.page(pdf[page - 1], resolution)
                        row = dict(path=name, page=page, text=text, chars=len(text), status="ok" if text else "empty")
                    except Exception as error:
                        if engine.process.poll() is not None:
                            raise
                        row = dict(path=name, page=page, text="", chars=0, status="error", error=str(error))
                    saved.write(json.dumps(row, ensure_ascii=False) + "\n")
                    saved.flush()
                    rows[page] = row
        return len(pdf), sum(row["status"] == "ok" for row in rows.values()), sum(
            row["status"] == "error" for row in rows.values()
        )


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--root", type=Path, default=PROJECT.parent / "GATE")
    parser.add_argument("--output", type=Path, default=PROJECT / ".workspace-index/full-ocr")
    parser.add_argument("--workers", type=int, default=4)
    parser.add_argument("--pixels", type=int, default=1700)
    parser.add_argument("--retry-empty", action="store_true", help="Retry previously empty pages at a higher resolution.")
    args = parser.parse_args()
    source_root, output = args.root.resolve(), args.output.resolve()
    source_files = {p.relative_to(source_root).as_posix():(p,None) for p in source_root.rglob("*")
                    if p.is_file() and p.suffix.lower() == ".pdf"}
    for source in source_root.rglob("*.zip"):
        name = source.relative_to(source_root).as_posix()
        try:
            with ZipFile(source) as archive:
                for member in archive.namelist():
                    if member.lower().endswith(".pdf"):
                        source_files[name + "!/" + member] = (source, member)
        except BadZipFile:
            with source.open("rb") as handle:
                if handle.read(5) == b"%PDF-":
                    source_files[name] = (source, None)
    pack = source_root.parent / "GATE Forge Study Pack"
    for source in pack.glob("*.pdf"):
        source_files["Forge Study Pack/" + source.name] = (source, None)
    if not source_files:
        parser.error("No PDFs found")

    directory = output / "checkpoints"
    directory.mkdir(parents=True, exist_ok=True)
    jobs = []
    for name, (source, member) in source_files.items():
        stat = source.stat()
        identity = hashlib.sha256(f"winocr-lines-v1:{args.pixels}:{name}:{stat.st_size}:{stat.st_mtime_ns}".encode()).hexdigest()
        jobs.append((name, source, member, directory / (identity + ".jsonl")))
    # Schedule long volumes first to keep all OCR workers busy.
    jobs.sort(key=lambda item:item[1].stat().st_size, reverse=True)
    print(f"OCR queued for {len(jobs)} PDFs with {args.workers} local workers", flush=True)
    completed = {}
    with ProcessPoolExecutor(max_workers=args.workers) as pool:
        tasks = {pool.submit(process_pdf, *job, args.pixels, args.retry_empty):job[0] for job in jobs}
        for task in as_completed(tasks):
            name = tasks[task]
            try:
                count, readable, errors = task.result()
                completed[name] = dict(path=name, pages=count, readable=readable, errors=errors)
                print(f"{len(completed)}/{len(jobs)} | {name} | {count} pages | {readable} readable | {errors} errors", flush=True)
            except Exception as error:
                completed[name] = dict(path=name, error=str(error))
                print(f"{name} | {error}", file=sys.stderr, flush=True)
    with (output / "pages.jsonl").open("w", encoding="utf-8") as result:
        for name, _, _, checkpoint in sorted(jobs):
            rows = load_checkpoint(checkpoint)
            for page in sorted(rows):
                result.write(json.dumps(rows[page], ensure_ascii=False) + "\n")
    manifest = dict(engine="Windows OCR en-US", targetPixels=args.pixels,
                    documents=[completed[name] for name in sorted(completed)])
    (output / "manifest.json").write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    return int(any(row.get("error") or row["errors"] for row in completed.values()))


if __name__ == "__main__":
    raise SystemExit(main())
