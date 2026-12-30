"""Marks every script, the style sheet and the data of every visit in index.html with a version, taken from its content. A browser that still has
the old files then loads the new ones, instead of mixing both. It also lists the files that the browser should ask for all at once. Run it before every publish
that changes src/, data/ or style.css:
python tools/stamp.py          (with --check it only says whether the marks are right)"""
import hashlib
import json
import os
import re
import sys

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
PAGE = os.path.join(ROOT, 'index.html')


# what the village is built from, asked for at once, and what comes just after opening
FIRST = ['petra.json', 'facades.json', 'fronts.json', 'overrides.json', 'bonany.json', 'ground.webp', 'kerb.webp', 'aerial.jpg']
LATER = ['around.json', 'around.jpg', 'hills.jpg', 'bonany.jpg', 'bonany_wide.jpg', 'bonany_paving.webp', 'routes.json', 'shops.json', 'tours.json', 'festivals.json', 'life.json', 'dimoni.json', 'about.json']


def mark(path):
    with open(os.path.join(ROOT, path), 'rb') as f:
        data = f.read()
    return hashlib.sha1(data if path.endswith(('.webp', '.jpg')) else data.replace(b'\r\n', b'\n')).hexdigest()[:8]


with open(PAGE, encoding='utf-8', newline='') as f:
    page = f.read()
files = sorted(f for f in os.listdir(os.path.join(ROOT, 'src')) if f.endswith('.js') and f != 'copier.js')    # that one is a worker
imports = {'three': 'https://cdn.jsdelivr.net/npm/three@0.160/build/three.module.js'}
imports.update({f'./src/{f}': f'./src/{f}?v={mark(f"src/{f}")}' for f in files})
lines = ',\n'.join(f'    {json.dumps(k)}: {json.dumps(v)}' for k, v in imports.items())
new = re.sub(r'(<script type="importmap">).*?(</script>)', lambda m: f'{m[1]}\n  {{ "imports": {{\n{lines}\n  }} }}\n{m[2]}', page, flags=re.S)
marks = {f'data/{f}': mark(f'data/{f}') for f in FIRST + LATER}
kind = lambda f: 'as="fetch" crossorigin' if f.endswith('.json') else 'as="image"'
early = [f'<link rel="modulepreload" href="{v}"{" crossorigin" if k == "three" else ""}>' for k, v in imports.items()]
early += [f'<link rel="preload" href="data/{f}?v={marks[f"data/{f}"]}" {kind(f)}>' for f in FIRST]
new = re.sub(r'(<!-- stamp -->\n).*?(<!-- /stamp -->)', lambda m: f'{m[1]}<script type="application/json" id="marks">{json.dumps(marks)}</script>\n' + '\n'.join(early) + f'\n{m[2]}', new, flags=re.S)
new = re.sub(r'src/main\.js(\?v=\w+)?"></script>', f'src/main.js?v={mark("src/main.js")}"></script>', new)
new = re.sub(r'href="style\.css(\?v=\w+)?"', f'href="style.css?v={mark("style.css")}"', new)
if '--check' in sys.argv:
    print('right' if new == page else 'index.html needs new marks: python tools/stamp.py')
    sys.exit(new != page)
with open(PAGE, 'w', encoding='utf-8', newline='') as f:
    f.write(new)
print(len(files), 'scripts and', len(marks), 'data files marked')
