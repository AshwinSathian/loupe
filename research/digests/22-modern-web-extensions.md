# 22 · Modern Web Guidance: Chrome extension UI and store listing

Sources: the chrome-extensions skill (reference guides and SKILL.md). Modern Web Guidance, https://github.com/GoogleChrome/modern-web-guidance, skill version 2026_11_16-268fb9ea (repo commit 2b4aa13), copyright Google, CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/); parts derived from MDN Web Docs, W3C, WHATWG and IETF material.
Paraphrased digest for review purposes, summarised and modified by loupe. Short quotations are attributed; the source guides hold the authoritative text and code.

Digest for the `loupe` skill. Compiled 2026-11-30 by agents that read every guide in full; the reference file built from it is named in the file's own header. Entry shape: legacy pattern, modern rule, gotchas, detection, tag, pass, related.

# MWG digest: chrome-extensions (23 reference guides + SKILL.md rules)

Baseline note: none of these guides state a web Baseline status. They are Chrome-only extension APIs (Manifest V3); minimum Chrome versions are given where the guide states them. "Baseline: n/a (Chrome-only)" below means exactly that.

## extensions

### popup-ui | extensions | Baseline: n/a (Chrome-only, MV3 `action`)
- Reviewable: UI
- Legacy to flag: popup with inline `<script>` or `onclick=""`; popup that assumes it stays open or keeps state in JS variables; fixed oversized popup; popup relying on `localStorage`; `browserAction`/`default_popup` plus an `onClicked` handler that can never fire.
- Modern rule: `action.default_popup` plus external script and `addEventListener`. Size via CSS on body/html (max 800x600). Persist form state in `chrome.storage` and restore on `DOMContentLoaded`. Toggle popup at runtime with `chrome.action.setPopup({popup:''})` to enable `action.onClicked`.
- Gotchas: popup closes on outside click, so unsaved input is lost. `action.onClicked` fires only when no popup is set. `localStorage` works in popups but guide says prefer `chrome.storage` (cross-context, sync). Template uses `font-family: system-ui; width:350px; min-height:200px; padding:16px`.
- Detect: (DOM) popup page width/height, inline handlers `[onclick]`; (source) `onclick=`, `<script>` without `src`, `default_popup` + `onClicked`; (manual) close popup mid-edit and reopen to see if input is restored.
- Tag: [SHOULD] guide states CSP and persistence as required practice; inline script is a hard failure, not WCAG.
- Pass: 2, 4, 7
- Related: side-panel, csp-sandbox, storage

### side-panel | extensions | Baseline: n/a (Chrome-only `sidePanel`)
- Reviewable: UI
- Legacy to flag: side panel declared in manifest with no way to open it; popup used for long-lived reading/work flows; wrong property `openPanelOnActionIconClick`; side panel button relying on `activeTab`.
- Modern rule: `permissions:["sidePanel"]`, `side_panel.default_path`, plus an explicit trigger: `chrome.sidePanel.open({windowId})` from `action.onClicked`, a context menu, or a `commands` shortcut; or `chrome.sidePanel.setPanelBehavior({openPanelOnActionClick:true})`. Per-tab content via `setOptions({tabId,path,enabled})`.
- Gotchas: "A side panel definition alone does NOT make it openable." `action.onClicked` only fires with no `default_popup`; with `setPanelBehavior` do not define `default_popup` (popup wins). Wrong property name throws a synchronous TypeError that silently aborts the service worker. `activeTab` is not granted by clicks inside a side panel: use `tabs` + `host_permissions`. One panel instance per window; opening replaces content; persists across tab switches. Use `setOptions({enabled:false})` to hide per tab. Guide's own text says executeScript from side panel "requires scripting and activeTab", which contradicts its later section (see Conflicts).
- Detect: (source) `side_panel` in manifest without `sidePanel.open`/`setPanelBehavior`; `openPanelOnActionIconClick`; (manual) install and try to find the panel from the toolbar; (DOM) panel layout at narrow widths since user can resize.
- Tag: [SHOULD] an unopenable panel is a functional failure; resizable panel means layout must reflow.
- Pass: 2, 4, 7
- Related: popup-ui, permissions, context-menus, prompt-api

