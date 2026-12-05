#!/usr/bin/env bash
# Checks relative links in docs/ and README.md: whether the files exist and the anchors match.
# Usage: bash docs/check-links.sh
set -euo pipefail
cd "$(dirname "$0")/.."
python3 - <<'PY'
import re, pathlib, sys, unicodedata

def anchors(path):
    out = set()
    for line in pathlib.Path(path).read_text().split('\n'):
        m = re.match(r'^#{1,6} (.+?)\s*$', line)
        if not m: continue
        t = re.sub(r'`|\*\*|\*|\[|\]|\(.*?\)', '', m.group(1))
        a = re.sub(r'[^\w一-鿿\s-]', '', t).strip().lower().replace(' ', '-')
        out.add(a)
    return out

files = [p for p in pathlib.Path('.').rglob('*.md')
         if 'node_modules' not in p.parts
         and not str(p).startswith(('ios/build', 'ios/Vendor', 'android/Vendor', 'android/build'))]
bad = []
for f in files:
    text = f.read_text()
    for m in re.finditer(r'\[[^\]]*\]\(([^)\s]+)\)', text):
        href = m.group(1)
        if href.startswith(('http://', 'https://', 'mailto:')): continue
        path, _, frag = href.partition('#')
        target = (f.parent / path).resolve() if path else f.resolve()
        if not target.exists():
            bad.append(f'{f}: file does not exist → {href}')
            continue
        if frag and frag not in anchors(target):
            bad.append(f'{f}: anchor not found → {href}')
        # The site publishes only docs/api, docs/guides, docs/android, their English versions
        # docs/en/… and the two home pages. Links from them to pages not on the site are broken links
        # on the site
        published = lambda q: q.parts[:2] in (('docs', 'api'), ('docs', 'guides'), ('docs', 'android')) or q.parts[:3] in (('docs', 'en', 'api'), ('docs', 'en', 'guides'), ('docs', 'en', 'android')) or q.as_posix() in ('docs/index.md', 'docs/en/index.md')
        rel = pathlib.Path(f)
        if published(rel) and not published(target.relative_to(pathlib.Path('.').resolve())) and target.suffix == '.md':
            bad.append(f'{f}: links to a page that is not published on the site → {href}')
if bad:
    print(f'Link check: {len(bad)} problem(s)\n')
    for b in bad: print('  ✗', b)
    sys.exit(1)
print(f'Link check: {len(files)} documents, every link resolves')
PY
