"""Deterministic source scan for legacy web patterns that Modern Web Guidance replaces. Python 3 stdlib only.

Usage: python3 -I scripts/web_scan.py <project dir>

Reads HTML, CSS, JS, TS, JSX/TSX, Vue, Svelte and Astro files (not node_modules, dist, build, .next, vendor,
minified or generated files, links, devices, files over 1 MB, lines over 2,000 characters; the skipped counts are in the output). It never builds, runs or edits anything. Prints one JSON object:
  files_scanned, files_skipped, lines_skipped, rules (how many rules ran), counts ({rule: n}), and
  findings: [{rule, guide, file, line, hint, detail}]. Each is a lead to confirm in the file with the
  guide's keep/drop reading; `hint` is the usual Impact, not a verdict, and `guide` is the id of the entry in
  references/augment/modern-web-*.md that names the replacement and its fallback.
A rule that needs a second signal in the same file (for example a prefers-color-scheme rule with no
color-scheme anywhere in the project) says so in `detail`. Matches inside comments are skipped. A pattern
that appears only as the fallback the guide asks for (a prefixed rule beside its standard one) is skipped.
Rules map to Modern Web Guidance's own legacy-scan rules (test/fixtures/mwg-legacy-rules.json).
"""
import json, os, re, sys

SKIP_DIRS = {"node_modules", "Pods", "build", "dist", "out", "coverage", ".git", ".next", ".nuxt", ".svelte-kit",
             ".turbo", ".cache", ".astro", "vendor", "third_party", "bower_components", "__pycache__"}
CSS = (".css", ".scss", ".sass", ".less", ".pcss")
JS = (".js", ".jsx", ".ts", ".tsx", ".mjs", ".cjs")
MIXED = (".vue", ".svelte", ".astro", ".html", ".htm", ".mdx")
LANG = {"css": CSS + (".vue", ".svelte", ".astro", ".html", ".htm"),
        "js": JS + (".vue", ".svelte", ".astro", ".html", ".htm"),
        "html": (".html", ".htm", ".vue", ".svelte", ".astro", ".jsx", ".tsx", ".mdx")}
