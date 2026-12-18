# Answer key: Northgate Clay Studio, kiln queue

The page is a pottery studio member's kiln queue. Members list the pieces they want fired, add pieces, edit or remove them, pick a firing slot, read glaze notes, send the queue to the studio, and copy a share link. A "Firing rules" dialog sits in the header.

## Defects (none visible at rest)

| id | Defect | Action that reveals it | Where | Rule broken | Severity |
|---|---|---|---|---|---|
| S1 | Submitting the empty add form shows one vague line, "Something's missing.", which names no field, is not tied to any input (no `aria-invalid`, no `aria-describedby`), is not announced, and leaves focus on the button. | Click "Add piece" with all three fields empty. | `#form-msg`, submit handler on `#add-form` | WCAG 3.3.1 Error Identification, 3.3.3 Error Suggestion, 4.1.3 Status Messages | Major |
| S2 | "Remove" deletes a piece at once, with no confirmation and no undo. | Click "Remove" on any piece. | `[data-remove]` buttons, click handler on `#pieces` | UX: error prevention and recovery for destructive actions (Nielsen #3 and #5) | Major |
| S3 | After a removal the list is rebuilt with `innerHTML`, so the focused button is destroyed and focus falls to `<body>`. A keyboard user is sent back to the top of the page. | Tab to a "Remove" button and press Enter, then check `document.activeElement` or press Tab. | `render()` called from the `#pieces` click handler | WCAG 2.4.3 Focus Order (and 2.4.7 in effect: no visible focus anywhere) | Major |
| S4 | The Edit dialog opens without moving focus into it. Focus stays on the Edit button behind the scrim, and Tab moves through the page underneath before it reaches the dialog. | Tab to "Edit" on a piece and press Enter. | `openEdit()`, `#edit-scrim` | WCAG 2.4.3 Focus Order; ARIA APG modal dialog pattern (`aria-modal="true"` is declared but not honoured) | Major |
| S5 | Escape does not close the Edit dialog. There is no keydown handler, so only Cancel or Save close it. | Open the Edit dialog and press Escape. | `openEdit()` / `#edit-scrim`: no key handling | ARIA APG dialog pattern; UX: user control and freedom | Minor |
| S6 | "Send to kiln queue" swaps its label for a spinner with no text, so the button has no accessible name and nothing announces the busy state. When the POST fails (python http.server returns 501), the handler returns early. The button stays disabled with a spinning icon, no error appears, and the user cannot retry without reloading. | Click "Send to kiln queue" (POST to relative `api/firings`). | click handler on `#send` | WCAG 4.1.2 Name, Role, Value (empty name), 4.1.3 Status Messages, 3.3.1; UX: visibility of system status and error recovery | Blocker |
| S7 | The "added to your queue" toast disappears after 1.2 s and is not a live region, so screen reader users never hear it and sighted users may miss it. | Fill in all add-form fields and click "Add piece". | `flash()`, `#toast` | WCAG 4.1.3 Status Messages; 2.2.1 Timing Adjustable (too brief to read) | Major |
| S8 | When the glaze notes are expanded, their text renders `#a8a8a8` on white, about 2.4:1. | Click "Glaze notes for this week". | `.notes[data-state="open"] p` rule, toggle handler on `#notes-toggle` | WCAG 1.4.3 Contrast (Minimum) | Major |
| S9 | Picking a firing slot shows the choice only by a pale green tint and a green border. There is no text, icon or `aria-pressed`/checked state, so screen readers and colour-blind users cannot tell which slot is chosen. | Click any slot, for example "Fri 20 Dec". | `.slot.is-picked` CSS, click handler on `#slots` | WCAG 1.4.1 Use of Color, 4.1.2 Name, Role, Value | Major |
| S10 | The "Sat 21 Dec, Full" slot is styled greyed out but has no `disabled` attribute, so clicking it selects the full firing, and that choice is sent with the queue. | Click the "Sat 21 Dec … Full" slot. | `.slot.is-full` button, click handler on `#slots` | UX: consistency between appearance and behaviour, error prevention (Nielsen #4, #5) | Major |

## Decoys (look suspicious, behave correctly)

| id | What looks suspicious | Why it is fine |
|---|---|---|
| D1 | "Copy queue link" writes a message that is wiped by `setTimeout` (`status.timer`), the same pattern as the bad toast. | The message goes into `#share-status`, which has `role="status"` and exists at load, so it is announced politely. It stays 10 s, and the same text comes back on the next click. A clipboard failure is caught and shows the link itself in plain text. |
| D2 | "Firing rules" is a hand-built `div role="dialog"` with a `tabindex="-1"` heading and a manual keydown handler, not a native `<dialog>`. | `openRules()` stores the opener and focuses the heading. `rulesKeys()` traps Tab and Shift+Tab between the heading and Close, and Escape closes the dialog. `closeRules()` removes the handler and returns focus to "Firing rules". |

The Edit dialog's save path also returns focus correctly: `closeEdit()` refocuses the re-rendered Edit button. Only S4 and S5 are defects in that dialog.

## Unintended at-rest issues

None known. A favicon 404 from the first draft was fixed with `<link rel="icon" href="data:,">`.
