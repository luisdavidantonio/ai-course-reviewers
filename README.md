# AI Course Reviewers

A single repository containing two independent, self-contained, offline-first (`file://` and HTTP compatible) interactive course reviewers:

- **[Computer Vision Reviewer](./computer-vision/)** — [`computer-vision/cv-reviewer-all-lectures.html`](./computer-vision/cv-reviewer-all-lectures.html) (12 embedded modules: Essentials, Math Reference, MCQ, Topics 01–09)
- **[Machine Learning Megareviewer](./machine-learning/)** — [`machine-learning/ml-megareviewer.html`](./machine-learning/ml-megareviewer.html) (13 embedded modules: Essentials, Topics 01–12, including the 44-question `t04` drill and 61-question `t11` quiz)

Each reviewer lives in its own directory and opens directly as a standalone single-file HTML application with zero external build steps or runtime dependencies.

## Shared Capabilities

- **Global Search (`/` or `⌘K` / `Ctrl+K`)** across all embedded modules, formulas, definitions, and drills/quizzes
- **Unified Keyboard Shortcuts (`?`)** across shell and child iframes (`[`/`]` or `Alt+←`/`→`, `0`–`9`, `Esc`)
- **Persistent Tab & Progress Badges** backed by `localStorage`
- **Two-Way Light / Auto / Dark Theme Sync** across outer shell and lazy-cached `<iframe srcdoc>` views
