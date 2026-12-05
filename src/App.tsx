import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Renderer } from '@openuidev/react-lang';
import { mdgiLibrary, MdgiContext } from './lib/openui';

type ModalKind = null | 'new' | 'import' | 'ai' | 'export' | 'changelog';

export default function App() {
  const MB = window.MDGIBuilder;
  const [doc, setDoc] = useState<any>(() => MB.Schema.createBlankDraft());
  const [activeSection, setActiveSection] = useState<string>('metadata');
  const [activePane, setActivePane] = useState<'outline' | 'editor' | 'preview'>('editor');
  const [zoom, setZoom] = useState<string>('fit');
  const [revision, setRevision] = useState<number>(0);
  const [dirty, setDirty] = useState<boolean>(false);
  const [reviewOpen, setReviewOpen] = useState<boolean>(false);
  const [reviewFilter, setReviewFilter] = useState<string>('all');
  const [modal, setModal] = useState<ModalKind>(null);
  const [pasteJson, setPasteJson] = useState<string>('');
  const [toast, setToast] = useState<string>('');
  const [recovery, setRecovery] = useState<any>(() => MB.Storage.loadLocalRecovery());

  const importFileRef = useRef<HTMLInputElement>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => setToast((cur) => (cur === msg ? '' : cur)), 3200);
  }, []);

  const onDocChanged = useCallback(() => {
    setDirty(true);
    setRevision((r) => r + 1);
    MB.Storage.saveLocalRecovery(doc);
  }, [doc, MB]);

  const review = useMemo(() => MB.Rules.evaluate(doc), [doc, revision, MB]);
  const approxPages = useMemo(
    () => 1 + (doc.chapters?.length || 0) + 1 + (doc.attachments?.length || 0),
    [doc, revision]
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        const fname = MB.Schema.buildSuggestedFilename(doc, 'mdgi.json');
        MB.Storage.saveJsonDraft(doc, fname);
        setDirty(false);
        showToast(`Saved ${fname}`);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [doc, MB, showToast]);

  // Declarative OpenUI Lang program driving the 3-pane Command Studio layout
  const openuiProgram = useMemo(() => {
    const safeSec = JSON.stringify(activeSection);
    return [
      'root = MdgiWorkspace([outline, editor, preview])',
      'outline = MdgiOutline("Outline")',
      `editor = MdgiEditorPane(${safeSec})`,
      `preview = MdgiPreviewPane(${revision})`
    ].join('\n');
  }, [activeSection, revision]);

  const ctxValue = useMemo(
    () => ({
      doc,
      activeSection,
      activePane,
      zoom,
      approxPages,
      review,
      onSelectSection: setActiveSection,
      onDocChanged,
      onAddChapter: () => {
        const ch = { id: MB.Schema.uid('ch'), title: 'NEW CHAPTER', markdown: '- **Heading.** ' };
        doc.chapters.push(ch);
        onDocChanged();
        setActiveSection(`chapter:${ch.id}`);
      },
      onAddAttachment: () => {
        const att = { id: MB.Schema.uid('att'), title: 'NEW ATTACHMENT', markdown: '- ' };
        doc.attachments.push(att);
        onDocChanged();
        setActiveSection(`attachment:${att.id}`);
      },
      onReorderChapters: (fromId: string, toId: string) => {
        const list = doc.chapters || [];
        const fromIdx = list.findIndex((c: any) => c.id === fromId);
        const toIdx = list.findIndex((c: any) => c.id === toId);
        if (fromIdx < 0 || toIdx < 0) return;
        const [moved] = list.splice(fromIdx, 1);
        list.splice(toIdx, 0, moved);
        onDocChanged();
        showToast('Reordered chapters.');
      },
      onZoomChange: setZoom,
    }),
    [doc, activeSection, activePane, zoom, approxPages, review, onDocChanged, MB, showToast]
  );

  const filteredFindings = (review.findings || []).filter(
    (f: any) => reviewFilter === 'all' || f.severity === reviewFilter
  );

  const aiPromptText = useMemo(() => MB.AiPrompt.buildDraftingPrompt(), [MB]);

  return (
    <MdgiContext.Provider value={ctxValue}>
      <div className="app-shell">
        <header className="app-topbar no-print" role="banner">
          <div className="topbar-brand">
            <img className="topbar-seal" src={MB.AF_SEAL_DATA_URL || './assets/af-seal.png'} alt="USAF Seal" />
            <div className="topbar-title-group">
              <div className="topbar-title">MDGI Builder</div>
              <div className="topbar-subtitle">
                <span className="profile-chip">HOI 90-2 / OpenUI Lang</span>
                <button
                  type="button"
                  className="profile-chip"
                  style={{ cursor: 'pointer', border: '1px solid rgba(255,255,255,0.25)' }}
                  onClick={() => setModal('changelog')}
                  title="View version history & changelog"
                >
                  v{MB.APP_VERSION || '2.0.0'}
                </button>
                <span className="status-pill">
                  <span className="status-dot" />
                  <span>{dirty ? 'Unsaved edits' : 'Saved'}</span>
                </span>
              </div>
            </div>
          </div>

          <nav className="topbar-actions" aria-label="Document actions">
            <button type="button" className="btn btn-ghost" onClick={() => setModal('new')}>New</button>
            <button type="button" className="btn btn-ghost" onClick={() => setModal('import')}>Open / Import</button>
            <div className="btn-split">
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => {
                  const fname = MB.Schema.buildSuggestedFilename(doc, 'mdgi.json');
                  MB.Storage.saveJsonDraft(doc, fname);
                  setDirty(false);
                  showToast(`Saved ${fname}`);
                }}
              >
                Save Draft
              </button>
              <button
                type="button"
                className="btn btn-secondary btn-icon-only"
                onClick={() => {
                  const ts = new Date().toISOString().slice(0, 16).replace(/[:T]/g, '-');
                  const fname = MB.Schema.buildSuggestedFilename(doc, `${ts}.mdgi.json`);
                  MB.Storage.saveJsonDraft(doc, fname);
                  showToast(`Saved copy ${fname}`);
                }}
              >
                Copy
              </button>
            </div>
            <button type="button" className="btn btn-ghost" onClick={() => setModal('ai')}>AI Prompt</button>
            <button type="button" className="btn btn-review" onClick={() => setReviewOpen((o) => !o)}>
              <span>Review</span>
              <span className="review-badges">
                {review.counts.error > 0 && <span className="badge-err">{review.counts.error}E</span>}
                {review.counts.warning > 0 && <span className="badge-warn">{review.counts.warning}W</span>}
                {review.counts.question > 0 && <span className="badge-q">{review.counts.question}Q</span>}
              </span>
            </button>
            <button type="button" className="btn btn-primary" onClick={() => setModal('export')}>Export</button>
          </nav>
        </header>

        {recovery && (
          <div className="recovery-banner no-print">
            <div className="recovery-banner-text">
              <strong>Local browser recovery available</strong> (saved {recovery.savedAt ? new Date(recovery.savedAt).toLocaleString() : 'recently'}).
            </div>
            <div className="recovery-banner-actions">
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => {
                  setDoc(recovery.doc);
                  setRecovery(null);
                  setActiveSection('metadata');
                  setRevision((r) => r + 1);
                  showToast('Restored local browser recovery.');
                }}
              >
                Restore Recovery
              </button>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => {
                  MB.Storage.clearLocalRecovery();
                  setRecovery(null);
                }}
              >
                Dismiss
              </button>
            </div>
          </div>
        )}

        <div className="mobile-pane-switch no-print" role="tablist">
          {(['outline', 'editor', 'preview'] as const).map((p) => (
            <button
              key={p}
              type="button"
              className={`pane-tab${activePane === p ? ' is-active' : ''}`}
              onClick={() => setActivePane(p)}
            >
              {p[0].toUpperCase() + p.slice(1)}
            </button>
          ))}
        </div>

        {/* OpenUI Lang Renderer */}
        <div className="openui-workspace-host">
          <Renderer response={openuiProgram} library={mdgiLibrary} isStreaming={false} />
        </div>

        {reviewOpen && (
          <section className="app-review-drawer no-print" aria-label="Review findings">
            <div className="review-drawer-header">
              <div className="review-drawer-title">
                <h3>Pre-Publication Review (HOI 90-2 / DAFMAN 90-161)</h3>
                <span className="review-meta-chip">{review.registryVersion}</span>
              </div>
              <div className="review-filters">
                {['all', 'error', 'warning', 'question'].map((f) => (
                  <button
                    key={f}
                    type="button"
                    className={`filter-chip${reviewFilter === f ? ' is-active' : ''}`}
                    onClick={() => setReviewFilter(f)}
                  >
                    {f === 'all' ? 'All' : f[0].toUpperCase() + f.slice(1) + 's'}
                  </button>
                ))}
              </div>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setReviewOpen(false)}>Close</button>
            </div>
            <div className="review-list">
              {filteredFindings.length === 0 ? (
                <div className="review-empty">No findings for this filter.</div>
              ) : (
                filteredFindings.map((f: any, idx: number) => (
                  <div key={idx} className={`review-item review-${f.severity}`}>
                    <strong>[{f.severity.toUpperCase()}]</strong> {f.message}{' '}
                    <span className="review-ref">({f.reference})</span>
                  </div>
                ))
              )}
            </div>
          </section>
        )}

        {/* Hidden file inputs */}
        <input
          type="file"
          ref={importFileRef}
          accept=".json,.mdgi.json,.docx,.txt,.md"
          hidden
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (!file) return;
            MB.Importers.importFile(file).then((res: any) => {
              if (!res.ok) {
                showToast(res.error || 'Import failed.');
                return;
              }
              setDoc(res.doc);
              setDirty(false);
              setActiveSection('metadata');
              setRevision((r) => r + 1);
              showToast(`Imported ${file.name}`);
            });
            e.target.value = '';
          }}
        />
        <input type="file" id="hiddenFigureFileInput" accept="image/png,image/jpeg" hidden />
        <input type="file" id="hiddenSealFileInput" accept="image/png,image/jpeg" hidden />

        {/* Modals */}
        {modal && (
          <div className="modal-backdrop no-print" onClick={(e) => e.target === e.currentTarget && setModal(null)}>
            <div className="modal-dialog" role="dialog" aria-modal="true">
              <div className="modal-header">
                <h2>
                  {modal === 'new' && 'New MDGI Draft'}
                  {modal === 'import' && 'Open Draft or Import AI JSON'}
                  {modal === 'ai' && 'AI Drafting Prompt (HOI 90-2 / MDGI)'}
                  {modal === 'export' && 'Export Medical Group Instruction'}
                  {modal === 'changelog' && `MDGI Builder Changelog (v${MB.APP_VERSION || '2.0.0'})`}
                </h2>
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => setModal(null)}>&times;</button>
              </div>
              <div className="modal-body">
                {modal === 'new' && <p>Choose a starting point for your Medical Group Instruction:</p>}
                {modal === 'import' && (
                  <>
                    <div className="form-field">
                      <label><strong>Option 1:</strong> Open a local file (<code>.mdgi.json</code>, <code>.docx</code>, <code>.txt</code>, <code>.md</code>)</label>
                      <button type="button" className="btn btn-secondary" onClick={() => { setModal(null); importFileRef.current?.click(); }}>
                        Choose File...
                      </button>
                    </div>
                    <div className="form-field" style={{ marginTop: 12 }}>
                      <label><strong>Option 2:</strong> Paste AI Prompt JSON Output (markdown fences stripped automatically)</label>
                      <textarea
                        rows={8}
                        style={{ width: '100%', fontFamily: 'monospace', fontSize: 12 }}
                        value={pasteJson}
                        onChange={(e) => setPasteJson(e.target.value)}
                        placeholder="Paste JSON output from your AI tool here..."
                      />
                    </div>
                  </>
                )}
                {modal === 'ai' && (
                  <textarea readOnly rows={10} style={{ width: '100%', fontFamily: 'monospace', fontSize: 12 }} value={aiPromptText} />
                )}
                {modal === 'export' && (
                  <>
                    <p>Choose an export format for your Medical Group Instruction:</p>
                    <ul style={{ margin: '8px 0 0 18px', fontSize: 13, color: '#4a5b70' }}>
                      <li><strong>Word (.docx):</strong> Fully formatted HOI 90-2 / DAFMAN 90-161 document with AF/unit emblem, tables, figures, TOC, and running headers.</li>
                      <li><strong>Print / Save as PDF:</strong> Opens your browser print dialog directly from the live formatted pages.</li>
                      <li><strong>Full Markdown (.md):</strong> Clean standalone Markdown with resolved unit names and decimal numbering.</li>
                      <li><strong>JSON (.mdgi.json):</strong> Portable structured draft for re-importing or sharing.</li>
                    </ul>
                  </>
                )}
                {modal === 'changelog' && (
                  <div>
                    {(MB.CHANGELOG || []).map((rel: any) => (
                      <div key={rel.version} style={{ marginBottom: 14 }}>
                        <div style={{ fontWeight: 700, color: '#0f2238', marginBottom: 4 }}>
                          v{rel.version} <span style={{ fontWeight: 400, color: '#68788c', fontSize: 12 }}>({rel.date})</span>
                        </div>
                        <ul style={{ margin: '0 0 0 18px', fontSize: 13, lineHeight: 1.45 }}>
                          {(rel.items || []).map((it: string, i: number) => <li key={i}>{it}</li>)}
                        </ul>
                      </div>
                    ))}
                  </div>
                )}
              </div>
              <div className="modal-footer">
                {modal === 'new' && (
                  <>
                    <button
                      type="button"
                      className="btn btn-secondary"
                      onClick={() => {
                        setDoc(MB.Schema.createBlankDraft());
                        setDirty(false);
                        setModal(null);
                        setActiveSection('metadata');
                        setRevision((r) => r + 1);
                        showToast('Started new blank placeholder MDGI.');
                      }}
                    >
                      Blank Placeholder MDGI
                    </button>
                    <button
                      type="button"
                      className="btn btn-primary"
                      onClick={() => {
                        const res = MB.Schema.validateAndNormalizeDraft(MB.Fixtures.getSampleMdgi());
                        if (res.ok) setDoc(res.doc);
                        setDirty(false);
                        setModal(null);
                        setActiveSection('metadata');
                        setRevision((r) => r + 1);
                        showToast('Loaded sample MDGI 44-101.');
                      }}
                    >
                      Load Sample 44-101 MDGI
                    </button>
                  </>
                )}
                {modal === 'import' && (
                  <>
                    <button type="button" className="btn btn-ghost" onClick={() => setModal(null)}>Cancel</button>
                    <button
                      type="button"
                      className="btn btn-primary"
                      onClick={() => {
                        const res = MB.Importers.importJsonString(pasteJson);
                        if (!res.ok) {
                          showToast(res.error || 'Invalid JSON.');
                          return;
                        }
                        setDoc(res.doc);
                        setDirty(true);
                        setPasteJson('');
                        setModal(null);
                        setActiveSection('metadata');
                        setRevision((r) => r + 1);
                        showToast('Imported AI JSON draft.');
                      }}
                    >
                      Import Pasted JSON
                    </button>
                  </>
                )}
                {modal === 'ai' && (
                  <>
                    <button
                      type="button"
                      className="btn btn-primary"
                      onClick={() => {
                        MB.Storage.copyTextToClipboard(aiPromptText).then(() => showToast('AI prompt copied to clipboard.'));
                      }}
                    >
                      Copy Prompt
                    </button>
                    <button type="button" className="btn btn-ghost" onClick={() => setModal(null)}>Close</button>
                  </>
                )}
                {modal === 'export' && (
                  <>
                    <button
                      type="button"
                      className="btn btn-ghost"
                      onClick={() => {
                        const fname = MB.Schema.buildSuggestedFilename(doc, 'mdgi.json');
                        MB.Storage.saveJsonDraft(doc, fname);
                        setModal(null);
                        showToast(`Exported ${fname}`);
                      }}
                    >
                      JSON (.mdgi.json)
                    </button>
                    <button
                      type="button"
                      className="btn btn-ghost"
                      onClick={() => {
                        const fname = MB.Schema.buildSuggestedFilename(doc, 'md');
                        const mdText = MB.Markdown.exportFullMarkdown(doc);
                        MB.Storage.triggerBlobDownload(new Blob([mdText], { type: 'text/markdown;charset=utf-8' }), fname);
                        setModal(null);
                        showToast(`Exported ${fname}`);
                      }}
                    >
                      Markdown (.md)
                    </button>
                    <button type="button" className="btn btn-secondary" onClick={() => { setModal(null); window.print(); }}>
                      Print / PDF
                    </button>
                    <button
                      type="button"
                      className="btn btn-primary"
                      onClick={() => {
                        const fname = MB.Schema.buildSuggestedFilename(doc, 'docx');
                        MB.DocxExport.exportDocxBlob(doc).then((blob: Blob) => {
                          MB.Storage.triggerBlobDownload(blob, fname);
                          setModal(null);
                          showToast(`Exported ${fname}`);
                        }).catch((err: any) => showToast(`Export failed: ${err.message}`));
                      }}
                    >
                      Word (.docx)
                    </button>
                  </>
                )}
                {modal === 'changelog' && (
                  <button type="button" className="btn btn-primary" onClick={() => setModal(null)}>Close</button>
                )}
              </div>
            </div>
          </div>
        )}

        {toast && (
          <div className="toast-container no-print" role="status" aria-live="polite">
            <div className="toast">{toast}</div>
          </div>
        )}
      </div>
    </MdgiContext.Provider>
  );
}
