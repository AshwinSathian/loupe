"""Self-check for scripts/web_scan.py. Run: python3 -I test/test_web_scan.py"""
import json, os, re, shutil, subprocess, sys, tempfile

HERE = os.path.dirname(os.path.abspath(__file__))
SCRIPT = os.path.join(HERE, "..", "scripts", "web_scan.py")
FIX = os.path.join(HERE, "fixtures", "web-src")


def run(*args):
    p = subprocess.run([sys.executable, "-I", SCRIPT, *args], capture_output=True, text=True)
    return p.returncode, p.stdout, p.stderr


code, out, err = run(FIX)
assert code == 0, err
r = json.loads(out)
got = sorted((f["rule"], f["file"], f["line"]) for f in r["findings"])
want = sorted([
    ("max-height-transition", "src/legacy.css", 2), ("border-bottom-underline", "src/legacy.css", 3), ("webkit-scrollbar", "src/legacy.css", 4),
    ("webkit-mask-only", "src/legacy.css", 5), ("webkit-image-set", "src/legacy.css", 6), ("nth-child-stagger", "src/legacy.css", 7),
    ("invalid-without-user-invalid", "src/legacy.css", 10), ("host-context", "src/legacy.css", 11), ("anti-flicker-snippet", "src/legacy.css", 12),
    ("abort-timeout", "src/legacy.js", 1), ("array-copy-sort", "src/legacy.js", 2), ("create-event", "src/legacy.js", 3), ("error-cause-assign", "src/legacy.js", 4),
    ("json-deep-clone", "src/legacy.js", 5), ("decode-uri-escape", "src/legacy.js", 6), ("manual-query-string", "src/legacy.js", 7),
    ("dompurify-innerhtml", "src/legacy.js", 8), ("innerhtml-sink", "src/legacy.js", 9), ("remove-children-loop", "src/legacy.js", 10),
    ("inner-html-clear", "src/legacy.js", 11), ("promise-deferred", "src/legacy.js", 12), ("click-listener-opens-dialog", "src/legacy.js", 14),
    ("scroll-reveal-library", "src/legacy.js", 16), ("postmessage-star", "src/legacy.js", 17), ("enter-key-submit", "src/legacy.js", 18), ("js-text-balance", "src/legacy.js", 19),
    ("viewport-zoom-disabled", "src/legacy.html", 2), ("script-without-integrity", "src/legacy.html", 3), ("role-on-div", "src/legacy.html", 5),
    ("click-on-generic-element", "src/legacy.html", 6), ("number-input-for-code", "src/legacy.html", 7), ("autocomplete-off", "src/legacy.html", 8),
    ("autoplay-no-controls", "src/legacy.html", 10), ("icon-font", "src/legacy.html", 11),
    # JSX spellings (autoComplete, autoPlay, className), one-line rules on id and universal selectors, the rest of the 52-rule map
    ("autocomplete-off", "src/App.jsx", 3), ("autoplay-no-controls", "src/App.jsx", 4), ("icon-font", "src/App.jsx", 5), ("password-no-autocomplete", "src/App.jsx", 6),
    ("max-height-transition", "src/extra.css", 1), ("max-height-transition", "src/extra.css", 2), ("filter-recolor-icon", "src/extra.css", 3), ("checkbox-restyle", "src/extra.css", 4),
    ("switch-role-on-checkbox", "src/extra.html", 1), ("switch-role-on-checkbox", "src/extra.html", 3), ("dialog-click-outside", "src/extra.js", 1),
])
assert got == want, "\n".join(map(str, sorted(set(got) ^ set(want))))
# The clean files, the comment line, the safe script, the search field and node_modules produce nothing.
assert not [f for f in r["findings"] if f["file"].startswith("src/modern") or "node_modules" in f["file"]], r["findings"]
assert r["files_scanned"] == 9 and r["files_skipped"] == 0 and r["rules"] == len(re.findall(r'^    \("', open(SCRIPT).read(), re.M)), r
assert all(f["guide"] for f in r["findings"])

# A rule that needs the whole project: dark styles with color-scheme declared nowhere, then declared in another file.
d = tempfile.mkdtemp()
try:
    open(os.path.join(d, "a.css"), "w").write("@media (prefers-color-scheme: dark) { body { background: #111; } }\n")
    f = json.loads(run(d)[1])["findings"]
    assert [(x["rule"], x["line"]) for x in f] == [("dark-without-color-scheme", 1)], f
    open(os.path.join(d, "b.css"), "w").write(":root { color-scheme: light dark; }\n")
    assert json.loads(run(d)[1])["findings"] == []