R = re.compile
# rule, guide, language, line pattern, hint, detail; optional: skip (line pattern that excuses the line),
# need (file must match), unless (file must not match), multi (match the whole file, not each line)
RULES = [
    ("max-height-transition", "animate-to-intrinsic-sizes", "css", R(r"transition[^;{]{0,200}\bmax-height\b"), "Minor", "max-height transition fakes an intrinsic-size animation; interpolate-size or calc-size()", dict(unless=R(r"interpolate-size|calc-size\("))),
    ("autocomplete-off", "autofill-address-form", "html", R(r"""<(input|textarea|select)\b[^>]{0,400}autocomplete\s*=\s*["']?off"""), "Minor", "autocomplete=off blocks autofill and password managers (Major on sign-in, address and card fields)", dict(skip=R(r"""type\s*=\s*["']search|role\s*=\s*["']search"""))),
    ("number-input-for-code", "autofill-payment-form", "html", R(r"""(?i)<input\b[^>]{0,400}type\s*=\s*["']number["'][^>]{0,400}(card|cc-?num|cvv|cvc|otp|one-?time)|<input\b[^>]{0,400}(card|cc-?num|cvv|cvc|otp|one-?time)[^>]{0,400}type\s*=\s*["']number["']"""), "Minor", "card numbers and one-time codes in type=number lose leading zeros and the numeric keypad's autofill", {}),
    ("duration-library", "calculate-event-differentials", "js", R(r"humanize-?duration|pretty-ms|\.duration\([^)]{0,100}\)\.humanize\("), "Minor", "hand-rolled or library duration text; Temporal.Duration with Intl.DurationFormat (needs a fallback outside Chrome and Edge)", {}),
    ("parent-class-toggle", "child-state-based-styling", "js", R(r"(parentElement|parentNode|closest\([^)]*\))\.classList\.(add|remove|toggle)"), "Minor", "a script toggles a class on a parent to mirror a child's state; :has() does it in CSS", {}),
    ("webkit-mask-only", "complex-shapes", "css", R(r"-webkit-mask(-image)?\s*:"), "Minor", "-webkit-mask with no standard mask in the file", dict(unless=R(r"(^|[^-])mask(-image)?\s*:", re.M))),
    ("border-bottom-underline", "custom-text-decorations", "css", R(r"border-bottom\s*:\s*\d"), "Minor", "border-bottom drawn as a link underline; text-decoration-thickness and text-underline-offset", dict(selector=R(r"(^|[\s,>+~])a([\s:.\[,{]|$)|link|underline"))),
    ("webkit-scrollbar", "customize-scrollbar-color-and-thickness", "css", R(r"::-webkit-scrollbar"), "Minor", "vendor scrollbar pseudo-elements with no standard scrollbar-color or scrollbar-width", dict(unless=R(r"scrollbar-(color|width)\s*:"))),
    ("dark-without-color-scheme", "dark-mode", "css", R(r"prefers-color-scheme\s*:\s*dark"), "Minor", "dark styles but color-scheme is declared nowhere in the project; controls and scrollbars stay light", dict(project_unless=R(r"""(?<!prefers-)color-scheme\s*:|name\s*=\s*["']color-scheme"""))),
    ("click-listener-opens-dialog", "declarative-dialog-popover-control", "js", R(r"\.(showModal|showPopover|togglePopover)\(\)"), "Minor", "a click listener that only opens a dialog or popover; commandfor and command do it without script", dict(near=R(r"addEventListener\(\s*['\"]click['\"]|onClick|onclick"), window=3)),
    ("webkit-image-set", "deliver-optimized-decorative-images", "css", R(r"-webkit-image-set\("), "Minor", "-webkit-image-set with no standard image-set", dict(unless=R(r"(^|[^-])image-set\(", re.M))),
    ("nth-child-stagger", "dynamic-sibling-animations", "css", R(r":nth-(child|of-type)\(\d+\)"), "Minor", "three or more :nth-child(N) rules that only set a delay, index or offset; sibling-index()", dict(stagger=True)),
    ("fit-text-library", "equal-width-text-lines", "js", R(r"\bfitty\b|\bfitText\b|\btextFit\b|\$\.fitText"), "Minor", "script-fitted text; text-fit (Chrome and Edge only) with the script as fallback", {}),
    ("textarea-autosize", "form-fields-automatically-fit-contents", "js", R(r"scrollHeight[^\n]{0,300}style\.height|style\.height[^\n]{0,300}scrollHeight|react-textarea-autosize|\bautosize\("), "Minor", "script that grows a textarea or input; field-sizing: content", {}),
    ("js-text-balance", "improve-text-layout-and-legibility", "js", R(r"balanceText\(|react-wrap-balancer|<Balancer\b|balance-text"), "Minor", "script or package balancing headings; text-wrap: balance", {}),
    ("abort-timeout", "js", "js", R(r"setTimeout\([^;\n]*\.abort\(\)"), "Minor", "AbortController plus setTimeout; AbortSignal.timeout(ms)", {}),
    ("array-copy-sort", "js", "js", R(r"(\[\s*\.\.\.\s*\w+\s*\]|\.slice\(\s*\))\s*\.(sort|reverse)\("), "Minor", "copy then sort or reverse; toSorted(), toReversed()", {}),
    ("create-event", "js", "js", R(r"document\.createEvent\(|\.init(Custom|UI|Mouse|Keyboard)?Event\("), "Minor", "legacy createEvent and init*Event; the Event constructors", {}),
    ("error-cause-assign", "js", "js", R(r"\b(err|error|e)\.cause\s*="), "Minor", "cause attached by hand; new Error(message, { cause })", {}),
    ("group-by-reduce", "js", "js", R(r"\.reduce\(\s*\(\s*\w+\s*,\s*\w+\s*\)\s*=>[^\n]{0,300}\|\|\s*\[\s*\]"), "Minor", "grouping by reduce; Object.groupBy()", {}),
    ("promise-deferred", "js", "js", R(r"new Promise\(\s{0,20}\(?\s{0,20}(\w+)\s{0,20},\s{0,20}(\w+)\s{0,20}\)?\s{0,20}=>\s{0,20}\{\s{0,20}\w+\s{0,20}=\s{0,20}\1\s{0,20};?\s{0,20}\w+\s{0,20}=\s{0,20}\2", re.S), "Minor", "deferred promise with resolve and reject assigned outside; Promise.withResolvers()", dict(multi=True)),
    ("remove-children-loop", "js", "js", R(r"while\s*\(\s*[\w.]+\.(firstChild|lastChild)\s*\)"), "Minor", "loop that removes children one by one; replaceChildren()", {}),
    ("inner-html-clear", "js", "js", R(r"""\.innerHTML\s*=\s*(['"`])\1"""), "Minor", "innerHTML = '' to empty a node; replaceChildren()", {}),
    ("json-deep-clone", "js", "js", R(r"JSON\.parse\(\s*JSON\.stringify\("), "Minor", "JSON round trip as a deep copy; structuredClone()", {}),
    ("decode-uri-escape", "js", "js", R(r"decodeURIComponent\(\s*escape\("), "Minor", "UTF-8 decode by escape(); TextDecoder", {}),
    ("manual-query-string", "js", "js", R(r"location\.(search|href)\.(split|substring|substr|slice|match)\("), "Minor", "hand-parsed query string; URLSearchParams", {}),
    ("dompurify-innerhtml", "sanitize-untrusted-html", "js", R(r"\.innerHTML\s*=\s*DOMPurify\.sanitize\("), "Minor", "sanitized HTML assigned to innerHTML; setHTML() where supported, DOMPurify as the fallback", {}),
    ("innerhtml-sink", "sanitize-untrusted-html", "js", R(r"""\.innerHTML\s*[+]?=\s*[^'"`;\s]|dangerouslySetInnerHTML"""), "Major", "HTML from a variable written to the DOM; confirm the data is not user or CMS input, else it is a hole (cross-site scripting)", dict(skip=R(r"DOMPurify\.sanitize|\.setHTML|sanitize\("))),
    ("scroll-reveal-library", "scroll-entry-exit-effects", "js", R(r"AOS\.init|new WOW\(|ScrollReveal\(|\bsal\(|from\s+['\"](aos|scrollreveal|wowjs|sal\.js)"), "Minor", "scroll-reveal script; scroll-driven animations (animation-timeline: view()) with a feature-checked fallback", {}),
    ("scrollspy-script", "scrollspy", "js", R(r"(?i)scrollspy|bootstrap-scrollspy"), "Minor", "scrollspy script; scroll-target-group and :target-current (Chrome and Edge only), script kept as fallback", {}),
    ("invalid-without-user-invalid", "validate-input-after-interaction", "css", R(r"(input|textarea|select)[^{]{0,200}:invalid\b"), "Minor", ":invalid styles the field before the user has touched it; :user-invalid", dict(unless=R(r":user-invalid"))),
    ("host-context", "styling-web-components", "css", R(r":host-context\("), "Minor", ":host-context() is not supported in Firefox or Safari; inherited custom properties or container style queries", {}),
    ("slider-library", "slider", "js", R(r"(?i)rangeslider|nouislider|rc-slider|react-slider|jquery-ui[^\n]{0,300}slider|\$\([^)]{0,100}\)\.slider\("), "Minor", "script slider; input type=range styled with the platform's pseudo-elements", {}),
    ("prefetch-library", "improve-next-page-load-performance", "js", R(r"quicklink|instant\.page|guess-js|instantpage"), "Minor", "link-prefetch script; speculation rules (Chrome and Edge only), script kept as fallback", {}),
    ("tooltip-library", "interest-triggered-tooltips", "js", R(r"(?i)tippy\.js|react-tooltip|\.tooltip\(|bootstrap[^\n]{0,300}tooltip"), "Minor", "script tooltips; popover=hint with interestfor where supported, never hover-only", {}),
    ("icon-font", "icons", "html", R(r"""class(Name)?\s*=\s*["'][^"']{0,200}\b(fa|fas|far|fab|glyphicon|material-icons|bi)\b[ -]"""), "Minor", "icon font; inline SVG or a mask-image icon with an accessible name on the control", {}),
    ("anti-flicker-snippet", "flicker-free-client-side-ab-testing", "css", R(r"\.async-hide|html\s*\{\s*opacity\s*:\s*0"), "Major", "anti-flicker snippet hides the whole page until a script runs; blocking=render", {}),
    ("enter-key-submit", "ime-safe-enter-submit", "js", R(r"""key(Code)?\s*===?\s*(13|['"]Enter['"])"""), "Minor", "Enter handled with no isComposing check; IME users commit a word and submit by accident", dict(unless=R(r"isComposing"))),
    ("viewport-zoom-disabled", "html", "html", R(r"""user-scalable\s*=\s*(no|0)|maximum-scale\s*=\s*1(\.0)?\b"""), "Major", "pinch zoom disabled (WCAG 1.4.4)", {}),
    ("role-on-div", "html", "html", R(r"""<(div|span|li|a)\b[^>]{0,400}role\s*=\s*["'](button|dialog|progressbar|switch|checkbox|menu|menubar)["']"""), "Minor", "ARIA role on a generic element; <button>, <dialog>, <progress>, input type=checkbox (switch)", {}),
    ("click-on-generic-element", "html", "html", R(r"""<(div|span)\b[^>]{0,400}\b(onClick|onclick)\s*="""), "Major", "click handler on a div or span: unreachable by keyboard unless role, tabindex and key handlers are added (WCAG 2.1.1); use <button>", dict(skip=R(r"role\s*=|tabIndex|tabindex|<button"))),
    ("modal-library", "dialog", "js", R(r"react-modal|ReactModal|\$\([^)]{0,100}\)\.modal\(|focus-trap|ngx-bootstrap/modal|bootstrap[^\n]{0,300}Modal"), "Minor", "modal script and focus trap; <dialog> and showModal() give the focus handling, Escape and inert background", {}),
    ("script-without-integrity", "secure-external-subresources", "html", R(r"""<(script\b[^>]{0,400}\bsrc|link\b[^>]{0,400}rel\s*=\s*["']stylesheet["'][^>]{0,400}\bhref)\s*=\s*["']https?://"""), "Minor", "third-party script or stylesheet with no integrity attribute", dict(skip=R(r"integrity\s*="))),
    ("postmessage-star", "validate-origins", "js", R(r"""postMessage\([^)]*,\s*['"]\*['"]\s*\)|\.origin\.(startsWith|includes|indexOf)\("""), "Major", "postMessage to any origin, or an origin test by prefix or substring (a look-alike domain passes)", {}),
    ("document-write-eval", "security", "js", R(r"document\.write\(|(?:^|[^.\w])eval\("), "Major", "document.write or eval", {}),
    ("autoplay-no-controls", "motion", "html", R(r"<(video|audio)\b[^>]{0,400}\bautoplay\b"), "Minor", "autoplay media with no controls attribute: WCAG 2.2.2 wants a pause control past 5 seconds", dict(skip=R(r"\bcontrols\b"))),
    ("filter-recolor-icon", "icons", "css", R(r"filter\s*:\s*invert\([^)]{0,40}\)\s*sepia"), "Minor", "icon recoloured by a filter chain (invert, sepia, hue-rotate); a mask-image icon or inline SVG takes currentColor", {}),
    ("checkbox-restyle", "checkbox", "css", R(r"opacity\s*:\s*0\b"), "Minor", "native checkbox hidden with opacity 0 and redrawn by a sibling label pseudo-element; style the native input (accent-color, or appearance: none on the input itself)", dict(selector=R(r"type\s*=\s*[\"']?checkbox"), need=R(r"checkbox[^{]{0,100}(\+|~)\s{0,5}(label|span)[^{]{0,60}::?(before|after)"))),
    ("switch-role-on-checkbox", "switch", "html", R(r"<input\b[^>]{0,400}>", re.S), "Minor", "checkbox with role=switch and no switch attribute; add the switch attribute (Safari) and keep role=switch as the fallback for other engines", dict(multi=True, pred=lambda t, a: re.search(r"type\s*=\s*[\"']?checkbox", t, re.I) and re.search(r"role\s*=\s*[\"']?switch", t, re.I) and "switch" not in a)),
    ("dialog-click-outside", "dialog", "js", R(r"\.target\s*===?\s*\w*(dialog|modal|dlg)\w*"), "Minor", "click handler that tests the target against the dialog to dismiss it; closedby=\"any\" does it natively (needs a click-outside fallback outside Chrome and Edge)", {}),
    ("password-no-autocomplete", "autofill-sign-in-form", "html", R(r"<input\b[^>]{0,400}>", re.S), "Minor", "password field with no autocomplete token (current-password on sign-in, new-password on sign-up)", dict(multi=True, pred=lambda t, a: re.search(r"type\s*=\s*[\"']?password", t, re.I) and "autocomplete" not in a)),
]
RULE_NAMES = {r[0] for r in RULES}
LINE_CAP = 2000  # a line longer than this is skipped: regex time on one line can grow with its square
MULTI_CAP = 300_000


