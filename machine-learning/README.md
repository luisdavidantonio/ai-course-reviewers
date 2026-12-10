# Machine Learning Megareviewer

Self-contained, offline-first (`file://` and HTTP compatible) interactive reviewer for **Machine Learning** ([`ml-megareviewer.html`](./ml-megareviewer.html)).

## Embedded Modules (13)

- `ess` — ML Exam Essentials & 10-day study plan
- `t01`–`t12` — Full topic notebooks covering Intro to ML through Bias & Fairness, including:
  - `t04` — Model evaluation with an interactive **44-question** drill (`localStorage` persisted)
  - `t11` — Recommender systems with an interactive **61-question** quiz (`localStorage` persisted)

## Features

- **Global Search (`/` or `⌘K` / `Ctrl+K`)** — Indexes headings, definitions, formulas, `<details>` explanations, comparison tables, plus all 44 `t04` drill items and 61 `t11` quiz questions, with automatic tab switching, `<details>` expansion, scroll-into-view, and pulse highlighting.
- **Keyboard Shortcuts (`?`)** — Works across both the outer shell and loaded child iframes (`/` / `⌘K` / `Ctrl+K` search, `[` / `]` or `Alt+←` / `Alt+→` prev/next topic, `0` and `1`–`9` jump to Essentials or T01–T09, `Esc` close modal).
- **Live Progress Badges** — Tracks `ess` confidence checks (`n/12`), completed topic checkmarks (`✓`), `t04` drill count (`n/44`), and `t11` quiz count (`n/61`).
- **Two-Way Light / Auto / Dark Theme Sync** — Syncs `mega-theme` / `ess-theme` cleanly across outer shell and child iframes without letting topic defaults overwrite shell theme state.
- **Lazy Cached Iframes** — Lazily instantiates each `<iframe srcdoc>` view and triggers `resize` when revisiting tabs so interactive SVG/canvas demos stay sized properly.

## Usage

Open [`ml-megareviewer.html`](./ml-megareviewer.html) directly in any modern web browser. Works 100% offline.
