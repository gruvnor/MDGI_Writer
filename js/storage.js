/**
 * MDGI Builder — Local Browser Recovery, File Download, and Clipboard Helper
 */
(function (global) {
  'use strict';

  var MB = global.MDGIBuilder = global.MDGIBuilder || {};
  var RECOVERY_KEY = 'mdgi_builder_local_recovery_v1';

  function saveLocalRecovery(doc) {
    try {
      var payload = {
        savedAt: new Date().toISOString(),
        draft: MB.Schema.exportToJsonObject(doc)
      };
      global.localStorage.setItem(RECOVERY_KEY, JSON.stringify(payload));
      return { ok: true, savedAt: payload.savedAt };
    } catch (e) {
      return { ok: false, error: 'Browser local recovery storage is unavailable.' };
    }
  }

  function loadLocalRecovery() {
    try {
      var raw = global.localStorage.getItem(RECOVERY_KEY);
      if (!raw) return null;
      var parsed = JSON.parse(raw);
      if (!parsed || !parsed.draft) return null;
      var validated = MB.Schema.validateAndNormalizeDraft(parsed.draft);
      if (!validated.ok) return null;
      return { savedAt: parsed.savedAt || '', doc: validated.doc };
    } catch (e) {
      return null;
    }
  }

  function clearLocalRecovery() {
    try {
      global.localStorage.removeItem(RECOVERY_KEY);
      return true;
    } catch (e) {
      return false;
    }
  }

  function triggerBlobDownload(blob, filename) {
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.style.display = 'none';
    document.body.appendChild(a);
    a.click();
    setTimeout(function () {
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    }, 1500);
  }

  function saveJsonDraft(doc, filename) {
    var json = JSON.stringify(MB.Schema.exportToJsonObject(doc), null, 2);
    var blob = new Blob([json], { type: 'application/json;charset=utf-8' });
    triggerBlobDownload(blob, filename);
    return { ok: true, filename: filename };
  }

  function copyTextToClipboard(text) {
    if (global.navigator && global.navigator.clipboard && global.navigator.clipboard.writeText) {
      return global.navigator.clipboard.writeText(text).then(function () {
        return { ok: true };
      }).catch(function () {
        return fallbackCopy(text);
      });
    }
    return Promise.resolve(fallbackCopy(text));
  }

  function fallbackCopy(text) {
    try {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      var ok = document.execCommand('copy');
      document.body.removeChild(ta);
      return { ok: Boolean(ok) };
    } catch (e) {
      return { ok: false };
    }
  }

  MB.Storage = {
    saveLocalRecovery: saveLocalRecovery,
    loadLocalRecovery: loadLocalRecovery,
    clearLocalRecovery: clearLocalRecovery,
    triggerBlobDownload: triggerBlobDownload,
    saveJsonDraft: saveJsonDraft,
    copyTextToClipboard: copyTextToClipboard
  };
})(window);