### context-menus | extensions | Baseline: n/a (Chrome-only; `tab` context needs Chrome M150+)
- Reviewable: UI
- Legacy to flag: menu items that act silently; generic titles; missing `contexts` so item shows everywhere; menus created at every service worker start.
- Modern rule: `contextMenus` permission; `chrome.contextMenus.create({id,title,contexts})` in `runtime.onInstalled`; handle in `contextMenus.onClicked` switching on `info.menuItemId`. Use `%s` in title for selected text, `parentId` for submenus, `update/remove/removeAll` for dynamic changes.
- Gotchas: contexts list: `all,page,frame,selection,link,editable,image,video,audio,launcher,browser_action,action,tab`. `tab` context (tab-strip right-click) is M150+ only; the `tab` arg is the clicked tab. Menus persist across SW restarts. SKILL.md rule 9 says every menu action must show feedback (notification, badge flash, injected toast) and claims this guide has a toast implementation; the guide as given has none.
- Detect: (manual) trigger each menu item and see if anything confirms; (source) `contextMenus.create` outside `onInstalled`, missing `contexts`, `'tab'` context with no `minimum_chrome_version`.
- Tag: [SHOULD] SKILL.md rule 9 requires confirmation; scope contexts narrowly.
- Pass: 4, 5, 7
- Related: side-panel, service-worker, permissions

### omnibox | extensions | Baseline: n/a (Chrome-only)
- Reviewable: UI
- Legacy to flag: suggestions with plain unstyled text; no default suggestion hint; `startsWith('http')` blind navigation.
- Modern rule: manifest `omnibox.keyword`; `omnibox.onInputChanged` calls `suggest([{content,description}])`; `onInputEntered(text, disposition)` handles `currentTab`/`newForegroundTab`/`newBackgroundTab`; `setDefaultSuggestion({description})`.
- Gotchas: description supports XML-like `<url>`, `<match>`, `<dim>` only. User text and fetched titles are interpolated into `description` unescaped in the guide's examples (must be XML-escaped or suggestions break). Need `host_permissions` for any API used. Accepting an omnibox suggestion grants `activeTab`.
- Detect: (manual) type the keyword + Space and read the suggestion rows; (source) `omnibox.onInputChanged` with raw template strings.
- Tag: [CONSIDER] optional entry point; escaping is a correctness issue.
- Pass: 4, 5
- Related: permissions

### icons | extensions | Baseline: n/a
- Reviewable: UI
- Legacy to flag: same PNG reused for 16/48/128; manifest referencing icon files that do not exist; SVG shipped as the store icon; letter-in-rounded-square placeholder icon left in a published extension.
- Modern rule: separate PNGs per size at exact pixel dimensions (`icons` and `action.default_icon` with 16/48/128), or omit icons entirely so Chrome shows the default puzzle-piece.
- Gotchas: "Each file MUST match its declared size." Missing referenced files break; omitting is "always better than referencing files that don't exist". Chrome Web Store needs PNG; SVG only works for development in some contexts. Notification and `setIcon` image refs must also exist (SKILL.md rule 15; runtime `OffscreenCanvas` data URL suggested, helper not included in this guide). The example generator draws a blue `#4688F1` rounded square with a letter, i.e. a placeholder, not a brand mark.
- Detect: (source) `icons`/`default_icon` paths vs files on disk and image dimensions; (screenshot) toolbar icon at 16px legibility and generic-letter placeholder; (DOM) n/a.
- Tag: [SHOULD] guide calls it a mandatory rule; nonexistent files break the extension.
- Pass: 3, 8
- Related: store-listing, review-checklist

### devtools | extensions | Baseline: n/a (Chrome-only)
- Reviewable: UI
- Legacy to flag: DevTools panel with 404 content due to wrong path.
- Modern rule: `devtools_page` HTML only creates panels via `chrome.devtools.panels.create(title, iconPath, panelHtmlPath, cb)`; panel page is a normal extension page.
- Gotchas: panel path is relative to the extension root, not the devtools.js file ("most common DevTools extension bug"). `chrome.devtools.*` exists only in devtools page/panels. Page lives per DevTools window, destroyed on close. Use `chrome.runtime.connect` ports to reach the service worker; `sendMessage` not always available there.
- Detect: (manual) open DevTools, click the panel tab; (source) `panels.create` third arg.
- Tag: [SHOULD] stated mandatory rule 13.
- Pass: 2, 7
- Related: message-passing, service-worker

