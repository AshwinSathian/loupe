<!-- contents -->
Contents: Stance · The attack ladder · Root-cause clustering · The rework bar · Proposal classes · Softness audit · Red flags
<!-- /contents -->


Covers: the red-team pass: the adversarial stance, the attack ladder from premise down to pixels, the rework bar, the three proposal classes (fix, enhancement, rework), and the softness audit of the review itself.
Loaded by: the redteam step; every step reads "Stance"
Snapshot: 2026-10-26
Tags: [MUST]/[SHOULD]/[CONSIDER] = the source's own strength; [Taste] = our rule. In reports, a check labelled 'adds to Apple' shows the Apple file's tag; 'Apple silent' shows 'Research'; [Taste] shows 'Taste' and carries no label. `(unverified)` means recalled from memory or a secondary source: weight it lower and never make it a Blocker on its own.

The red team does not replace the earlier steps or change how Impact is assigned. It attacks the product and the draft review from outside, and it is the only pass allowed to propose reworks. The sources that govern the target stay the base ("Sources by target" in SKILL.md): a rework that breaks platform conventions, accessibility or legibility is rejected, however bold.

## Stance
**Intent**: every pass reviews as an adversary, not a helper. The default reviewer instinct is to list fixable defects on the screen it was shown and stop. The red team asks whether the screen should exist, whether the flow is the right shape, and whether the product would lose to its best peer, then argues it with evidence.

**Checks**
- [Taste] Assume the design is wrong until the evidence says otherwise. Before accepting a screen with no findings, go up a layer on the attack ladder and record which layers were attacked.
- [Taste] Attack the decision, not just the execution. "The button label is vague" is a fix; "this step should not exist" is the question the red team adds.
- [Taste] Every attack needs evidence: a measured value, a file and line, a screenshot region, a step count, a peer comparison with a source, or a profile goal it breaks. An attack with no evidence is dropped, not softened into a "consider".
- [Taste] Aggressive means direct, not inflated. Impact still follows the Rules in SKILL.md: a rework argument never raises a finding to Blocker. Say "this is the wrong model" plainly when the evidence supports it; do not say it when it does not.
- [Taste] Restraint is part of the stance. If nothing clears the rework bar, say "No rework warranted" and why. That is the expected result for a well-built product, not a failure. Inventing an overhaul to look bold is noise, the same as a generic finding.

## The attack ladder
**Intent**: attack top-down. Each layer can invalidate everything below it, so a premise problem outranks a hundred pixel fixes. Stop descending a branch once a higher layer has failed: polishing a step that should be deleted is wasted work. Write each attack as: the claim, the evidence, what it would cost to change, what it would unlock.

