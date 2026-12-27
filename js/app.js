/**
 * MDGI Builder — Pure Vanilla UI Controller (Zero-Build, 100% Offline)
 */
(function (global) {
  'use strict';

  var MB = global.MDGIBuilder = global.MDGIBuilder || {};

  var state = {
    doc: null,
    activeSection: 'metadata',
    dirty: false,
    reviewFilter: 'all',
    lastReview: null
  };

  function $(id) { return document.getElementById(id); }

  function showToast(msg) {
    var c = $('toastContainer');
    if (!c) return;
    var el = document.createElement('div');
    el.className = 'toast';
    el.textContent = msg;
    c.appendChild(el);
    setTimeout(function () {
      if (el.parentNode) el.parentNode.removeChild(el);
    }, 3200);
  }

  function applyPreviewZoom() {
    var sel = $('previewZoomSelect');
    var stage = $('previewStage');
    var scroll = $('previewScroll');
    if (!sel || !stage || !scroll) return;
    var val = sel.value;
    var scale = 0.92;
    if (val === 'fit') {
      var avail = Math.max(320, scroll.clientWidth - 36);
      scale = Math.min(1.25, Math.max(0.45, avail / 816));
    } else {
      scale = parseFloat(val) || 0.92;
    }
    stage.style.transform = 'scale(' + scale.toFixed(3) + ')';
    stage.style.transformOrigin = 'top center';
  }

  function scrollPreviewToSection(secId) {
    var stage = $('previewStage');
    var scrollBox = $('previewScroll');
    if (!stage || !scrollBox || !secId) return;
    var target = stage.querySelector('[data-preview-section="' + CSS.escape(secId) + '"]');
    if (!target) return;
    var boxRect = scrollBox.getBoundingClientRect();
    var targetRect = target.getBoundingClientRect();
    var nextTop = scrollBox.scrollTop + (targetRect.top - boxRect.top) - 16;
    scrollBox.scrollTo({ top: Math.max(0, nextTop), behavior: 'smooth' });
  }

  function updateStatusPill() {
    var txt = $('draftStatusText');
    if (txt) txt.textContent = state.dirty ? 'Unsaved edits' : 'Saved';
  }

  function renderOutline() {
    var nav = $('outlineNav');
    if (!nav || !state.doc) return;
    var items = [{ id: 'metadata', label: 'Page 1 Masthead & Admin' }];
    (state.doc.chapters || []).forEach(function (ch, idx) {
      items.push({ id: 'chapter:' + ch.id, label: 'Chapter ' + (idx + 1) + ' — ' + (ch.title || 'Untitled') });
    });
    items.push({ id: 'attachment1', label: 'Attachment 1 — Glossary & Refs' });
    (state.doc.attachments || []).forEach(function (att, idx) {
      items.push({ id: 'attachment:' + att.id, label: 'Attachment ' + (idx + 2) + ' — ' + (att.title || 'Untitled') });
    });

    nav.innerHTML = items.map(function (it) {
      var active = state.activeSection === it.id ? ' is-active' : '';
      var isChapter = it.id.indexOf('chapter:') === 0;
      var isAttachment = it.id.indexOf('attachment:') === 0;
      var dragAttrs = isChapter
        ? ' draggable="true" data-ch-id="' + it.id.slice('chapter:'.length) + '"'
        : (isAttachment ? ' draggable="true" data-att-id="' + it.id.slice('attachment:'.length) + '"' : '');
      var handle = isChapter
        ? '<span class="outline-drag-handle" title="Drag to reorder chapter">&#8942;&#8942;</span>'
        : (isAttachment ? '<span class="outline-drag-handle" title="Drag to reorder attachment">&#8942;&#8942;</span>' : '');
      return '<button type="button" class="outline-item' + active + '" data-sec="' + it.id + '"' + dragAttrs + '>' + handle + it.label.replace(/</g, '&lt;') + '</button>';
    }).join('') +
      '<div style="padding:8px 10px;"><button type="button" class="btn btn-ghost btn-xs" id="btnAddAttachmentQuick">+ Add Attachment</button></div>';

    var draggedChId = null;
    nav.querySelectorAll('[data-ch-id]').forEach(function (btn) {
      btn.addEventListener('dragstart', function (e) {
        draggedChId = btn.getAttribute('data-ch-id');
        btn.classList.add('is-dragging');
        if (e.dataTransfer) {
          e.dataTransfer.effectAllowed = 'move';
          e.dataTransfer.setData('text/plain', draggedChId);
        }
      });
      btn.addEventListener('dragover', function (e) {
        e.preventDefault();
        if (draggedChId && draggedChId !== btn.getAttribute('data-ch-id')) {
          btn.classList.add('is-drag-over');
        }
      });
      btn.addEventListener('dragleave', function () {
        btn.classList.remove('is-drag-over');
      });
      btn.addEventListener('drop', function (e) {
        e.preventDefault();
        btn.classList.remove('is-drag-over');
        var targetId = btn.getAttribute('data-ch-id');
        if (!draggedChId || draggedChId === targetId) return;
        var list = state.doc.chapters || [];
        var fromIdx = list.findIndex(function (c) { return c.id === draggedChId; });
        var toIdx = list.findIndex(function (c) { return c.id === targetId; });
        if (fromIdx < 0 || toIdx < 0) return;
        var moved = list.splice(fromIdx, 1)[0];
        list.splice(toIdx, 0, moved);
        onDocChanged();
        if (state.activeSection.indexOf('chapter:') === 0) {
          MB.Editor.renderEditor($('editorMain'), state.doc, state.activeSection, onDocChanged, selectSection);
        }
        showToast('Reordered chapters.');
      });
      btn.addEventListener('dragend', function () {
        draggedChId = null;
        nav.querySelectorAll('.outline-item').forEach(function (el) {
          el.classList.remove('is-dragging', 'is-drag-over');
        });
      });
    });

    var draggedAttId = null;
    nav.querySelectorAll('[data-att-id]').forEach(function (btn) {
      btn.addEventListener('dragstart', function (e) {
        draggedAttId = btn.getAttribute('data-att-id');
        btn.classList.add('is-dragging');
        if (e.dataTransfer) {
          e.dataTransfer.effectAllowed = 'move';
          e.dataTransfer.setData('text/plain', draggedAttId);
        }
      });
      btn.addEventListener('dragover', function (e) {
        e.preventDefault();
        if (draggedAttId && draggedAttId !== btn.getAttribute('data-att-id')) {
          btn.classList.add('is-drag-over');
        }
      });
      btn.addEventListener('dragleave', function () {
        btn.classList.remove('is-drag-over');
      });
      btn.addEventListener('drop', function (e) {
        e.preventDefault();
        btn.classList.remove('is-drag-over');
        var targetId = btn.getAttribute('data-att-id');
        if (!draggedAttId || draggedAttId === targetId) return;
        var list = state.doc.attachments || [];
        var fromIdx = list.findIndex(function (a) { return a.id === draggedAttId; });
        var toIdx = list.findIndex(function (a) { return a.id === targetId; });
        if (fromIdx < 0 || toIdx < 0) return;
        var moved = list.splice(fromIdx, 1)[0];
        list.splice(toIdx, 0, moved);
        onDocChanged();
        if (state.activeSection.indexOf('attachment:') === 0) {
          MB.Editor.renderEditor($('editorMain'), state.doc, state.activeSection, onDocChanged, selectSection);
        }
        showToast('Reordered attachments.');
      });
      btn.addEventListener('dragend', function () {
        draggedAttId = null;
        nav.querySelectorAll('.outline-item').forEach(function (el) {
          el.classList.remove('is-dragging', 'is-drag-over');
        });
      });
    });

    nav.querySelectorAll('[data-sec]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        selectSection(btn.getAttribute('data-sec'));
      });
    });

    var btnAddAtt = $('btnAddAttachmentQuick');
    if (btnAddAtt) {
      btnAddAtt.addEventListener('click', function () {
        var newAtt = { id: MB.Schema.uid('att'), title: 'NEW ATTACHMENT', markdown: '- ' };
        state.doc.attachments.push(newAtt);
        onDocChanged();
        selectSection('attachment:' + newAtt.id);
      });
    }
  }

  function selectSection(secId) {
    state.activeSection = secId;
    renderOutline();
    MB.Editor.renderEditor($('editorMain'), state.doc, state.activeSection, onDocChanged, selectSection);
    scrollPreviewToSection(secId);
  }

  function refreshPreviewAndReview() {
    var res = MB.Renderer.renderPreview($('previewStage'), state.doc);
    var approxEl = $('previewApproxPages');
    if (approxEl) approxEl.textContent = '~' + res.approxPages + ' pages';

    var rev = MB.Rules.evaluate(state.doc);
    state.lastReview = rev;
    var badges = $('topbarReviewBadges');
    if (badges) {
      badges.innerHTML =
        (rev.counts.error ? '<span class="badge-err">' + rev.counts.error + 'E</span>' : '') +
        (rev.counts.warning ? '<span class="badge-warn">' + rev.counts.warning + 'W</span>' : '') +
        (rev.counts.question ? '<span class="badge-q">' + rev.counts.question + 'Q</span>' : '');
    }
    renderReviewDrawer();
  }

  function renderReviewDrawer() {
    var list = $('reviewFindingsList');
    var meta = $('reviewRegistryMeta');
    if (!list || !state.lastReview) return;
    if (meta) meta.textContent = state.lastReview.registryVersion;
    var filtered = state.lastReview.findings.filter(function (f) {
      return state.reviewFilter === 'all' || f.severity === state.reviewFilter;
    });
    if (!filtered.length) {
      list.innerHTML = '<div class="review-empty">No findings for this filter.</div>';
      return;
    }
    list.innerHTML = filtered.map(function (f) {
      return '<div class="review-item review-' + f.severity + '">' +
        '<strong>[' + f.severity.toUpperCase() + ']</strong> ' + f.message.replace(/</g, '&lt;') +
        ' <span class="review-ref">(' + f.reference + ')</span>' +
        '</div>';
    }).join('');
  }

  function onDocChanged() {
    state.dirty = true;
    updateStatusPill();
    MB.Storage.saveLocalRecovery(state.doc);
    renderOutline();
    refreshPreviewAndReview();
  }

  function openModal(title, bodyHtml, footerHtml) {
    $('modalTitle').textContent = title;
    $('modalBody').innerHTML = bodyHtml;
    $('modalFooter').innerHTML = footerHtml || '<button type="button" class="btn btn-primary" id="btnModalOk">Close</button>';
    $('modalBackdrop').hidden = false;
    var ok = $('btnModalOk');
    if (ok) ok.addEventListener('click', closeModal);
  }

  function closeModal() {
    $('modalBackdrop').hidden = true;
  }

  function bindEvents() {
    var btnVer = $('btnVersionChangelog');
    if (btnVer) {
      if (MB.APP_VERSION) btnVer.textContent = 'v' + MB.APP_VERSION;
      btnVer.addEventListener('click', function () {
        var entries = (MB.CHANGELOG || []).map(function (rel) {
          var lis = (rel.items || []).map(function (it) {
            return '<li>' + it.replace(/</g, '&lt;') + '</li>';
          }).join('');
          return '<div style="margin-bottom:14px;">' +
            '<div style="font-weight:700;color:#0f2238;margin-bottom:4px;">v' + rel.version + ' <span style="font-weight:400;color:#68788c;font-size:12px;">(' + rel.date + ')</span></div>' +
            '<ul style="margin:0 0 0 18px;font-size:13px;line-height:1.45;">' + lis + '</ul>' +
            '</div>';
        }).join('');
        openModal('MDGI Builder Changelog (v' + (MB.APP_VERSION || '2.1.0') + ')', entries);
      });
    }

    $('btnCloseModal').addEventListener('click', closeModal);
    $('modalBackdrop').addEventListener('click', function (e) {
      if (e.target === $('modalBackdrop')) closeModal();
    });

    $('btnAddChapterQuick').addEventListener('click', function () {
      var ch = { id: MB.Schema.uid('ch'), title: 'NEW CHAPTER', markdown: '- **Heading.** ' };
      state.doc.chapters.push(ch);
      onDocChanged();
      selectSection('chapter:' + ch.id);
    });

    $('btnNew').addEventListener('click', function () {
      openModal(
        'New MDGI Draft',
        '<p>Choose a starting point for your Medical Group Instruction:</p>',
        '<button type="button" class="btn btn-secondary" id="btnStartBlank">Blank Placeholder MDGI</button>' +
        '<button type="button" class="btn btn-primary" id="btnStartSample">Load Sample 44-101 MDGI</button>'
      );
      $('btnStartBlank').addEventListener('click', function () {
        state.doc = MB.Schema.createBlankDraft();
        state.dirty = false;
        closeModal();
        selectSection('metadata');
        refreshPreviewAndReview();
        showToast('Started new blank placeholder MDGI.');
      });
      $('btnStartSample').addEventListener('click', function () {
        var res = MB.Schema.validateAndNormalizeDraft(MB.Fixtures.getSampleMdgi());
        if (res.ok) state.doc = res.doc;
        state.dirty = false;
        closeModal();
        selectSection('metadata');
        refreshPreviewAndReview();
        showToast('Loaded sample MDGI 44-101.');
      });
    });

    $('btnSaveDraft').addEventListener('click', function () {
      var fname = MB.Schema.buildSuggestedFilename(state.doc, 'mdgi.json');
      MB.Storage.saveJsonDraft(state.doc, fname);
      state.dirty = false;
      updateStatusPill();
      showToast('Saved ' + fname);
    });

    $('btnSaveCopy').addEventListener('click', function () {
      var ts = new Date().toISOString().slice(0, 16).replace(/[:T]/g, '-');
      var fname = MB.Schema.buildSuggestedFilename(state.doc, ts + '.mdgi.json');
      MB.Storage.saveJsonDraft(state.doc, fname);
      showToast('Saved copy ' + fname);
    });

    $('btnOpenImport').addEventListener('click', function () {
      openModal(
        'Open Draft or Import AI JSON',
        '<div class="form-field"><label><strong>Option 1:</strong> Open a local file (<code>.mdgi.json</code>, <code>.docx</code>, <code>.txt</code>, <code>.md</code>)</label>' +
        '<button type="button" class="btn btn-secondary" id="btnChooseImportFile">Choose File...</button></div>' +
        '<div class="form-field" style="margin-top:12px;"><label><strong>Option 2:</strong> Paste AI Prompt JSON Output (markdown code fences are stripped automatically)</label>' +
        '<textarea id="pasteAiJsonInput" rows="8" style="width:100%;font-family:monospace;font-size:12px;" placeholder="Paste JSON output from your AI tool here..."></textarea></div>',
        '<button type="button" class="btn btn-ghost" id="btnModalOk">Cancel</button>' +
        '<button type="button" class="btn btn-primary" id="btnImportPastedJson">Import Pasted JSON</button>'
      );
      $('btnChooseImportFile').addEventListener('click', function () {
        closeModal();
        $('hiddenImportFileInput').click();
      });
      $('btnImportPastedJson').addEventListener('click', function () {
        var raw = $('pasteAiJsonInput').value;
        var res = MB.Importers.importJsonString(raw);
        if (!res.ok) {
          showToast(res.error || 'Invalid JSON.');
          return;
        }
        state.doc = res.doc;
        state.dirty = true;
        closeModal();
        selectSection('metadata');
        refreshPreviewAndReview();
        showToast('Imported AI JSON draft.');
      });
    });

    $('hiddenImportFileInput').addEventListener('change', function (e) {
      var file = e.target.files && e.target.files[0];
      if (!file) return;
      MB.Importers.importFile(file).then(function (res) {
        if (!res.ok) {
          showToast(res.error || 'Import failed.');
          return;
        }
        state.doc = res.doc;
        state.dirty = false;
        selectSection('metadata');
        refreshPreviewAndReview();
        showToast('Imported ' + file.name);
      });
      e.target.value = '';
    });

    $('btnAiPrompt').addEventListener('click', function () {
      var promptText = MB.AiPrompt.buildDraftingPrompt();
      openModal(
        'AI Drafting Prompt (HOI 90-2 / MDGI)',
        '<textarea id="aiPromptTa" rows="10" style="width:100%;font-family:monospace;font-size:12px;">' + promptText.replace(/</g, '&lt;') + '</textarea>',
        '<button type="button" class="btn btn-primary" id="btnCopyAiPrompt">Copy Prompt</button><button type="button" class="btn btn-ghost" id="btnModalOk">Close</button>'
      );
      $('btnCopyAiPrompt').addEventListener('click', function () {
        MB.Storage.copyTextToClipboard(promptText).then(function () {
          showToast('AI prompt copied to clipboard.');
        });
      });
    });

    $('btnReview').addEventListener('click', function () {
      $('reviewDrawer').hidden = !$('reviewDrawer').hidden;
    });
    $('btnCloseReview').addEventListener('click', function () {
      $('reviewDrawer').hidden = true;
    });
    document.querySelectorAll('.filter-chip').forEach(function (btn) {
      btn.addEventListener('click', function () {
        document.querySelectorAll('.filter-chip').forEach(function (b) { b.classList.remove('is-active'); });
        btn.classList.add('is-active');
        state.reviewFilter = btn.getAttribute('data-filter');
        renderReviewDrawer();
      });
    });

    $('btnExport').addEventListener('click', function () {
      openModal(
        'Export Medical Group Instruction',
        '<p>Choose an export format for your Medical Group Instruction:</p>' +
        '<ul style="margin:8px 0 0 18px;font-size:13px;color:#4a5b70;">' +
        '<li><strong>Word (.docx):</strong> Fully formatted HOI 90-2 / DAFMAN 90-161 document with AF/unit emblem, tables, figures, TOC, and running headers.</li>' +
        '<li><strong>Print / Save as PDF:</strong> Opens your browser print dialog directly from the live formatted pages.</li>' +
        '<li><strong>Full Markdown (.md):</strong> Clean standalone Markdown with resolved unit names and decimal numbering.</li>' +
        '<li><strong>JSON (.mdgi.json):</strong> Portable structured draft for re-importing or sharing.</li>' +
        '</ul>',
        '<button type="button" class="btn btn-ghost" id="btnExportJson">JSON (.mdgi.json)</button>' +
        '<button type="button" class="btn btn-ghost" id="btnExportMd">Markdown (.md)</button>' +
        '<button type="button" class="btn btn-secondary" id="btnExportPrint">Print / PDF</button>' +
        '<button type="button" class="btn btn-primary" id="btnExportDocx">Word (.docx)</button>'
      );
      $('btnExportJson').addEventListener('click', function () {
        var fname = MB.Schema.buildSuggestedFilename(state.doc, 'mdgi.json');
        MB.Storage.saveJsonDraft(state.doc, fname);
        closeModal();
        showToast('Exported ' + fname);
      });
      $('btnExportMd').addEventListener('click', function () {
        var fname = MB.Schema.buildSuggestedFilename(state.doc, 'md');
        var mdText = MB.Markdown.exportFullMarkdown(state.doc);
        var blob = new Blob([mdText], { type: 'text/markdown;charset=utf-8' });
        MB.Storage.triggerBlobDownload(blob, fname);
        closeModal();
        showToast('Exported ' + fname);
      });
      $('btnExportPrint').addEventListener('click', function () {
        closeModal();
        global.print();
      });
      $('btnExportDocx').addEventListener('click', function () {
        var fname = MB.Schema.buildSuggestedFilename(state.doc, 'docx');
        MB.DocxExport.exportDocxBlob(state.doc).then(function (blob) {
          MB.Storage.triggerBlobDownload(blob, fname);
          closeModal();
          showToast('Exported ' + fname);
        }).catch(function (err) {
          showToast('Export failed: ' + err.message);
        });
      });
    });

    $('previewZoomSelect').addEventListener('change', applyPreviewZoom);
    global.addEventListener('resize', applyPreviewZoom);

    document.querySelectorAll('.pane-tab').forEach(function (tab) {
      tab.addEventListener('click', function () {
        var pane = tab.getAttribute('data-pane');
        $('appWorkspace').setAttribute('data-active-pane', pane);
        document.querySelectorAll('.pane-tab').forEach(function (t) {
          t.classList.toggle('is-active', t === tab);
          t.setAttribute('aria-selected', t === tab ? 'true' : 'false');
        });
      });
    });

    global.addEventListener('keydown', function (e) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        $('btnSaveDraft').click();
      }
    });
  }

  function init() {
    state.doc = MB.Schema.createBlankDraft();
    bindEvents();

    var rec = MB.Storage.loadLocalRecovery();
    if (rec && rec.doc) {
      $('recoveryTimeText').textContent = rec.savedAt ? new Date(rec.savedAt).toLocaleString() : 'recently';
      $('recoveryBanner').hidden = false;
      $('btnRestoreRecovery').addEventListener('click', function () {
        state.doc = rec.doc;
        $('recoveryBanner').hidden = true;
        selectSection('metadata');
        refreshPreviewAndReview();
        showToast('Restored local browser recovery.');
      });
      $('btnDismissRecovery').addEventListener('click', function () {
        MB.Storage.clearLocalRecovery();
        $('recoveryBanner').hidden = true;
      });
    }

    selectSection('metadata');
    refreshPreviewAndReview();
    applyPreviewZoom();
  }

  document.addEventListener('DOMContentLoaded', init);
})(window);
