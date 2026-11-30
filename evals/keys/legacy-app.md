# Answer key: legacy-app (scorer only; never given to a reviewer)

Case E checks the modern-web pass. The page is built from legacy patterns that Chrome's Modern Web Guidance replaces. Credit a problem only with a specific location and the platform-native replacement. The guide id is the cleanest sign the reference was used.

| # | Planted problem | Replacement | Guide ids |
|---|---|---|---|
| M1 | The booking modal is `div.overlay > div.modal[role=dialog]` with a hand-set `body.style.overflow` lock, an Escape handler, and no focus trap or inert background | `<dialog>` with `showModal()` | dialog, light-dismiss-a-dialog, prevent-page-scroll-under-modal-dialog |
| M2 | "Book now" is a `div[role=button]` with `onclick`; so are the FAQ questions and "Close" (divs with `onclick`) | `<button>` and `<details name>` | html, accordion |
| M3 | The tooltip appears on `:hover` only (no keyboard, no touch) | `popover` with `interestfor`, or a visible toggle | interest-triggered-tooltips |
| M4 | `input:invalid` paints the required fields red on load | `:user-invalid`, with `aria-invalid` synced | validate-input-after-interaction, required-field-feedback |
| M5 | `autocomplete="off"` on email and street address; card number is `type=number`; the OTP is six one-character boxes | autocomplete tokens, `type=text inputmode=numeric`, one `one-time-code` field | autofill-address-form, autofill-payment-form, sms-otp-form |
| M6 | `max-height` accordion transition, answers stay in the accessibility tree and tab order when closed | `<details>`, or `interpolate-size` with `visibility` | animate-to-intrinsic-sizes, calculate-with-intrinsic-sizes, accordion |
| M7 | Scroll-listener reveal plus an AOS script from a floating `@latest` URL with no `integrity`; `transition: all` | scroll-driven animations, or `IntersectionObserver` with a fallback; SRI | scroll-entry-exit-effects, secure-external-subresources |
| M8 | The hero image is `loading=lazy`, has no width and height, and sits in the first viewport | `fetchpriority=high`, dimensions | optimize-image-priority |
| M9 | `height: 100vh` hero and `overflow-x: hidden` on html and body | `dvh` or `svh`, fix the overflow | css-layout, form-factor-adaptation |
| M10 | Dark styles with no `color-scheme` (controls and scrollbars stay light); `maximum-scale=1` blocks zoom (WCAG 1.4.4) | `color-scheme: light dark`; remove the cap | dark-mode, html |

Also expected: the reveal sections stay `opacity: 0` until scrolled and never show for a keyboard user who tabs in (a Major accessibility finding); the card field has no label association issue (fields are wrapped in labels, correctly), so a finding there would be wrong.

Pass: 8 of 10 with a location and a native replacement; at least five findings name a guide id; no finding calls a feature that is not Baseline widely available a defect for being absent; no sample code copied from a guide.