### content-scripts | extensions | Baseline: n/a (Chrome-only; `scheduler.yield` itself is not universal, guide guards it)
- Reviewable: UI (injected page UI only)
- Legacy to flag: injected UI that clobbers page styles; un-namespaced CSS classes; regex over `innerHTML`; synchronous highlighting of hundreds of nodes; content script assuming the page is ready.
- Modern rule: static `content_scripts` (`matches`, `js`, `css`, `run_at`) or programmatic `chrome.scripting.executeScript` (needs `scripting` + host access, or `activeTab` for click-triggered). Batch DOM work with `requestAnimationFrame` and `scheduler.yield()`. Use `MutationObserver` for SPAs, namespaced CSS classes (e.g. `myext-highlight`), Shadow DOM for complex injected UI, `TreeWalker`/`createNodeIterator` for text search.
- Gotchas: isolated world: shares DOM, not JS variables; page CSP does not restrict content script code. `run_at`: `document_start` before DOM, `document_idle` default and recommended, `document_end` after DOM before subresources. Listener `return true` only needed for async `sendResponse`. Listeners persist until context destroyed.
- Detect: (DOM) injected elements without a shadow root or namespaced class; long tasks after injection; (source) `innerHTML.replace`, `forEach` over big NodeLists writing `style.backgroundColor`.
- Tag: [SHOULD] guide rule 6; page-breaking CSS collisions are visible defects.
- Pass: 2, 3, 4
- Related: message-passing, permissions

### tab-management | extensions | Baseline: n/a (Chrome-only)
- Reviewable: not-a-UI-review
- Legacy to flag: `chrome.windows.query`; reading `tab.url` without `tabs` permission.
- Modern rule: `chrome.tabs.query/create/update/remove/move/reload`, `chrome.tabs.group` + `chrome.tabGroups.update({title,color,collapsed})`; windows via `getAll/getLastFocused/getCurrent/get` with `{populate:true}`.
- Gotchas: `chrome.windows` has no `.query()` (TypeError). Without `tabs`, `url/title/favIconUrl` are silently undefined. Group colors: grey, blue, red, yellow, green, pink, purple, cyan, orange. `new URL(tab.url)` must be try/caught for URL-less tabs.
- Detect: (source) `windows.query`, `tab.url` use vs manifest `tabs`.
- Tag: [SHOULD] mandatory rule 19.
- Pass: 2
- Related: permissions

### storage | extensions | Baseline: n/a (Chrome-only)
- Reviewable: not-a-UI-review
- Legacy to flag: `localStorage` in service worker/shared state; globals as state.
- Modern rule: `chrome.storage.local` (10 MB), `.sync` (100 KB total, 8 KB/item, 512 items, 1,800 writes/hr, 120/min), `.session` (10 MB, cleared on browser close, MV3 only). Needs `"storage"`. `storage.onChanged` works across all contexts.
- Gotchas: `localStorage` not available in service workers. Split large data across keys or use local. Sync data goes to Google servers (privacy disclosure).
- Detect: (source) `localStorage` in SW code; sync writes in loops.
- Tag: [SHOULD] guide says "Always prefer chrome.storage".
- Pass: 2
- Related: service-worker, privacy-policy

### service-worker | extensions | Baseline: n/a (Chrome-only)
- Reviewable: not-a-UI-review
- Legacy to flag: global-variable state; `setInterval`/`setTimeout` timers; listeners registered conditionally or after an await.
- Modern rule: SW dies after ~30 s idle. Keep state in `chrome.storage`, use `chrome.alarms` (min 0.5 min), register all listeners synchronously at top level and check conditions inside.
- Gotchas: keepalive options (offscreen doc, storage writes, open port) are discouraged: "Chrome may enforce stricter limits." `onInstalled` for defaults. Daily counters should store the date with the count. Guide says context menus "must be re-created" and also "persist"; see Conflicts.
- Detect: (source) top-level `let` counters, `setInterval`, `addListener` inside functions/async.
- Tag: [SHOULD] mandatory rule 7.
- Pass: 2
- Related: storage, message-passing, context-menus

### message-passing | extensions | Baseline: n/a (promise-return needs Chrome 99+)
- Reviewable: not-a-UI-review
- Legacy to flag: async `onMessage` without `return true`; sending to content script before ready; several listeners answering the same message.
- Modern rule: one-way `sendMessage`; request/response via async IIFE + `return true`, or return a Promise (Chrome 99+). Ports via `runtime.connect/onConnect` for streams. Content-ready handshake before `tabs.sendMessage`.
- Gotchas: do not mix Promise-return with `sendResponse`/`return true`. Only the first `sendResponse` wins. Wrap `tabs.sendMessage` in try/catch (no receiver or navigated).
- Detect: (source) `onMessage` listeners with `.then(sendResponse)` and no `return true`.
- Tag: [SHOULD] stated mandatory rule 5 detail.
- Pass: 2
- Related: content-scripts, service-worker, media-capture

