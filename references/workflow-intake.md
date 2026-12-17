# Intake: the evidence the engine does not gather

<!-- contents -->
Contents: Scope · Profile · 26 gate · Landscape · Driving states · Native and React Native · Screenshots and design systems · Judging runner output by hand
<!-- /contents -->

`loupe review start` loads each URL once at 1440 px, measures it at 390, 820 and 1440 px in light and dark with and without reduced motion, walks the keyboard, runs the text stress modes, writes a page outline and takes three screenshots. Everything below is what a reviewer adds by hand. Cite what you gather in a finding's `evidence` (a file path, a measurement or a quoted string).

## Scope

- **Unit**: one screen or component, one flow (name its start and end), the whole app, or a design system on its own. The engine sets screen, flow or app from the number of URLs and images; give every URL of a flow, in order, to one `review start`.
- **Input**: a running web app (URL), native source, React Native or Expo source, screenshots or mockups, design-system files. Several combine: `review start <url>... --source <repo> --image <png>...`. A running app plus its source is the deepest review; screenshots alone the shallowest, and the Summary says so.
- **Large apps.** Review the core flows (the main task, first run or sign-up, and purchase or settings where they exist) and the most-used screens. State the chosen scope as an assumption instead of asking; list what was left out in Unverified as "not reviewed".
- **App not reachable.** Ask the user to start it, quoting the start command the repo shows (`package.json` scripts, README). If it still fails, review source and screenshots and say the measured checks were not run.

## Profile

When `.loupe.md` is missing, draft it from the repo before asking anything:

1. Design sources first: `docs/design/*`, DESIGN.md, voice and tone docs, token files (CSS variables, JSON tokens, Tailwind config, asset-catalog colours), any earlier design audit.
2. Then manifests: `project.pbxproj`, `Package.swift`, `Info.plist`, `app.json` or `app.config.*`, `eas.json`, `package.json` (react, next, expo, @angular/core, vue, browserslist), README.
3. Fill each key of `references/profile-template.md` the sources answer, noting the source. For web, take `browser_support` from a `Browser Support:` line in AGENTS.md or CLAUDE.md, else `browserslist`; empty means Baseline widely available.
4. Defaults when nothing says otherwise: `release_stage: development`, `humor: none`, casing as the product's strings show it (else sentence case on web, Apple's rules on native), `register` inferred from the core task (a frequent check-and-act task is utilitarian; leisure, creative, social or marketing is expressive).
5. The question cap and kinds are in SKILL.md, "Profile". Everything not asked goes in the Summary as an assumption.

**Earlier design audit.** If the repo has one, cite its finding ids where a new finding overlaps, flag regressions of items it marks fixed, and do not re-file what it already lists.

## 26 gate

Native Apple targets only. `--source` runs `scripts/swift_scan.py`, which prints the gate decision and its basis; check it against these sources:

- **Build SDK** (decides the gate): `.xcode-version`, `LastUpgradeCheck` or `XCODE_VERSION_ACTUAL` in `project.pbxproj`, `SDKROOT`, the CI image (`xcode-version` or `macos-*` runner in `.github/workflows/*`, Xcode Cloud, Fastlane, `image` in `eas.json`), or Xcode-26-only APIs in source (`glassEffect`, `GlassEffectContainer`, glass button styles). With a built app, `swift_scan.py --app <path to .app>` reads the SDK it was built with.
- **Opt-out**: `UIDesignRequiresCompatibility` YES in `Info.plist` (or `INFOPLIST_KEY_UIDesignRequiresCompatibility`) keeps the old design only for apps built with the 26 SDK. Apps linked against the 27 SDK ignore the key (Apple engineer, Developer Forums thread 832543), so the gate passes; a leftover opt-out there is a Minor finding.
- **Deployment target**, only when the SDK is unknown: `IPHONEOS_DEPLOYMENT_TARGET`, `MACOSX_DEPLOYMENT_TARGET`, `platforms:` in `Package.swift`; Expo's `expo-build-properties` entry; bare React Native's `ios/Podfile`. Gate on it and add an Unverified line saying the SDK was not confirmed. If neither is known, skip the `(26+)` checks and name them in Unverified.

Record the SDK and its source in the profile (`build_sdk`).

## Landscape

Follow "Procedure" in `references/augment/landscape.md`. Reuse the profile's `landscape` block when it is under 180 days old and `category` and `peers` are unchanged. Scale to the unit: a whole app or flow gets 3 to 6 products, a single screen 2 or 3, a component or design system the seed playbooks only. Send in the `redteam` step only pages you opened in this review, each with its URL and date; anything from memory is marked `(unverified)`. Offer to save the block to the profile with the report.

## Driving states

The engine sees each page at rest, as loaded. Drive what the unit depends on with a browser tool, then judge it by eye or run the runners in that state through `scripts/run.js` and cite the result:

