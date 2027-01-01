#!/usr/bin/env python3
"""Rebuild css/style.min.css and the trimmed CSS copy inlined in every page.

css/style.css is the only stylesheet to edit by hand. After editing it, or after
adding new classes to a page or to js/main.js or js/floor.js, run from the repository root:
  python3 scripts/build_css.py          rewrite style.min.css and all pages
  python3 scripts/build_css.py --check  change nothing, exit 1 if out of date
"""
import glob
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MARKER = "/* inlined css/style.min.css */"
INLINE_RE = re.compile(r"(<style[^>]*>)" + re.escape(MARKER) + r".*?(</style>)", re.S)
NAME = r"-?[A-Za-z_][\w-]*"


def minify(css):
    """Strip comments and spare whitespace, leaving quoted strings untouched."""
    css = re.sub(r"/\*.*?\*/", "", css, flags=re.S)
    parts = re.split(r"(\"[^\"]*\"|'[^']*')", css)
    for i in range(0, len(parts), 2):
        p = re.sub(r"\s+", " ", parts[i])
        p = re.sub(r"\s*([{};,>])\s*", r"\1", p)
        parts[i] = re.sub(r":\s+", ":", p)
    return "".join(parts).replace(";}", "}").strip()


def blocks(css):
    """Yield (prelude, body) for each top-level block."""
    i = 0
    while i < len(css):
        start = css.find("{", i)
        if start < 0:
            if css[i:].strip():
                raise ValueError(f"unexpected CSS: {css[i:i + 60]!r}")
            return
        depth, j = 1, start + 1
        while depth:
            if j >= len(css):
                raise ValueError(f"unclosed block: {css[i:start]!r}")
            depth += {"{": 1, "}": -1}.get(css[j], 0)
            j += 1
        yield css[i:start], css[start + 1:j - 1]
        i = j


def purge(css, names):
    """Keep only rules whose classes and ids can occur on the page."""
    out = []
    for prelude, body in blocks(css):
        if prelude.startswith(("@media", "@supports")):
            body = purge(body, names)
            if body:
                out.append(f"{prelude}{{{body}}}")
        elif prelude.startswith("@"):
            out.append(f"{prelude}{{{body}}}")
        else:
            # Names inside :not() need not be present for the rule to apply
            plain = re.sub(r":not\([^)]*\)", "", prelude)
            for selector in plain.split(","):
                if all(n in names for n in re.findall(r"[.#](" + NAME + ")", selector)):
                    out.append(f"{prelude}{{{body}}}")
                    break
    return "".join(out)


def names_in(html, script):
    """Class and id names in the markup, plus every word used by scripts."""
    names = set()
    for value in re.findall(r"\b(?:class|id)\s*=\s*[\"']([^\"']*)[\"']", html):
        names.update(value.split())
    inline = re.findall(r"<script(?![^>]*ld\+json)[^>]*>(.*?)</script>", html, re.S)
    for source in inline + [script]:
        names.update(re.findall(r"[\w-]+", source))
    return names


def build():
    """Return {path: expected content} for every generated file."""
    minified = minify(open("css/style.css", encoding="utf-8").read())
    script = "".join(open(f"js/{n}.js", encoding="utf-8").read() for n in ("main", "floor"))
    result = {"css/style.min.css": minified + "\n"}
    for path in sorted(glob.glob("*.html") + glob.glob("blog/*.html")):
        html = open(path, encoding="utf-8").read()
        css = purge(minified, names_in(html, script))
        html, count = INLINE_RE.subn(lambda m: m[1] + MARKER + css + m[2], html)
        if count != 1:
            raise ValueError(f"{path}: expected 1 inlined stylesheet, found {count}")
        result[path] = html
    return result


def stale_files():
    return {p: c for p, c in build().items() if open(p, encoding="utf-8").read() != c}


if __name__ == "__main__":
    os.chdir(ROOT)
    stale = stale_files()
    if "--check" in sys.argv:
        for path in stale:
            print("out of date:", path)
        print(f"{len(stale)} file(s) out of date")
        sys.exit(1 if stale else 0)
    for path, content in stale.items():
        with open(path, "w", encoding="utf-8") as fh:
            fh.write(content)
    print(f"Updated {len(stale)} file(s)")
