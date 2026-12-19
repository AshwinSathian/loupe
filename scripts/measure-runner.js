async (page, opts = {}) => {
  // HOW TO RUN (Playwright MCP, one browser_run_code_unsafe call): through scripts/run.js, which reads
  // this file from disk, so it is never pasted:
  //   async (page) => (<run.js>)(page, { skillDir: "<skill dir as a JSON string>", script: "measure-runner.js", opts: {} })
  //   skillDir is ${CLAUDE_SKILL_DIR}, the skill's directory, written as a JSON string literal:
  //   escape every backslash and double quote, e.g. { skillDir: "C:\\Users\\me\\.claude\\skills\\loupe" }.
  //   opts: { full: true } for every row of every combination.
  // Pasting this file's text as (<RUNNER>)(page, { skillDir }) still works: it then reads
  // scripts/measure.js through a detached file input itself.
  // measure.js is evaluated with page.evaluate (or, from the CLI, in an isolated world), which strict
  // CSP and Trusted Types do not block. It injects no <script> and leaves no globals or nodes (an
  // expando on each paused Animation object is deleted when it resumes).
  //
  // It measures widths 390, 820, 1440 x colorScheme light, dark x reducedMotion no-preference, reduce,
  // holding running animations at their first frame while measuring and resuming them afterwards,
  // waiting two animation frames after each media/viewport change so matchMedia and resize listeners
  // (JS-applied themes, responsive classes) have run, and finishing CSS transitions they started.
  // Same-origin iframes are measured too (rows inside one have selectors "<iframe selector> >>> ...").
  // Before any of that, cumulative layout shift at load is read (Chromium; null elsewhere). After it,
  // buttons and links are hovered (at most 30 distinct styles, light and dark, widest width) and the
  // text inside them measured again: rows whose colours change on hover are kept as `hover`.
  //
  // Default (compact) result, kept small for large pages:
  //   type, motion, defaults, logicalProps, modern, script, craft, skipped {hidden, offscreen, symbols}, coverage
  //     {shadowRoots, iframesSameOrigin, iframesCrossOrigin, iframesMeasured}: each an array of
  //     { in, value }, one entry per distinct value (usually one, with in: "all"). Cross-origin iframes
  //     are not measured: mark their content Unverified.
  //   cls: { value, sources [selector] } (largest session window of layout shifts at load) or null.
  //   combinations[]: width, colorScheme, reducedMotion, viewport, sampled (hit the 2000-item cap: say
  //     results are sampled), counts {contrast {total, fail, unmeasurable}, targets {total, under24, under44}}.
  //   contrast[]: fail and unmeasurable rows grouped by fg, bg, ratio, large, status, reason, disabled,
  //     measured ("pixels" when settled from screenshots, CLI only), with sizes (px), count (distinct
  //     elements), examples [{selector, text}] (up to 2), in.
  //   hover[]: the same, for rows measured while hovered whose colours differ from rest.
  //   targets[]: under24 or under44 targets grouped by role, under24, under44, spacingOk (WCAG 2.5.8
  //     spacing exception, for under24), disabled, with minWidth, minHeight, count,
  //     examples [{selector, width, height}] (up to 2), in.
  //   in: the combinations ("width/colorScheme/reducedMotion") an entry appeared in, or "all".
  // { full: true } returns one measure.js result per combination instead: every row, ungrouped; the
  // first also carries cls, and the hovered combinations carry hover[].
  // modern: legacy web patterns as [{ rule, guide, sc, count, examples [{selector, detail}] }], each a lead
  // naming the Modern Web Guidance entry that replaces it (references/augment/modern-web-*.md).
  // Notes: motion lists hold the first 20 selectors; transitionAllCount / animatedOnLoadCount are
  // totals. reducedMotionRule false with unreadableSheets > 0 is unverified (cross-origin CSS).
  // Colours outside sRGB (Display-P3) are clamped to sRGB. Contrast `reason` says why a row is
  // unmeasurable (background image, text-shadow, filter or blend mode, overlapping layer, ...).
  // Selectors match one element; `>>>` separates a shadow host (or an iframe) from the selector inside.
  // vp is null when the browser runs without a fixed viewport; the size then cannot be restored
  // and the page is left at the last measured width (1440).
  // Options: widths, full, hover (default true). The CLI also passes read, evaluate and pixels.
  if (typeof opts.skillDir !== "string") throw new Error("pass { skillDir: <the skill directory as a JSON string> }");
  const ev = opts.evaluate || ((fn, arg) => page.evaluate(fn, arg));
  const read = opts.read || (async (name) => {
    const input = await page.evaluateHandle(() => Object.assign(document.createElement("input"), { type: "file" }));
    try {
      await input.setInputFiles(`${opts.skillDir.replace(/[\\/]$/, "")}/scripts/${name}`);
      return await input.evaluate((i) => i.files[0].text());
    } finally { await input.dispose(); }
  });
  const src = await read("measure.js");
  const settle = () => ev(() => new Promise((done) => {
    const t = setTimeout(done, 200); // rAF does not fire in hidden tabs
    requestAnimationFrame(() => requestAnimationFrame(() => { clearTimeout(t); done(); }));
  }));
  // Layout shifts so far, read before this runner resizes anything. The largest session window (gaps
  // under 1 s, at most 5 s long), as Core Web Vitals counts it; shifts right after input are excluded.
  const cls = await ev(() => new Promise((done) => {
    if (!(PerformanceObserver.supportedEntryTypes || []).includes("layout-shift")) return done(null);
    const name = (n) => { const p = []; for (let e = n; e && e.nodeType === 1 && p.length < 4; e = e.parentElement) { if (e.id) { p.unshift(`#${e.id}`); break; } p.unshift(e.tagName.toLowerCase()); } return p.join(" > ").slice(0, 120); };
    new PerformanceObserver((list, obs) => {
      obs.disconnect();
      let best = { value: 0, sources: [] }, cur = null;
      for (const e of list.getEntries()) {
        if (e.hadRecentInput) continue;
        if (!cur || e.startTime - cur.last > 1000 || e.startTime - cur.first > 5000) cur = { first: e.startTime, value: 0, sources: [] };
        cur.last = e.startTime;
        cur.value += e.value;
        for (const s of e.sources || []) if (s.node && cur.sources.length < 5) cur.sources.push(name(s.node.nodeType === 1 ? s.node : s.node.parentElement));
        if (cur.value > best.value) best = { value: cur.value, sources: [...new Set(cur.sources)] };
      }
      done({ value: Math.round(best.value * 1000) / 1000, sources: best.sources });
    }).observe({ type: "layout-shift", buffered: true });
    setTimeout(() => done({ value: 0, sources: [] }), 100); // no buffered entries: no callback
  }));
  const measure = (o) => ev(`(${src})(${JSON.stringify(o || {})})`);
  // Same-origin child frames, measured in their own document; rows are merged into the page's.
  const frames = async (r) => {
    r.coverage.iframesMeasured = 0;
    for (const f of page.frames().slice(1)) {
      let m;
      try { m = await f.evaluate(`(${src})({ frame: true })`); } catch { continue; } // detached or not ready
      if (m.crossOrigin) continue;
      r.coverage.iframesMeasured++;
      r.contrast.push(...m.contrast);
      r.targets.push(...m.targets);
      r.textNodes += m.textNodes;
      r.sampled ||= m.sampled;
    }
  };
  // Hold and release animations. CSS animations are paused through the element's inline
  // animation-play-state, never pause() or play(), which would override the page's own
  // animation-play-state rules for good. The style attribute is restored exactly afterwards.
  // Scroll-driven animations are left alone.
  const hold = () => ev(() => {
    for (const a of document.getAnimations()) {
      try {
        if (a instanceof CSSTransition) { a.finish(); continue; }
        if (a.playState !== "running" || !(a.timeline instanceof DocumentTimeline)) continue;
        const el = a.effect && a.effect.target;
        if (a instanceof CSSAnimation && el && el.style) {
          if (!("__loupeStyle" in el)) { el.__loupeStyle = el.getAttribute("style"); el.style.setProperty("animation-play-state", "paused", "important"); }
        } else if (!(a instanceof CSSAnimation)) { a.pause(); a.__loupePlay = true; }
        a.__loupeT = a.currentTime;
        // A finite animation running at load is an entrance (fade or slide in): measure where it
        // comes to rest. 1 ms short of the end, so no animationend fires for the page to react to.
        // An infinite one has no rest state; its first frame is as good as any.
        const end = a.effect ? a.effect.getComputedTiming().endTime : Infinity;
        a.currentTime = Number.isFinite(end) && end > 1 ? end - 1 : 0;
      } catch (e) { /* an animation that cannot be held is measured where it is */ }
    }
  });
  const release = () => ev(() => {
    for (const a of document.getAnimations()) {
      try {
        if ("__loupeT" in a) { a.currentTime = a.__loupeT; delete a.__loupeT; }
        if (a.__loupePlay) { delete a.__loupePlay; a.play(); }
      } catch (e) { /* keep restoring the rest */ }
    }
    for (const el of document.querySelectorAll("*")) if ("__loupeStyle" in el) {
      const s = el.__loupeStyle;
      delete el.__loupeStyle;
      if (s === null) el.removeAttribute("style"); else el.setAttribute("style", s);
    }
  });
  // Hover: buttons and links that are not disabled, one per distinct rest style, at most 30.
  const hoverPass = async (r) => {
    const picks = await ev(() => {
      const sel = (e) => { const p = []; for (let n = e; n && n.nodeType === 1 && n !== document.documentElement; n = n.parentElement) { if (n.id && document.querySelectorAll(`#${CSS.escape(n.id)}`).length === 1) { p.unshift(`#${CSS.escape(n.id)}`); break; } const sib = n.parentElement ? [...n.parentElement.children].filter((c) => c.tagName === n.tagName) : []; p.unshift(sib.length > 1 ? `${n.tagName.toLowerCase()}:nth-of-type(${sib.indexOf(n) + 1})` : n.tagName.toLowerCase()); } return p.join(" > "); };
      const seen = new Set(), out = [];
      for (const el of document.querySelectorAll('a[href], button, [role=button], input[type=submit], input[type=button]')) {
        if (out.length >= 30) break;
        const s = getComputedStyle(el), b = el.getBoundingClientRect();
        if (el.matches(":disabled") || !b.width || !b.height || s.visibility !== "visible" || !el.textContent.trim() && !el.value) continue;
        const sig = [el.tagName, s.color, s.backgroundColor, s.fontSize, s.fontWeight, s.textDecorationLine, s.borderTopColor].join("|");
        if (seen.has(sig)) continue;
        seen.add(sig);
        out.push(sel(el));
      }
      return out;
    });
    const hover = [];
    for (const s of picks) {
      const at = await ev((s) => {
        const el = document.querySelector(s);
        if (!el) return null;
        let b = el.getBoundingClientRect();
        if (b.top < 0 || b.bottom > innerHeight || b.left < 0 || b.right > innerWidth) { el.scrollIntoView({ block: "center", inline: "center", behavior: "instant" }); b = el.getBoundingClientRect(); }
        return [b.left + b.width / 2, b.top + b.height / 2];
      }, s);
      if (!at) continue;
      await page.mouse.move(at[0], at[1]);
      // A hover colour reached through a transition is measured at its end.
      const m = await ev(`(() => { for (const a of document.getAnimations()) if (a instanceof CSSTransition) a.finish(); return (${src})(${JSON.stringify({ within: [s] })}); })()`);
      if (opts.pixels) await opts.pixels(r, m.contrast);
      const rest = new Map(r.contrast.map((x) => [`${x.selector}|${x.node}`, x]));
      for (const x of m.contrast) {
        const was = rest.get(`${x.selector}|${x.node}`);
        if (!was || was.fg !== x.fg || was.bg !== x.bg) hover.push({ ...x, state: "hover" });
      }
    }
    // Off the page: no element keeps a hover state for the runners that follow.
    await page.mouse.move(-1, -1);
    await ev(() => scrollTo({ left: 0, top: 0, behavior: "instant" }));
    r.hover = hover;
  };
  const vp = page.viewportSize();
  const widths = opts.widths || [390, 820, 1440];
  const out = [];
  try {
    for (const width of widths)
      for (const colorScheme of ["light", "dark"])
        for (const reducedMotion of ["no-preference", "reduce"]) {
          await page.setViewportSize({ width, height: vp ? vp.height : 900 });
          await page.emulateMedia({ colorScheme, reducedMotion });
          await settle();
          // Jump colour/layout transitions triggered by the media change to their end state. Then hold
          // running animations at their start for the measurement and resume them after, so a spinning
          // or sliding element is measured in the same place every run.
          try {
            await hold();
            const r = { width, colorScheme, reducedMotion, ...(await measure()) };
            await frames(r);
            if (opts.pixels) await opts.pixels(r);
            if (opts.hover !== false && width === Math.max(...widths) && reducedMotion === "reduce") await hoverPass(r);
            out.push(r);
          } finally {
            await release();
          }
        }
  } finally {
    if (vp) await page.setViewportSize(vp);
    // null drops the emulation and returns to the browser's own media settings, which may differ
    // from any emulation set before this run.
    await page.emulateMedia({ colorScheme: null, reducedMotion: null });
  }
  if (out.length) out[0].cls = cls;
  if (opts.full) return out;

  const comboOf = (r) => `${r.width}/${r.colorScheme}/${r.reducedMotion}`;
  const inOf = (list) => (list.length === out.length ? "all" : list);
  const clip = (t) => (t.length > 40 ? t.slice(0, 39) + "…" : t);
  const groups = { contrast: new Map(), hover: new Map(), targets: new Map() };
  const contrastSpec = {
    keep: (r) => r.status !== "ok",
    key: ({ fg, bg, ratio, large, status, reason, disabled, measured }) => ({ fg, bg, ratio, large, status, reason, disabled, measured }),
    add: (g, r) => { if (!g.sizes.includes(r.size)) g.sizes.push(r.size); },
    example: (r) => ({ selector: r.selector, text: clip(r.text) }),
  };
  const spec = {
    contrast: contrastSpec,
    hover: contrastSpec,
    targets: {
      keep: (t) => t.under24 || t.under44,
      key: ({ role, under24, under44, spacingOk, disabled }) => ({ role, under24, under44, spacingOk, disabled }),
      add: (g, t) => { g.minWidth = Math.min(g.minWidth ?? Infinity, t.width); g.minHeight = Math.min(g.minHeight ?? Infinity, t.height); },
      example: (t) => ({ selector: t.selector, width: t.width, height: t.height }),
    },
  };
  for (const r of out)
    for (const kind of ["contrast", "hover", "targets"])
      for (const row of (r[kind] || []).filter(spec[kind].keep)) {
        const k = spec[kind].key(row), key = JSON.stringify(k);
        if (!groups[kind].has(key)) groups[kind].set(key, { ...k, ...(kind !== "targets" ? { sizes: [] } : {}), count: 0, examples: [], seen: new Set(), in: [] });
        const g = groups[kind].get(key);
        spec[kind].add(g, row);
        if (!g.seen.has(row.selector)) { g.seen.add(row.selector); g.count++; if (g.examples.length < 2) g.examples.push(spec[kind].example(row)); }
        if (!g.in.includes(comboOf(r))) g.in.push(comboOf(r));
      }
  const finish = (map) => [...map.values()].map(({ seen, ...g }) => ({ ...g, in: inOf(g.in) }));

  // Per-page summaries, each listed once per distinct value with the combinations it came from.
  const result = { cls };
  for (const k of ["type", "motion", "defaults", "logicalProps", "modern", "script", "craft", "skipped", "coverage"]) {
    const variants = new Map();
    for (const r of out) {
      const key = JSON.stringify(r[k]);
      if (!variants.has(key)) variants.set(key, { in: [], value: r[k] });
      variants.get(key).in.push(comboOf(r));
    }
    result[k] = [...variants.values()].map((v) => ({ in: inOf(v.in), value: v.value }));
  }
  const count = (list, f) => list.filter(f).length;
  result.combinations = out.map(({ width, colorScheme, reducedMotion, viewport, sampled, contrast, targets }) => ({
    width, colorScheme, reducedMotion, viewport, sampled,
    counts: {
      contrast: { total: contrast.length, fail: count(contrast, (x) => x.status === "fail"), unmeasurable: count(contrast, (x) => x.status === "unmeasurable") },
      targets: { total: targets.length, under24: count(targets, (t) => t.under24), under44: count(targets, (t) => t.under44) },
    },
  }));
  result.contrast = finish(groups.contrast);
  result.hover = finish(groups.hover);
  result.targets = finish(groups.targets);
  return result;
}