- **Hover, menus, dialogs, selected rows.** Open them, then run `interact-runner.js` again: the walk starts inside an open modal. WCAG 1.4.3 and 1.4.11 apply in hover, focus, pressed and selected states too, and placeholder text is text.
- **Form errors.** Submit empty and invalid input; check where the message appears, whether input survives, and where focus lands.
- **Focus after actions.** Delete, close, undo: focus should land on a sensible neighbour, never on `body`.
- **Empty.** Prefer a fresh account or profile the user provides; clear app data only with the user's explicit OK.
- **Error and offline.** `page.route('**/api/**', r => r.abort())` (match the app's API) or `page.context().setOffline(true)`; undo it afterwards.
- **Signed in.** Use a session the user gives you. The CLI takes `loupe <url> --storage-state <file>` for measurement only.
- **Increased contrast and forced colours.** `page.emulateMedia({ contrast: 'more' })`, `forcedColors: 'active'`.
- **Other engines.** `loupe <url> --browser webkit` (or `firefox`) runs the measurements there.
- **Type.** For the Type verdict, run `scripts/type-eval.js` in the page (its header shows the call), once per page load; follow the procedure in `references/augment/typography.md`.

Anything not seen goes in Unverified with what would verify it.

## Native and React Native

1. `review start --source <repo>` scans the code (`swift_scan.py` for Swift, `web_scan.py` otherwise) and turns each hit into a lead to confirm in the file.
2. Read the source the scan does not cover: navigation containers, presentation calls, custom controls, fonts, tint, asset catalogs (convert `display-p3` to sRGB before `scripts/contrast.py`, or mark the pair Unverified); for React Native, `accessibilityLabel`, `accessibilityRole`, `allowFontScaling`.
3. Capture the booted simulator (`xcrun simctl list devices booted`). First read the current values (`xcrun simctl ui booted appearance`, `xcrun simctl ui booted content_size`), then screenshot with `xcrun simctl io booted screenshot <path>` in light, dark (`ui booted appearance dark`) and AX5 (`ui booted content_size accessibility-extra-extra-extra-large`). Restore the values you read.
4. Stress by relaunching with launch arguments (this edits nothing): `xcrun simctl launch --terminate-running-process booted <bundle id>` plus `-NSDoubleLocalizedStrings YES`, or `-AppleTextDirection YES -NSForceRightToLeftWritingDirection YES`, or `-UIPreferredContentSizeCategoryName UICTContentSizeCategoryAccessibilityXXXL`. Screenshot each, then relaunch with no arguments.
5. Start the review with the screenshots: `review start --source <repo> --image <png>... --target apple`.

Nothing booted: ask the user to launch the app, or review source only and list what went unseen. iPhone Duo: run the Duo checks in `references/apple/principles-platforms.md` when the app uses custom bars, fixed widths or odd-column grids, or the profile lists `iphone-duo`. Expo web builds can also take the web path. A project with a UI test target can be offered `XCUIApplication().performAccessibilityAudit()` when fixing (it edits the project); its results are leads.

## Screenshots and design systems

- **Screenshots or mockups.** Review only what is visible. Measure text contrast with `python3 -I <skill dir>/scripts/png_contrast.py <png> <x1> <y1> <x2> <y2>` on a tight box around one run of text (image pixels; screenshots may be at device scale). Estimate sizes only against a known reference in the image and say so. Name each transient state that could not be seen (toasts, loading, hover, focus, animation, errors) in Unverified.
- **Design system only.** For DTCG tokens, `python3 -I <skill dir>/scripts/tokens.py --mode light=<files> --mode dark=<files> --pair <fg>:<bg> ...` with the pairs the components use; for plain hex or `rgb()`, `scripts/contrast.py <fg> <bg> ...`. Check each colour scale against "Building and auditing a palette" in `references/augment/color.md`, and each component's states (default, hover, focus, pressed, disabled, error, loading). Run the `visual`, `content`, `accessibility`, `distinctiveness` and `redteam` steps; send `--skip "design system only"` for the others. Brand tests that need rendered screens go to Unverified.

## Judging runner output by hand

The engine applies these when it runs. Use them only when you ran the runners yourself (ways 3 and 4 in SKILL.md):

- Drop `disabled: true` rows from contrast and target findings; faint disabled text is at most a Minor note.
- `status: unmeasurable` is never a pass and never a Blocker: sample pixels with `png_contrast.py` or judge by eye (Major at most).
- Targets: `under24` with `spacingOk` false fails WCAG 2.5.8 (Blocker); with `spacingOk` true it passes, and the 44 px goal is Minor at most on the web.
- `unnamedFocusable` is a 4.1.2 failure unless a visible label was missed. `trap` with `inDialog: false` is 2.1.2 once Shift+Tab and Escape also fail. `obscured: "entirely"` is 2.4.11; "partly" is Minor at most. `noVisibleFocus` is a style diff: a Blocker (2.4.7) only after a screenshot confirms no indicator.
- Stress rows are leads: confirm in a screenshot. Lost content under `spacing` is 1.4.12, page scroll under `reflow` outside 2D content is 1.4.10. `pseudo` and `rtl` problems and `text-did-not-grow` are Major at most.
- `modern` rows and `web_scan.py` hits are leads naming a Modern Web Guidance id. A legacy pattern that works is Minor at most; an absent feature that is not Baseline widely available is never a defect.
- `reducedMotionRule` false with `unreadableSheets` above 0, iframes, and closed shadow roots go to Unverified.