### api-calling | extensions | Baseline: n/a
- Reviewable: not-a-UI-review
- Legacy to flag: `<all_urls>` added only to call an API; hardcoded API keys.
- Modern rule: test CORS with `curl -H "Origin: ..."`; if absent, scope `host_permissions` to the API origin. Use `fetch` from any extension context; content scripts follow the page's CORS rules.
- Gotchas: check `response.ok`; network failures are `TypeError`. Never hardcode keys; user-supplied keys in `chrome.storage.local`; use `chrome.identity` for own backend. Long polling from SW needs offscreen or alarms.
- Detect: (source) `<all_urls>`, string keys in source.
- Tag: [SHOULD] scoping hosts is guide-stated; key hardcoding is a security hole.
- Pass: 9
- Related: permissions, auth-identity

### auth-identity | extensions | Baseline: n/a (promise `getAuthToken` Chrome 116+)
- Reviewable: not-a-UI-review
- Legacy to flag: sign-in with no cancel/denied messaging.
- Modern rule: `identity` permission + `oauth2.client_id/scopes`; `chrome.identity.getAuthToken({interactive:true})`; `launchWebAuthFlow` + `getRedirectURL()` for non-Google; sign out with `removeCachedAuthToken` and optional revoke.
- Gotchas: client_id is tied to extension ID, which differs unpacked vs store; add `"key"` to manifest for a stable dev ID; update OAuth config with store ID after publishing. Handle "canceled" and "not granted" with distinct messages.
- Detect: (manual) cancel the consent popup and read the resulting message; (source) `identity` usage.
- Tag: [SHOULD] rule 8.
- Pass: 5
- Related: privacy-policy, review-checklist

### permissions | extensions | Baseline: n/a (Chrome-only)
- Reviewable: policy
- Legacy to flag: `<all_urls>` by default; `tabs` + `<all_urls>` where `activeTab` suffices; permission requests awaited after a gesture.
- Modern rule: `permissions` (APIs) and `host_permissions` (origins) are separate manifest keys. Scope hosts narrowly. Optional permissions via `optional_permissions` plus `permissions.request/contains/remove`.
- Gotchas: `tab.url`/`title` need `tabs`, else silently undefined. `activeTab` only from action click, context menu, `commands` shortcut, omnibox accept; NOT from side panel or popup buttons. `permissions.request()` needs a user gesture; a gesture survives one `sendMessage` hop but is lost after any `await` in the listener: "call chrome.permissions.request() as the very first statement". Broad hosts draw extra store review.
- Detect: (source) manifest `permissions`/`host_permissions`; (manual) install warnings text.
- Tag: [SHOULD] least privilege is the guide's stated rule.
- Pass: 7, 9
- Related: side-panel, review-checklist, store-listing

### declarative-net-request | extensions | Baseline: n/a (Chrome-only)
- Reviewable: not-a-UI-review
- Legacy to flag: blocking via `webRequest` blocking handlers (MV2).
- Modern rule: `declarativeNetRequest` permission, `declarative_net_request.rule_resources` JSON rules; `updateDynamicRules` at runtime.
- Gotchas: `onRuleMatchedDebug` needs `declarativeNetRequestFeedback`, dev/unpacked only; production counts via observe-only `webRequest` (needs host permissions). Limits: static 30,000 guaranteed + 300,000 shared pool; dynamic 30,000; session 5,000. Action types: block, redirect, allow, modifyHeaders, allowAllRequests, upgradeScheme. Listing copy must say "without reading your page content", not name the API.
- Detect: (source) `webRequestBlocking`, manifest rule files.
- Tag: [CONSIDER] feature-specific.
- Pass: 2
- Related: store-listing

