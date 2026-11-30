#!/usr/bin/env python3
"""build-test.py: inline music.js, gamesfx.js and (if present) tunes.js into test.html -> dist/index.html,
one self-contained file with no external resources."""
import os, re
HERE = os.path.dirname(os.path.abspath(__file__))
html = open(os.path.join(HERE, 'test.html'), encoding='utf-8').read()
def inline(m):
    name = m.group(1); p = os.path.join(HERE, name)
    if not os.path.exists(p):
        print('  (skipping missing %s)' % name); return ''
    js = open(p, encoding='utf-8').read().replace('</script', '<\\/script')
    return '<script>/* ---- %s ---- */\n%s\n</script>' % (name, js)
out = re.sub(r'<script src="([\w.\-]+\.js)"></script>', inline, html)
assert out.startswith('<!DOCTYPE html>') and 'src=' not in re.sub(r'<script>.*?</script>', '', out, flags=re.S)
os.makedirs(os.path.join(HERE, 'dist'), exist_ok=True)
open(os.path.join(HERE, 'dist', 'index.html'), 'w', encoding='utf-8').write(out)
print('dist/index.html', len(out), 'bytes')
