/**
 * MDGI Builder — Data Model, Validation, Decimal Numbering, and Formatting Helpers
 * Based on HOI 90-2 / DAFI 90-160 / DAFMAN 90-161 standards for Medical Group Instructions.
 */
(function (global) {
  'use strict';

  var MB = global.MDGIBuilder = global.MDGIBuilder || {};

  var MONTHS = [
    'JANUARY', 'FEBRUARY', 'MARCH', 'APRIL', 'MAY', 'JUNE',
    'JULY', 'AUGUST', 'SEPTEMBER', 'OCTOBER', 'NOVEMBER', 'DECEMBER'
  ];

  function uid(prefix) {
    return (prefix || 'id') + '_' + Math.random().toString(36).slice(2, 9);
  }

  function stripLeadingNumber(str) {
    return String(str == null ? '' : str).replace(/^\s*\d+(?:\.\d+)*\.?\s+/, '');
  }

  function isPlaceholderVal(val) {
    var s = String(val || '').trim();
    return !s || /^\[.*\]$/.test(s);
  }

  function resolvePlaceholders(str, meta) {
    var out = String(str == null ? '' : str);
    if (!meta) return out;
    var longName = String(meta.parentUnit || '').trim();
    var shortName = String(meta.unitCode || '').trim();
    if (!isPlaceholderVal(longName)) {
      out = out.replace(/\[XXTH\s+MEDICAL\s+GROUP\]/gi, longName);
      out = out.replace(/\bXXth\s+Medical\s+Group\b/gi, longName);
    }
    if (!isPlaceholderVal(shortName)) {
      out = out.replace(/\[XX\s*MDG\]/gi, shortName);
      out = out.replace(/\bXX\s*MDG\b/gi, shortName);
    }
    return out;
  }

  function formatDisplayDate(isoDate) {
    if (!isoDate || typeof isoDate !== 'string') return '[DD MONTH YYYY]';
    var m = isoDate.trim().match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (!m) return isoDate.trim().toUpperCase();
    var year = m[1];
    var monthIdx = parseInt(m[2], 10) - 1;
    var day = parseInt(m[3], 10);
    if (monthIdx < 0 || monthIdx > 11 || isNaN(day)) return isoDate.trim().toUpperCase();
    return day + ' ' + MONTHS[monthIdx] + ' ' + year;
  }

  function buildShortDesignator(meta) {
    var unit = String((meta && meta.unitCode) || '[XX MDG]').trim().replace(/\s+/g, '');
    var num = String((meta && meta.seriesNumber) || '[44-XXX]').trim();
    return unit + 'I' + num;
  }

  function buildFullDesignator(meta) {
    var unit = String((meta && meta.unitCode) || '[XX MDG]').trim();
    var num = String((meta && meta.seriesNumber) || '[44-XXX]').trim();
    var baseUnit = unit.replace(/\s*MDG\s*$/i, '').trim();
    if (!baseUnit || baseUnit === unit) {
      return unit + ' MEDICAL GROUP INSTRUCTION ' + num;
    }
    return baseUnit + ' MEDICAL GROUP INSTRUCTION ' + num;
  }

  function createBlankDraft() {
    var today = new Date();
    var iso = today.getFullYear() + '-' +
      String(today.getMonth() + 1).padStart(2, '0') + '-' +
      String(today.getDate()).padStart(2, '0');

    return {
      schemaVersion: 1,
      metadata: {
        commandAuthority: 'BY ORDER OF THE COMMANDER',
        parentUnit: '[XXTH MEDICAL GROUP]',
        unitCode: '[XX MDG]',
        seriesNumber: '[44-XXX]',
        date: iso,
        category: 'Medical',
        title: '[TITLE OF MEDICAL GROUP INSTRUCTION]',
        complianceMandatory: true,
        accessibility: 'Publications and forms are available on the [local SharePoint / AF e-Publishing] website for downloading or ordering.',
        releasability: 'There are no releasability restrictions on this publication.',
        opr: '[XX MDG/SGO]',
        certifiedBy: '[XX MDG/CC]',
        supersedes: '[None / Previous MDGI, Date]',
        implementingStatement: 'This instruction implements [DAFPD / AFI / AFMAN XX-XXX] and establishes local procedures for [XXth Medical Group] personnel.',
        recordsDisposition: 'Ensure all records generated as a result of processes prescribed in this publication adhere to AFI 33-322, Records Management and Information Governance Program, and are disposed in accordance with the Air Force Records Disposition Schedule, which is located in the Air Force Records Information Management System.',
        dafForm847: 'Refer recommended changes and questions about this publication to the Office of Primary Responsibility (OPR) using the DAF Form 847, Recommendation for Change of Publication.',
        summaryOfChanges: '',
        signerName: '[FIRST M. LAST, Rank, USAF, Corps]',
        signerTitle: '[Commander, XXth Medical Group]'
      },
      includeToc: true,
      figures: {},
      chapters: [
        {
          id: uid('ch'),
          title: 'OVERVIEW',
          markdown: [
            '- **Purpose.** [State the purpose and objective of this Medical Group Instruction.]',
            '- **Applicability.** [Specify all squadrons, flights, military, civilian, and contractor personnel to whom this instruction applies.]'
          ].join('\n')
        },
        {
          id: uid('ch'),
          title: 'ROLES AND RESPONSIBILITIES',
          markdown: [
            '- **Medical Group Commander ([XX MDG/CC]).** [Outline commander oversight and approval responsibilities.]',
            '- **Office of Primary Responsibility ([XX MDG/SGO]).** [Outline OPR responsibilities for maintaining, reviewing, and enforcing this instruction.]'
          ].join('\n')
        },
        {
          id: uid('ch'),
          title: 'PROCEDURES',
          markdown: [
            '- **General Requirements.** [Detail step-by-step operational procedures required by this instruction.]',
            '  - **Sub-step Example.** [Add supporting sub-paragraph details using indented dashes or --.]',
            '',
            '| Role | Action | Timeline |',
            '| --- | --- | --- |',
            '| [XX MDG/SGO] | Annual review | Annually |'
          ].join('\n')
        }
      ],
      attachment1: {
        title: 'GLOSSARY OF REFERENCES AND SUPPORTING INFORMATION',
        markdown: [
          '### References',
          '- AFI 33-322, *Records Management and Information Governance Program*',
          '- DAFI 90-160, *Publications and Forms Management*',
          '- DAFMAN 90-161, *Publishing Processes and Procedures*',
          '',
          '### Prescribed Forms',
          '- No forms are prescribed by this publication.',
          '',
          '### Adopted Forms',
          '- DAF Form 847, *Recommendation for Change of Publication*',
          '',
          '### Abbreviations and Acronyms',
          '- **DAF**—Department of the Air Force',
          '- **MDG**—Medical Group',
          '- **MDGI**—Medical Group Instruction',
          '- **OPR**—Office of Primary Responsibility',
          '',
          '### Terms',
          '- **[Term]**—[Definition]'
        ].join('\n')
      },
      attachments: []
    };
  }

  /**
   * Computes decimal paragraph numbers for a chapter (1-indexed chapterNum).
   * level 1 -> 1.1.
   * level 2 -> 1.1.1.
   * level 3 -> 1.1.1.1.
   * level 4 -> 1.1.1.1.1.
   */
  function computeChapterParagraphNumbers(chapterNum, paragraphs) {
    var counters = [0, 0, 0, 0];
    return (paragraphs || []).map(function (p) {
      var lvl = Math.max(1, Math.min(4, parseInt(p.level, 10) || 1));
      counters[lvl - 1] += 1;
      for (var i = lvl; i < counters.length; i++) {
        counters[i] = 0;
      }
      var parts = [String(chapterNum)];
      for (var j = 0; j < lvl; j++) {
        parts.push(String(counters[j] || 1));
      }
      return parts.join('.') + '.';
    });
  }

  function validateAndNormalizeDraft(raw) {
    if (!raw || typeof raw !== 'object') {
      return { ok: false, error: 'Invalid draft object.' };
    }
    var base = createBlankDraft();
    var m = raw.metadata && typeof raw.metadata === 'object' ? raw.metadata : {};
    var meta = {};
    Object.keys(base.metadata).forEach(function (k) {
      if (k === 'complianceMandatory') {
        meta[k] = typeof m[k] === 'boolean' ? m[k] : base.metadata[k];
      } else {
        meta[k] = typeof m[k] === 'string' ? m[k] : base.metadata[k];
      }
    });

    function paragraphsToMarkdown(paras) {
      return (paras || []).map(function (p) {
        var lvl = Math.max(1, Math.min(4, parseInt(p && p.level, 10) || 1));
        var indent = '  '.repeat(lvl - 1);
        var h = p && p.heading ? '**' + stripLeadingNumber(p.heading) + '** ' : '';
        var t = p && p.text ? stripLeadingNumber(p.text) : '';
        return indent + '- ' + h + t;
      }).join('\n');
    }

    function legacyAttachment1ToMarkdown(a1) {
      var lines = ['### References'];
      (a1.references || []).forEach(function (r) { lines.push('- ' + (r.citation || '')); });
      lines.push('', '### Prescribed Forms');
      if (a1.prescribedForms && a1.prescribedForms.length) {
        a1.prescribedForms.forEach(function (f) { lines.push('- ' + f.number + ', *' + f.title + '*'); });
      } else {
        lines.push('- No forms are prescribed by this publication.');
      }
      lines.push('', '### Adopted Forms');
      (a1.adoptedForms || []).forEach(function (f) { lines.push('- ' + f.number + ', *' + f.title + '*'); });
      lines.push('', '### Abbreviations and Acronyms');
      (a1.abbreviations || []).forEach(function (a) { lines.push('- **' + a.term + '**—' + a.definition); });
      if (a1.terms && a1.terms.length) {
        lines.push('', '### Terms');
        a1.terms.forEach(function (t) { lines.push('- **' + t.term + '**—' + t.definition); });
      }
      return lines.join('\n');
    }

    var chapters = Array.isArray(raw.chapters) && raw.chapters.length
      ? raw.chapters.map(function (ch) {
          var md = ch && typeof ch.markdown === 'string'
            ? ch.markdown
            : paragraphsToMarkdown(ch && ch.paragraphs);
          return {
            id: ch && ch.id ? String(ch.id) : uid('ch'),
            title: ch && typeof ch.title === 'string' ? ch.title : 'UNTITLED CHAPTER',
            markdown: md
          };
        })
      : base.chapters;

    var a1 = raw.attachment1 && typeof raw.attachment1 === 'object' ? raw.attachment1 : {};
    var attachment1 = {
      title: typeof a1.title === 'string' && a1.title.trim() ? a1.title : base.attachment1.title,
      markdown: typeof a1.markdown === 'string'
        ? a1.markdown
        : (a1.references || a1.abbreviations ? legacyAttachment1ToMarkdown(a1) : base.attachment1.markdown)
    };

    var attachments = Array.isArray(raw.attachments) ? raw.attachments.map(function (att) {
      return {
        id: att && att.id ? String(att.id) : uid('att'),
        title: att && typeof att.title === 'string' ? att.title : 'UNTITLED ATTACHMENT',
        markdown: att && typeof att.markdown === 'string' ? att.markdown : (att && typeof att.body === 'string' ? att.body : '')
      };
    }) : [];

    return {
      ok: true,
      doc: {
        schemaVersion: 1,
        metadata: meta,
        includeToc: raw.includeToc !== undefined ? Boolean(raw.includeToc) : true,
        figures: raw.figures && typeof raw.figures === 'object' ? raw.figures : {},
        chapters: chapters,
        attachment1: attachment1,
        attachments: attachments
      }
    };
  }

  function exportToJsonObject(doc) {
    return JSON.parse(JSON.stringify(doc));
  }

  function buildSuggestedFilename(doc, ext) {
    var m = (doc && doc.metadata) || {};
    var unit = String(m.unitCode || 'MDG').replace(/[^a-zA-Z0-9]+/g, '');
    var num = String(m.seriesNumber || '44-XXX').replace(/[^a-zA-Z0-9-]+/g, '');
    return (unit || 'MDG') + 'I_' + (num || '44-XXX') + '.' + (ext || 'mdgi.json');
  }

  MB.Schema = {
    uid: uid,
    stripLeadingNumber: stripLeadingNumber,
    resolvePlaceholders: resolvePlaceholders,
    formatDisplayDate: formatDisplayDate,
    buildShortDesignator: buildShortDesignator,
    buildFullDesignator: buildFullDesignator,
    createBlankDraft: createBlankDraft,
    computeChapterParagraphNumbers: computeChapterParagraphNumbers,
    validateAndNormalizeDraft: validateAndNormalizeDraft,
    exportToJsonObject: exportToJsonObject,
    buildSuggestedFilename: buildSuggestedFilename
  };
})(window);