finally:
    shutil.rmtree(d)

# The scanned repo is untrusted: a dangling link, a device, an unreadable file and a hostile line neither crash nor stall it.
d = tempfile.mkdtemp()
try:
    os.symlink("/nonexistent/x.js", os.path.join(d, "dangling.js"))
    os.symlink("/dev/zero", os.path.join(d, "zero.js"))
    open(os.path.join(d, "hostile.html"), "w").write("<div " * 40000 + "\n" + "<input card " * 14000 + "\n")
    open(os.path.join(d, "openers.css"), "w").write("/*" * 400000 + "\n")
    open(os.path.join(d, "openers.html"), "w").write("<!--" * 200000 + "\n")
    open(os.path.join(d, "mixed.html"), "w").write("<!--" * 100000 + "/*" * 100000 + "\n")
    open(os.path.join(d, "spaces.js"), "w").write("new Promise(" + " " * 150000 + "\n" + "x" * 10 + "\n")
    open(os.path.join(d, "ok.html"), "w").write('<meta name="viewport" content="width=device-width, user-scalable=no">\n')
    import time
    t0 = time.time(); code, out, err = run(d); took = time.time() - t0
    r2 = json.loads(out)
    assert code == 0 and took < 10, (code, took, err)
    assert r2["files_skipped"] == 2 and r2["lines_skipped"] == 6 and [x["rule"] for x in r2["findings"]] == ["viewport-zoom-disabled"], r2
finally:
    shutil.rmtree(d)

# Every MWG legacy-scan rule is accounted for: a scan rule that exists, a measured rule that exists, or by-eye with a reason.
legacy = json.load(open(os.path.join(HERE, "fixtures", "mwg-legacy-rules.json")))["rules"]
assert len(legacy) == 52
measure_js = open(os.path.join(HERE, "..", "scripts", "measure.js")).read()
ids = json.load(open(os.path.join(HERE, "fixtures", "mwg-ids.json")))["ids"]
for rule in legacy:
    assert rule["guide"] in ids, rule["id"]
    assert rule["covered_by"], rule["id"]
    for c in rule["covered_by"]:
        kind, _, name = c.partition(":")
        if kind == "scan":
            assert name in {x for x in re.findall(r'^    \("([a-z-]+)"', open(SCRIPT).read(), re.M)}, c
        elif kind == "measure":
            measured = set(re.findall(r'found\("([a-z-]+)"', measure_js)) | {"native-role-" + r for r in re.findall(r'(\w+): "[a-z]+",? ?', re.search(r"const GUIDE = \{(.*?)\};", measure_js, re.S).group(1))}
            assert name in measured, (c, sorted(measured))
        else:
            assert kind == "by-eye" and len(name.strip()) > 20, c
# Every scan rule names a real guide.
for g in set(re.findall(r'^    \("[a-z-]+", "([a-z0-9-]+)"', open(SCRIPT).read(), re.M)):
    assert g in ids, g

# C19: an opener inside a string, template or regex is not a comment, and eval( at the start of a line counts.
d = tempfile.mkdtemp()
try:
    open(os.path.join(d, "app.js"), "w").write(
        'const pages = import.meta.glob("./pages/*.tsx");\n'
        "const copy = JSON.parse(JSON.stringify(state));\n"
        "el.innerHTML = userInput;\n"
        "eval(code);\n"
        "const re = /\\/*x/; const t = `a /* b`;\n"
        "el.innerHTML = other;\n"
        "// don't: a line comment with /* in it\n"
        "el.innerHTML = third;\n"
        "/* real comment: el.innerHTML = gone; */\n")
    f = sorted((x["rule"], x["line"]) for x in json.loads(run(d)[1])["findings"])
    assert f == [("document-write-eval", 4), ("innerhtml-sink", 3), ("innerhtml-sink", 6), ("innerhtml-sink", 8), ("json-deep-clone", 2)], f
finally:
    shutil.rmtree(d)
# Bad input
assert run(os.path.join(FIX, "nope"))[0] == 2
print("web_scan: ok")