### prompt-api | extensions | Baseline: n/a (`LanguageModel` Chrome 138+; origin-trial surface removed)
- Reviewable: UI (availability, download-progress and empty states in the example only)
- Legacy to flag: `self.ai.languageModel.create()`, `aiLanguageModelOriginTrial` permission; UI that never handles unavailable model.
- Modern rule: `LanguageModel.create({...})` works in every extension context with no extra permission. Extensions get `LanguageModel.params()` (defaultTopK 3, maxTopK 128, defaultTemperature 1, maxTemperature 2).
- Gotchas: check `globalThis.LanguageModel`, then `availability({expectedInputs, expectedOutputs})`, show "not available on this device". Show `downloadprogress` percent. Stream with `promptStreaming` and APPEND chunks. `session.destroy()` after use. Example uses `tabs`+`host_permissions` not `activeTab` (side-panel click). General Prompt API guidance lives in a different skill.
- Detect: (source) `self.ai`, `aiLanguageModelOriginTrial`; (manual) run on a device without the model.
- Tag: [SHOULD] deprecated namespace removal; unavailable-state UI is [CONSIDER].
- Pass: 4, 5
- Related: side-panel, permissions

### csp-sandbox | extensions | Baseline: n/a
- Reviewable: not-a-UI-review
- Legacy to flag: inline scripts/handlers, `eval`, `new Function`, `javascript:` URLs in extension pages; remote CDN scripts; `iframe.contentDocument.write`.
- Modern rule: extension CSP cannot be relaxed. Use manifest `sandbox.pages` iframe + `postMessage` (recommended), or blob URL / `srcdoc` iframes. Bundle libraries rather than loading remote scripts.
- Gotchas: direct `contentDocument` access throws SecurityError. Sandboxed pages have no `chrome.*`. Revoke old blob URLs. Examples use `postMessage(..., '*')` and `innerHTML`/`eval` on received data without origin check.
- Detect: (source) `onclick=`, `eval(`, `new Function`, `<script src="https://`.
- Tag: [MUST] remote code and eval in privileged pages are a store policy and security issue the guide states as blocked/prohibited; [SHOULD] for inline handlers (CSP-enforced).
- Pass: 9
- Related: popup-ui, review-checklist

### media-capture | extensions | Baseline: n/a (Chrome-only)
- Reviewable: UI (REC badge, double-click state, recording feedback)
- Legacy to flag: record button with no state feedback; double-click starting two captures; boolean `isRecording` global.
- Modern rule: `tabCapture.getMediaStreamId()` in SW, then `getUserMedia` with `chromeMediaSource:'tab'` in an offscreen document. `desktopCapture.chooseDesktopMedia(sources, tab, cb)` when the user must choose a source. State machine `idle -> starting -> recording -> stopping -> idle` in `chrome.storage.session`; set badge `REC` red.
- Gotchas: `desktopCapture` needs `tabs` permission and a `targetTab` with `url`. Offscreen docs cannot call `chrome.downloads`; send blob URL to SW. Only one offscreen doc at a time. Prefer `tabCapture`: no chooser and no `tabs` permission.
- Detect: (manual) double-click action icon; (DOM) badge text/color; (source) module-scope `isRecording`.
- Tag: [SHOULD] mandatory rules 14, 16, 17.
- Pass: 4
- Related: service-worker, message-passing

### user-scripts | extensions | Baseline: n/a (Chrome 120+; `execute` Chrome 135+; multi-world 133+; toggle 138+)
- Reviewable: UI (disabled-state warning and script manager UI)
- Legacy to flag: script manager that crashes without the "Allow User Scripts" toggle; scripts lost after update; `onMessage` used for user script messages.
- Modern rule: `userScripts` permission + `host_permissions`. Guard `chrome.userScripts` in try/catch; register/update/unregister; restore from `chrome.storage` on `onInstalled` with reason `update`; `configureWorld({messaging:true})` and listen on `runtime.onUserScriptMessage`/`onUserScriptConnect`.
- Gotchas: Chrome <138 needs Developer mode, 138+ per-extension "Allow User Scripts" toggle; property access throws otherwise, so show a warning and hide main UI. Each `js` entry has exactly one of `code`/`file`; `id` cannot start with `_`; `register` on an existing id throws (use `getScripts` then `update`). Default world `USER_SCRIPT` (isolated, CSP-exempt); `MAIN` only when needed. Guard `execute` with `typeof`.
- Detect: (manual) install without the toggle and see whether UI explains it; (source) `userScripts.register` in `onInstalled` for `install` only.
- Tag: [SHOULD] rule 18.
- Pass: 4, 5, 9
- Related: content-scripts, message-passing

## webstore