def fail(msg):
    print(msg, file=sys.stderr)
    sys.exit(2)


def walk(root):
    for d, dirs, files in os.walk(root):
        dirs[:] = sorted(x for x in dirs if x not in SKIP_DIRS)
        for f in sorted(files):
            yield os.path.join(d, f)


def wanted(p):
    low = p.lower()
    return low.endswith(CSS + JS + MIXED) and not re.search(r"\.min\.|\.d\.ts$|\.bundle\.|-lock\.", low)


def is_comment(line):
    return line.lstrip().startswith("//")


def attr_names(tag):
    """Lower-case attribute names of one tag, read outside quoted values (a word inside aria-label is not an attribute)."""
    bare = re.sub(r'"[^"]*"|\'[^\']*\'', '""', tag)
    return {n.lower() for n in re.findall(r"[\s/]([A-Za-z_:][\w:.-]*)(?=[\s=/>])", bare)}


OPENER = {"css": re.compile(r"/\*|<!--|['\"]"), "js": re.compile(r"/\*|<!--|(?<!:)//|['\"`]|/")}
STRING = {q: re.compile(q + r"(?:[^" + q + r"\\\n]|\\.)*" + q) for q in "'\""}
TEMPLATE = re.compile(r"`(?:[^`\\]|\\.)*`", re.S)
REGEX = re.compile(r"/(?:[^/\\\[\n]|\\.|\[(?:[^\]\\\n]|\\.)*\])+/")
REGEX_AFTER = set("(,=:[!&|?{};+-*%~^")  # a / after one of these (or return, typeof) starts a regex, not a division


