/**
 * MDGI Builder — Markdown-First Section & Metadata Editor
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

  function insertAtCursor(textarea, snippet) {
    var start = textarea.selectionStart || 0;
    var end = textarea.selectionEnd || 0;
    var val = textarea.value;
    textarea.value = val.slice(0, start) + snippet + val.slice(end);
    textarea.selectionStart = textarea.selectionEnd = start + snippet.length;
    textarea.focus();
    textarea.dispatchEvent(new Event('input', { bubbles: true }));
  }

  function bindMarkdownToolbar(container, textarea, doc, onChange) {
    container.querySelectorAll('[data-md-insert]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var kind = btn.getAttribute('data-md-insert');
        if (kind === 'l1') insertAtCursor(textarea, '\n- **Heading.** ');
        else if (kind === 'l2') insertAtCursor(textarea, '\n  - **Sub-heading.** ');
        else if (kind === 'l3') insertAtCursor(textarea, '\n    - **Detail.** ');
        else if (kind === 'bold') insertAtCursor(textarea, '**bold text**');
        else if (kind === 'italic') insertAtCursor(textarea, '*italic text*');
        else if (kind === 'table') {
          insertAtCursor(textarea, '\n\n| Column 1 | Column 2 | Column 3 |\n| --- | --- | --- |\n| Value 1 | Value 2 | Value 3 |\n');
        } else if (kind === 'image') {
          var fileInput = document.getElementById('hiddenFigureFileInput');
          if (!fileInput) return;
          fileInput.onchange = function (e) {
            var file = e.target.files && e.target.files[0];
            if (!file) return;
            var reader = new FileReader();
            reader.onload = function () {
              doc.figures = doc.figures || {};
              var figId = MB.Schema.uid('fig');
              doc.figures[figId] = { data: reader.result, name: file.name };
              var cap = file.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ');
              insertAtCursor(textarea, '\n\n![' + cap + '](figure:' + figId + ')\n');
              onChange();
            };
            reader.readAsDataURL(file);
            fileInput.value = '';
          };
          fileInput.click();
        }
      });
    });
  }

  function toolbarHtml(showLevels) {
    return (
      '<div class="md-toolbar">' +
        (showLevels
          ? '<button type="button" class="btn btn-ghost btn-xs" data-md-insert="l1" title="Level 1 paragraph (-)">- Para</button>' +
            '<button type="button" class="btn btn-ghost btn-xs" data-md-insert="l2" title="Level 2 sub-paragraph (  -)">-- Sub</button>' +
            '<button type="button" class="btn btn-ghost btn-xs" data-md-insert="l3" title="Level 3 detail (    -)">--- Detail</button>'
          : '') +
        '<button type="button" class="btn btn-ghost btn-xs" data-md-insert="bold"><strong>B</strong></button>' +
        '<button type="button" class="btn btn-ghost btn-xs" data-md-insert="italic"><em>I</em></button>' +
        '<button type="button" class="btn btn-ghost btn-xs" data-md-insert="table">+ Table</button>' +
        '<button type="button" class="btn btn-ghost btn-xs" data-md-insert="image">+ Image (Figure)</button>' +
      '</div>'
    );
  }

  function renderEditor(container, doc, activeSection, onChange, onSelectSection) {
    if (!container) return;

    if (activeSection === 'metadata') {
      renderMetadataEditor(container, doc, onChange);
      return;
    }

    if (activeSection === 'attachment1') {
      renderMarkdownSectionEditor(container, doc, {
        heading: 'Attachment 1 — Glossary of References & Supporting Information',
        titleValue: doc.attachment1.title,
        markdownValue: doc.attachment1.markdown,
        hint: 'Use ### References, ### Prescribed Forms, ### Adopted Forms, ### Abbreviations and Acronyms, and ### Terms with dash bullets (-).',
        showLevels: false,
        onTitle: function (v) { doc.attachment1.title = v; onChange(); },
        onMarkdown: function (v) { doc.attachment1.markdown = v; onChange(); }
      }, onChange);
      return;
    }

    if (activeSection.indexOf('chapter:') === 0) {
      var chId = activeSection.slice('chapter:'.length);
      var chIdx = (doc.chapters || []).findIndex(function (c) { return c.id === chId; });
      if (chIdx >= 0) {
        var ch = doc.chapters[chIdx];
        renderMarkdownSectionEditor(container, doc, {
          heading: 'Chapter ' + (chIdx + 1),
          titleValue: ch.title,
          markdownValue: ch.markdown,
          hint: 'Use dashes for automatic decimal numbering: "-" = ' + (chIdx + 1) + '.1., "  -" or "--" = ' + (chIdx + 1) + '.1.1., "    -" or "---" = ' + (chIdx + 1) + '.1.1.1. Tables and Figures are numbered and added to the TOC automatically.',
          showLevels: true,
          canDelete: doc.chapters.length > 1,
          deleteLabel: 'Delete Chapter',
          onTitle: function (v) { ch.title = v; onChange(); },
          onMarkdown: function (v) { ch.markdown = v; onChange(); },
          onDelete: function () { doc.chapters.splice(chIdx, 1); onChange(); onSelectSection('metadata'); }
        }, onChange);
        return;
      }
    }

    if (activeSection.indexOf('attachment:') === 0) {
      var attId = activeSection.slice('attachment:'.length);
      var attIdx = (doc.attachments || []).findIndex(function (a) { return a.id === attId; });
      if (attIdx >= 0) {
        var att = doc.attachments[attIdx];
        renderMarkdownSectionEditor(container, doc, {
          heading: 'Attachment ' + (attIdx + 2),
          titleValue: att.title,
          markdownValue: att.markdown,
          hint: 'Author in Markdown: headings (###), dash lists (-), **bold**, *italic*, pipe tables, and images (auto-numbered as Figure X).',
          showLevels: false,
          canDelete: true,
          deleteLabel: 'Delete Attachment',
          onTitle: function (v) { att.title = v; onChange(); },
          onMarkdown: function (v) { att.markdown = v; onChange(); },
          onDelete: function () { doc.attachments.splice(attIdx, 1); onChange(); onSelectSection('attachment1'); }
        }, onChange);
        return;
      }
    }

    renderMetadataEditor(container, doc, onChange);
  }

  function renderMarkdownSectionEditor(container, doc, cfg, onChange) {
    container.innerHTML =
      '<div class="editor-card">' +
        '<div class="editor-card-header">' +
          '<h3>' + esc(cfg.heading) + '</h3>' +
          (cfg.canDelete ? '<button type="button" class="btn btn-ghost btn-sm btn-danger-text" id="btnDeleteSec">' + esc(cfg.deleteLabel) + '</button>' : '') +
        '</div>' +
        '<div class="form-field">' +
          '<label>Title (displayed in ALL CAPS)</label>' +
          '<input type="text" id="secTitleInput" value="' + esc(cfg.titleValue) + '">' +
        '</div>' +
        '<div class="md-hint">' + esc(cfg.hint) + '</div>' +
        toolbarHtml(cfg.showLevels) +
        '<textarea id="secMarkdownInput" class="md-editor-area" rows="18" spellcheck="true">' + esc(cfg.markdownValue) + '</textarea>' +
      '</div>';

    var titleEl = container.querySelector('#secTitleInput');
    var mdEl = container.querySelector('#secMarkdownInput');
    titleEl.addEventListener('input', function () { cfg.onTitle(titleEl.value); });
    mdEl.addEventListener('input', function () { cfg.onMarkdown(mdEl.value); });
    bindMarkdownToolbar(container, mdEl, doc, onChange);

    var delBtn = container.querySelector('#btnDeleteSec');
    if (delBtn && cfg.onDelete) delBtn.addEventListener('click', cfg.onDelete);
  }

  function renderMetadataEditor(container, doc, onChange) {
    var m = doc.metadata;
    container.innerHTML =
      '<div class="editor-card">' +
        '<div class="editor-card-header"><h3>Page 1 Masthead &amp; Administrative Block</h3></div>' +
        '<div class="form-grid">' +
          fieldInput('Command Authority', 'commandAuthority', m.commandAuthority, 'BY ORDER OF THE COMMANDER') +
          fieldInput('Unit Long Name (auto-replaces placeholders)', 'parentUnit', m.parentUnit, 'e.g., 6th Medical Group') +
          fieldInput('Unit Short Name (auto-replaces placeholders)', 'unitCode', m.unitCode, 'e.g., 6 MDG') +
          fieldInput('Series Number', 'seriesNumber', m.seriesNumber, '[44-XXX]') +
          '<div class="form-field"><label>Publication Date</label><input type="date" data-meta="date" value="' + esc(m.date) + '"></div>' +
          fieldInput('Functional Category', 'category', m.category, 'Medical') +
          '<div class="form-field form-field-full"><label>Instruction Title (displayed in ALL CAPS)</label><input type="text" data-meta="title" value="' + esc(m.title) + '"></div>' +
          '<div class="form-field form-field-full"><label class="checkbox-label"><input type="checkbox" data-meta-bool="complianceMandatory"' + (m.complianceMandatory ? ' checked' : '') + '> Include <strong>COMPLIANCE WITH THIS PUBLICATION IS MANDATORY</strong> banner</label></div>' +
          '<div class="form-field form-field-full"><label class="checkbox-label"><input type="checkbox" data-doc-bool="includeToc"' + (doc.includeToc ? ' checked' : '') + '> Include automatic Table of Contents (Chapters, Figures &amp; Attachments)</label></div>' +
        '</div>' +
      '</div>' +

      '<div class="editor-card">' +
        '<div class="editor-card-header"><h3>Administrative &amp; OPR Metadata</h3></div>' +
        '<div class="form-grid">' +
          fieldInput('OPR', 'opr', m.opr, '[XX MDG/SGO]') +
          fieldInput('Certified by', 'certifiedBy', m.certifiedBy, '[XX MDG/CC]') +
          '<div class="form-field form-field-full"><label>Supersedes</label><input type="text" data-meta="supersedes" value="' + esc(m.supersedes) + '"></div>' +
          fieldTextarea('Accessibility', 'accessibility', m.accessibility, 2) +
          fieldTextarea('Releasability', 'releasability', m.releasability, 2) +
          fieldTextarea('Implementing & Applicability Statement', 'implementingStatement', m.implementingStatement, 2) +
          fieldTextarea('Records Disposition (AFI 33-322)', 'recordsDisposition', m.recordsDisposition, 3) +
          fieldTextarea('DAF Form 847 Routing', 'dafForm847', m.dafForm847, 2) +
          fieldTextarea('Summary of Changes (optional — leave blank for new publications)', 'summaryOfChanges', m.summaryOfChanges, 2) +
        '</div>' +
      '</div>' +

      '<div class="editor-card">' +
        '<div class="editor-card-header"><h3>Commander / Approval Signature Block</h3></div>' +
        '<div class="form-grid">' +
          fieldInput('Signer Name, Rank, Service, Corps', 'signerName', m.signerName, '[FIRST M. LAST, Col, USAF, MC]') +
          fieldInput('Signer Title', 'signerTitle', m.signerTitle, '[Commander, XXth Medical Group]') +
        '</div>' +
      '</div>';

    container.querySelectorAll('[data-meta]').forEach(function (el) {
      el.addEventListener('input', function () {
        doc.metadata[el.getAttribute('data-meta')] = el.value;
        onChange();
      });
    });
    container.querySelectorAll('[data-meta-bool]').forEach(function (el) {
      el.addEventListener('change', function () {
        doc.metadata[el.getAttribute('data-meta-bool')] = el.checked;
        onChange();
      });
    });
    container.querySelectorAll('[data-doc-bool]').forEach(function (el) {
      el.addEventListener('change', function () {
        doc[el.getAttribute('data-doc-bool')] = el.checked;
        onChange();
      });
    });
  }

  function fieldInput(label, key, val, placeholder) {
    return '<div class="form-field"><label>' + esc(label) + '</label><input type="text" data-meta="' + esc(key) + '" value="' + esc(val) + '" placeholder="' + esc(placeholder || '') + '"></div>';
  }

  function fieldTextarea(label, key, val, rows) {
    return '<div class="form-field form-field-full"><label>' + esc(label) + '</label><textarea rows="' + (rows || 2) + '" data-meta="' + esc(key) + '">' + esc(val) + '</textarea></div>';
  }

  MB.Editor = {
    renderEditor: renderEditor
  };
})(window);
