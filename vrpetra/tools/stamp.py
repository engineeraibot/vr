"""Marks every script and the style sheet in index.html with a version, taken from its content. A browser that still has
the old files then loads the new ones, instead of mixing both. Run it before every publish that changes src/ or style.css:
python tools/stamp.py          (with --check it only says whether the marks are right)"""
import hashlib
import json
import os
import re
import sys

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
PAGE = os.path.join(ROOT, 'index.html')


def mark(path):
    with open(os.path.join(ROOT, path), 'rb') as f:
        return hashlib.sha1(f.read().replace(b'\r\n', b'\n')).hexdigest()[:8]


with open(PAGE, encoding='utf-8', newline='') as f:
    page = f.read()
files = sorted(f for f in os.listdir(os.path.join(ROOT, 'src')) if f.endswith('.js') and f != 'copier.js')    # that one is a worker
imports = {'three': 'https://cdn.jsdelivr.net/npm/three@0.160/build/three.module.js'}
imports.update({f'./src/{f}': f'./src/{f}?v={mark(f"src/{f}")}' for f in files})
lines = ',\n'.join(f'    {json.dumps(k)}: {json.dumps(v)}' for k, v in imports.items())
new = re.sub(r'(<script type="importmap">).*?(</script>)', lambda m: f'{m[1]}\n  {{ "imports": {{\n{lines}\n  }} }}\n{m[2]}', page, flags=re.S)
new = re.sub(r'src/main\.js(\?v=\w+)?"></script>', f'src/main.js?v={mark("src/main.js")}"></script>', new)
new = re.sub(r'href="style\.css(\?v=\w+)?"', f'href="style.css?v={mark("style.css")}"', new)
if '--check' in sys.argv:
    print('right' if new == page else 'index.html needs new marks: python tools/stamp.py')
    sys.exit(new != page)
with open(PAGE, 'w', encoding='utf-8', newline='') as f:
    f.write(new)
print(len(files), 'scripts marked')
