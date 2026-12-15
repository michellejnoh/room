"""Stamp every script URL with the release number, so a phone never mixes a new room.js with an old city.js.

Run before each release:  python3 tools/stamp.py
It writes version.txt and rewrites the import map and the module tag in index.html.
"""
import json, re, time, pathlib
root = pathlib.Path(__file__).resolve().parent.parent
v = str(int(time.time()))
(root / 'version.txt').write_text(v + '\n')
mods = sorted(p.relative_to(root).as_posix() for p in list(root.glob('*.js')) + list(root.glob('vendor/*.js')))
imports = {'three': f'./vendor/three.module.min.js?v={v}'}
for m in mods:
    imports['./' + m] = f'./{m}?v={v}'
html = (root / 'index.html').read_text()
html = re.sub(r'<script type="importmap">.*?</script>', '<script type="importmap">' + json.dumps({'imports': imports}, separators=(',', ':')) + '</script>', html, flags=re.S)
html = re.sub(r'<script type="module" src="room\.js[^"]*"></script>', f'<script type="module" src="room.js?v={v}"></script>', html)
(root / 'index.html').write_text(html)
print('stamped', v, len(imports), 'modules')
