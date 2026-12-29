/**
 * DocumentationModal.tsx
 * Visor integrat i 100 % offline de la documentació del Dashboard:
 * 4 pestanyes (PRD, Manual de l'estudiant, Guia docent, Glossari CA/ES/EN)
 * amb cercador instantani al glossari.
 *
 * Accessible: role="dialog", aria-modal, tancament amb Escape i clic fora,
 * focus inicial al botó de tancar i retorn del focus en tancar.
 *
 * © ODONTO-SIM v1.0 - Josep Montañà Piqué · GPL-3.0
 */
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { isSafeHttpUrl } from '@/shared/utils/urlSafety';
import { BookOpen, ExternalLink, Globe, Search, Shield, Target, X } from 'lucide-react';
import {
  docSections,
  filterGlossaryTerms,
  getDocSection,
  type DocSectionId,
} from '@/data/documentationContent';

interface DocumentationModalProps {
  /** Pestanya a obrir; `null` = modal tancat */
  initialTab: DocSectionId | null;
  onClose: () => void;
}

const TAB_ICONS: Record<DocSectionId, React.ReactNode> = {
  prd: <BookOpen className="w-4 h-4" />,
  manual: <Shield className="w-4 h-4" />,
  guia: <Target className="w-4 h-4" />,
  glossari: <Globe className="w-4 h-4" />,
};

