import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import { createLibrary, defineComponent } from '@openuidev/react-lang';
import { z } from 'zod';

declare global {
  interface Window {
    MDGIBuilder: any;
    JSZip: any;
  }
}

export interface MdgiContextValue {
  doc: any;
  activeSection: string;
  activePane: 'outline' | 'editor' | 'preview';
  zoom: string;
  approxPages: number;
  review: any;
  onSelectSection: (sec: string) => void;
  onDocChanged: () => void;
  onAddChapter: () => void;
  onAddAttachment: () => void;
  onReorderChapters: (fromId: string, toId: string) => void;
  onZoomChange: (val: string) => void;
}

export const MdgiContext = createContext<MdgiContextValue | null>(null);

function useMdgi() {
  const ctx = useContext(MdgiContext);
  if (!ctx) throw new Error('MdgiContext missing');
  return ctx;
}

const MdgiOutline = defineComponent({
  name: 'MdgiOutline',
  description: 'Left publication outline pane with drag-and-drop chapters and attachments.',
  props: z.object({
    title: z.string(),
  }),
  component: ({ props }) => {
    const { doc, activeSection, onSelectSection, onAddChapter, onAddAttachment, onReorderChapters } = useMdgi();
    const [dragId, setDragId] = useState<string | null>(null);
    const [overId, setOverId] = useState<string | null>(null);

    const chapters = doc?.chapters || [];
    const attachments = doc?.attachments || [];

    return (
      <aside className="app-outline-pane no-print" aria-label="Instruction outline">
        <div className="pane-header">
          <h2>{props.title}</h2>
          <button type="button" className="btn btn-ghost btn-xs" onClick={onAddChapter} title="Add a new Chapter">
            + Chapter
          </button>
        </div>
        <div className="outline-scroll">
          <button
            type="button"
            className={`outline-item${activeSection === 'metadata' ? ' is-active' : ''}`}
            onClick={() => onSelectSection('metadata')}
          >
            Page 1 Masthead &amp; Admin
          </button>

          {chapters.map((ch: any, idx: number) => {
            const secId = `chapter:${ch.id}`;
            return (
              <button
                key={ch.id}
                type="button"
                draggable
                className={`outline-item${activeSection === secId ? ' is-active' : ''}${dragId === ch.id ? ' is-dragging' : ''}${overId === ch.id ? ' is-drag-over' : ''}`}
                onClick={() => onSelectSection(secId)}
                onDragStart={(e) => {
                  setDragId(ch.id);
                  e.dataTransfer.effectAllowed = 'move';
                }}
                onDragOver={(e) => {
                  e.preventDefault();
                  if (dragId && dragId !== ch.id) setOverId(ch.id);
                }}
                onDragLeave={() => setOverId(null)}
                onDrop={(e) => {
                  e.preventDefault();
                  setOverId(null);
                  if (dragId && dragId !== ch.id) onReorderChapters(dragId, ch.id);
                  setDragId(null);
                }}
                onDragEnd={() => {
                  setDragId(null);
                  setOverId(null);
                }}
              >
                <span className="outline-drag-handle" title="Drag to reorder chapter">&#8942;&#8942;</span>
                Chapter {idx + 1} — {ch.title || 'Untitled'}
              </button>
            );
          })}

          <button
            type="button"
            className={`outline-item${activeSection === 'attachment1' ? ' is-active' : ''}`}
            onClick={() => onSelectSection('attachment1')}
          >
            Attachment 1 — Glossary &amp; Refs
          </button>

          {attachments.map((att: any, idx: number) => {
            const secId = `attachment:${att.id}`;
            return (
              <button
                key={att.id}
                type="button"
                className={`outline-item${activeSection === secId ? ' is-active' : ''}`}
                onClick={() => onSelectSection(secId)}
              >
                Attachment {idx + 2} — {att.title || 'Untitled'}
              </button>
            );
          })}

          <div style={{ padding: '8px 10px' }}>
            <button type="button" className="btn btn-ghost btn-xs" onClick={onAddAttachment}>
              + Add Attachment
            </button>
          </div>
        </div>
        <div className="outline-footer">
          <div className="onedrive-tip">
            <strong>OpenUI Lang v2.0.0:</strong> Offline-first MDGI authoring. Save <code>.mdgi.json</code> or export <code>.docx</code>, <code>.md</code>, and PDF.
          </div>
        </div>
      </aside>
    );
  },
});

