"""Marks every script, the style sheet and the data in index.html with a version, taken from its content, so that a browser never mixes old
and new files. The modules of ../vrpetra that this page uses are marked too. Run it before every publish that changes any of them:
python tools/stamp.py          (with --check it only says whether the marks are right)"""
import hashlib
import json
import os
import re
import sys

ROOT = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
PAGE = os.path.join(ROOT, 'index.html')


def read(path):
    with open(os.path.join(ROOT, path), 'rb') as f:
        return f.read()


def mark(path):
    data = read(path)
    return hashlib.sha1(data if path.endswith(('.webp', '.jpg')) else data.replace(b'\r\n', b'\n')).hexdigest()[:8]


# every module that main.js reaches
seen, todo = [], ['src/main.js']
while todo:
    path = todo.pop()
    if path in seen:
        continue
    seen.append(path)
    for name in re.findall(r"(?:from|import)\s*\(?\s*'(\.[^']+\.js)'", read(path).decode('utf-8')):
        todo.append(os.path.normpath(os.path.join(os.path.dirname(path), name)).replace(os.sep, '/'))
dot = lambda p: p if p.startswith('.') else './' + p
files = sorted(p for p in seen if p != 'src/main.js')
imports = {'three': 'https://cdn.jsdelivr.net/npm/three@0.160/build/three.module.js', **{dot(p): f'{dot(p)}?v={mark(p)}' for p in files}}
data = sorted(f'data/{f}' for f in os.listdir(os.path.join(ROOT, 'data')))
marks = {p: mark(p) for p in data}
page = read('index.html').decode('utf-8')
lines = ',\n'.join(f'    {json.dumps(k)}: {json.dumps(v)}' for k, v in imports.items())
new = re.sub(r'(<script type="importmap">).*?(</script>)', lambda m: f'{m[1]}\n  {{ "imports": {{\n{lines}\n  }} }}\n{m[2]}', page, flags=re.S)
kind = lambda p: 'as="fetch" crossorigin' if p.endswith('.json') else 'as="image"'
early = [f'<link rel="preload" href="{p}?v={v}" {kind(p)}>' for p, v in marks.items()]
new = re.sub(r'(<!-- stamp -->\n).*?(<!-- /stamp -->)', lambda m: f'{m[1]}<script type="application/json" id="marks">{json.dumps(marks)}</script>\n' + '\n'.join(early) + f'\n{m[2]}', new, flags=re.S)
new = re.sub(r'src/main\.js(\?v=\w+)?"></script>', f'src/main.js?v={mark("src/main.js")}"></script>', new)
for sheet in ('../vrpetra/style.css', 'style.css'):
    new = re.sub(rf'"{re.escape(sheet)}(\?v=\w+)?"', f'"{sheet}?v={mark(sheet)}"', new)
if '--check' in sys.argv:
    print('right' if new == page else 'index.html needs new marks: python tools/stamp.py')
    sys.exit(new != page)
with open(PAGE, 'w', encoding='utf-8', newline='\n') as f:
    f.write(new)
print(len(files), 'scripts and', len(marks), 'data files marked')