export const DocumentationModal: React.FC<DocumentationModalProps> = ({ initialTab, onClose }) => {
  const [activeTab, setActiveTab] = useState<DocSectionId>(initialTab ?? 'prd');
  const [query, setQuery] = useState('');
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const previousFocusRef = useRef<Element | null>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  // Sincronitza la pestanya quan s'obre el modal des d'una targeta del Dashboard
  useEffect(() => {
    if (initialTab) {
      setActiveTab(initialTab);
      setQuery('');
    }
  }, [initialTab]);

  // Escape per tancar + gestió del focus
  useEffect(() => {
    if (!initialTab) return;

    previousFocusRef.current = document.activeElement;
    closeButtonRef.current?.focus();

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onCloseRef.current();
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      const previous = previousFocusRef.current;
      if (previous instanceof HTMLElement) {
        previous.focus();
      }
    };
  }, [initialTab]);

  const filteredTerms = useMemo(() => filterGlossaryTerms(query), [query]);

  if (!initialTab) return null;

  const section = getDocSection(activeTab) ?? docSections[0];

  return (
    <div
      className="fixed inset-0 z-[150] flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm"
      onMouseDown={(event) => {
        // Clic fora del diàleg → tancar
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="docs-modal-title"
        className="flex h-full max-h-[85vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-slate-700 bg-slate-900 shadow-2xl"
      >
        {/* Capçalera */}
        <div className="flex items-start justify-between gap-4 border-b border-slate-700 px-5 py-4">
          <div>
            <h2 id="docs-modal-title" className="text-lg font-bold text-white">
              Documentació · ODONTO-SIM
            </h2>
            <p className="text-xs text-slate-400">{section.subtitle}</p>
          </div>
          <button
            ref={closeButtonRef}
            type="button"
            onClick={onClose}
            aria-label="Tancar la documentació"
            className="rounded-lg p-2 text-slate-400 transition-colors hover:bg-slate-800 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-clinical-blue"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Pestanyes */}
        <div role="tablist" aria-label="Apartats de documentació" className="flex flex-wrap gap-1 border-b border-slate-800 px-4 py-2">
          {docSections.map((doc) => {
            const selected = doc.id === activeTab;
            return (
              <button
                key={doc.id}
                type="button"
                role="tab"
                id={`docs-tab-${doc.id}`}
                aria-selected={selected}
                aria-controls="docs-panel"
                onClick={() => setActiveTab(doc.id)}
                className={`flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium transition-all focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-clinical-blue ${
                  selected
                    ? 'bg-clinical-blue text-white shadow-lg shadow-clinical-blue/20'
                    : 'text-slate-400 hover:bg-slate-800 hover:text-white'
                }`}
              >
                {TAB_ICONS[doc.id]}
                {doc.title}
              </button>
            );
          })}
        </div>

        {/* Contingut */}
        <div
          id="docs-panel"
          role="tabpanel"
          aria-labelledby={`docs-tab-${activeTab}`}
          className="flex-1 overflow-y-auto px-5 py-4 text-sm text-slate-300"
        >
          {activeTab === 'glossari' && (
            <div className="mb-4">
              <label htmlFor="docs-glossary-search" className="sr-only">
                Cercar al glossari (català, castellà o anglès)
              </label>
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 w-4 h-4 -translate-y-1/2 text-slate-500" />
                <input
                  id="docs-glossary-search"
                  type="search"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Cerca un terme en ca, es o en (p. ex. bisectriu, ALARA, apron)…"
                  className="w-full rounded-lg border border-slate-700 bg-slate-800 py-2 pl-9 pr-3 text-sm text-slate-200 placeholder-slate-500 focus:border-clinical-blue focus:outline-none focus:ring-2 focus:ring-clinical-blue/40"
                />
              </div>
              <p className="mt-2 text-xs text-slate-400" aria-live="polite">
                {filteredTerms.length} de {filterGlossaryTerms('').length} termes
              </p>
            </div>
          )}

          {section.blocks.map((block) => (
            <section key={block.heading} className="mb-5">
              <h3 className="mb-2 text-sm font-semibold text-white">{block.heading}</h3>
              {block.paragraphs?.map((paragraph) => (
                <p key={paragraph} className="mb-2 leading-relaxed">
                  {paragraph}
                </p>
              ))}
              {block.bullets && (
                <ul className="list-disc space-y-1.5 pl-5">
                  {block.bullets.map((bullet) => (
                    <li key={bullet} className="leading-relaxed">
                      {bullet}
                    </li>
                  ))}
                </ul>
              )}
            </section>
          ))}

          {activeTab === 'glossari' && (
            <div className="overflow-x-auto rounded-lg border border-slate-800">
              {filteredTerms.length === 0 ? (
                <p className="p-4 text-sm text-slate-400">
                  Cap terme coincideix amb «{query}». Prova amb una paraula més curta.
                </p>
              ) : (
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-800/60 text-slate-300">
                    <tr>
                      <th scope="col" className="px-3 py-2 font-semibold">
                        Català
                      </th>
                      <th scope="col" className="px-3 py-2 font-semibold">
                        Castellà
                      </th>
                      <th scope="col" className="px-3 py-2 font-semibold">
                        Anglès
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredTerms.map((term) => (
                      <tr key={`${term.ca}`} className="border-t border-slate-800 text-slate-300">
                        <td className="px-3 py-2">{term.ca}</td>
                        <td className="px-3 py-2">{term.es}</td>
                        <td className="px-3 py-2">{term.en}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          )}

          {section.links && section.links.filter((l) => isSafeHttpUrl(l.href)).length > 0 && (
            <div className="mt-6 flex flex-wrap gap-2 border-t border-slate-800 pt-4">
              {section.links.filter((l) => isSafeHttpUrl(l.href)).map((link) => (
                <a
                  key={link.href}
                  href={link.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-800/60 px-3 py-2 text-xs font-medium text-clinical-blue transition-colors hover:border-clinical-blue/60 hover:text-blue-300 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-clinical-blue"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  {link.label}
                </a>
              ))}
            </div>
          )}
        </div>

        {/* Peu */}
        <div className="border-t border-slate-800 px-5 py-2 text-[11px] text-slate-500">
          ODONTO-SIM v1.0 · Contingut 100 % offline · Els enllaços s&apos;obren al repositori del projecte
        </div>
      </div>
    </div>
  );
};

export default DocumentationModal;