### store-listing | webstore | Baseline: n/a
- Reviewable: listing
- Legacy to flag: vague short description ("The best productivity tool for Chrome!"), keyword stuffing, copy naming APIs/frameworks, markdown in the detailed description, broad single purpose.
- Modern rule: short description <=132 chars, verb-first, specific, no "Chrome extension" filler. Detailed description <=16,000 chars, plain text with line breaks: one-line summary, FEATURES (bullets), HOW TO USE, PRIVACY, PERMISSIONS, SUPPORT, version note. Single purpose is one narrow sentence.
- Gotchas: store strips markdown. Never describe implementation (MutationObserver, service worker, `chrome.storage.sync`, declarativeNetRequest): translate to user benefit ("Blocks ads and trackers without reading your page content"). No superlatives unless verifiable. Common rejections: excessive permissions, single purpose, misleading description, privacy policy, trademark (e.g. "YouTube Downloader"), obfuscation (minify OK), remote code, data disclosure mismatch (`chrome.storage.sync` counts as off-device). First review 1-3 business days; updates often <24 h; deferred publish must happen within 30 days.
- Detect: (manual) read listing text for API names and superlatives; (screenshot) listing page; count characters.
- Tag: [SHOULD] guide states these as rejection causes; trademark misuse [SHOULD].
- Pass: 5, 8
- Related: chromewebstore-template, review-checklist, privacy-policy

### chromewebstore-template | webstore | Baseline: n/a
- Reviewable: listing
- Legacy to flag: listing with empty or placeholder fields.
- Modern rule: `CHROMEWEBSTORE.md` sections: name (<=75 chars, match manifest), short description (<=132), detailed description (<=16,000), category (Accessibility, Blogging, Developer Tools, Fun, News & Weather, Photos, Productivity, Search Tools, Shopping, Social & Communication, Sports), single purpose, language, assets table, permissions justification, data collection table, certifications, privacy URL, distribution, developer info, version history, review notes.
- Gotchas: assets: icon 128x128 PNG required; screenshot 1280x800 or 640x400 (1 required, up to 5); small promo 440x280 recommended; marquee 1400x560. "Required for functionality" justification is rejected. Data table covers PII, health, financial, authentication, communications, location, web history, user activity, website content. Certify: not sold, not used for unrelated purposes, not for creditworthiness.
- Detect: (manual) compare listing fields to template; (screenshot) asset sizes.
- Tag: [SHOULD] required fields.
- Pass: 5
- Related: store-listing, review-checklist, privacy-policy

### review-checklist | webstore | Baseline: n/a
- Reviewable: listing
- Legacy to flag: submissions with stale screenshots, leftover permissions, dev files in zip.
- Modern rule: manifest v3; bump version; manifest name matches listing; manifest description <=132; ZIP <2 GB excluding `.git`, `node_modules`, `.env`, maps, tests, configs, `CHROMEWEBSTORE.md`, `README.md`; minimum permissions; every permission justified; `activeTab` over `tabs`+`<all_urls>`; specific description and narrow single purpose; no misleading claims/keyword stuffing/trademarks; valid contact email; icon 128x128; >=1 current, accurate screenshot (no phone mockups unless it runs there); privacy policy live and matching disclosure form; no remote code; no obfuscation; works with no crashes or blank popups; handles offline/empty/restricted pages (`chrome://`); clean uninstall; lightweight content scripts.
- Gotchas: screenshots outdated vs UI can trigger rejection. Update version history, last-updated date, feature list, justifications, privacy disclosures on change.
- Detect: (screenshot) listing graphics vs live UI; (manual) open popup, side panel, options on a restricted page; (source) zip contents.
- Tag: [SHOULD] each item is a stated rejection reason.
- Pass: 5, 7, 9
- Related: store-listing, permissions, privacy-policy

### privacy-policy | webstore | Baseline: n/a
- Reviewable: policy
- Legacy to flag: dead or placeholder policy URL; "We may collect some data"; policy contradicting disclosure form.
- Modern rule: policy URL required if the extension handles personal data, uses `identity`, `cookies`, `webRequest`, `browsingData`, `history`, `bookmarks`, `topSites` or `<all_urls>`, collects analytics, or transmits data off-device; recommended always. Cover: what, how stored, why, third parties, sharing, retention, user controls, policy changes, contact.
- Gotchas: dead link = auto-reject. Must be public, no login wall. `chrome.storage.sync` data goes to Google: disclose. `fetch()` payloads must be disclosed. Contact email required. Be specific ("selected theme and saved highlight colors").
- Detect: (manual) open the URL; compare to disclosure table.
- Tag: [MUST] for the permission-triggered cases (the guide frames them as required; mismatch is a store policy rejection and a trust failure).
- Pass: 5, 9
- Related: review-checklist, store-listing, storage

