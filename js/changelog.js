/**
 * MDGI Builder — Application Version & Monotonic Changelog
 * Rule: Always increment APP_VERSION on every release/update (never reuse or decrease).
 */
(function (global) {
  'use strict';

  var MB = global.MDGIBuilder = global.MDGIBuilder || {};

  var APP_VERSION = '2.1.5';

  var CHANGELOG = [
    {
      version: '2.1.5',
      date: '2026-12-27',
      items: [
        'Updated running headers starting on Page 2 to alternating even/odd DAF mirror headers (even pages: page number left, short designator & date right; odd pages: reversed) in both Live Preview and Word (.docx) export.'
      ]
    },
    {
      version: '2.1.4',
      date: '2026-12-27',
      items: [
        'Enabled automatic DAF A#.#. paragraph numbering (A2.1., A2.1.1., etc.) for Attachments (Attachment 2+) across Live Preview, Word (.docx) export, and Markdown export.'
      ]
    },
    {
      version: '2.1.3',
      date: '2026-12-27',
      items: [
        'Added drag-and-drop reordering for Attachments (Attachment 2+) in the outline, automatically renumbering attachments across the outline, editor, preview, TOC, and exports.'
      ]
    },
    {
      version: '2.1.2',
      date: '2026-12-27',
      items: [
        'Matched Attachment formatting, toolbar controls (+ Para, Indent/Outdent), 4-level indentation, and Word (.docx) export styling to Chapters while keeping ## / ### section header support.'
      ]
    },
    {
      version: '2.1.1',
      date: '2026-12-06',
      items: [
        'Updated topbar profile label and Pre-Publication Review heading to "Standard Template".'
      ]
    },
    {
      version: '2.1.0',
      date: '2026-12-06',
      items: [
        'Removed OpenUI, React, Vite, and Node build toolchain to return to a pure, zero-build, offline HTML/CSS/JS app.',
        'Preserved all features: independent preview scrolling, Outline-to-Preview page sync, drag-and-drop chapters, Markdown editor with consistent dashes & cursor bold/italic, Table A2.1 dropdown, custom emblem, and Word/MD/JSON/PDF export.'
      ]
    },
    {
      version: '2.0.4',
      date: '2026-12-05',
      items: [
        'Locked outer app shell to 100vh and isolated scrolling inside .preview-scroll, .editor-scroll, and .outline-scroll.',
        'Outline clicks now scroll only the Live Preview pane directly without shifting the outer app window.'
      ]
    },
    {
      version: '2.0.3',
      date: '2026-12-05',
      items: [
        'Fixed Live Preview scrolling across all pages inside the OpenUI Lang workspace.',
        'Clicking any section in the left Outline now smoothly scrolls the Live Preview to that page.'
      ]
    },
    {
      version: '2.0.2',
      date: '2026-12-05',
      items: [
        'Cleaned up repository structure: removed legacy js/app.js, stale dist/, .wrangler/, and unused skill installer metadata.'
      ]
    },
    {
      version: '2.0.1',
      date: '2026-12-05',
      items: [
        'Removed server-side dependencies (@openuidev/lang-core) and switched to a pre-bundled standalone IIFE build (assets/bundle/mdgi-ui.js & mdgi-ui.css).',
        'index.html now opens directly over file:// with zero backend, zero dev server, and zero CORS issues.'
      ]
    },
    {
      version: '2.0.0',
      date: '2026-12-05',
      items: [
        'Rebuilt the UI with OpenUI Lang (@openuidev/react-lang & @openuidev/react-ui on React 19 + Vite) using a custom MDGI OpenUI component library and <Renderer />.',
        'Preserved 100% of the offline-first MDGI engine: .mdgi.json drafts, Markdown authoring with consistent dashes, drag-and-drop chapters, DAFMAN 90-161 Table A2.1 dropdown, custom unit emblem, Fill Preview zoom, and Word (.docx) / Markdown (.md) / JSON / PDF export.'
      ]
    },
    {
      version: '1.4.0',
      date: '2026-11-28',
      items: [
        'Added in-app Changelog modal accessible from the topbar version pill (v1.4.0).',
        'Fixed Markdown indent/outdent to normalize all levels to consistent 2-space dash bullets (-,   -,     -,       -).',
        'Improved Bold/Italic at cursor: wraps the word under the cursor or places the cursor directly between **|** / *|* markers when typing.'
      ]
    },
    {
      version: '1.3.0',
      date: '2026-11-27',
      items: [
        'Added drag-and-drop chapter reordering in the left Outline pane.',
        'Added Full Markdown (.md) and JSON (.mdgi.json) export options alongside Word (.docx) and Print/PDF.',
        'Added DAFMAN 90-161 Table A2.1 Functional Category dropdown, custom unit emblem upload, and Fill Preview zoom.',
        'Removed "Instruction" from Page 1 top-right designator and unbolded decimal paragraph numbers.'
      ]
    },
    {
      version: '1.2.0',
      date: '2026-11-27',
      items: [
        'Switched Chapters, Attachment 1 (Glossary), and Attachments to Markdown-first authoring with auto-numbered dash levels, pipe tables, and auto-numbered Figures.',
        'Added automatic Table of Contents on Page 1 with page numbers and separate pages for Chapters and Attachments.'
      ]
    },
    {
      version: '1.1.0',
      date: '2026-11-27',
      items: [
        'Added USAF Seal to top-left of Page 1 (left-justified) and removed header divider lines.',
        'Added AI Prompt JSON paste importer and automatic Unit Long/Short Name placeholder replacement.'
      ]
    },
    {
      version: '1.0.0',
      date: '2026-11-27',
      items: [
        'Initial offline-first MDGI Builder release based on HOI 90-2 / DAFI 90-160 / DAFMAN 90-161 with live preview, compliance review, and native Word (.docx) export.'
      ]
    }
  ];

  MB.APP_VERSION = APP_VERSION;
  MB.CHANGELOG = CHANGELOG;
})(window);
