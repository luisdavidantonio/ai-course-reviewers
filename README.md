# AI Course Reviewers

Two self-contained, offline-first (`file://` and HTTP compatible) interactive course reviewers for **Computer Vision** and **Machine Learning**.

## Files

- [`index.html`](./index.html) — Launcher page linking both reviewers with shared Light / Auto / Dark theme support.
- [`cv-reviewer-all-lectures.html`](./cv-reviewer-all-lectures.html) — **Computer Vision Reviewer** (12 embedded modules: `ess`, `math`, `mcq`, `t01`–`t09`).
- [`ml-megareviewer.html`](./ml-megareviewer.html) — **Machine Learning Megareviewer** (13 embedded modules: `ess`, `t01`–`t12`).

## Key Shell Features

Both reviewers run each module inside lazy-cached `<iframe srcdoc>` views managed by an outer shell with:

- **Global Search (`/` or `⌘K` / `Ctrl+K`)** — Indexes headings, definitions, formulas, `<details>` explanations, comparison tables, plus interactive question/drill banks (e.g., T04 44-question drill and T11 61-question quiz in ML), with automatic tab switching, `<details>` auto-opening, scroll-into-view, and pulse highlighting.
- **Keyboard Shortcuts (`?`)** — Bound across both the outer shell and loaded child iframes:
  - `/` or `⌘K` / `Ctrl+K`: Open Global Search
  - `[` / `]` or `Alt+←` / `Alt+→`: Previous / next topic (with dynamic prev/next title tooltips)
  - `0` · `1`–`9`: Jump directly to Essentials (`0`) or Topic `01`–`09`
  - `?`: Toggle shortcuts modal
  - `Esc`: Close open modal
- **Progress Badges & Persistence** — Remembers the last active tab and shows live completion counts/checkmarks in the tab bar via `localStorage` and `postMessage` updates.
- **Two-Way Light / Auto / Dark Theme Sync** — Propagates theme preference cleanly into embedded topic iframes without letting child topic defaults overwrite the shell theme.

## Offline Usage

Open `index.html`, `cv-reviewer-all-lectures.html`, or `ml-megareviewer.html` directly in any modern browser. All `localStorage` and cross-frame accesses degrade gracefully under restrictive `file://` origin policies.
