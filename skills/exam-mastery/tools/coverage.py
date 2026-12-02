"""Check which study items were actually taught, by searching the course's own notes.

Usage:  python3 coverage.py <notes-text-folder> <items-file>

<notes-text-folder> holds one .txt file per deck or document. Pages are marked with lines like
"=== p12" (the ocr and pdftext tools print these). A file without markers counts as one page.

<items-file> has one study item per line:
    Item name | regex 1 | regex 2 | ...
The first regex is matched case-sensitively (use it for rule numbers, e.g. 404\\s*\\(?b),
the rest ignore case (names, key phrases). Lines starting with # are skipped.

Output, per item: hits per pattern and the top decks, then every page it appears on, so the
drill can carry a "Taught" column (deck and page). Items with no hits at all are listed at the end:
cut them or ask the student whether they were taught.
"""
import collections
import glob
import os
import re
import sys

if len(sys.argv) != 3:
    sys.exit(__doc__)
folder, items_file = sys.argv[1], sys.argv[2]

pages = []  # (deck, page, text)
for f in sorted(glob.glob(os.path.join(folder, '*.txt'))):
    deck = re.sub(r'(\.pdf)?\.txt$', '', os.path.basename(f))
    cur, buf = 1, []
    for line in open(f, errors='ignore'):
        m = re.match(r'=== p(\d+)', line)
        if m:
            if buf:
                pages.append((deck, cur, ' '.join(buf)))
            cur, buf = int(m.group(1)), []
        else:
            buf.append(line.strip())
    if buf:
        pages.append((deck, cur, ' '.join(buf)))

missing = []
for raw in open(items_file, encoding='utf-8'):
    raw = raw.strip()
    if not raw or raw.startswith('#'):
        continue
    name, *pats = [p.strip() for p in raw.split('|')]
    summary, where = [], set()
    for i, p in enumerate(pats):
        rx = re.compile(p, 0 if i == 0 else re.I)
        hits = [(d, pg) for d, pg, t in pages if rx.search(t)]
        where.update(hits)
        top = ', '.join(f'{d}({c})' for d, c in collections.Counter(d for d, _ in hits).most_common(3))
        summary.append(f'{len(hits)} [{top}]')
    print(f'{name:18s} | ' + ' | '.join(summary))
    if where:
        print('    taught at: ' + '; '.join(f'{d} p{pg}' for d, pg in sorted(where)[:12]))
    else:
        missing.append(name)

print(f'\n{len(pages)} pages searched.')
if missing:
    print('NOT FOUND in the notes (cut, or ask the student): ' + ', '.join(missing))