1. **Premise and job.** What job does the person hire this product for (Christensen's jobs-to-be-done framing, *Competing Against Luck*, 2016)? Does the primary screen answer that job, or does it answer the team's org chart, a marketing template, or a feature list?
- [Taste] The first screen a returning user sees answers their most frequent question or starts their most frequent action. If it shows a marketing hero, a feature grid, a greeting or a dashboard of everything, that is a premise attack.
- [SHOULD] Apple's Purpose principle: the product's purpose fits in one sentence, and every screen visibly serves it. Cite the Purpose section of references/apple/principles-platforms.md. — adds to Apple
- [Taste] Name the core object (a route, a task, a forecast, an invoice). If the UI is organised around something else (pages, tabs named after features, a generic "Home"), argue for reorganising around the object.

2. **Model and information architecture.** Is the mental model right? Count top-level destinations, nesting depth, and places where the same object appears under two names.
- [Taste] Two or more navigation destinations that show the same object filtered differently (Home, Recent, Feed) should usually be one destination with a filter or sort.
- [Taste] A destination users visit rarely does not earn a tab or a sidebar slot; frequency decides placement.
- [Taste] If a peer in the landscape has a measurably simpler model for the same job (fewer destinations, fewer object types), name it and say what this product would gain by adopting the mechanism. Never the look.

3. **Flows.** Walk the core task, first run, and any money, sign-up or destructive flow. Count steps, decisions, waits, text entries and context switches. Compare against the best peer found in the landscape step.
- [Taste] Time to first value: count the steps from first launch to the first moment the product does its job for this person. Every step that asks before it gives (account, permissions, preferences, tour) is a candidate for deferral.
- [CONSIDER] Apple's onboarding guidance: ask for a permission during onboarding only if the app cannot work without it, otherwise at first use of the feature. Cite the onboarding section of references/apple/patterns.md. — adds to Apple
- [Taste] Apply the cognitive walkthrough's four questions at each step of the core task (Wharton, Rieman, Lewis and Polson, 1994): will the user try to achieve the right effect, notice the correct action is available, associate it with the effect, and see progress after acting? A "no" is a finding at that step.
- [Taste] A flow with more steps than the best peer's for the same job, with no reason the product needs them, is a flow rework candidate. Show both step lists side by side.

4. **Screens.** The earlier steps already cover this layer. The red team adds two tests.
- [Taste] Delete test: for each element, ask what breaks if it is removed. If nothing, it is noise; list it for deletion. Deletion is a valid enhancement. On web, also ask what a native platform feature now replaces: a script, a dependency, a polyfill or a wrapper component that `references/augment/modern-web-*.md` names a guide for (a dialog library, a tooltip or scroll-reveal script, a textarea autosizer) is deleted first, keeping any fallback the guide requires for the profile's `browser_support`.
- [Taste] Squint test at primary screens: the one thing the eye lands on first should be the core object or the core action.

5. **System.** Tokens, theming, component coverage, states.
- [Taste] Theming: can the product produce light, dark and increased-contrast appearances from a small set of inputs, or is each theme hand-maintained? Hand-maintained themes drift; a parametric system (few inputs deriving many roles, as in Linear's 2024 move to three theme variables, references/augment/distinctiveness.md) is the enhancement to propose when themes already drift.
- [Taste] Every component in the inventory has its full state set (default, hover, focus, pressed, disabled, error, loading). Missing states recur on every screen that uses the component; report them once at system level.
- [Taste] Literal values scattered through components instead of tokens mean any rework will be slow. Say so in the rework's cost.

6. **Brand and identity.** The distinctiveness pass gives the verdict. The red team asks the harder question: if this product's nearest peer copied its whole UI tomorrow, what would this product still own?
- [Taste] Nothing owned plus a `default-assembled` verdict means swapping individual tells will only produce the next default (references/augment/distinctiveness.md, "Don't fix slop by substitution"). Propose an identity rework from the chosen or proposed direction instead of a list of swaps.

7. **Edges and trust.** Failure, recovery, multi-device, long-term use.
- [Taste] Pre-mortem: imagine it is a year after launch and the product failed with its users. Write the three most likely reasons rooted in the UI (Klein, "Performing a Project Premortem", HBR, 2007). Each reason that the evidence supports becomes a finding or a rework argument.
- [Taste] Extreme users: walk the core task as someone on a slow network, someone using VoiceOver or Voice Control, someone with the largest text size, someone using the product daily for a year, and someone opening it once a quarter. The person the design forgot is a finding.
- [Taste] Constraint walks: walk the core task once per constraint below, from the measured output, not from imagination, and record the step where it breaks (or "completes"). Keyboard only: the interact runner's `order`, reading each stop's name aloud as a screen reader would; a trap, a nameless stop or a stop out of task order is where it breaks. Largest text: the `text200` and `spacing` stress rows (AX5 screenshots on native) along the task's screens. One hand on a phone: the 390 px targets and the screenshot's thumb zone (the bottom third) for the task's primary action. Translated: the `pseudo` and `rtl` rows on the task's screens. A walk with no measured output to read is listed in Unverified, not imagined. Single-viewpoint judging misses what other users meet ("Beyond a Single Judge: Simulating Social Persona Panels", arXiv 2607.28439, 2026, reports that one LLM judge reflects one implicit viewpoint; via search summary, paper not read) (unverified), which is why these are walked separately.
- [Taste] Data loss: where can a person lose work (no autosave, destructive action without undo, form cleared on error, session timeout)? Rate each under the Rules in SKILL.md: a confirmed loss of work in a release-stage build or a Trust-gate item can be a Blocker; otherwise judged, at most Major.

8. **The review itself.** See "Softness audit" below.

## Root-cause clustering
**Intent**: a long list of related fixes usually hides one wrong decision. Grouping findings by cause is how the red team finds reworks with evidence rather than taste.

**Checks**
- [Taste] Group all findings by cause, asking "why" until two or more findings share an answer (a missing token layer, a marketing template reused as the app shell, no state model for async data, forms built without a field component).
- [Taste] A cluster of three or more findings with one cause, where fixing each row leaves the cause in place, is a rework candidate. Name the finding numbers in the rework.
- [Taste] A cause that would produce the same finding again after every row is fixed needs a guardrail as well as a fix: the automated check, lint rule, token or component that catches the next instance. A mistake a machine can catch is left to the machine (No AI Slop manifesto, AIE Code Summit, November 2026, resolution 21). Guardrails go in the Offer, not the Findings table.

## The rework bar
**Intent**: keeps the red team aggressive without inventing overhauls. A rework is proposed only when at least one condition holds, and the report states which one.

A rework clears the bar when at least one of these holds:
1. **Cluster**: three or more findings share one stated root cause that per-row fixes cannot remove, and every cited finding has that same cause. Findings that only sit on the same screen, or share a cause loosely, do not count.
2. **Premise**: the primary screen or core flow does not serve the product's purpose or core job (attack ladder layers 1 and 2). A missing feature does not meet this condition; propose it as an enhancement.
3. **Peer gap**: the core task takes at least two more inputs, or 25% more, whichever is larger, than a named peer from the landscape, shown as side-by-side step lists, with the peer's count sourced (an `(unverified)` count cannot satisfy this), and nothing in the profile explains the extra cost.
4. **Identity**: the distinctiveness verdict is `default-assembled` and fixing the listed tells one by one would only swap them for other defaults.
5. **System**: three or more findings, cited by number, whose fixes each touch literal values or untokenised components in three or more files, so the fixes cannot be applied consistently without the token, theming or component layer.

**Checks**
- [Taste] A rework that clears none of the five is downgraded to an enhancement or dropped.
- [Taste] A rework that adds a feature and costs one screen or less is an Enhancement, not a Rework, whatever condition it cites.
- [Taste] Every rework states: what changes, the bar condition it clears, the evidence (finding numbers, step counts, peer source), what it would cost (screens and components touched, migration risk), what it unlocks, and the smallest experiment that would test it before committing (a prototype of one flow, a five-user test, an A/B on the first screen).
- [Taste] Reworks stay buildable on HIG-conformant components and keep task flows conventional. A rework that replaces standard navigation with a novel scheme must argue why the learnability cost is worth it (references/augment/distinctiveness.md, Arc's sidebar check).
- [Taste] Cap: at most three reworks per report, ranked by what they unlock. More than three means the red team has not prioritised.

## Proposal classes
**Intent**: three different kinds of output, kept apart so a reader can see what is a defect, what is an opportunity, and what is a structural bet.

| Class | What it is | Where it goes | Needs |
|---|---|---|---|
| Fix | A defect against a rule or measurement | Findings table | Element, screen, Impact, Apple tag, Fix |
| Enhancement | An improvement with no defect behind it: a better flow, a platform capability the product should use, a theming or identity move, a deletion | Enhancements section | Area, the trace to this product (subject, audience, core job, a landscape gap), the mechanism, what it unlocks |
| Rework | A structural change that clears the rework bar | Reworks section | The fields in "The rework bar" |

**Checks**
- [Taste] An enhancement is never a fix in disguise. If a rule is broken, it is a finding.
- [Taste] Every enhancement names something only this product has (its subject, its core object, its users, a gap in its landscape). "Add dark mode", "add micro-interactions", "add a command palette" with no trace is generic; rewrite it until it names the product or drop it.
- [Taste] Enhancements cover the areas where the evidence points, chosen from: experience and flows, information architecture, visual design and theming, brand and identity, motion and feedback, content and voice, platform capabilities. Do not fill every area for completeness.

## Softness audit
**Intent**: before the report goes out, the red team attacks the draft. Reviews go soft in predictable ways.

**Checks**
- [Taste] Hedged findings: "consider", "you may want to", "could be improved" with no claim. Rewrite each as a claim with evidence, or drop it.
- [Taste] Findings that would fit any app: run "would this fit any product?" on every row and every enhancement.
- [Taste] Unexamined ground: list the flows, states, screens and attack-ladder layers the review never touched. Attack the most important one now, or put it in Unverified with what would verify it. A single reviewer finds about a third of the problems (35% on average across six projects; Nielsen, 1994), so "no findings" in an area means "not found", never "clean". Where cost allows, run a second independent pass that cannot see the first, and keep the union: any two evaluators agreed on 5% to 65% of problems across 11 studies (Hertzum and Jacobsen, 2003, abstract only, unverified), and in CUE-2 75% of 310 problems were found by only one of 9 teams.
- [Taste] Rate each judged finding on frequency (how many people meet it, how often), impact (how hard to overcome) and persistence (once or every time) (Nielsen, severity ratings, 1994-11-01). A problem on the core task or first run outranks the same Impact elsewhere; one rater's severity is unreliable, so a judged Major from one pass never outranks a measured finding.
- [Taste] Rating drift: a report of only Minor and Polish rows on a product with a `default-assembled` verdict, or on a core flow the red team could not walk cleanly, is suspect. Recheck the top rows against the Impact rules; raise only what the rules support.
- [Taste] Missing structural answer: if the rework bar is met and the report proposes no rework, add one. If the report proposes a rework that does not clear the bar, cut it.
- [Taste] Self-consistency: every rewrite, voice sample and enhancement obeys the profile's `voice` (we_policy, contractions, casing, spelling) and every rule the report itself flags. A rewrite that commits the error its own finding names is fixed before the report goes out.
- [Taste] Additive drift: count the fixes, enhancements and reworks that add something (an element, a step, a setting, a feature, an animation) and those that remove or merge something. People asked to improve a design overlook subtractive changes unless prompted to consider them (Adams, Converse, Hales and Klotz, "People systematically overlook subtractive changes", Nature 592, 2021). Models lean further: across four preregistered experiments GPT-4 chose additive solutions more often than people did, and more often still when the instruction said "improve" rather than "edit" (Uhler et al., Communications Psychology, 2026). A design review is an "improve" instruction. If nothing removes, run the delete test (attack ladder layer 4) again on the primary screens and report each removal the evidence supports. Never invent one to balance the count. Put the two counts in the report's Run notes ("adds 7, removes 2") so the check is visible.
- [Taste] Praise padding: no "great job", no strengths list unless the user asked for one. One line naming what to keep is allowed when a rework would otherwise destroy it.

## Red flags
These thoughts mean the red team is going soft, or going overboard:

| Thought | Reality |
|---|---|
| "The screen is fine, just a few nits" | Go up a layer. Was the premise or the flow attacked? |
| "A rework is too much to suggest" | If it clears the bar, propose it with its cost and smallest experiment. The team decides. |
| "Bold reworks show ambition" | A rework without a bar condition is noise. Downgrade or drop it. |
| "I'll suggest a command palette / dark mode / AI feature" | Only if it traces to this product's job and landscape. Otherwise it is a trend default. |
| "The peer does it, so this product should too" | Peers show the mechanism and the convention. Copying the look adds the product to the clone group. |
| "Every proposal adds something" | Run the delete test again. Removing an element, a step or a setting is a valid fix and a valid enhancement. |
| "I should balance criticism with praise" | No praise padding. Name what to keep only when a rework would lose it. |
