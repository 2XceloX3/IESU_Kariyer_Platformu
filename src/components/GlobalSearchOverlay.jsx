import React, { useState, useEffect } from 'react';
import { Search, X, Briefcase, ExternalLink, Calendar, FileText, MessageSquare } from 'lucide-react';

const INDEX_DATA = [
  { title: "Kariyer & İlan Fırsatları", type: "Internal", view: "jobs", icon: <Briefcase size={16} /> },
  { title: "Staj & Ulusal Staj Programı (USP) Masası", type: "Internal", view: "staj", icon: <Briefcase size={16} /> },
  { title: "Özgeçmiş (CV) Stüdyosu", type: "Internal", view: "cvbuilder", icon: <FileText size={16} /> },
  { title: "Kariyer Etkinlikleri & Buluşmalar", type: "Internal", view: "etkinlikler", icon: <Calendar size={16} /> },
  { title: "Mesajlar & İletişim", type: "Internal", view: "messaging", icon: <MessageSquare size={16} /> },
  { title: "OBS Öğrenci Bilgi Sistemi", type: "External", url: "https://obs.esenyurt.edu.tr", tooltip: "Bu işlem sizi resmi OBS sistemine yönlendirecektir.", icon: <ExternalLink size={16} /> },
  { title: "e-Devlet Kapısı", type: "External", url: "https://www.turkiye.gov.tr", tooltip: "Bu işlem sizi e-Devlet Kapısına yönlendirecektir.", icon: <ExternalLink size={16} /> }
];

/**
 * Keyboard-first Command Palette (zero open/close animation by design — instant response).
 */
export default function GlobalSearchOverlay({ isOpen, onClose, setView }) {
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);

  const results = INDEX_DATA.filter(item =>
    item.title.toLocaleLowerCase('tr-TR').includes(query.toLocaleLowerCase('tr-TR'))
  );

  useEffect(() => {
    setActiveIndex(0);
  }, [query, isOpen]);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        if (isOpen) onClose();
        return;
      }
      if (!isOpen) return;
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (e.key === 'ArrowDown' && results.length > 0) {
        e.preventDefault();
        setActiveIndex((prev) => (prev + 1) % results.length);
      } else if (e.key === 'ArrowUp' && results.length > 0) {
        e.preventDefault();
        setActiveIndex((prev) => (prev - 1 + results.length) % results.length);
      } else if (e.key === 'Enter' && results[activeIndex]) {
        e.preventDefault();
        const item = results[activeIndex];
        if (item.type === 'Internal') {
          setView(item.view);
          onClose();
        } else {
          window.open(item.url, '_blank', 'noopener,noreferrer');
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose, results, activeIndex, setView]);

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Hızlı Arama"
      className="fixed inset-0 z-[10000] bg-slate-950/60 backdrop-blur-xs flex items-start justify-center pt-20 p-4"
      onClick={onClose}
    >
      <div
        className="bg-white dark:bg-[#131c31] rounded-2xl shadow-[0_24px_64px_-12px_rgba(15,23,42,0.35)] w-full max-w-xl overflow-hidden border border-slate-200/80 dark:border-slate-700/80"
        onClick={e => e.stopPropagation()}
      >
        <div className="px-4 py-3.5 border-b border-slate-100 dark:border-slate-800 flex items-center gap-3">
          <Search size={18} className="text-slate-400 shrink-0" />
          <input
            type="text"
            autoFocus
            placeholder="Portallarda ara (Staj, İlanlar, CV, Etkinlikler, OBS...)..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="flex-1 bg-transparent text-sm font-semibold text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none"
          />
          <kbd className="hidden sm:inline-flex items-center px-1.5 py-0.5 text-[10px] font-bold text-slate-400 bg-slate-100 dark:bg-slate-800 rounded border border-slate-200 dark:border-slate-700">ESC</kbd>
          <button
            type="button"
            aria-label="Aramayı kapat"
            onClick={onClose}
            className="ui-press p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 cursor-pointer"
          >
            <X size={16} />
          </button>
        </div>

        <div className="max-h-96 overflow-y-auto no-scrollbar p-2">
          {results.length > 0 ? (
            results.map((item, idx) => (
              <button
                key={item.title}
                type="button"
                onMouseEnter={() => setActiveIndex(idx)}
                onClick={() => {
                  if (item.type === 'Internal') {
                    setView(item.view);
                    onClose();
                  } else {
                    window.open(item.url, '_blank', 'noopener,noreferrer');
                  }
                }}
                className={`w-full text-left p-3 rounded-xl flex items-center justify-between cursor-pointer transition-colors duration-100 ${
                  idx === activeIndex
                    ? 'bg-red-50/90 dark:bg-slate-800/90'
                    : 'hover:bg-slate-50 dark:hover:bg-slate-800/50'
                }`}
                title={item.tooltip || ''}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-8 h-8 rounded-lg bg-red-50 dark:bg-rose-950/60 text-[#990000] dark:text-rose-400 flex items-center justify-center shrink-0">
                    {item.icon}
                  </div>
                  <div className="min-w-0">
                    <h4 className="font-bold text-xs text-slate-900 dark:text-slate-100 truncate">{item.title}</h4>
                    {item.tooltip && <p className="text-[10px] text-amber-600 dark:text-amber-400 font-semibold truncate">{item.tooltip}</p>}
                  </div>
                </div>
                <span className={`text-[10px] font-black uppercase px-2 py-0.5 rounded shrink-0 ${item.type === 'Internal' ? 'bg-red-50 dark:bg-rose-950/60 text-[#990000] dark:text-rose-300' : 'bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300'}`}>
                  {item.type === 'Internal' ? 'Portal' : 'Dış Bağlantı'}
                </span>
              </button>
            ))
          ) : (
            <div className="p-8 text-center text-slate-400 text-xs font-semibold">Sonuç bulunamadı.</div>
          )}
        </div>
      </div>
    </div>
  );
}
