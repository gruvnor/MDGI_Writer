/**
 * MDGI Builder — HOI 90-2 / DAFI 90-160 / DAFMAN 90-161 Pre-Publication Compliance Engine
 */
(function (global) {
  'use strict';

  var MB = global.MDGIBuilder = global.MDGIBuilder || {};

  function hasPlaceholder(str, meta) {
    var resolved = MB.Schema && MB.Schema.resolvePlaceholders ? MB.Schema.resolvePlaceholders(str, meta) : String(str || '');
    return /\[[^\]]+\]/.test(resolved);
  }

  function evaluate(doc) {
    var findings = [];
    var m = (doc && doc.metadata) || {};

    function add(severity, section, message, reference) {
      findings.push({
        severity: severity, // 'error' | 'warning' | 'question'
        section: section,
        message: message,
        reference: reference || 'HOI 90-2 / DAFMAN 90-161'
      });
    }

    // 1. Required Masthead Metadata
    if (!m.parentUnit || !m.parentUnit.trim()) {
      add('error', 'metadata', 'Parent Wing or Medical Group name is missing.', 'DAFMAN 90-161 (Masthead)');
    } else if (hasPlaceholder(m.parentUnit)) {
      add('warning', 'metadata', 'Parent Unit still contains placeholder brackets: ' + m.parentUnit, 'Pre-publication check');
    }

    if (!m.unitCode || !m.unitCode.trim() || !m.seriesNumber || !m.seriesNumber.trim()) {
      add('error', 'metadata', 'Unit code and publication series number (e.g., 44-101) are required.', 'DAFI 90-160');
    } else if (hasPlaceholder(m.unitCode) || hasPlaceholder(m.seriesNumber)) {
      add('warning', 'metadata', 'Unit code or series number still contains placeholder brackets.', 'Pre-publication check');
    }

    if (!m.title || !m.title.trim()) {
      add('error', 'metadata', 'Publication title is required.', 'DAFMAN 90-161');
    } else if (hasPlaceholder(m.title)) {
      add('warning', 'metadata', 'Publication title still contains placeholder brackets.', 'Pre-publication check');
    }

    if (!m.opr || !m.opr.trim()) {
      add('error', 'metadata', 'Office of Primary Responsibility (OPR) is required in the administrative block.', 'HOI 90-2 / DAFMAN 90-161');
    } else if (hasPlaceholder(m.opr)) {
      add('warning', 'metadata', 'OPR still contains placeholder brackets.', 'Pre-publication check');
    }

    if (!m.certifiedBy || !m.certifiedBy.trim()) {
      add('error', 'metadata', 'Certified by official is required in the administrative block.', 'HOI 90-2 / DAFMAN 90-161');
    } else if (hasPlaceholder(m.certifiedBy)) {
      add('warning', 'metadata', 'Certified by field still contains placeholder brackets.', 'Pre-publication check');
    }

    if (!m.complianceMandatory) {
      add('question', 'metadata', 'Mandatory compliance banner is disabled. Confirm whether this MDGI is directive.', 'DAFI 90-160');
    }

    if (!m.recordsDisposition || m.recordsDisposition.indexOf('33-322') === -1) {
      add('warning', 'metadata', 'Records disposition statement should reference AFI 33-322 and AFRIMS.', 'HOI 90-2');
    }

    if (!m.dafForm847 || m.dafForm847.indexOf('847') === -1) {
      add('warning', 'metadata', 'Administrative block should include DAF Form 847 routing for recommended changes.', 'HOI 90-2');
    }

    if (!m.signerName || hasPlaceholder(m.signerName) || !m.signerTitle || hasPlaceholder(m.signerTitle)) {
      add('warning', 'metadata', 'Commander / Approval Authority signature block still has empty or placeholder text.', 'DAFMAN 90-161');
    }

    // 2. Chapters & Decimal Paragraphs
    var chapters = doc.chapters || [];
    if (chapters.length === 0) {
      add('error', 'chapters', 'Instruction must contain at least one chapter.', 'HOI 90-2');
    } else {
      chapters.forEach(function (ch, idx) {
        if (!ch.title || !ch.title.trim()) {
          add('error', 'chapter:' + ch.id, 'Chapter ' + (idx + 1) + ' is missing a title.', 'DAFMAN 90-161');
        }
        if (!ch.markdown || !ch.markdown.trim()) {
          add('warning', 'chapter:' + ch.id, 'Chapter ' + (idx + 1) + ' (' + ch.title + ') has no content.', 'DAFMAN 90-161');
        } else if (hasPlaceholder(ch.markdown, m)) {
          add('warning', 'chapter:' + ch.id, 'Chapter ' + (idx + 1) + ' (' + ch.title + ') still contains placeholder brackets.', 'Pre-publication check');
        }
      });
    }

    // 3. Attachment 1 (Glossary of References and Supporting Information)
    var a1 = doc.attachment1 || {};
    if (!a1.markdown || !a1.markdown.trim()) {
      add('warning', 'attachment1', 'Attachment 1 (Glossary & References) is empty.', 'HOI 90-2 / DAFMAN 90-161');
    } else if (hasPlaceholder(a1.markdown, m)) {
      add('warning', 'attachment1', 'Attachment 1 still contains placeholder brackets.', 'Pre-publication check');
    }

    var counts = { error: 0, warning: 0, question: 0 };
    findings.forEach(function (f) {
      if (counts[f.severity] !== undefined) counts[f.severity] += 1;
    });

    return {
      findings: findings,
      counts: counts,
      registryVersion: 'HOI 90-2 / DAFMAN 90-161 Baseline'
    };
  }

  MB.Rules = {
    evaluate: evaluate
  };
})(window);
