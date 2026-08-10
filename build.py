#!/usr/bin/env python3
"""Inline the Plex faces into index.html and emit the artifact-ready body copy."""
import os, re, sys

SCRATCH = os.path.dirname(os.path.abspath(__file__))
SITE = os.path.join(SCRATCH, "_src.html")
DIST = os.path.join(SCRATCH, "index.html")
ART = "/private/tmp/claude-501/-Users-jettcunningham-obsidian-vault/5dba95c7-95c3-40f9-95d6-ad4a5a1f791c/scratchpad/jett-site.html"

src = open(SITE).read()
fonts = open(os.path.join(SCRATCH, "fonts.css")).read()

if "/*__FONTS__*/" not in src:
    sys.exit("marker missing — index.html already built?")

full = src.replace("/*__FONTS__*/", fonts)
open(DIST, "w").write(full)

# Artifact wants page content only: no doctype/html/head/body wrappers.
body = "<title>Jett Cunningham — Hardware Product, Bravis Intelligence</title>\n" \
       + full[full.index("<style>"):full.index("</body>")]
open(ART, "w").write(body)

for bad in ("LoRa", "433", "900MHz"):
    assert bad not in full, f"leaked: {bad}"
assert full.count("@font-face") == 5, "expected 5 inlined faces"

print(f"dist   {os.path.getsize(DIST)//1024}KB  {DIST}")
print(f"artifact {os.path.getsize(ART)//1024}KB  {ART}")
print("clean — no radio tech, 5 faces inlined")
