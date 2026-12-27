/**
 * MDGI Builder — Live HTML Document Preview Renderer (Markdown + Auto-Numbering + Tables + Figures + TOC)
 */
(function (global) {
  'use strict';

  var MB = global.MDGIBuilder = global.MDGIBuilder || {};

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function renderInlineHtml(text, res) {
    var tokens = MB.Markdown.parseInline(res(text));
    return tokens.map(function (t) {
      var s = esc(t.text);
      if (t.bold) return '<strong>' + s + '</strong>';
      if (t.italic) return '<em>' + s + '</em>';
      return s;
    }).join('');
  }

  function resolveFigureSrc(src, doc) {
    if (src.indexOf('figure:') === 0) {
      var id = src.slice('figure:'.length);
      return (doc.figures && doc.figures[id] && doc.figures[id].data) || '';
    }
    return src;
  }

  function renderBlocksHtml(blocks, doc, res, figState, isNumbered) {
    return blocks.map(function (b) {
      if (b.type === 'heading') {
        return '<h4 class="mdgi-md-heading">' + renderInlineHtml(b.text, res) + '</h4>';
      }
      if (b.type === 'table') {
        var head = '<thead><tr>' + b.headers.map(function (h) { return '<th>' + renderInlineHtml(h, res) + '</th>'; }).join('') + '</tr></thead>';
        var body = '<tbody>' + b.rows.map(function (r) {
          return '<tr>' + r.map(function (c) { return '<td>' + renderInlineHtml(c, res) + '</td>'; }).join('') + '</tr>';
        }).join('') + '</tbody>';
        return '<table class="mdgi-table">' + head + body + '</table>';
      }
      if (b.type === 'figure') {
        figState.count += 1;
        var figLabel = 'Figure ' + figState.count + (b.caption ? '. ' + res(b.caption) : '');
        figState.tocFigures.push({ label: figLabel, page: figState.currentPage || 2 });
        var imgSrc = resolveFigureSrc(b.src, doc);
        return '<figure class="mdgi-figure">' +
          (imgSrc ? '<img src="' + imgSrc + '" alt="' + esc(b.caption) + '">' : '<div class="muted-note">[Missing image]</div>') +
          '<figcaption class="mdgi-figure-caption">' + esc(figLabel) + '</figcaption>' +
        '</figure>';
      }
      var indentClass = 'mdgi-lvl-' + (b.level || 1);
      var numPrefix = isNumbered && b.number ? '<span class="mdgi-para-num">' + esc(b.number) + '</span> ' : '';
      return '<p class="mdgi-para ' + indentClass + '">' + numPrefix + renderInlineHtml(b.text, res) + '</p>';
    }).join('');
  }

  function extractParaTocTitle(rawText, res) {
    var resolved = res(rawText || '');
    var boldMatch = resolved.match(/^\*\*([^*]+)\*\*/);
    if (boldMatch) return boldMatch[1].trim();
    var plain = resolved.replace(/\*\*|\*/g, '').trim();
    var dotIdx = plain.indexOf('.');
    if (dotIdx > 0 && dotIdx <= 60) return plain.slice(0, dotIdx + 1);
    return plain.length > 55 ? plain.slice(0, 52) + '...' : plain;
  }

  function renderPreview(stageEl, doc) {
    if (!stageEl || !doc) return { approxPages: 1 };

    var m = doc.metadata || {};
    var res = function (s) { return MB.Schema.resolvePlaceholders(s, m); };
    var fullDesig = MB.Schema.buildFullDesignator(m).toUpperCase();
    var shortDesig = MB.Schema.buildShortDesignator(m).toUpperCase();
    var displayDate = MB.Schema.formatDisplayDate(m.date);
    var sealSrc = doc.customSeal || MB.AF_SEAL_DATA_URL || 'assets/af-seal.png';

    var figState = { count: 0, tocFigures: [], currentPage: 1 };
    var chList = doc.chapters || [];
    var attList = doc.attachments || [];
    // TOC sits on Page 1 immediately after masthead/admin; each chapter & attachment starts on its own page
    var totalPages = 1 + chList.length + 1 + attList.length;

    var sigHtml =
      '<div class="mdgi-signature-block">' +
        '<div class="mdgi-sig-name">' + esc(res(m.signerName)) + '</div>' +
        '<div class="mdgi-sig-title">' + esc(res(m.signerTitle)) + '</div>' +
      '</div>';

    function runningHeaderHtml(pageNum) {
      var pubInfo = esc(shortDesig) + '&nbsp;&nbsp;&nbsp;' + esc(displayDate);
      if (pageNum % 2 === 0) {
        return '<div class="mdgi-running-header"><span>' + pageNum + '</span><span>' + pubInfo + '</span></div>';
      }
      return '<div class="mdgi-running-header"><span>' + pubInfo + '</span><span>' + pageNum + '</span></div>';
    }

    var tocEntries = [];

    var chaptersHtml = chList.map(function (ch, idx) {
      var chNum = idx + 1;
      var pageNum = 2 + idx;
      figState.currentPage = pageNum;
      var blocks = MB.Markdown.assignChapterNumbers(chNum, MB.Markdown.parseBlocks(ch.markdown, { autoNumber: true }));
      tocEntries.push({ kind: 'chapter', label: 'Chapter ' + chNum + '—' + res(ch.title || '').toUpperCase(), page: pageNum });
      var isLast = idx === chList.length - 1;
      return (
        '<div class="mdgi-page mdgi-break-page" data-preview-section="chapter:' + esc(ch.id) + '">' +
          runningHeaderHtml(pageNum) +
          '<section class="mdgi-chapter">' +
            '<h2 class="mdgi-chapter-title">Chapter ' + chNum + '</h2>' +
            '<h3 class="mdgi-chapter-subtitle">' + esc(res(ch.title || '').toUpperCase()) + '</h3>' +
            renderBlocksHtml(blocks, doc, res, figState, true) +
          '</section>' +
          (isLast ? sigHtml : '') +
        '</div>'
      );
    }).join('');

    var a1 = doc.attachment1 || {};
    var a1Page = 2 + chList.length;
    figState.currentPage = a1Page;
    tocEntries.push({ kind: 'att', label: 'Attachment 1—' + (a1.title || '').toUpperCase(), page: a1Page });
    var a1Blocks = MB.Markdown.parseBlocks(a1.markdown, { autoNumber: false });
    var a1Html =
      '<div class="mdgi-page mdgi-break-page" data-preview-section="attachment1">' +
        runningHeaderHtml(a1Page) +
        '<h2 class="mdgi-att-title">Attachment 1</h2>' +
        '<h3 class="mdgi-att-subtitle">' + esc((a1.title || 'GLOSSARY OF REFERENCES AND SUPPORTING INFORMATION').toUpperCase()) + '</h3>' +
        renderBlocksHtml(a1Blocks, doc, res, figState, false) +
      '</div>';

    var extraAttsHtml = attList.map(function (att, idx) {
      var attNum = idx + 2;
      var attPage = a1Page + 1 + idx;
      figState.currentPage = attPage;
      tocEntries.push({ kind: 'att', label: 'Attachment ' + attNum + '—' + res(att.title || '').toUpperCase(), page: attPage });
      var attBlocks = MB.Markdown.assignChapterNumbers('A' + attNum, MB.Markdown.parseBlocks(att.markdown, { autoNumber: true }));
      return (
        '<div class="mdgi-page mdgi-break-page" data-preview-section="attachment:' + esc(att.id) + '">' +
          runningHeaderHtml(attPage) +
          '<h2 class="mdgi-att-title">Attachment ' + attNum + '</h2>' +
          '<h3 class="mdgi-att-subtitle">' + esc(res(att.title || '').toUpperCase()) + '</h3>' +
          renderBlocksHtml(attBlocks, doc, res, figState, true) +
        '</div>'
      );
    }).join('');

    var tocHtml = '';
    if (doc.includeToc) {
      var tocRows = tocEntries.map(function (e) {
        var cls = e.kind === 'sub' ? 'mdgi-toc-row mdgi-toc-sub' : 'mdgi-toc-row';
        var lbl = e.kind === 'sub' ? esc(e.label) : '<strong>' + esc(e.label) + '</strong>';
        return '<div class="' + cls + '"><span>' + lbl + '</span><span class="mdgi-toc-dots"></span><span class="mdgi-toc-pg">' + e.page + '</span></div>';
      });
      if (figState.tocFigures.length) {
        tocRows.push('<div class="mdgi-toc-row" style="margin-top:6px;"><strong>Figures</strong></div>');
        figState.tocFigures.forEach(function (fl) {
          tocRows.push('<div class="mdgi-toc-row mdgi-toc-sub"><span>' + esc(fl.label) + '</span><span class="mdgi-toc-dots"></span><span class="mdgi-toc-pg">' + fl.page + '</span></div>');
        });
      }
      tocHtml = '<div class="mdgi-toc"><h4>TABLE OF CONTENTS</h4>' + tocRows.join('') + '</div>';
    }

    var summaryHtml = m.summaryOfChanges && m.summaryOfChanges.trim()
      ? '<div class="mdgi-summary-changes"><strong>SUMMARY OF CHANGES</strong><p>' + esc(res(m.summaryOfChanges)) + '</p></div>'
      : '';

    var page1Html =
      '<div class="mdgi-page" data-preview-section="metadata">' +
        '<div class="mdgi-masthead">' +
          '<div class="mdgi-masthead-left">' +
            '<div class="mdgi-authority">' + esc((m.commandAuthority || 'BY ORDER OF THE COMMANDER').toUpperCase()) + '</div>' +
            '<div class="mdgi-parent-unit">' + esc((m.parentUnit || '').toUpperCase()) + '</div>' +
            '<img class="mdgi-af-seal" src="' + sealSrc + '" alt="United States Air Force Seal">' +
          '</div>' +
          '<div class="mdgi-masthead-right">' +
            '<div class="mdgi-desig">' + esc(fullDesig) + '</div>' +
            '<div class="mdgi-date">' + esc(displayDate) + '</div>' +
            '<div class="mdgi-category">' + esc(m.category || 'Medical') + '</div>' +
            '<div class="mdgi-title">' + esc((m.title || '').toUpperCase()) + '</div>' +
          '</div>' +
        '</div>' +
        (m.complianceMandatory ? '<div class="mdgi-compliance-banner">COMPLIANCE WITH THIS PUBLICATION IS MANDATORY</div>' : '') +
        '<div class="mdgi-admin-block">' +
          '<div class="mdgi-admin-row"><strong>ACCESSIBILITY:</strong> ' + esc(res(m.accessibility)) + '</div>' +
          '<div class="mdgi-admin-row"><strong>RELEASABILITY:</strong> ' + esc(res(m.releasability)) + '</div>' +
          '<div class="mdgi-admin-grid">' +
            '<div><strong>OPR:</strong> ' + esc(res(m.opr)) + '</div>' +
            '<div><strong>Certified by:</strong> ' + esc(res(m.certifiedBy)) + '</div>' +
            '<div><strong>Supersedes:</strong> ' + esc(res(m.supersedes)) + '</div>' +
            '<div><strong>Pages:</strong> ' + totalPages + '</div>' +
          '</div>' +
        '</div>' +
        '<div class="mdgi-boilerplate">' +
          '<p>' + esc(res(m.implementingStatement)) + ' ' + esc(res(m.recordsDisposition)) + ' ' + esc(res(m.dafForm847)) + '</p>' +
        '</div>' +
        summaryHtml +
        tocHtml +
        (chList.length === 0 ? sigHtml : '') +
      '</div>';

    stageEl.innerHTML = page1Html + chaptersHtml + a1Html + extraAttsHtml;
    return { approxPages: totalPages };
  }

  MB.Renderer = {
    renderPreview: renderPreview
  };
})(window);
