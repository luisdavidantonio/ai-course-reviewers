# AI Course Reviewers (Astro + React + Tailwind CSS + shadcn/ui)

**Live Site:** https://luisdavidantonio.github.io/ai-course-reviewers/

An exam-prep web application refactoring both standalone reviewers — **Computer Vision** and **Machine Learning** — into a unified static **Astro + React islands + Tailwind CSS v4 + shadcn/ui** site, while preserving each course's original color palette, typography, and interactive canvas/SVG simulators.

## Architecture & Source Layout

- `src/layouts/BaseLayout.astro`, `CourseLayout.astro` — Theme-synchronized shell with anti-FOUC bootstrapper, collapsible course sidebar, and global keyboard shortcuts.
- `src/styles/global.css` — Preserved CSS tokens for **Computer Vision** (`#0d7068` / `#5fd3c6` teal on `#f3f6f5` / `#0d1514`, coral `#b8432b` / `#ff9b7d`, Figtree) and **Machine Learning** (`#3345b0` / `#9eaaff` indigo on `#faf8f3` / `#12151b`, amber `#9a5208` / `#f0aa5c`, Overpass).
- `src/components/ui/` — Reusable shadcn/ui primitives (`Button`, `Badge`, `Card`, `Dialog`, `Sheet`, `Command`, `Input`, `Progress`, `ScrollArea`, `Separator`, `Tabs`, `Tooltip`).
- `src/components/islands/` — Hydrated React islands:
  - `AppHeader.tsx` & `CommandSearch.tsx` (`⌘K` / `/` global search across 1,560+ indexed concepts & questions)
  - `TopicSidebar.tsx` & `TopicViewport.tsx` (theme-synced lab viewport with confidence tracking and live progress badges)
  - `DashboardProgress.tsx` & `CourseOverview.tsx` (course readiness cards and quick-resume)
  - `PracticeArena.tsx` (native trainer for **331** exam questions: 143 CV MCQs + 188 exam-scoped ML MCQs across T01–T10 & T12 including multi-select, calculation tables, and +1/−0.25/0 Timed Exam negative marking; T11 marked not on exam)
- `scripts/extract-reviewers.mjs` — Deterministic extractor that splits the legacy single-file HTML sources into `public/modules/{cv,ml}/*.html`, `public/search-index.json`, and `src/data/questions.json`.

### Preserved Standalone Single-File Reviewers

The original offline single-file HTML reviewers remain intact inside their own directories:

- [`computer-vision/cv-reviewer-all-lectures.html`](./computer-vision/cv-reviewer-all-lectures.html)
- [`machine-learning/ml-megareviewer.html`](./machine-learning/ml-megareviewer.html)

## Commands

```bash
npm install         # Install dependencies
npm run extract     # Generate public/modules/, public/search-index.json, src/data/questions.json
npm run dev         # Start local Astro dev server
npm run check       # Run astro check && tsc --noEmit
npm run build       # Build static production site to dist/
npm run preview     # Preview production build locally
```

## Routes

- `/` — Course Hub with live readiness telemetry
- `/cv/` & `/cv/{ess,math,mcq,t01..t09}/` — Computer Vision course overview and interactive labs
- `/ml/` & `/ml/{ess,t01..t12}/` — Machine Learning course overview and interactive labs
- `/practice/` — Unified Practice & Timed Exam Arena (331 exam questions)
