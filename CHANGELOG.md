# Changelog

All notable changes to **MDGI Builder** (`MDGI_Writer`) are documented here. Version numbers always increment monotonically.

## v2.1.5 — 2026-12-27
- Updated running headers starting on Page 2 to alternating even/odd DAF mirror headers (even pages: page number left, short designator & date right; odd pages: reversed) in both Live Preview and Word (`.docx`) export.

## v2.1.4 — 2026-12-27
- Enabled automatic DAF `A#.#.` paragraph numbering (`A2.1.`, `A2.1.1.`, etc.) for Attachments (Attachment 2+) across Live Preview, Word (`.docx`) export, and Markdown export.

## v2.1.3 — 2026-12-27
- Added drag-and-drop reordering for Attachments (Attachment 2+) in the outline, automatically renumbering attachments across the outline, editor, preview, TOC, and exports.

## v2.1.2 — 2026-12-27
- Matched Attachment formatting, toolbar controls (+ Para, Indent/Outdent), 4-level indentation, and Word (.docx) export styling to Chapters while keeping `##` / `###` section header support.

## v2.1.1 — 2026-12-06
- Updated topbar profile label and Pre-Publication Review heading to "Standard Template".

## v2.1.0 — 2026-12-06
- Removed OpenUI, React, Vite, and Node build toolchain to return to a pure, zero-build, offline HTML/CSS/JS app.
- Preserved all features: independent preview scrolling, Outline-to-Preview page sync, drag-and-drop chapters, Markdown editor with consistent dashes & cursor bold/italic, Table A2.1 dropdown, custom emblem, and Word/MD/JSON/PDF export.

## v2.0.4 — 2026-12-05
- Locked outer app shell to `100vh` and isolated scrolling inside `.preview-scroll`, `.editor-scroll`, and `.outline-scroll`.
- Outline clicks now scroll only the Live Preview pane directly without shifting the outer app window.

## v2.0.3 — 2026-12-05
- Fixed Live Preview scrolling across all pages inside the OpenUI Lang workspace.
- Clicking any section in the left Outline now smoothly scrolls the Live Preview to that page.

## v2.0.2 — 2026-12-05
- Cleaned up repository structure: removed legacy `js/app.js`, stale `dist/`, `.wrangler/`, and unused skill installer metadata.

## v2.0.1 — 2026-12-05
- Removed server-side dependencies (`@openuidev/lang-core`) and switched to a pre-bundled standalone IIFE build (`assets/bundle/mdgi-ui.js` & `assets/bundle/mdgi-ui.css`).
- `index.html` now opens directly over `file://` with zero backend, zero dev server, and zero module CORS issues.

## v2.0.0 — 2026-12-05
- Rebuilt the UI with **OpenUI Lang** (`@openuidev/react-lang` & `@openuidev/react-ui` on React 19 + Vite) using a custom MDGI OpenUI component library and `<Renderer />`.
- Preserved 100% of the offline-first MDGI engine: `.mdgi.json` drafts, Markdown authoring with consistent dashes, drag-and-drop chapters, DAFMAN 90-161 Table A2.1 dropdown, custom unit emblem, Fill Preview zoom, and Word (`.docx`) / Markdown (`.md`) / JSON / PDF export.

## v1.4.0 — 2026-11-28
- Added in-app Changelog modal accessible from the topbar version pill (`v1.4.0`).
- Fixed Markdown indent/outdent to normalize all levels to consistent 2-space dash bullets (`- `, `  - `, `    - `, `      - `).
- Improved Bold/Italic at cursor: wraps the word under the cursor or places the cursor directly between `**|**` / `*|**` markers when typing.

## v1.3.0 — 2026-11-27
- Added drag-and-drop chapter reordering in the left Outline pane.
- Added Full Markdown (`.md`) and JSON (`.mdgi.json`) export options alongside Word (`.docx`) and Print/PDF.
- Added DAFMAN 90-161 Table A2.1 Functional Category dropdown, custom unit emblem upload, and Fill Preview zoom.
- Removed `Instruction` from Page 1 top-right designator and unbolded decimal paragraph numbers.

## v1.2.0 — 2026-11-27
- Switched Chapters, Attachment 1 (Glossary), and Attachments to Markdown-first authoring with auto-numbered dash levels, pipe tables, and auto-numbered Figures.
- Added automatic Table of Contents on Page 1 with page numbers and separate pages for Chapters and Attachments.

## v1.1.0 — 2026-11-27
- Added USAF Seal to top-left of Page 1 (left-justified) and removed header divider lines.
- Added AI Prompt JSON paste importer and automatic Unit Long/Short Name placeholder replacement.

## v1.0.0 — 2026-11-27
- Initial offline-first MDGI Builder release based on HOI 90-2 / DAFI 90-160 / DAFMAN 90-161 with live preview, compliance review, and native Word (`.docx`) export.
