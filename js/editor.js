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

  function wrapSelection(textarea, marker) {
    var start = textarea.selectionStart || 0;
    var end = textarea.selectionEnd || 0;
    var val = textarea.value;
    var mLen = marker.length;

    // If no text is selected, check if cursor is inside a word; if so, wrap that word.
    // Otherwise, insert empty markers and place cursor right between them so user can type immediately.
    if (start === end) {
      var left = start;
      var right = end;
      while (left > 0 && /[A-Za-z0-9_-]/.test(val[left - 1])) left--;
      while (right < val.length && /[A-Za-z0-9_-]/.test(val[right])) right++;
      if (right > left) {
        start = left;
        end = right;
      } else {
        textarea.value = val.slice(0, start) + marker + marker + val.slice(end);
        textarea.selectionStart = textarea.selectionEnd = start + mLen;
        textarea.focus();
        textarea.dispatchEvent(new Event('input', { bubbles: true }));
        return;
      }
    }

    var sel = val.slice(start, end);
    if (sel.startsWith(marker) && sel.endsWith(marker) && sel.length >= mLen * 2) {
      var unwrapped = sel.slice(mLen, sel.length - mLen);
      textarea.value = val.slice(0, start) + unwrapped + val.slice(end);
      textarea.selectionStart = start;
      textarea.selectionEnd = start + unwrapped.length;
    } else if (
      start >= mLen &&
      val.slice(start - mLen, start) === marker &&
      val.slice(end, end + mLen) === marker
    ) {
      textarea.value = val.slice(0, start - mLen) + sel + val.slice(end + mLen);
      textarea.selectionStart = start - mLen;
      textarea.selectionEnd = end - mLen;
    } else {
      textarea.value = val.slice(0, start) + marker + sel + marker + val.slice(end);
      textarea.selectionStart = start + mLen;
      textarea.selectionEnd = end + mLen;
    }
    textarea.focus();
    textarea.dispatchEvent(new Event('input', { bubbles: true }));
  }

  function indentSelectedLines(textarea, outdent) {
    var val = textarea.value;
    var start = textarea.selectionStart || 0;
    var end = textarea.selectionEnd || 0;
    var lineStart = val.lastIndexOf('\n', start - 1) + 1;
    var lineEnd = val.indexOf('\n', end);
    if (lineEnd === -1) lineEnd = val.length;
    var block = val.slice(lineStart, lineEnd);
    var lines = block.split('\n');
    var updated = lines.map(function (ln) {
      if (!ln.trim()) return ln;
      if (/^#{1,4}\s+/.test(ln.trim())) return ln;
      var m = ln.match(/^(\s*)(-{1,4})\s*(.*)$/);
      var curLvl = 1;
      var content = ln.trim();
      if (m) {
        var spaces = m[1].replace(/\t/g, '  ').length;
        var dashes = m[2].length;
        curLvl = dashes > 1 ? dashes : (Math.floor(spaces / 2) + 1);
        curLvl = Math.max(1, Math.min(4, curLvl));
        content = m[3];
      } else if (!outdent) {
        return '- ' + content;
      }
      var nextLvl = outdent ? Math.max(1, curLvl - 1) : Math.min(4, curLvl + 1);
      return '  '.repeat(nextLvl - 1) + '- ' + content;
    }).join('\n');
    textarea.value = val.slice(0, lineStart) + updated + val.slice(lineEnd);
    textarea.selectionStart = lineStart;
    textarea.selectionEnd = lineStart + updated.length;
    textarea.focus();
    textarea.dispatchEvent(new Event('input', { bubbles: true }));
  }

  function bindMarkdownToolbar(container, textarea, doc, onChange) {
    textarea.addEventListener('keydown', function (e) {
      if (e.key === 'Tab') {
        e.preventDefault();
        indentSelectedLines(textarea, e.shiftKey);
        return;
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'b') {
        e.preventDefault();
        wrapSelection(textarea, '**', 'bold text');
        return;
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'i') {
        e.preventDefault();
        wrapSelection(textarea, '*', 'italic text');
        return;
      }
      if (e.key === 'Enter' && !e.shiftKey) {
        var pos = textarea.selectionStart || 0;
        var val = textarea.value;
        var lineStart = val.lastIndexOf('\n', pos - 1) + 1;
        var curLine = val.slice(lineStart, pos);
        var m = curLine.match(/^(\s*-\s+)(.*)$/);
        if (m) {
          e.preventDefault();
          if (!m[2].trim()) {
            // Empty bullet: clear it
            textarea.value = val.slice(0, lineStart) + val.slice(pos);
            textarea.selectionStart = textarea.selectionEnd = lineStart;
          } else {
            var insert = '\n' + m[1];
            textarea.value = val.slice(0, pos) + insert + val.slice(textarea.selectionEnd || pos);
            textarea.selectionStart = textarea.selectionEnd = pos + insert.length;
          }
          textarea.dispatchEvent(new Event('input', { bubbles: true }));
        }
      }
    });

    container.querySelectorAll('[data-md-insert]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var kind = btn.getAttribute('data-md-insert');
        if (kind === 'l1') insertAtCursor(textarea, '\n- **Heading.** ');
        else if (kind === 'indent') indentSelectedLines(textarea, false);
        else if (kind === 'outdent') indentSelectedLines(textarea, true);
        else if (kind === 'heading') insertAtCursor(textarea, '\n## ');
        else if (kind === 'bold') wrapSelection(textarea, '**', 'bold text');
        else if (kind === 'italic') wrapSelection(textarea, '*', 'italic text');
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

  function toolbarHtml(showLevels, showHeading) {
    return (
      '<div class="md-toolbar">' +
        (showLevels
          ? '<button type="button" class="btn btn-ghost btn-xs" data-md-insert="l1" title="Add paragraph (-)">+ Para</button>' +
            '<button type="button" class="btn btn-ghost btn-xs" data-md-insert="indent" title="Indent level (Tab)">&#8594; Indent</button>' +
            '<button type="button" class="btn btn-ghost btn-xs" data-md-insert="outdent" title="Outdent level (Shift+Tab)">&#8592; Outdent</button>'
          : '') +
        (showHeading
          ? '<button type="button" class="btn btn-ghost btn-xs" data-md-insert="heading" title="Add section heading (##)">H2</button>'
          : '') +
        '<button type="button" class="btn btn-ghost btn-xs" data-md-insert="bold" title="Bold selection (Ctrl/Cmd+B)"><strong>B</strong></button>' +
        '<button type="button" class="btn btn-ghost btn-xs" data-md-insert="italic" title="Italic selection (Ctrl/Cmd+I)"><em>I</em></button>' +
        '<button type="button" class="btn btn-ghost btn-xs" data-md-insert="table" title="Insert Markdown table">+ Table</button>' +
        '<button type="button" class="btn btn-ghost btn-xs" data-md-insert="image" title="Upload image as numbered Figure">+ Image (Figure)</button>' +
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
        hint: 'Use ## or ### for section headings, and dashes (-, Tab/Shift+Tab) for indented paragraphs, **bold**, *italic*, tables, and figures.',
        showLevels: true,
        showHeading: true,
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
        var attNum = attIdx + 2;
        renderMarkdownSectionEditor(container, doc, {
          heading: 'Attachment ' + attNum,
          titleValue: att.title,
          markdownValue: att.markdown,
          hint: 'Use dashes for automatic numbering: "-" = A' + attNum + '.1., "  -" or "--" = A' + attNum + '.1.1., "    -" or "---" = A' + attNum + '.1.1.1. Use ## or ### for section headings, **bold**, *italic*, pipe tables, and figures.',
          showLevels: true,
          showHeading: true,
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
        toolbarHtml(cfg.showLevels, cfg.showHeading) +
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
    var catOpts = (MB.Schema.FUNCTIONAL_CATEGORIES || []).map(function (c) {
      var sel = m.category === c.label ? ' selected' : '';
      return '<option value="' + esc(c.label) + '"' + sel + '>' + esc(c.series + ' — ' + c.label) + '</option>';
    }).join('');
    container.innerHTML =
      '<div class="editor-card">' +
        '<div class="editor-card-header"><h3>Page 1 Masthead &amp; Administrative Block</h3></div>' +
        '<div class="form-grid">' +
          fieldInput('Command Authority', 'commandAuthority', m.commandAuthority, 'BY ORDER OF THE COMMANDER') +
          fieldInput('Unit Long Name (auto-replaces placeholders)', 'parentUnit', m.parentUnit, 'e.g., 6th Medical Group') +
          fieldInput('Unit Short Name (used in top-right & placeholders)', 'unitCode', m.unitCode, 'e.g., Kirtland MDG') +
          fieldInput('Series Number', 'seriesNumber', m.seriesNumber, '[44-XXX]') +
          '<div class="form-field"><label>Publication Date</label><input type="date" data-meta="date" value="' + esc(m.date) + '"></div>' +
          '<div class="form-field"><label>Functional Category (DAFMAN 90-161 Table A2.1)</label><select data-meta="category">' + catOpts + '</select></div>' +
          '<div class="form-field form-field-full"><label>Instruction Title (displayed in ALL CAPS)</label><input type="text" data-meta="title" value="' + esc(m.title) + '"></div>' +
          '<div class="form-field form-field-full"><label>Page 1 Emblem (defaults to USAF Seal; 1.05" &times; 1.05")</label>' +
            '<div style="display:flex;gap:8px;align-items:center;">' +
              '<button type="button" class="btn btn-secondary btn-sm" id="btnUploadSeal">Upload Unit Emblem (PNG/JPG)</button>' +
              (doc.customSeal ? '<button type="button" class="btn btn-ghost btn-sm" id="btnResetSeal">Reset to AF Seal</button>' : '<span class="muted-note" style="font-size:12px;">Using default USAF Seal</span>') +
            '</div>' +
          '</div>' +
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
      var evt = el.tagName === 'SELECT' ? 'change' : 'input';
      el.addEventListener(evt, function () {
        doc.metadata[el.getAttribute('data-meta')] = el.value;
        onChange();
      });
    });
    var btnUploadSeal = container.querySelector('#btnUploadSeal');
    if (btnUploadSeal) {
      btnUploadSeal.addEventListener('click', function () {
        var inp = document.getElementById('hiddenSealFileInput');
        if (!inp) return;
        inp.onchange = function (e) {
          var file = e.target.files && e.target.files[0];
          if (!file) return;
          var reader = new FileReader();
          reader.onload = function () {
            doc.customSeal = reader.result;
            onChange();
            renderMetadataEditor(container, doc, onChange);
          };
          reader.readAsDataURL(file);
          inp.value = '';
        };
        inp.click();
      });
    }
    var btnResetSeal = container.querySelector('#btnResetSeal');
    if (btnResetSeal) {
      btnResetSeal.addEventListener('click', function () {
        doc.customSeal = '';
        onChange();
        renderMetadataEditor(container, doc, onChange);
      });
    }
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
