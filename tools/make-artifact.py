#!/usr/bin/env python3
"""Turn the single-file production build (dist/index.html) into the three files the
claude.ai artifact wants: a small page (no <html>/<head>/<body>), game.js and game.css.

    npm run build && python3 tools/make-artifact.py <out-dir>
"""
import re, sys, os
out = sys.argv[1] if len(sys.argv) > 1 else 'dist-artifact'
os.makedirs(out, exist_ok=True)
s = open('dist/index.html', encoding='utf-8').read()
s = re.sub(r'<!doctype html>\s*', '', s, flags=re.I)
s = re.sub(r'<html[^>]*>\s*', '', s, count=1, flags=re.I)
s = re.sub(r'\s*</html>\s*$', '\n', s, flags=re.I)
s = re.sub(r'<head>\s*', '', s, count=1, flags=re.I)
s = re.sub(r'\s*</head>\s*', '\n', s, count=1, flags=re.I)
s = re.sub(r'<body>\s*', '', s, count=1, flags=re.I)
s = re.sub(r'\s*</body>\s*', '\n', s, count=1, flags=re.I)
for pat in [r'<meta charset="utf-8">\s*', r'<meta name="viewport"[^>]*>\s*', r'<meta name="theme-color"[^>]*>\s*', r'<meta name="description"[^>]*>\s*']:
    s = re.sub(pat, '', s, count=1, flags=re.I)
title = '<title>הבית השרוף של יפתח</title>'
assert title in s
s = s.replace(title, '', 1)
s = (title + '\n<style>:root{color-scheme:dark}html,body{background:#000;color:#ece6dc}</style>\n'
     '<script>document.documentElement.lang="he";document.documentElement.dir="rtl";</script>\n') + s.lstrip()
m = re.search(r'<script type="module"[^>]*>', s); end = s.find('</script>', m.end())
js = s[m.end():end]; rest = s[:m.start()] + s[end + len('</script>'):]
m2 = re.search(r'<style rel="stylesheet"[^>]*>', rest); end2 = rest.find('</style>', m2.end())
css = rest[m2.end():end2]
page = rest[:m2.start()] + '<link rel="stylesheet" href="game.css">' + rest[end2 + len('</style>'):]
page = page.rstrip() + '\n<script type="module" src="game.js"></script>\n'
open(os.path.join(out, 'game.js'), 'w', encoding='utf-8').write(js)
open(os.path.join(out, 'game.css'), 'w', encoding='utf-8').write(css)
open(os.path.join(out, 'habayit-hasaruf.html'), 'w', encoding='utf-8').write(page)
print(f'page {len(page)}  js {len(js)}  css {len(css)}  -> {out}')
