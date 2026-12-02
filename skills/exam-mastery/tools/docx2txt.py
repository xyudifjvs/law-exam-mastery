"""Print the text of Word (.docx) files, on any computer with Python 3. No extra packages.

Usage:  python3 docx2txt.py <file.docx> [more.docx ...]      (on Windows: py docx2txt.py ...)
        python3 docx2txt.py <file.docx> --out <folder>       writes <folder>/<name>.txt instead

Keeps paragraphs, line breaks, tabs, tables (cells joined with " | ") and footnotes, which is
where keys and sample answers usually keep their points. Old .doc files (Word 97-2003) are a
different format: open them in Word and save as .docx or PDF first.
"""
import os
import re
import sys
import zipfile
import xml.etree.ElementTree as ET

W = '{http://schemas.openxmlformats.org/wordprocessingml/2006/main}'


def para_text(p):
    out = []
    for el in p.iter():
        if el.tag == W + 't':
            out.append(el.text or '')
        elif el.tag == W + 'tab':
            out.append('\t')
        elif el.tag in (W + 'br', W + 'cr'):
            out.append('\n')
    return ''.join(out)


def block_lines(body):
    lines = []
    for child in body:
        if child.tag == W + 'p':
            is_list = child.find(f'{W}pPr/{W}numPr') is not None  # bulleted or numbered item
            lines.append(('• ' if is_list else '') + para_text(child))
        elif child.tag == W + 'tbl':
            for row in child.iter(W + 'tr'):
                cells = []
                for cell in row.iter(W + 'tc'):
                    cells.append(' '.join(para_text(p) for p in cell.iter(W + 'p')).strip())
                lines.append(' | '.join(cells))
        elif child.tag == W + 'sdt':  # content controls wrap ordinary paragraphs
            content = child.find(W + 'sdtContent')
            if content is not None:
                lines.extend(block_lines(content))
    return lines


def docx_text(path):
    with zipfile.ZipFile(path) as z:
        root = ET.fromstring(z.read('word/document.xml'))
        lines = block_lines(root.find(W + 'body'))
        for part in ('word/footnotes.xml', 'word/endnotes.xml'):
            if part in z.namelist():
                notes = [para_text(p) for p in ET.fromstring(z.read(part)).iter(W + 'p')]
                notes = [n for n in notes if n.strip()]
                if notes:
                    lines += ['', '--- ' + part.split('/')[1].split('.')[0] + ' ---'] + notes
    return re.sub(r'\n{3,}', '\n\n', '\n'.join(lines)).strip() + '\n'


def main(argv):
    out_dir = None
    if '--out' in argv:
        i = argv.index('--out')
        out_dir = argv[i + 1]
        argv = argv[:i] + argv[i + 2:]
        os.makedirs(out_dir, exist_ok=True)
    if not argv:
        sys.exit(__doc__)
    for path in argv:
        if not path.lower().endswith('.docx'):
            print(f'skipped (not .docx): {path}', file=sys.stderr)
            continue
        try:
            text = docx_text(path)
        except (zipfile.BadZipFile, KeyError, ET.ParseError) as err:
            print(f'could not read {path}: {err}', file=sys.stderr)
            continue
        if out_dir:
            name = os.path.splitext(os.path.basename(path))[0] + '.txt'
            with open(os.path.join(out_dir, name), 'w', encoding='utf-8') as f:
                f.write(text)
            print(os.path.join(out_dir, name))
        else:
            sys.stdout.reconfigure(encoding='utf-8')
            print(f'===== {path}\n{text}')


if __name__ == '__main__':
    main(sys.argv[1:])
