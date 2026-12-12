import json
import os
from pathlib import Path, PurePosixPath
import re
import sys
from xml.etree import ElementTree
from zipfile import ZipFile

root = Path(__file__).resolve().parents[2] / 'GATE'
folders = {'Gate 2025', 'Gate 2026', 'GATE Full resource', 'GATE_CS', 'Notes'}
root_notes = {'Computer Science Syllabus.pdf', 'Day_01_Preparation_Notes_and_Lab.md',
              'GATE CS Free Resourcs.pdf', 'GATE_80_Plus_Master_Blueprint_and_Schedule.md', 'GATE.zip'}
private = re.compile(r'admit.?card|score.?card|application.?form|payment|passport|signature|candidate.?response', re.I)
master = re.compile(r'G\d+Z\d+-CS26S\d+-(questionPaper|answerKey)\.pdf$', re.I)
text_formats = {'.csv', '.html', '.md', '.txt', '.json', '.tsv'}

def allowed(path):
    parts = path.parts
    if any(part.startswith('.') for part in parts):
        return False
    if len(parts) == 1:
        return path.name in root_notes or bool(master.fullmatch(path.name))
    return path.as_posix() == 'Application/CS_2026_Syllabus.pdf' or parts[0] in folders and not private.search(path.name)

def workbook_parts(path):
    with ZipFile(path) as workbook:
        parts = []
        for name in workbook.namelist():
            if name == 'xl/sharedStrings.xml' or name.startswith('xl/worksheets/') and name.endswith(('.xml','.rels')):
                document = ElementTree.fromstring(workbook.read(name))
                for child in document.iter():
                    if child.text and 'http' in child.text:
                        parts.append(child.text)
                    if child.get('TargetMode') == 'External' and child.get('Target'):
                        parts.append(child.get('Target'))
        return parts

def inventory():
    rows = []
    for folder, dirs, files in os.walk(root, followlinks=False):
        dirs[:] = [name for name in dirs if not name.startswith('.') and
                   (Path(folder) != root or name in folders or name in {'Application','GATE 2027'})]
        for name in files:
            file = Path(folder) / name
            relative = file.relative_to(root)
            if not allowed(relative) or file.is_symlink():
                continue
            kind = file.suffix.lower().lstrip('.')
            item = {'path': relative.as_posix(), 'kind': kind, 'size': file.stat().st_size}
            rows.append(item)
            if kind == 'xlsx':
                try:
                    item['texts'] = workbook_parts(file)
                except (OSError, ValueError, ElementTree.ParseError) as error:
                    item['error'] = str(error)
            elif kind == 'zip':
                with file.open('rb') as stream:
                    header = stream.read(5)
                if header == b'%PDF-':
                    item['kind'] = 'pdf'
                    item['note'] = 'PDF content with a ZIP extension.'
                    continue
                with ZipFile(file) as archive:
                    for member in archive.infolist():
                        if member.is_dir():
                            continue
                        entry = PurePosixPath(member.filename)
                        if entry.is_absolute() or '..' in entry.parts or any(part.startswith('.') for part in entry.parts) or private.search(entry.name):
                            continue
                        rows.append({'path': relative.as_posix() + '!/' + entry.as_posix(), 'archive': relative.as_posix(),
                                     'member': entry.as_posix(), 'kind': entry.suffix.lower().lstrip('.'), 'size': member.file_size})
    return rows

if len(sys.argv) == 3:
    archive, member = sys.argv[1:]
    relative = PurePosixPath(archive)
    if relative.is_absolute() or '..' in relative.parts or not allowed(relative):
        raise ValueError('Invalid workspace archive path.')
    with ZipFile(root.joinpath(*relative.parts)) as bundle:
        item = bundle.getinfo(member)
        if item.file_size > 96 * 1024**2:
            raise ValueError('Archive member exceeds the scan size limit.')
        sys.stdout.buffer.write(bundle.read(item))
else:
    print(json.dumps(inventory(), ensure_ascii=True))