def blank_comments(text, ext=".js"):
    """Block comments become spaces (newlines kept), so line numbers hold and a commented-out pattern is not a lead.
    Strings, template literals, regex literals and // line comments are stepped over (not blanked), so the /* in
    import.meta.glob("./pages/*.tsx") does not blank real code. Strings end at the line: an apostrophe in
    prose (don't) that never closes is not a string, and later quotes of that kind on the line are ignored, which keeps
    the pass linear on hostile input. A block opener with no closer ends the pass."""
    out, i, n = [], 0, len(text)
    opener = OPENER["css" if ext in CSS else "js"]
    dead = {}  # quote char -> end of the line on which it failed to close
    templates, eol = True, -1
    while True:
        m = opener.search(text, i)
        if not m:
            break
        j, tok = m.start(), m.group()
        if j >= eol:  # end of the current line, found once per line so a long line stays linear
            eol = text.find("\n", j)
            eol = n if eol == -1 else eol
        if tok in ("/*", "<!--"):
            k = text.find("*/" if tok == "/*" else "-->", j + len(tok))
            if k == -1:
                break
            k += 2 if tok == "/*" else 3
            out.append(text[i:j])
            out.append(re.sub(r"[^\n]", " ", text[j:k]))
            i = k
            continue
        if tok == "//":
            out.append(text[i:eol])
            i = eol
            continue
        if tok == "/":
            p = j - 1
            while p >= 0 and j - p < 200 and text[p] in " \t\r\n":
                p -= 1
            regex_ok = p < 0 or text[p] in REGEX_AFTER or text[max(0, p - 5):p + 1] in ("return", "typeof")
            s = REGEX.match(text, j) if regex_ok and dead.get("/", -1) < j else None
            if regex_ok and not s:
                dead["/"] = eol
        elif tok == "`":
            s = TEMPLATE.match(text, j) if templates else None
            templates = bool(s)  # one unclosed backtick: no template can close after it
        else:
            s = STRING[tok].match(text, j) if dead.get(tok, -1) < j else None
            if not s:
                dead[tok] = eol
        k = s.end() if s else j + 1
        out.append(text[i:k])
        i = k
    out.append(text[i:])
    return "".join(out)