const MdgiEditorPane = defineComponent({
  name: 'MdgiEditorPane',
  description: 'Center focused editor pane for Masthead, Markdown Chapters, and Attachments.',
  props: z.object({
    sectionKey: z.string(),
  }),
  component: ({ props }) => {
    const { doc, onDocChanged, onSelectSection } = useMdgi();
    const hostRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
      if (hostRef.current && window.MDGIBuilder?.Editor) {
        window.MDGIBuilder.Editor.renderEditor(
          hostRef.current,
          doc,
          props.sectionKey,
          onDocChanged,
          onSelectSection
        );
      }
    }, [doc, props.sectionKey]);

    return (
      <main className="app-editor-pane no-print" aria-label="Section editor">
        <div className="editor-scroll" ref={hostRef} />
      </main>
    );
  },
});

const MdgiPreviewPane = defineComponent({
  name: 'MdgiPreviewPane',
  description: 'Right live 8.5x11 document preview pane with Fill Preview zoom.',
  props: z.object({
    revision: z.number(),
  }),
  component: ({ props }) => {
    const { doc, activeSection, zoom, approxPages, onZoomChange } = useMdgi();
    const scrollRef = useRef<HTMLDivElement>(null);
    const stageRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
      if (stageRef.current && window.MDGIBuilder?.Renderer) {
        window.MDGIBuilder.Renderer.renderPreview(stageRef.current, doc);
      }
    }, [doc, props.revision]);

    useEffect(() => {
      if (!stageRef.current || !scrollRef.current || !activeSection) return;
      const target = stageRef.current.querySelector(
        `[data-preview-section="${CSS.escape(activeSection)}"]`
      ) as HTMLElement | null;
      if (target) {
        const scrollBox = scrollRef.current;
        const boxRect = scrollBox.getBoundingClientRect();
        const targetRect = target.getBoundingClientRect();
        const nextTop = scrollBox.scrollTop + (targetRect.top - boxRect.top) - 16;
        scrollBox.scrollTo({ top: Math.max(0, nextTop), behavior: 'smooth' });
      }
    }, [activeSection]);

    useEffect(() => {
      const applyZoom = () => {
        if (!stageRef.current || !scrollRef.current) return;
        let scale = 0.92;
        if (zoom === 'fit') {
          const avail = Math.max(320, scrollRef.current.clientWidth - 36);
          scale = Math.min(1.25, Math.max(0.45, avail / 816));
        } else {
          scale = parseFloat(zoom) || 0.92;
        }
        stageRef.current.style.transform = `scale(${scale.toFixed(3)})`;
        stageRef.current.style.transformOrigin = 'top center';
      };
      applyZoom();
      window.addEventListener('resize', applyZoom);
      return () => window.removeEventListener('resize', applyZoom);
    }, [zoom, props.revision]);

    return (
      <section className="app-preview-pane" aria-label="Live instruction preview">
        <div className="preview-pane-header no-print">
          <div className="preview-header-left">
            <h2>Live Preview</h2>
            <span className="approx-pill">~{approxPages} pages</span>
          </div>
          <div className="preview-header-right">
            <label className="zoom-control">
              <span className="sr-only">Preview zoom</span>
              <select aria-label="Preview zoom" value={zoom} onChange={(e) => onZoomChange(e.target.value)}>
                <option value="fit">Fill Preview</option>
                <option value="0.75">75%</option>
                <option value="0.85">85%</option>
                <option value="1">100%</option>
                <option value="1.15">115%</option>
              </select>
            </label>
          </div>
        </div>
        <div className="preview-scroll" ref={scrollRef}>
          <div className="preview-stage" ref={stageRef} />
        </div>
      </section>
    );
  },
});

const MdgiWorkspace = defineComponent({
  name: 'MdgiWorkspace',
  description: '3-pane Command Studio workspace hosting Outline, Editor, and Live Preview.',
  props: z.object({
    children: z.array(z.union([MdgiOutline.ref, MdgiEditorPane.ref, MdgiPreviewPane.ref])),
  }),
  component: ({ props, renderNode }) => {
    const { activePane } = useMdgi();
    return (
      <div className="app-workspace" data-active-pane={activePane}>
        {renderNode(props.children)}
      </div>
    );
  },
});

export const mdgiLibrary = createLibrary({
  root: 'MdgiWorkspace',
  components: [MdgiWorkspace, MdgiOutline, MdgiEditorPane, MdgiPreviewPane],
});
