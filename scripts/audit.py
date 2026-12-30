#!/usr/bin/env python3
"""Lightweight zero-dependency site audit for Aashiyana Decor.

Run from the repository root:
  python3 scripts/audit.py
"""
import glob
import json
import os
import re
import sys
import xml.etree.ElementTree as ET
from collections import Counter

import build_css

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
os.chdir(ROOT)

html_files = sorted(glob.glob("*.html") + glob.glob("blog/*.html"))
valid_routes = {"/"}
for f in html_files:
    if f != "index.html":
        valid_routes.add("/" + f[:-5])
        valid_routes.add("/" + f)

vercel = json.load(open("vercel.json", encoding="utf-8"))
redirect_sources = {r["source"] for r in vercel.get("redirects", []) if "has" not in r}

errors = []
warnings = []
titles = Counter()
descs = Counter()

for f in html_files:
    c = open(f, encoding="utf-8").read()

    # Title & description
    mt = re.search(r"<title>(.*?)</title>", c, re.S | re.I)
    if not mt:
        errors.append(f"{f}: missing <title>")
    else:
        titles[re.sub(r"\s+", " ", mt.group(1)).strip()] += 1

    md = re.search(r'<meta\s+name=["\']description["\']\s+content=["\'](.*?)["\']', c, re.S | re.I)
    if not md:
        errors.append(f"{f}: missing meta description")
    else:
        d = re.sub(r"\s+", " ", md.group(1)).strip()
        descs[d] += 1
        if len(d) > 165:
            warnings.append(f"{f}: meta description is {len(d)} chars (>165)")

    # Exactly 1 H1
    if len(re.findall(r"<h1\b", c, re.I)) != 1:
        errors.append(f"{f}: expected exactly 1 <h1>")

    # Site menu
    if 'id="header"' not in c:
        errors.append(f"{f}: missing site header")

    # Duplicate IDs
    ids = re.findall(r'\bid=["\']([^"\']+)["\']', c)
    for k, v in Counter(ids).items():
        if v > 1:
            errors.append(f"{f}: duplicate id='{k}'")

    # OG / Twitter images on live content pages
    if f != "404.html":
        if 'property="og:image"' not in c:
            warnings.append(f"{f}: missing og:image")
        if 'name="twitter:image"' not in c:
            warnings.append(f"{f}: missing twitter:image")
        if "G-SGC735N6B8" not in c:
            warnings.append(f"{f}: missing GA4 tag")

    # JSON-LD syntax + disallowed TileStore
    for m in re.finditer(r'<script[^>]*type=["\']application/ld\+json["\'][^>]*>(.*?)</script>', c, re.S | re.I):
        raw = m.group(1).strip()
        try:
            json.loads(raw)
        except Exception as exc:
            errors.append(f"{f}: invalid JSON-LD ({exc})")
        # Google rejects Product without offers, review or aggregateRating
        if '"Product"' in raw and not re.search(r'"(?:offers|review|aggregateRating)"', raw):
            errors.append(f"{f}: Product schema without offers, review or aggregateRating")
        if '"TileStore"' in raw:
            errors.append(f"{f}: invalid schema type TileStore")

    # Internal links & redirected URLs & target=_blank rel=noopener
    for m in re.finditer(r'<a\b[^>]*href=["\']([^"\']+)["\']', c, re.I):
        h = m.group(1).strip()
        if h.startswith(("#", "mailto:", "tel:", "javascript:")):
            continue
        if h.startswith(("http://", "https://")):
            if h.startswith("https://wa.me/") and "?text=" in h:
                tp = h.split("?text=", 1)[1]
                if " " in tp or "&amp;" in tp:
                    errors.append(f"{f}: unencoded wa.me ?text= URL")
            continue
        p = h.split("?")[0].split("#")[0]
        if not p:
            continue
        res = p if p.startswith("/") else "/" + os.path.normpath(os.path.join(os.path.dirname(f), p)).replace("\\", "/")
        if res == "/.":
            res = "/"
        if res in redirect_sources:
            warnings.append(f"{f}: links to redirected path {h}")
        elif res not in valid_routes and not os.path.exists(res.lstrip("/")):
            errors.append(f"{f}: broken internal link {h}")

    for m in re.finditer(r'<a\b[^>]*\btarget=["\']_blank["\'][^>]*>', c, re.I):
        if not re.search(r'\brel=["\'][^"\']*\bnoopener\b', m.group(0), re.I):
            warnings.append(f"{f}: target=_blank without rel=noopener")

    # Check inline <style> brace balance
    for sm in re.finditer(r"<style\b[^>]*>(.*?)</style>", c, re.S | re.I):
        css = re.sub(r"/\*.*?\*/", "", sm.group(1), flags=re.S)
        depth = 0
        for ch in css:
            if ch == "{":
                depth += 1
            elif ch == "}":
                depth -= 1
                if depth < 0:
                    errors.append(f"{f}: stray closing brace in inline <style>")
                    break
        if depth > 0:
            errors.append(f"{f}: {depth} unclosed brace(s) in inline <style>")

    # Guard against em dashes
    if "\u2014" in c or "&mdash;" in c:
        errors.append(f"{f}: contains em dash")

    # Guard against accidental price figures (no-prices policy)
    body = re.sub(r"<(style|script)[^>]*>.*?</\1>", " ", c, flags=re.S | re.I)
    if re.search(r"(?:₹|\bRs\.?\s*\d|\bINR\s*\d|\blakh\b)", body):
        errors.append(f"{f}: unexpected price figure found in body")

for t, cnt in titles.items():
    if cnt > 1:
        warnings.append(f"duplicate <title> ({cnt}x): {t}")
for d, cnt in descs.items():
    if cnt > 1:
        warnings.append(f"duplicate meta description ({cnt}x): {d[:60]}")

# Validate XML/JSON config files
for xf in ("sitemap.xml", "feed.xml", "location.kml"):
    try:
        ET.parse(xf)
    except Exception as exc:
        errors.append(f"{xf}: invalid XML ({exc})")
for jf in ("vercel.json", "site.webmanifest"):
    try:
        json.load(open(jf, encoding="utf-8"))
    except Exception as exc:
        errors.append(f"{jf}: invalid JSON ({exc})")

# Inlined CSS must match css/style.css
for path in build_css.stale_files():
    errors.append(f"{path}: CSS out of date, run python3 scripts/build_css.py")

print(f"Audited {len(html_files)} HTML pages + 5 config/feed files")
print(f"Errors: {len(errors)} | Warnings: {len(warnings)}")
for e in errors[:25]:
    print("  ERROR:", e)
for w in warnings[:25]:
    print("  WARN: ", w)

sys.exit(1 if errors else 0)
