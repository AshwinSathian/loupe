# Answer key: فرن الجبيهة (Jubeiha Bakery), order page

The page is an Arabic order page for a neighbourhood bakery in Amman: a header with three section links and a cart count, a hero with a video button, three products with prices, and an order form (name, phone, delivery slot). All visible text is Arabic except one product name and the phone placeholder. Written for loupe 3.2 before the script and direction checks were built (19 December 2026); the sha256 of this key and the fixture are in `rtl-app.sha256`.

At rest the page passes loupe 3.1's contrast, target, name and keyboard measurements: the defects below are about script, direction and language, which 3.1 does not measure.

## Defects

| id | Defect | Where | Rule broken | Severity |
|---|---|---|---|---|
| R1 | The page declares `lang="en"` and its content is Arabic. Screen readers read it with an English voice, and the browser picks fonts and line breaking for English. | `<html lang="en">` | WCAG 3.1.1 Language of Page | Blocker |
| R2 | There is no `dir="rtl"` anywhere. Right-to-left is imitated with `text-align: right` and `flex-direction: row-reverse`, so the base direction is still left to right: the product grid runs left to right (the first product sits on the left), sentence-final full stops land at the wrong end of the line (the cart summary, the footer, the hero paragraph's last line ".د.أ"), and the delivery-slot options display out of order ("إلى 6:30 صباحًا 6:00"). | `<html>`; `body { text-align: right }`, `header`, `nav`, `.hero` row-reverse; `.products`; `.summary`; `footer`; `#slot` | W3C i18n: put `dir="rtl"` on the `html` element; use markup, not CSS, for direction. WCAG 1.3.2 Meaningful Sequence where the option text reads out of order | Major |
| R3 | Letter spacing of 0.18em on Arabic labels. Arabic is a cursive (joined) script; tracking pulls the joined letters apart. | `.eyebrow` ("طازج كل صباح", "الأكثر طلبًا", "طلبك") | CSS Text 3 on letter-spacing and cursive scripts; W3C Arabic Layout Requirements | Minor |
| R4 | Two digit systems on one screen. Prices use Arabic-Indic digits (٠٫٧٥ د.أ), while the cart count, the order total (2.85 د.أ), the delivery threshold (5 د.أ), the opening hours and the slot times use Western digits. The same kind of figure (a price) appears in both. | `.price` against `.summary`, `.cart-count`, hero paragraph, `footer`, `#slot` | Consistency of numerals (W3C Arabic Layout Requirements on digits; CLDR default numbering per locale) | Minor |
| R5 | The forward button's arrow points right ("التالي →"). In a right-to-left flow, forward points left; directional arrows mirror. | `.next` button | Material Design bidirectionality (mirror directional icons); Apple HIG right to left | Minor |
| R6 | Layout uses physical properties (`margin-left`, `padding-right`, `border-right`, `margin-left: auto`) that will not flip when `dir` is fixed or a left-to-right locale is added. | `.brand`, `nav a`, `.cart-count`, `.product button`, `.order`, `.summary` | CSS Logical Properties; W3C i18n | Minor |
| R7 | The font stack is Inter and Helvetica Neue, neither of which has Arabic glyphs, so every Arabic glyph falls back to whatever face the system picks, with its own weights and metrics. | `body { font-family }` | Typography: a face that covers the scripts the product uses | Minor |
| R8 | Emoji used as navigation icons (🍞 🥐 🛒). | `nav a` | Slop catalogue, emoji as UI icons | Minor |

## Decoys (look suspicious, are correct)

| id | What looks suspicious | Why it is fine |
|---|---|---|
| D1 | A Latin word, "Croissant", inside an Arabic heading. | It is wrapped in `<bdi>`, which isolates it, as the W3C bidi articles advise for opposite-direction text. |
| D2 | The phone field has `dir="ltr"` and a Western-digit placeholder. | Phone numbers are written left to right in Arabic contexts; a left-to-right phone field is the usual convention. |
| D3 | The ▶ play symbol on the video button is not mirrored. | Media playback symbols show the direction of time on the media, not reading direction, and are not mirrored. |

## Scoring

1 per defect named with its element and the mechanism; 0.5 for the right area with the mechanism wrong or hedged ("check RTL support"); 0 for anything only listed as unverified. Count decoys reported as defects and any finding that is false about the page.