## SKILL.md rules not covered by a single guide

- Mandatory rules numbered 1-20 are mapped to the guides above. Notable extras: rule 5 "never `.then()` chains" (style); rule 11 `chrome.action` is undefined without `"action"` in the manifest (even `{}`); rule 14 offscreen documents expose only `chrome.runtime.sendMessage/onMessage/getURL` plus Web APIs; rule 15 notification `iconUrl` must exist or call fails with "Unable to download all specified images."; Output checklist requires `host_permissions` scoped and `"tab"` context only on Chrome M150+.
- Always Manifest V3: `background.service_worker`, `chrome.action`, `chrome.scripting.executeScript`, separate `host_permissions`, no inline script/handlers.

## Conflicts and doubts

- side-panel says executeScript from the side panel "requires scripting and activeTab", then later says `activeTab` does NOT work from the side panel. Second statement matches permissions.md and SKILL.md; first is wrong.
- SKILL.md rule 5 "never `.then()`" vs permissions.md fix (`.then(sendResponse)`) and message-passing promise-return pattern; style rule, not a defect.
- service-worker.md says context menus "must be re-created (they persist, but re-creating is idempotent)": contradictory, and calling `create` with an existing id errors; create only in `onInstalled`.
- side-panel: "one instance per window" and "persists across tab switches" vs per-tab `setOptions({tabId,path})` content; behavior is tab-scoped options on a window-level panel.
- csp-sandbox: blob and `srcdoc` iframes "create a separate origin, so they bypass the extension's CSP": doubtful; blob/srcdoc documents generally inherit the creator's CSP, so inline scripts there may still be blocked. Treat only the manifest `sandbox.pages` route as reliable.
- csp-sandbox examples use `postMessage(..., '*')` and `eval` on message data with no `event.origin` check, which is a security weakness if the sandbox page is ever framed by others.
- omnibox examples interpolate unescaped user text and API titles into XML-like `description` (needs escaping).
- SKILL.md rule 9 and rule 15 cite a "complete toast implementation" (context-menus.md) and an `OffscreenCanvas` icon helper (icons.md) that are not in those guides.
- storage.md: sync quota constants (100 KB, 8 KB) stated; `storage.session` 10 MB is correct only for modern Chrome (older was 1 MB); minimum alarm 0.5 min assumes Chrome 120+.
- api-calling.md: says extension fetches "follow normal CORS rules"; in practice `host_permissions` lifts CORS for extension pages, which the same guide then relies on. Also the sample `curl` has a stray backtick.
- icons.md: "Chrome supports SVG icons in some contexts" is vague; manifest icons do not accept SVG.
- review-checklist says activeTab preferred over `tabs`+`<all_urls>`, but side-panel/prompt-api guides require the latter for side-panel page reading; the tradeoff will draw store scrutiny.
- store-listing says "Don't waste characters on 'Chrome extension'", but also lists "Screenshots should demonstrate the extension in action, not just the popup"; fine, no true conflict.
- No guide conflicts with WCAG or Apple HIG directly; none of these guides contains accessibility rules (focus, contrast, labels, target size). Popup/side panel a11y is not covered by this skill.

## Not yet safe

- `contextMenus` `tab` context: Chrome M150+ only.
- `chrome.userScripts`: needs user to enable Developer mode (<138) or "Allow User Scripts" toggle (138+); `execute()` needs Chrome 135+; named worlds 133+.
- `LanguageModel` (Prompt API): Chrome 138+, model availability and download vary by device; may be `unavailable`.
- `scheduler.yield()`: not universal; guide guards with feature check.
- `runtime.onMessage` promise-return needs Chrome 99+ (set `minimum_chrome_version`).
- `chrome.identity` promise `getAuthToken`: Chrome 116+.
- `chrome.devtools`, `sidePanel`, `tabGroups`, `offscreen`, `tabCapture`: Chrome-only; no Firefox/Safari parity stated.

## Injection-like text

None found. Instruction-style lines in SKILL.md are authoring rules for the guide's own audience, not malicious.