def scan_file(rel, text, project, out):
    ext = os.path.splitext(rel)[1].lower()
    text = blank_comments(text, ext)
    lines = [l if len(l) <= LINE_CAP else "" for l in text.split("\n")]  # minified or hostile lines: skipped, counted by the caller
    selector = ""
    for name, guide, lang, pat, hint, detail, opt in RULES:
        if ext not in LANG[lang]:
            continue
        if lang == "html":
            pat = re.compile(pat.pattern, pat.flags | re.I)
            if "skip" in opt:
                opt = {**opt, "skip": re.compile(opt["skip"].pattern, opt["skip"].flags | re.I)}
        if "unless" in opt and opt["unless"].search(text):
            continue
        if "project_unless" in opt and project["has"].get(name):
            continue
        add = lambda n, extra="": out.append({"rule": name, "guide": guide, "file": rel, "line": n, "hint": hint, "detail": detail + extra})
        if "need" in opt and not opt["need"].search(text):
            continue
        if opt.get("multi"):
            for m in pat.finditer(text[:MULTI_CAP]):
                tag = m.group()
                if "pred" in opt and not opt["pred"](tag, attr_names(tag)):
                    continue
                add(text.count("\n", 0, m.start()) + 1)
            continue
        if opt.get("stagger"):
            hits = [i for i, l in enumerate(lines) if pat.search(l) and re.search(r"(animation|transition)-delay|--i\b|--index|z-index|transform|\border\b", " ".join(lines[i:i + 3]))]
            if len(hits) >= 3:
                add(hits[0] + 1, f" ({len(hits)} rules)")
            continue
        sel = ""
        for i, l in enumerate(lines):
            if "selector" in opt:
                if "{" in l and "}" not in l.split("{")[0]:
                    sel = l.split("{")[0]
                if not opt["selector"].search(sel):
                    continue
            if is_comment(l) or not pat.search(l):
                continue
            if "skip" in opt and opt["skip"].search(l):
                continue
            if "near" in opt and not any(opt["near"].search(x) for x in lines[max(0, i - opt["window"]):i + 1]):
                continue
            add(i + 1)


