# Modern web platform: Chrome extension UI and store listing

<!-- contents -->
Contents: Popup, side panel and toolbar surfaces · Injected and in-page UI · Permissions and code safety · Background and plumbing (not UI reviews) · Store listing, assets and privacy · Extension rules from the skill · Where loupe overrides these guides · What loupe adds for extension surfaces
<!-- /contents -->

Covers: 23 guides on Manifest V3 browser-extension surfaces (popup, side panel, context menu, omnibox, icons, DevTools panel, injected UI), the extension rules a UI reviewer can check, and Chrome Web Store listing and privacy readiness.
Loaded by: structure, content, accessibility, platform fit (only when the review target is a browser extension)
Snapshot: 2026-11-30 (Modern Web Guidance skill version 2026_11_16-268fb9ea)
Source: Modern Web Guidance, https://github.com/GoogleChrome/modern-web-guidance, copyright Google, CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/); parts derived from MDN Web Docs, W3C, WHATWG and IETF material. Summarised and modified by loupe; the source guides hold the authoritative text and code.
Tags: [MUST] only where breaking the rule is a WCAG A/AA failure or a security hole the guide states; [SHOULD] the guide's preferred or required modern practice; [CONSIDER] optional or progressive enhancement; [Taste] never used here. In reports a check labelled "Apple silent" shows Research, except WCAG-backed ones, which show Web. Test tags: (DOM) rendered DOM or computed style, (source) grep-able in source, (screenshot), (manual). A legacy pattern that works and breaks no rule is Minor at most; MWG alone never makes a Blocker.

None of these guides states a web Baseline status. Every API here is Chrome-only (Manifest V3), so absence of a feature on another browser is never a defect; a broken or placeholder use of one is. Version floors are given per entry.

## Popup, side panel and toolbar surfaces

