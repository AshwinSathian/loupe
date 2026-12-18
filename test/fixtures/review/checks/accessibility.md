# Accessibility (fixture checks for tests)
- `accessibility.name` [all] [max Blocker] [Web] [text] Every control has an accessible name that says what it does. Breaks: an icon button with no name (WCAG 4.1.2). Source: WCAG 4.1.2
- `accessibility.contrast` [all] [max Blocker] [Web] [text] Text contrast is at least 4.5:1, or 3:1 for large text. Breaks: grey placeholder-like body text. Source: WCAG 1.4.3
- `accessibility.target-size` [all] [max Blocker] [Web] [text] Targets are at least 24 by 24 px or spaced 24 px apart. Breaks: 16 px icon buttons side by side. Source: WCAG 2.5.8
- `accessibility.label-in-name` [web] [max Major] [Web] [text] A control's accessible name contains its visible label. Breaks: visible "Save", aria-label "submit form". Source: WCAG 2.5.3
