#!/usr/bin/env python3
"""Inline the Plex faces into work/index.html and emit the artifact-ready body copy.

Optionally enforces a local blocklist: put one term per line in `.blocklist`
(gitignored, so the terms themselves are never published) and the build will
refuse to produce work/index.html if any appear in the output.
"""
import os, re, sys

HERE = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(HERE, "_src.html")
DIST = os.path.join(HERE, "work", "index.html")

src = open(SRC).read()
fonts = open(os.path.join(HERE, "fonts.css")).read()

if "/*__FONTS__*/" not in src:
    sys.exit("marker missing in _src.html — did you edit index.html by mistake?")

full = src.replace("/*__FONTS__*/", fonts)

blocklist = os.path.join(HERE, ".blocklist")
if os.path.exists(blocklist):
    terms = [t.strip() for t in open(blocklist) if t.strip() and not t.startswith("#")]
    body = full.replace(fonts, "")          # ignore base64 font payload
    # the 3D homepage is hand-written, so check it here too
    for name in ["index.html", "style.css"]:
        body += open(os.path.join(HERE, name)).read()
    js = os.path.join(HERE, "js")
    code = "\n".join(open(os.path.join(js, f)).read() for f in sorted(os.listdir(js)))
    # whole words only in code, where a term can sit inside a longer identifier
    found = [t for t in terms if t.lower() in body.lower()
             or re.search(r"(?<![a-z0-9])" + re.escape(t) + r"(?![a-z0-9])", code, re.I)]
    if found:
        sys.exit(f"blocked term(s) present in output: {len(found)} — see .blocklist")
    print(f"blocklist: {len(terms)} term(s) checked, none present")

if full.count("@font-face") != 5:
    sys.exit("expected 5 inlined faces")

open(DIST, "w").write(full)
print(f"built  {os.path.getsize(DIST)//1024}KB  {DIST}")
