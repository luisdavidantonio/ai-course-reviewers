# Computer Vision Reviewer

Self-contained, offline-first (`file://` and HTTP compatible) interactive reviewer for **Computer Vision** ([`cv-reviewer-all-lectures.html`](./cv-reviewer-all-lectures.html)).

## Embedded Modules (12)

- `ess` — Exam Essentials & overview
- `math` — Mathematical reference
- `mcq` — Multiple-choice practice questions
- `t01`–`t09` — Lecture & topic modules

## Features

- **Global Search (`/` or `⌘K` / `Ctrl+K`)** — Search across all 12 embedded modules, formulas, definitions, explanations, and practice items with automatic tab switching and highlighting.
- **Keyboard Shortcuts (`?`)** — Bound across both the outer shell and child iframes (`/` / `⌘K` / `Ctrl+K` search, `[` / `]` or `Alt+←` / `Alt+→` prev/next topic, `0`–`9` direct jump, `Esc` close modal).
- **Progress Tracking & Badges** — Displays completion progress badges in the tab bar via `localStorage`.
- **Two-Way Light / Auto / Dark Theme Sync** — Propagates theme preference cleanly into cached `<iframe srcdoc>` views.
- **Lazy Cached Iframes** — Loads each topic view on demand while preserving scroll and interaction state.

## Usage

Open [`cv-reviewer-all-lectures.html`](./cv-reviewer-all-lectures.html) directly in any modern web browser. Works 100% offline.
