import json
from pathlib import Path
from xml.etree import ElementTree
from zipfile import ZipFile

project = Path(__file__).resolve().parents[1]
folder = project.parent / 'GATE' / 'GATE Full resource'

def cells(path):
    with ZipFile(path) as workbook:
        shared = []
        if 'xl/sharedStrings.xml' in workbook.namelist():
            data = ElementTree.fromstring(workbook.read('xl/sharedStrings.xml'))
            shared = [''.join(part.text or '' for part in item.findall('.//{*}t')) for item in data]
        for name in workbook.namelist():
            if not name.startswith('xl/worksheets/sheet') or not name.endswith('.xml'):
                continue
            sheet = ElementTree.fromstring(workbook.read(name))
            for cell in sheet.findall('.//{*}c'):
                value = cell.findtext('{*}v')
                if value is not None:
                    yield shared[int(value)] if cell.get('t') == 's' else value
                elif cell.get('t') == 'inlineStr':
                    yield ''.join(part.text or '' for part in cell.findall('.//{*}t'))

units = []
mappings = {
    'toc course index.xlsx': [
        ['automata'], ['cfg'], ['cfg', 'tm'], ['closure'], ['tm'], ['tm'],
    ],
    'dbms course index.xlsx': [
        ['normal'], ['ra'], ['ra'], ['sql'], ['fs'], ['indexes'], ['tx'], ['er'],
    ],
}
for filename, paths in mappings.items():
    unit = None
    for line in cells(folder / filename):
        parts = line.split('. ', 1)
        if len(parts) != 2 or not parts[0].isdigit():
            continue
        index, title = parts
        if title.startswith('Module ') and ' - ' in title:
            module, name = title.split(' - ', 1)
            unit = {'source': filename, 'title': name.strip(), 'topics': paths[int(module.split()[-1]) - 1], 'items': []}
            units.append(unit)
        elif unit and title.strip():
            unit['items'].append({'number': int(index), 'title': title.strip()})

with ZipFile(folder / 'GO CLASSES DA TEST SERIES.zip') as archive:
    supplementary = [Path(item).name for item in archive.namelist() if item.lower().endswith('.pdf')]

output = project / '.workspace-index'
output.mkdir(exist_ok=True)
(output / 'course-sequences.json').write_text(json.dumps({'units': units, 'supplementary': supplementary}, ensure_ascii=False), encoding='utf-8')
print(f'{len(units)} course modules, {sum(len(unit["items"]) for unit in units)} module entries, {len(supplementary)} DA supplementary papers')

