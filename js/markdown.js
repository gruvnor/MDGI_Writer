/**
 * MDGI Builder — Shared Markdown Parser for Chapters, Attachment 1, and Attachments
 * Supports:
 *  - Dash-indented auto-numbered paragraphs (-, --/2-space -, ---/4-space -, ----/6-space -)
 *  - Section subheadings (### Heading)
 *  - Pipe tables (| A | B |)
 *  - Figures (![Caption](figure:id) or ![Caption](data:image/...))
 *  - Inline **bold** and *italic*
 */
(function (global) {
  'use strict';

  var MB = global.MDGIBuilder = global.MDGIBuilder || {};

  function parseInline(text) {
    var tokens = [];
    var re = /(\*\*([^*]+)\*\*|\*([^*]+)\*)/g;
    var last = 0;
    var m;
    while ((m = re.exec(text)) !== null) {
      if (m.index > last) {
        tokens.push({ text: text.slice(last, m.index), bold: false, italic: false });
      }
      if (m[2] !== undefined) {
        tokens.push({ text: m[2], bold: true, italic: false });
      } else if (m[3] !== undefined) {
        tokens.push({ text: m[3], bold: false, italic: true });
      }
      last = re.lastIndex;
    }
    if (last < text.length) {
      tokens.push({ text: text.slice(last), bold: false, italic: false });
    }
    return tokens.length ? tokens : [{ text: '', bold: false, italic: false }];
  }

  function isTableRow(line) {
    var t = line.trim();
    return t.startsWith('|') && t.endsWith('|') && t.indexOf('|', 1) > 0;
  }

  function isTableSeparator(line) {
    var t = line.trim();
    return /^\|[\s:|-]+\|$/.test(t) && t.indexOf('-') >= 0;
  }

  function splitTableCells(line) {
    return line.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map(function (c) {
      return c.trim();
    });
  }

  /**
   * Parses markdown into structured blocks:
   *  - { type: 'heading', level: 3, text }
   *  - { type: 'para', level: 1..4, text } (auto-numbered when in a chapter)
   *  - { type: 'table', headers: string[], rows: string[][] }
   *  - { type: 'figure', caption: string, src: string }
   */
  function parseBlocks(markdownText, options) {
    options = options || {};
    var stripNum = MB.Schema && MB.Schema.stripLeadingNumber ? MB.Schema.stripLeadingNumber : function (s) { return s; };
    var lines = String(markdownText || '').replace(/\r\n/g, '\n').split('\n');
    var blocks = [];
    var i = 0;

    while (i < lines.length) {
      var raw = lines[i];
      var trimmed = raw.trim();
      if (!trimmed) {
        i++;
        continue;
      }

      // 1. Subheading (### Heading)
      var hMatch = trimmed.match(/^(#{1,4})\s+(.+)$/);
      if (hMatch) {
        blocks.push({ type: 'heading', level: hMatch[1].length, text: hMatch[2].trim() });
        i++;
        continue;
      }

      // 2. Figure (![Caption](src))
      var figMatch = trimmed.match(/^!\[([^\]]*)\]\(([^)]+)\)$/);
      if (figMatch) {
        blocks.push({ type: 'figure', caption: figMatch[1].trim(), src: figMatch[2].trim() });
        i++;
        continue;
      }

      // 3. Pipe Table
      if (isTableRow(trimmed) && i + 1 < lines.length && isTableSeparator(lines[i + 1])) {
        var headers = splitTableCells(trimmed);
        i += 2;
        var rows = [];
        while (i < lines.length && isTableRow(lines[i])) {
          rows.push(splitTableCells(lines[i]));
          i++;
        }
        blocks.push({ type: 'table', headers: headers, rows: rows });
        continue;
      }

      // 4. Dash-indented paragraph (-, --, ---, ---- OR indented spaces + -)
      var dashMatch = raw.match(/^(\s*)(-{1,4})\s+(.+)$/);
      if (dashMatch) {
        var spaces = dashMatch[1].replace(/\t/g, '  ').length;
        var dashes = dashMatch[2].length;
        var lvl = dashes > 1 ? dashes : (Math.floor(spaces / 2) + 1);
        lvl = Math.max(1, Math.min(4, lvl));
        var content = options.autoNumber ? stripNum(dashMatch[3].trim()) : dashMatch[3].trim();
        blocks.push({ type: 'para', level: lvl, text: content });
        i++;
        continue;
      }

      // 5. Plain paragraph
      var plain = options.autoNumber ? stripNum(trimmed) : trimmed;
      blocks.push({ type: 'para', level: 1, text: plain });
      i++;
    }

    return blocks;
  }

  /**
   * Computes decimal numbers for 'para' blocks in a chapter.
   */
  function assignChapterNumbers(chapterNum, blocks) {
    var counters = [0, 0, 0, 0];
    return blocks.map(function (b) {
      if (b.type !== 'para') return b;
      var lvl = Math.max(1, Math.min(4, b.level || 1));
      counters[lvl - 1] += 1;
      for (var k = lvl; k < counters.length; k++) counters[k] = 0;
      var parts = [String(chapterNum)];
      for (var j = 0; j < lvl; j++) parts.push(String(counters[j] || 1));
      return Object.assign({}, b, { number: parts.join('.') + '.' });
    });
  }

  function exportFullMarkdown(doc) {
    var m = (doc && doc.metadata) || {};
    var res = MB.Schema && MB.Schema.resolvePlaceholders
      ? function (s) { return MB.Schema.resolvePlaceholders(s, m); }
      : function (s) { return String(s || ''); };
    var fullDesig = MB.Schema.buildFullDesignator(m).toUpperCase();
    var displayDate = MB.Schema.formatDisplayDate(m.date);
    var out = [];

    out.push('# ' + fullDesig + ' — ' + (m.title || '').toUpperCase());
    out.push('');
    out.push('**' + (m.commandAuthority || 'BY ORDER OF THE COMMANDER').toUpperCase() + '**  ');
    out.push('**' + (m.parentUnit || '').toUpperCase() + '**  ');
    out.push('**Date:** ' + displayDate + '  ');
    out.push('**Category:** ' + (m.category || 'Medical'));
    out.push('');
    if (m.complianceMandatory) {
      out.push('**COMPLIANCE WITH THIS PUBLICATION IS MANDATORY**');
      out.push('');
    }
    out.push('**ACCESSIBILITY:** ' + res(m.accessibility) + '  ');
    out.push('**RELEASABILITY:** ' + res(m.releasability) + '  ');
    out.push('**OPR:** ' + res(m.opr) + ' | **Certified by:** ' + res(m.certifiedBy) + '  ');
    out.push('**Supersedes:** ' + res(m.supersedes));
    out.push('');
    out.push([res(m.implementingStatement), res(m.recordsDisposition), res(m.dafForm847)].filter(Boolean).join(' '));
    out.push('');
    if (m.summaryOfChanges && m.summaryOfChanges.trim()) {
      out.push('> **SUMMARY OF CHANGES:** ' + res(m.summaryOfChanges));
      out.push('');
    }

    (doc.chapters || []).forEach(function (ch, idx) {
      var chNum = idx + 1;
      out.push('---');
      out.push('');
      out.push('## Chapter ' + chNum + ' — ' + res(ch.title || '').toUpperCase());
      out.push('');
      var blocks = assignChapterNumbers(chNum, parseBlocks(ch.markdown, { autoNumber: true }));
      blocks.forEach(function (b) {
        if (b.type === 'heading') {
          out.push('### ' + res(b.text));
        } else if (b.type === 'table') {
          out.push('');
          out.push('| ' + b.headers.map(res).join(' | ') + ' |');
          out.push('| ' + b.headers.map(function () { return '---'; }).join(' | ') + ' |');
          b.rows.forEach(function (r) {
            out.push('| ' + r.map(res).join(' | ') + ' |');
          });
          out.push('');
        } else if (b.type === 'figure') {
          out.push('![' + res(b.caption) + '](' + b.src + ')');
        } else {
          var indent = '  '.repeat(Math.max(0, (b.level || 1) - 1));
          out.push(indent + (b.number ? b.number + ' ' : '') + res(b.text));
        }
      });
      out.push('');
    });

    out.push('**' + res(m.signerName || '').toUpperCase() + '**  ');
    out.push(res(m.signerTitle || ''));
    out.push('');

    var a1 = doc.attachment1 || {};
    out.push('---');
    out.push('');
    out.push('## Attachment 1 — ' + (a1.title || 'GLOSSARY OF REFERENCES AND SUPPORTING INFORMATION').toUpperCase());
    out.push('');
    out.push(res(a1.markdown || ''));
    out.push('');

    (doc.attachments || []).forEach(function (att, idx) {
      var attNum = idx + 2;
      out.push('---');
      out.push('');
      out.push('## Attachment ' + attNum + ' — ' + res(att.title || '').toUpperCase());
      out.push('');
      var attBlocks = assignChapterNumbers('A' + attNum, parseBlocks(att.markdown, { autoNumber: true }));
      attBlocks.forEach(function (b) {
        if (b.type === 'heading') {
          out.push('## ' + res(b.text));
        } else if (b.type === 'table') {
          out.push('');
          out.push('| ' + b.headers.map(res).join(' | ') + ' |');
          out.push('| ' + b.headers.map(function () { return '---'; }).join(' | ') + ' |');
          b.rows.forEach(function (r) {
            out.push('| ' + r.map(res).join(' | ') + ' |');
          });
          out.push('');
        } else if (b.type === 'figure') {
          out.push('![' + res(b.caption) + '](' + b.src + ')');
        } else {
          var indent = '  '.repeat(Math.max(0, (b.level || 1) - 1));
          out.push(indent + (b.number ? b.number + ' ' : '') + res(b.text));
        }
      });
      out.push('');
    });

    return out.join('\n');
  }

  MB.Markdown = {
    parseInline: parseInline,
    parseBlocks: parseBlocks,
    assignChapterNumbers: assignChapterNumbers,
    exportFullMarkdown: exportFullMarkdown
  };
})(window);