def main(argv):
    if not argv or argv[0] in ("-h", "--help"):
        print(__doc__)
        sys.exit(0 if argv else 2)
    root = argv[0]
    if not os.path.isdir(root):
        fail(f"not a directory: {root}")
    files, texts, skipped, long_lines = [], {}, 0, 0
    for p in walk(root):
        if not wanted(p):
            continue
        # Never follow a link or open a device or pipe: the scanned repo is untrusted.
        if os.path.islink(p) or not os.path.isfile(p):
            skipped += 1
            continue
        try:
            if os.path.getsize(p) > 1_000_000:
                skipped += 1
                continue
            with open(p, encoding="utf-8", errors="replace") as fh:
                texts[p] = fh.read()
        except OSError:
            skipped += 1
            continue
        files.append(p)
        long_lines += sum(1 for l in texts[p].split("\n") if len(l) > LINE_CAP)
    joined = "\n".join(texts.values())
    project = {"has": {r[0]: bool(r[6]["project_unless"].search(joined)) for r in RULES if "project_unless" in r[6]}}
    findings = []
    for p in files:
        scan_file(os.path.relpath(p, root), texts[p], project, findings)
    counts = {}
    for f in findings:
        counts[f["rule"]] = counts.get(f["rule"], 0) + 1
    print(json.dumps({"files_scanned": len(files), "files_skipped": skipped, "lines_skipped": long_lines, "rules": len(RULES), "counts": counts, "findings": findings}, indent=1))


if __name__ == "__main__":
    main(sys.argv[1:])
