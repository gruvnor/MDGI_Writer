/**
 * MDGI Builder — Importers (.mdgi.json, .docx text extraction, .txt/.md)
 */
(function (global) {
  'use strict';

  var MB = global.MDGIBuilder = global.MDGIBuilder || {};

  function importJsonString(text) {
    try {
      var cleaned = String(text || '').trim();
      var fence = cleaned.match(/```(?:json)?\s*([\s\S]*?)```/i);
      if (fence) cleaned = fence[1].trim();
      var parsed = JSON.parse(cleaned);
      return MB.Schema.validateAndNormalizeDraft(parsed);
    } catch (e) {
      return { ok: false, error: 'Could not parse JSON: ' + e.message };
    }
  }

  function importPlainText(text) {
    var doc = MB.Schema.createBlankDraft();
    var lines = String(text || '').split(/\r?\n/).map(function (l) { return l.trim(); }).filter(Boolean);
    if (lines.length) {
      doc.chapters = [{
        id: MB.Schema.uid('ch'),
        title: 'IMPORTED CONTENT',
        paragraphs: lines.map(function (ln) {
          return { id: MB.Schema.uid('p'), level: 1, heading: '', text: ln };
        })
      }];
    }
    return { ok: true, doc: doc };
  }

  function importFile(file) {
    var name = (file && file.name ? file.name : '').toLowerCase();
    if (name.endsWith('.json')) {
      return file.text().then(importJsonString);
    }
    if (name.endsWith('.docx') && global.JSZip) {
      return file.arrayBuffer().then(function (buf) {
        return global.JSZip.loadAsync(buf).then(function (zip) {
          var docFile = zip.file('word/document.xml');
          if (!docFile) return { ok: false, error: 'Invalid DOCX: missing word/document.xml.' };
          return docFile.async('string').then(function (xml) {
            var plain = xml.replace(/<\/w:p>/g, '\n').replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>');
            return importPlainText(plain);
          });
        });
      }).catch(function (err) {
        return { ok: false, error: 'Failed to read DOCX: ' + err.message };
      });
    }
    return file.text().then(importPlainText);
  }

  MB.Importers = {
    importJsonString: importJsonString,
    importPlainText: importPlainText,
    importFile: importFile
  };
})(window);