### popup-ui
Pass: 2, 4, 7 · Baseline: limited (Chrome-only MV3 `action`) · Guide: extensions/popup-ui
Legacy: popup with inline `<script>` or `onclick=""`; fixed oversized popup; state held in JS variables or `localStorage`; `default_popup` plus an `action.onClicked` handler that never fires.
Modern: `action.default_popup` with an external script bound by `addEventListener`; size set by CSS on html/body (max 800x600); form state saved to `chrome.storage` and restored on `DOMContentLoaded`.
- [SHOULD] No inline `<script>` and no inline handlers in the popup page (CSP blocks them; the popup is dead, not just untidy). (source) `onclick=`, `<script>` without `src`. — Apple silent
- [SHOULD] Popup is sized by CSS, within 800x600 maximum (the guide's template: `system-ui`, width 350px, min-height 200px, padding 16px). (DOM) body/html width and height. — Apple silent
- [SHOULD] Input survives close: the popup closes on any outside click, so unsaved fields must be persisted in `chrome.storage` and restored on load. (manual) type, click outside, reopen. — Apple silent
- [SHOULD] `action.onClicked` fires only when no popup is set; a manifest with `default_popup` and an `onClicked` handler has a dead handler unless `chrome.action.setPopup({popup:''})` is called at runtime. (source) — Apple silent
Gotchas: `localStorage` works in a popup but `chrome.storage` is the guide's choice because it is shared across contexts.

### side-panel
Pass: 2, 4, 7 · Baseline: limited (Chrome-only `sidePanel`) · Guide: extensions/side-panel
Legacy: `side_panel` declared with no way to open it; a popup used for long-lived reading or work; the wrong property `openPanelOnActionIconClick`.
Modern: `permissions:["sidePanel"]`, `side_panel.default_path`, and an explicit trigger: `chrome.sidePanel.open({windowId})` from `action.onClicked`, a context menu or a `commands` shortcut, or `chrome.sidePanel.setPanelBehavior({openPanelOnActionClick:true})`. Per-tab content via `setOptions({tabId,path,enabled})`.
- [SHOULD] A side panel definition alone does not make it openable; find the trigger. If none exists the panel is unreachable. (source) `side_panel` without `sidePanel.open` or `setPanelBehavior`; (manual) try to open it from the toolbar. — Apple silent
- [SHOULD] The property is `openPanelOnActionClick`; `openPanelOnActionIconClick` throws a synchronous TypeError that silently aborts the service worker. (source) — Apple silent
- [SHOULD] With `setPanelBehavior`, do not also define `default_popup` (the popup wins). `action.onClicked` fires only with no popup. (source) — Apple silent
- [SHOULD] Layout reflows at narrow widths: the user can resize the panel, and there is one panel instance per window that persists across tab switches. (DOM) panel at narrow widths. — Apple silent
- [SHOULD] Page reading or scripting from the panel uses `tabs` plus `host_permissions`; clicks inside a side panel do not grant `activeTab`. (source) — Apple silent
- [CONSIDER] Hide the panel on tabs where it does not apply with `setOptions({enabled:false})`. (source) — Apple silent
Gotchas: see overrides for the guide's contradictory `activeTab` sentence.

### context-menus
Pass: 4, 5, 7 · Baseline: limited (Chrome-only; the `tab` context needs Chrome M150+) · Guide: extensions/context-menus
Legacy: menu items that act silently; generic titles; no `contexts` so the item shows everywhere; menus created at every service worker start.
Modern: `contextMenus` permission; `chrome.contextMenus.create({id,title,contexts})` inside `runtime.onInstalled`; handle in `contextMenus.onClicked` by `info.menuItemId`; `%s` in the title for selected text, `parentId` for submenus.
- [SHOULD] Every menu action confirms itself (notification, badge flash or injected toast); a silent save or copy is a defect. (manual) trigger each item. — Apple silent
- [SHOULD] Each item sets narrow `contexts` (`all, page, frame, selection, link, editable, image, video, audio, launcher, browser_action, action, tab`); no `contexts` means it appears everywhere. (source) — Apple silent
- [SHOULD] Items are created in `onInstalled`, not at every worker start; menus persist across restarts and `create` with an existing id errors. (source) — Apple silent
- [CONSIDER] The `tab` context (tab-strip right-click) needs Chrome M150+; the guide only says it needs M150+; absence on other versions is not a defect. (source) — Apple silent
- [CONSIDER] Titles use `%s` for the selection so the label names what will be acted on. (manual) — Apple silent

### omnibox
Pass: 4, 5 · Baseline: limited (Chrome-only) · Guide: extensions/omnibox
Legacy: plain unstyled suggestion text; no default suggestion hint; blind `startsWith('http')` navigation.
Modern: manifest `omnibox.keyword`; `omnibox.onInputChanged` calls `suggest([{content,description}])`; `onInputEntered(text, disposition)` handles `currentTab`, `newForegroundTab`, `newBackgroundTab`; `setDefaultSuggestion({description})`.
- [CONSIDER] A default suggestion hint tells the user what Enter will do. (manual) type the keyword and Space. — Apple silent
- [SHOULD] `description` allows only the XML-like tags `<url>`, `<match>`, `<dim>`; user text and fetched titles must be XML-escaped before interpolation or suggestions break. (source) raw template strings in `onInputChanged`. — Apple silent
- [SHOULD] `onInputEntered` honours `disposition` instead of always navigating the current tab. (source) — Apple silent
Gotchas: any API used needs `host_permissions`; accepting a suggestion grants `activeTab`.

### icons
Pass: 3, 8 · Baseline: limited (manifest icon rules, Chrome) · Guide: extensions/icons
Legacy: one PNG reused for 16, 48 and 128; manifest paths to files that do not exist; SVG shipped as store icon; letter-in-rounded-square placeholder left in a published extension.
Modern: separate PNGs at exact pixel dimensions in `icons` and `action.default_icon` (16, 48, 128), or omit icons so Chrome shows its default puzzle-piece.
- [SHOULD] Each declared file exists and matches its declared size; a missing referenced file breaks the extension, so omitting is better than referencing. (source) manifest paths vs files and pixel dimensions. — Apple silent
- [SHOULD] Store icon is PNG; SVG works only in some development contexts. (source) — Apple silent
- [SHOULD] Images passed to notifications, `setIcon` and menus also exist (notification `iconUrl` failure reads "Unable to download all specified images."). (source) — Apple silent
- [CONSIDER] The 16 px toolbar icon is legible and is a brand mark, not the guide's generated placeholder (blue `#4688F1` rounded square with a letter). (screenshot) — Apple silent

### devtools
Pass: 2, 7 · Baseline: limited (Chrome-only) · Guide: extensions/devtools
Legacy: a DevTools panel that loads a 404 because the path is wrong.
Modern: a `devtools_page` HTML creates panels with `chrome.devtools.panels.create(title, iconPath, panelHtmlPath, cb)`; the panel is a normal extension page.
- [SHOULD] The `panels.create` path is relative to the extension root, not to the devtools script; the guide calls this the most common DevTools extension bug. (source) third argument. — Apple silent
- [SHOULD] The panel opens with content when its tab is clicked. (manual) — Apple silent
- [CONSIDER] `chrome.devtools.*` exists only in the devtools page and panels, which live per DevTools window; reach the service worker through `chrome.runtime.connect` ports. (source) — Apple silent

## Injected and in-page UI

### content-scripts
Pass: 2, 3, 4 · Baseline: limited (Chrome-only; `scheduler.yield` is not universal and the guide guards it) · Guide: extensions/content-scripts
Legacy: injected UI that clobbers or inherits page styles; un-namespaced classes; regex over `innerHTML`; synchronous highlighting of hundreds of nodes; assuming the page is ready.
Modern: static `content_scripts` (`matches`, `js`, `css`, `run_at`) or `chrome.scripting.executeScript`; batch DOM work with `requestAnimationFrame` and `scheduler.yield()`; `MutationObserver` for SPAs; namespaced classes (e.g. `myext-highlight`) or Shadow DOM; `TreeWalker` or `createNodeIterator` for text search.
- [SHOULD] Injected elements use a namespaced class or a shadow root so they neither break nor inherit the host page. (DOM) injected nodes without either. — Apple silent
- [SHOULD] Large DOM edits are batched with `requestAnimationFrame` and yield between batches, guarded by a feature check for `scheduler.yield`; unguarded use is the defect, not its absence. (source) `forEach` over big NodeLists writing `style.backgroundColor`. — Apple silent
- [SHOULD] Text search walks nodes with `TreeWalker` or `createNodeIterator`, not regex over `innerHTML`. (source) `innerHTML.replace`. — Apple silent
- [CONSIDER] `run_at` is `document_idle` (default and recommended); `document_start` runs before the DOM, `document_end` after the DOM but before subresources. (source) — Apple silent
- [CONSIDER] SPAs are watched with `MutationObserver`; the content script shares the DOM but not JS variables, and page CSP does not restrict its code. (source) — Apple silent
Gotchas: `return true` in a listener is needed only for async `sendResponse`; listeners persist until the context is destroyed.

### user-scripts
Pass: 4, 5, 9 · Baseline: limited (Chrome 120+; `execute` 135+; multiple worlds 133+; toggle 138+) · Guide: extensions/user-scripts
Legacy: a script manager that crashes without the "Allow User Scripts" toggle; scripts lost on update; `onMessage` used for user-script messages.
Modern: `userScripts` permission plus `host_permissions`; guard `chrome.userScripts` access; register, update and unregister; restore from `chrome.storage` on `onInstalled` with reason `update`; `configureWorld({messaging:true})` and listen on `runtime.onUserScriptMessage` or `onUserScriptConnect`.
- [SHOULD] When user scripts are unavailable, the UI shows a warning that says how to enable them and hides the main controls; Chrome before 138 needs Developer mode, 138+ the per-extension "Allow User Scripts" toggle, and property access throws otherwise. (manual) install without the toggle. — Apple silent
- [SHOULD] Registered scripts are restored from `chrome.storage` on `onInstalled` with reason `update`, not only `install`. (source) — Apple silent
- [SHOULD] Each `js` entry has exactly one of `code` or `file`; `id` does not start with `_`; `register` on an existing id throws, so `getScripts` then `update`. (source) — Apple silent
- [SHOULD] Messaging listens on `runtime.onUserScriptMessage`, after `configureWorld({messaging:true})`. (source) — Apple silent
- [CONSIDER] Default world `USER_SCRIPT` (isolated, CSP-exempt); `MAIN` only when needed; guard `execute` (Chrome 135+) with `typeof`. Absence of any of these is not a defect. (source) — Apple silent

### prompt-api
Pass: 4, 5 · Baseline: limited (`LanguageModel` Chrome 138+; model availability varies by device) · Guide: extensions/prompt-api
Legacy: `self.ai.languageModel.create()` and the `aiLanguageModelOriginTrial` permission; UI that never handles an unavailable model.
Modern: `LanguageModel.create({...})` works in every extension context with no extra permission; extensions also get `LanguageModel.params()` (defaultTopK 3, maxTopK 128, defaultTemperature 1, maxTemperature 2).
- [SHOULD] The removed origin-trial surface (`self.ai`, `aiLanguageModelOriginTrial`) is gone. Present is the defect. (source) — Apple silent
- [CONSIDER] The UI checks `globalThis.LanguageModel`, then `availability({expectedInputs, expectedOutputs})`, and shows "not available on this device" instead of a dead control. (manual) run on a device without the model. — Apple silent
- [CONSIDER] Download progress from `downloadprogress` is shown as a percent. (manual) — Apple silent
- [CONSIDER] Streamed output from `promptStreaming` appends chunks (never replaces), and `session.destroy()` is called after use. (source) — Apple silent
Gotchas: the guide's side-panel example uses `tabs` plus `host_permissions`, not `activeTab`.

### media-capture
Pass: 4 · Baseline: limited (Chrome-only) · Guide: extensions/media-capture
Legacy: a record button with no state feedback; a double click starting two captures; a boolean `isRecording` global.
Modern: `tabCapture.getMediaStreamId()` in the service worker, then `getUserMedia` with `chromeMediaSource:'tab'` in an offscreen document; `desktopCapture.chooseDesktopMedia(sources, tab, cb)` only when the user must pick a source; state machine idle, starting, recording, stopping, idle in `chrome.storage.session`; badge `REC` in red.
- [SHOULD] Recording shows state: a `REC` badge in red while recording, cleared when idle. (DOM) badge text and colour. — Apple silent
- [SHOULD] A rapid double click on the action icon cannot start two captures; transitional states lock out re-entry. (manual) double-click the icon. — Apple silent
- [SHOULD] State lives in `chrome.storage.session`, not a module-scope boolean. (source) `isRecording`. — Apple silent
- [CONSIDER] Prefer `tabCapture` (no chooser, no `tabs` permission); `desktopCapture` needs `tabs` and a `targetTab` with `url`. (source) — Apple silent
Gotchas: offscreen documents cannot call `chrome.downloads` (send a blob URL to the worker); only one offscreen document at a time.

## Permissions and code safety

### permissions
Pass: 7, 9 · Baseline: limited (Chrome-only) · Guide: extensions/permissions
Legacy: `<all_urls>` by default; `tabs` plus `<all_urls>` where `activeTab` suffices; `permissions.request()` called after an await.
Modern: `permissions` (APIs) and `host_permissions` (origins) are separate keys; scope hosts narrowly; use `optional_permissions` with `permissions.request`, `contains` and `remove`.
- [SHOULD] Hosts are scoped to named origins; `<all_urls>` needs a stated reason, and broad hosts draw extra store review. (source) manifest. — Apple silent
- [SHOULD] `tab.url` and `title` need `tabs`, else they are silently undefined. (source) — Apple silent
- [SHOULD] `activeTab` comes only from an action click, context menu, `commands` shortcut or omnibox accept, never from a side-panel or popup button. (source) — Apple silent
- [SHOULD] `permissions.request()` needs a user gesture; a gesture survives one `sendMessage` hop but is lost after any `await`, so call it as the very first statement. (source) — Apple silent
- [CONSIDER] Feature-specific permissions are optional and requested at the moment of use. (manual) install-warning text. — Apple silent
Gotchas: the least-privilege rule trades against side-panel page reading (see overrides).

### csp-sandbox
Pass: 9 · Baseline: limited (Chrome extension CSP) · Guide: extensions/csp-sandbox
Legacy: inline scripts and handlers, `eval`, `new Function`, `javascript:` URLs in extension pages; remote CDN scripts; `iframe.contentDocument.write`.
Modern: the extension CSP cannot be relaxed; run dynamic code in a manifest `sandbox.pages` iframe over `postMessage`; bundle libraries rather than loading remote scripts.
- [SHOULD] No remote code, `eval`, `new Function`, `setTimeout` with a string or `javascript:` URL in privileged extension pages; the extension CSP blocks them, so the code is dead rather than a stated security hole. (source) `eval(`, `new Function`, `<script src="https://`. — Apple silent
- [SHOULD] No inline script or handler in extension HTML (CSP-enforced). (source) `onclick=`. — Apple silent
- [SHOULD] Direct `contentDocument` access throws SecurityError; sandboxed pages have no `chrome.*`. Old blob URLs are revoked. (source) — Apple silent
- [CONSIDER] Treat only the manifest `sandbox.pages` route as reliable (see overrides). (source) — Apple silent
Gotchas: delete the script or CDN dependency where a bundled copy works.

## Background and plumbing (not UI reviews)

### tab-management
Pass: none · Baseline: limited (Chrome-only) · Guide: extensions/tab-management
Legacy: `chrome.windows.query`; reading `tab.url` without the `tabs` permission.
Modern: `chrome.tabs.query/create/update/remove/move/reload`, `chrome.tabs.group` with `chrome.tabGroups.update({title,color,collapsed})`; windows via `getAll`, `getLastFocused`, `getCurrent`, `get` with `{populate:true}`; group colours grey, blue, red, yellow, green, pink, purple, cyan, orange.
Not reviewed: tab and window API plumbing, not visible UI.

### storage
Pass: none · Baseline: limited (Chrome-only) · Guide: extensions/storage
Legacy: `localStorage` in the service worker; globals as state.
Modern: `chrome.storage.local` (10 MB), `.sync` (100 KB total, 8 KB per item, 512 items, 1,800 writes/hr, 120/min), `.session` (10 MB, cleared on browser close, MV3 only); needs `"storage"`; `storage.onChanged` works in all contexts; sync data goes to Google servers.
Not reviewed: storage plumbing; the privacy disclosure side is covered under privacy-policy.

### service-worker
Pass: none · Baseline: limited (Chrome-only) · Guide: extensions/service-worker
Legacy: global-variable state; `setInterval` or `setTimeout` timers; listeners registered conditionally or after an await.
Modern: the worker dies after about 30 s idle, so keep state in `chrome.storage`, use `chrome.alarms` (minimum 0.5 min) and register all listeners synchronously at top level.
Not reviewed: background lifecycle, not visible UI.

### message-passing
Pass: none · Baseline: limited (Chrome-only; promise-return needs Chrome 99+) · Guide: extensions/message-passing
Legacy: async `onMessage` without `return true`; sending before the content script is ready; several listeners answering one message.
Modern: one-way `sendMessage`; request and response through an async IIFE with `return true`, or return a Promise (Chrome 99+, never mixed with `sendResponse`); ports for streams; a ready handshake before `tabs.sendMessage`.
Not reviewed: messaging plumbing, not visible UI.

### api-calling
Pass: none · Baseline: limited (Chrome extension fetch rules) · Guide: extensions/api-calling
Legacy: `<all_urls>` added only to call an API; hardcoded API keys.
Modern: test CORS with `curl -H "Origin: ..."`; if absent, scope `host_permissions` to the API origin; check `response.ok`; keep user-supplied keys in `chrome.storage.local`; never hardcode keys.
Not reviewed: network plumbing; broad hosts are caught under permissions.

### auth-identity
Pass: none · Baseline: limited (promise `getAuthToken` Chrome 116+) · Guide: extensions/auth-identity
Legacy: sign-in with no cancel or denied messaging.
Modern: `identity` permission with `oauth2.client_id` and scopes; `getAuthToken({interactive:true})`; `launchWebAuthFlow` with `getRedirectURL()` for non-Google; sign out with `removeCachedAuthToken`; add a manifest `"key"` for a stable dev ID and update the OAuth client with the store ID after publishing; show distinct "canceled" and "not granted" messages.
Not reviewed: OAuth wiring; the cancel and denied messages are only checkable by hand on a running build.

### declarative-net-request
Pass: none · Baseline: limited (Chrome-only) · Guide: extensions/declarative-net-request
Legacy: MV2 `webRequest` blocking handlers.
Modern: `declarativeNetRequest` permission with `declarative_net_request.rule_resources`; `updateDynamicRules` at runtime; limits static 30,000 guaranteed plus a 300,000 shared pool, dynamic 30,000, session 5,000; listing copy says "without reading your page content", not the API name.
Not reviewed: network-rule engine, not visible UI.

## Store listing, assets and privacy

### store-listing
Pass: 5, 8 · Baseline: limited (Chrome Web Store policy) · Guide: webstore/store-listing
Legacy: vague short description ("The best productivity tool for Chrome!"), keyword stuffing, copy naming APIs or frameworks, markdown in the detailed description, a broad single purpose.
Modern: short description 132 chars or fewer, verb-first and specific; detailed description up to 16,000 chars in plain text with line breaks (summary, FEATURES, HOW TO USE, PRIVACY, PERMISSIONS, SUPPORT, version note); single purpose is one narrow sentence.
- [SHOULD] Short description is 132 chars or fewer, leads with function and skips "Chrome extension" filler. (manual) count chars. — Apple silent
- [SHOULD] Copy names user benefit, not implementation: "Blocks ads and trackers without reading your page content", never MutationObserver, service worker, `chrome.storage.sync` or declarativeNetRequest. (manual) — Apple silent
- [SHOULD] No superlatives unless verifiable; no keyword stuffing; no trademarked names in the title (e.g. "YouTube Downloader"). (manual) — Apple silent
- [SHOULD] Detailed description is plain text (the store strips markdown), within 16,000 chars. (manual) — Apple silent
- [SHOULD] Every feature the description lists actually works; no claims about features not built. (manual) — Apple silent
- [CONSIDER] Screenshots show the extension in action, not only the popup. (screenshot) — Apple silent
Gotchas: common rejections are excessive permissions, single purpose, misleading description, privacy policy, trademark, obfuscation (minify is fine), remote code, data disclosure mismatch (`chrome.storage.sync` counts as off-device); first review takes 1-3 business days, updates often under 24 hours, a deferred publish must happen within 30 days.

### chromewebstore-template
Pass: 5 · Baseline: limited (Chrome Web Store policy) · Guide: webstore/chromewebstore-template
Legacy: a listing with empty or placeholder fields.
Modern: `CHROMEWEBSTORE.md` covers name (75 chars or fewer, matching the manifest), short description (132 or fewer), detailed description (16,000 or fewer), category, single purpose, language, assets, permission justifications, data collection, certifications, privacy URL, distribution, developer info, version history, review notes.
- [SHOULD] Category is one of: Accessibility, Blogging, Developer Tools, Fun, News & Weather, Photos, Productivity, Search Tools, Shopping, Social & Communication, Sports. (manual) — Apple silent
- [SHOULD] Assets: icon 128x128 PNG required; screenshot 1280x800 or 640x400 (1 required, up to 5); small promo 440x280 recommended; marquee 1400x560. (screenshot) pixel sizes. — Apple silent
- [SHOULD] Each permission has a specific justification; "required for functionality" is rejected. (manual) — Apple silent
- [SHOULD] The data table covers PII, health, financial, authentication, communications, location, web history, user activity and website content, and the three certifications hold: not sold, not used for unrelated purposes, not used for creditworthiness. (manual) — Apple silent

### review-checklist
Pass: 5, 7, 9 · Baseline: limited (Chrome Web Store policy) · Guide: webstore/review-checklist
Legacy: submissions with stale screenshots, leftover permissions, dev files in the zip.
Modern: manifest v3, bumped version, name matching the listing, manifest description 132 or fewer, ZIP under 2 GB without `.git`, `node_modules`, `.env`, maps, tests, configs, `CHROMEWEBSTORE.md`, `README.md`.
- [SHOULD] At least 1 current, accurate screenshot; outdated screenshots can trigger rejection, and no phone mockups unless it runs there. (screenshot) compare to the live UI. — Apple silent
- [SHOULD] Opening the popup, side panel and options page on a restricted page (`chrome://`) and when offline or empty shows a message, not a crash or blank popup. (manual) — Apple silent
- [SHOULD] Minimum permissions, each justified; `activeTab` over `tabs` plus `<all_urls>` where it suffices. (source) — Apple silent
- [SHOULD] No permission left over from a removed feature, and manifest paths are relative, not absolute. (source) — Apple silent
- [SHOULD] Valid contact email, 128x128 icon, live privacy policy matching the disclosure form, no remote code, no obfuscation, clean uninstall, lightweight content scripts. (manual) — Apple silent
- [CONSIDER] On any change update version history, last-updated date, feature list, justifications and privacy disclosures. (manual) — Apple silent

### privacy-policy
Pass: 5, 9 · Baseline: limited (Chrome Web Store policy) · Guide: webstore/privacy-policy
Legacy: a dead or placeholder policy URL; "We may collect some data"; a policy that contradicts the disclosure form.
Modern: a policy URL is required when the extension handles personal data, uses `identity`, `cookies`, `webRequest`, `browsingData`, `history`, `bookmarks`, `topSites` or `<all_urls>`, collects analytics or sends data off-device; recommended always.
- [SHOULD] For those permission-triggered cases a live, public policy URL (no login wall) exists; a dead link is an automatic rejection and a trust failure. (manual) open the URL. — Apple silent
- [SHOULD] The policy covers what is collected, how stored, why, third parties, sharing, retention, user controls, policy changes and a contact email. (manual) — Apple silent
- [SHOULD] It is specific ("selected theme and saved highlight colors") and matches the disclosure table; `chrome.storage.sync` data goes to Google and `fetch()` payloads must be disclosed. (manual) — Apple silent

## Extension rules from the skill

One line per distinct rule in the chrome-extensions skill that a UI reviewer can check on a running build or in source.

- [SHOULD] Manifest is `manifest_version: 3`: `background.service_worker`, `chrome.action` (not `browserAction`), `chrome.scripting.executeScript`, separate `host_permissions`; no MV2 API anywhere. (source) — Apple silent
- [SHOULD] Rule 1: every file named in `icons`, `default_icon`, notification `iconUrl` and `setIcon` exists at its declared size, or the keys are omitted. (source) — Apple silent
- [SHOULD] Rule 2: a declared side panel has an explicit open trigger, and `setPanelBehavior` uses `openPanelOnActionClick` without a `default_popup`. (source) — Apple silent
- [SHOULD] Rule 3: no `eval`, `new Function` or inline script in extension pages; dynamic code runs in a sandbox page. (source) — Apple silent
- [SHOULD] Rule 4 and 12: reading `tab.url` or `tab.title` requires `tabs`; reading or scripting a tab from a side panel uses `tabs` plus `host_permissions`, not `activeTab`. (source) — Apple silent
- [SHOULD] Rule 6: content scripts batch DOM updates with `requestAnimationFrame` (batch of 20 in the guide's sample) and yield. (source) — Apple silent
- [SHOULD] Rule 7: no extension state in service-worker globals; `chrome.alarms` replaces timers. (source) — Apple silent
- [SHOULD] Rule 8: for Google sign-in, the OAuth client uses the store extension ID after publishing. (manual) — Apple silent
- [SHOULD] Rule 9: a context-menu action confirms itself with a notification, badge flash or toast. (manual) — Apple silent
- [SHOULD] Rule 11: `"action": {}` (at least) is in the manifest when `chrome.action.*` is used. (source) — Apple silent
- [SHOULD] Rule 13: DevTools panel paths are relative to the extension root. (source) — Apple silent
- [SHOULD] Rule 14: offscreen documents use only `chrome.runtime.sendMessage`, `onMessage`, `getURL` and Web APIs. (source) — Apple silent
- [SHOULD] Rule 16: tab capture is guarded against double start by a locked state machine. (manual) — Apple silent
- [SHOULD] Rule 17: `desktopCapture.chooseDesktopMedia` passes `targetTab` with the `tabs` permission. (source) — Apple silent
- [SHOULD] Rule 18: user-script availability is checked before use, configs restored on `onInstalled` `update`, messaging opted in, one of `code` or `file`, ids not starting `_`. (source) — Apple silent
- [SHOULD] Rule 19: `chrome.windows` calls use `getAll`, `getLastFocused` or `getCurrent`, never `.query()`. (source) — Apple silent
- [SHOULD] Rule 20: `permissions.request()` in a worker `onMessage` listener has no `await` before it. (source) — Apple silent
- [SHOULD] Async responses in `onMessage` return `true` (or a Promise, not both); async work has error handling. (source) — Apple silent
- [CONSIDER] Rule 5, "async/await, never `.then()`", is style only; the skill's own permissions example uses `.then(sendResponse)`. Never report it above Minor. (source) — Apple silent
- [SHOULD] Store copy states function and benefit, never implementation detail, and the zip excludes `.git/`, `node_modules/`, `.env` and `CHROMEWEBSTORE.md`. (manual) — Apple silent
- [SHOULD] Pre-publish: every permission and host permission has a specific justification, the privacy policy URL is live and matches the disclosure form, and at least 1 screenshot is 1280×800 or 640×400. (manual) — Apple silent
- [CONSIDER] Any `"tab"` context in `contextMenus` needs Chrome M150+. (source) — Apple silent

## Where loupe overrides these guides

- side-panel: one sentence says `executeScript` from the side panel "requires scripting and activeTab"; the later section, permissions and the skill say `activeTab` is not granted there. loupe asserts `tabs` plus `host_permissions`.
- context-menus and icons (skill rules 9 and 15): the skill cites a "complete toast implementation" and an `OffscreenCanvas` icon helper that those guides do not contain. loupe checks the behaviour (feedback shown, image exists), not the cited helper.
- service-worker: says context menus "must be re-created (they persist, but re-creating is idempotent)". Contradictory, and `create` with an existing id errors. loupe asserts create once in `onInstalled`.
- csp-sandbox: claims blob and `srcdoc` iframes bypass the extension CSP. Doubtful, as they usually inherit the creator's CSP. loupe treats only the manifest `sandbox.pages` route as reliable.
- csp-sandbox: examples use `postMessage(..., '*')` and `eval` or `innerHTML` on message data with no `event.origin` check. loupe asserts the receiver checks `event.origin`, and never copies the sample.
- omnibox: examples put unescaped user text and fetched titles into the XML-like `description`. loupe asserts XML-escaping.
- icons: "Chrome supports SVG icons in some contexts" is vague; manifest icons do not accept SVG. loupe asserts PNG.
- skill rule 5 versus the permissions fix and the message-passing Promise-return pattern: `.then()` is style, not a defect.
- api-calling: says extension fetches follow normal CORS rules, then relies on `host_permissions` lifting them; its sample `curl` has a stray backtick. loupe asserts scoped `host_permissions` for the API origin.
- storage: `.session` at 10 MB holds only for modern Chrome (older was 1 MB); the 0.5 min alarm floor assumes Chrome 120+. loupe sets no version blocker on either.
- review-checklist versus side-panel and prompt-api: the checklist prefers `activeTab` over `tabs` plus `<all_urls>`, but those guides need the latter for panel page reading. loupe flags the tradeoff as a justification to state, not a defect.
- popup-ui versus accessibility: none of these guides contains accessibility rules, and the popup template is not a model for focus, contrast or labels; the section below applies instead.

## What loupe adds for extension surfaces

These guides give no accessibility rules for the popup, side panel, options page or injected UI, so loupe applies its own web rules there. No new numbers.

- [MUST] WCAG 2.5.8: Hit targets in the popup, side panel and injected UI follow `references/web-mapping.md` Targets (24 px minimum, 44 px goal; the toolbar-sized popup is not exempt). (DOM) — adds to Web: see references/web-mapping.md Targets
- [MUST] WCAG 2.1.1 and 2.4.7: Every control is reachable and operable by keyboard with a visible focus ring, and focus is placed sensibly when the popup or side panel opens; `outline: none` without a replacement fails. (manual) tab through each surface. — adds to Web: see references/web-mapping.md Forms and interaction
- [MUST] WCAG 1.4.3 and 1.4.11: Text and icon contrast, in light and dark, follow `references/web-mapping.md` Color, contrast, preferences; check the popup against both a light and a dark browser theme and the `REC` or count badge text on its background. (screenshot) — adds to Web: see references/web-mapping.md Color, contrast, preferences
- [SHOULD] Icon-only buttons, the toolbar action and menu items have accessible names and the toast or status text is announced to assistive technology. (DOM) — adds to Web: see references/web-mapping.md Forms and interaction
- [SHOULD] Injected UI honours `prefers-reduced-motion` and does not trap focus on the host page. (manual) — adds to Web: see references/web-mapping.md Color, contrast, preferences
