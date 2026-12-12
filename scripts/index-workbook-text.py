"""Index visible study-workbook rows for the inline reader."""
from pathlib import Path
import json
import re
from zipfile import ZipFile
from xml.etree import ElementTree as XML

project = Path(__file__).resolve().parents[1]
books = sorted((project.parent / 'GATE' / 'GATE Full resource').glob('*.xlsx'))
books.extend(sorted((project.parent / 'GATE Forge Study Pack').glob('*.xlsx')))
output = {}
for book in books:
    sheets = []
    with ZipFile(book) as archive:
        shared = []
        if 'xl/sharedStrings.xml' in archive.namelist():
            shared = [''.join(t.text or '' for t in s.findall('.//{*}t'))
                      for s in XML.fromstring(archive.read('xl/sharedStrings.xml'))]
        relationships = {row.attrib['Id']: row.attrib['Target'] for row in
                         XML.fromstring(archive.read('xl/_rels/workbook.xml.rels'))}
        for sheet in XML.fromstring(archive.read('xl/workbook.xml')).findall('.//{*}sheet'):
            ref = next(v for k, v in sheet.attrib.items() if k.endswith('}id'))
            target = relationships[ref]
            name = target.lstrip('/') if target.startswith('/') else 'xl/' + target
            lines = []
            for row in XML.fromstring(archive.read(name)).findall('.//{*}row'):
                values = []
                for cell in row.findall('{*}c'):
                    value = cell.findtext('{*}v')
                    kind = cell.get('t')
                    if kind == 's' and value is not None:
                        value = shared[int(value)]
                    elif kind == 'inlineStr':
                        value = ''.join(t.text or '' for t in cell.findall('.//{*}t'))
                    formula = cell.findtext('{*}f')
                    if value is None and formula is not None:
                        value = '=' + formula
                    if value:
                        values.append(value)
                if values:
                    line = ' | '.join(values)
                    lines.append(('## ' if re.match(r'^\d+\.\s+Module\s+\d+\s+-', line) else '') + line)
            sheets.append('# ' + sheet.attrib['name'] + '\n' + '\n'.join(lines))
    output[book.name] = '\n\n'.join(sheets)

destination = project / '.workspace-index' / 'workbooks.json'
destination.parent.mkdir(exist_ok=True)
destination.write_text(json.dumps(output, ensure_ascii=False), encoding='utf-8')
print(f'Indexed {len(output)} study workbooks.')
