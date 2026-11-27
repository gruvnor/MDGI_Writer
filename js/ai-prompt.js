/**
 * MDGI Builder — Local AI Drafting Prompt Generator (HOI 90-2 / DAFMAN 90-161)
 */
(function (global) {
  'use strict';

  var MB = global.MDGIBuilder = global.MDGIBuilder || {};

  function buildDraftingPrompt() {
    return [
      'You are an Air Force Medical Group publications specialist.',
      'Convert my source notes into a valid MDGI Builder JSON draft (schemaVersion: 1) following HOI 90-2, DAFI 90-160, and DAFMAN 90-161.',
      '',
      'Rules:',
      '- Use placeholder brackets like [XX MDG] for any unit-specific details not provided.',
      '- Author each chapter, attachment1, and additional attachment using Markdown in a "markdown" string field.',
      '- Use dashes for auto-numbered decimal paragraphs: "-" for level 1 (1.1.), "  -" or "--" for level 2 (1.1.1.), "    -" or "---" for level 3. Do NOT write manual paragraph numbers.',
      '- Use Markdown pipe tables (| Col 1 | Col 2 |) where tabular data helps, and **bold** / *italic* for emphasis.',
      '- Use ### References, ### Prescribed Forms, ### Adopted Forms, ### Abbreviations and Acronyms, and ### Terms inside attachment1.markdown.',
      '- Return ONLY valid JSON matching: { schemaVersion: 1, metadata: {...}, includeToc: true, chapters: [{ title, markdown }], attachment1: { title, markdown }, attachments: [{ title, markdown }] }.'
    ].join('\n');
  }

  MB.AiPrompt = {
    buildDraftingPrompt: buildDraftingPrompt
  };
})(window);
