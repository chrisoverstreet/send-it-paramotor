#!/usr/bin/env python3
"""Packs the whole game into one page for the app: game/index.html with every script, stylesheet and font inside it.

Usage: python3 bundle.py <gameFolder> <out.html>      Xcode runs this on every build, so the app always holds the game as it is in this repository.
One page means the app can open it at the website's own address without a connection, so sign-in, share links and group flights work unchanged.
"""
import base64, pathlib, re, sys

game, out, here = pathlib.Path(sys.argv[1]), pathlib.Path(sys.argv[2]), pathlib.Path(__file__).parent
html = (game / 'index.html').read_text('utf-8')

def once(pattern, new, text):
    text, n = re.subn(pattern, lambda m: new, text, flags=re.S)
    if n != 1: sys.exit(f'bundle.py: expected one {pattern!r} in index.html, found {n}')
    return text

def font(family, weight, name):
    data = base64.b64encode((here / 'fonts' / name).read_bytes()).decode()
    return f"@font-face{{font-family:'{family}';font-weight:{weight};font-display:block;src:url(data:font/woff2;base64,{data}) format('woff2')}}"

def script(m):
    code = (game / m[1]).read_text('utf-8')
    if re.search(r'</script|<!--', code, re.I): sys.exit(f'bundle.py: {m[1]} has </script or <!-- in it, which would break the page')
    return f'<script>{code}\n//# sourceURL={m[1]}\n</script>'

def style(m):
    code = (game / m[1]).read_text('utf-8')
    if re.search(r'</style|@import|url\((?!["\']?(data:|#))', code, re.I): sys.exit(f'bundle.py: {m[1]} loads another file, which the app would not have')
    return f'<style>{code}</style>'

if 'preview/' in html: sys.exit('bundle.py: this copy has the private test shortcut in it. Use the one sync.sh makes.')
fonts = '<style>' + font('Bowlby One', 400, 'bowlbyone.woff2') + font('Figtree', '500 700', 'figtree.woff2') + '</style>'
html = once(r'<link rel="stylesheet" href="https://fonts\.googleapis\.com[^>]*>', fonts, html)
html = once(r'<!-- link preview:.*?<!-- /link preview -->\n?', '', html)
html = once(r'<link rel="icon"[^>]*><link rel="apple-touch-icon"[^>]*>', '', html)
html = re.sub(r'<link rel="stylesheet" href="([^":]+)">', style, html)
html = re.sub(r'<script src="([^":]+)"></script>', script, html)
page = re.sub(r'<(script|style)>.*?</\1>', '', html, flags=re.S)
if re.search(r'\s(src|srcset)=|<link ', page): sys.exit('bundle.py: something in index.html still loads another file')
out.parent.mkdir(parents=True, exist_ok=True)
out.write_text(html, 'utf-8')
print(f'{out}: {len(html) // 1024} KB')
