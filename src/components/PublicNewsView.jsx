import React, { useState, useEffect } from 'react';
import { Calendar, ArrowRight, Megaphone, Search, X, ShieldCheck, ExternalLink, Download, MapPin } from 'lucide-react';
import useAppStore from '../store/useAppStore';
import MainHeader from './MainHeader';
import MainFooter from './MainFooter';
import SubPanelFloatingDock from './SubPanelFloatingDock';
import SafeEventImage from './shared/SafeEventImage';
import RichContentRenderer from './RichContentRenderer';
import { cleanScrapedText, normalizeTitleForDedup, normalizeScrapedImageUrl, fetchIesuArticleDetail, isStaleRecycledFallbackImage } from '../services/scraper';

export default function PublicNewsView({ setView, currentUser, userRole }) {
  const news = useAppStore(state => state.news) || [];
  const announcements = useAppStore(state => state.announcements) || [];
  const [selectedItem, setSelectedItem] = useState(null);
  const [isLoadingDetail, setIsLoadingDetail] = useState(false);
  const [searchQuery, setSearchQuery] = useState(() => {
    try {
      const q = sessionStorage.getItem('iesu_public_news_search') || '';
      if (q) sessionStorage.removeItem('iesu_public_news_search');
      return q;
    } catch {
      return '';
    }
  });
  const [activeTab, setActiveTab] = useState('all');

  useEffect(() => {
    let cancelled = false;
    const targetUrl = selectedItem?.url || selectedItem?.link || '';
    if (!selectedItem || selectedItem.fullContentLoaded || !targetUrl) {
      setIsLoadingDetail(false);
      return () => { cancelled = true; };
    }
    if (!/^https?:\/\/(www\.)?esenyurt\.edu\.tr\/(haber|etkinlik|duyuru|icerik)\//i.test(targetUrl)) {
      setIsLoadingDetail(false);
      return () => { cancelled = true; };
    }
    setIsLoadingDetail(true);
    fetchIesuArticleDetail(targetUrl)
      .then((detail) => {
        if (cancelled || !detail?.ok) return;
        setSelectedItem((prev) => prev ? ({
          ...prev,
          title: detail.title || prev.title,
          content: detail.content || prev.content,
          description: detail.summary || prev.description,
          summary: detail.summary || prev.summary,
          imageUrl: detail.imageUrl || prev.imageUrl,
          galleryImages: detail.galleryImages || prev.galleryImages || [],
          location: detail.location || prev.location || '',
          date: detail.date || prev.date,
          time: detail.time || prev.time || '',
          attachments: detail.attachments || prev.attachments || [],
          fullContentLoaded: true
        }) : prev);
      })
      .finally(() => {
        if (!cancelled) setIsLoadingDetail(false);
      });
    return () => { cancelled = true; };
  }, [selectedItem?.url, selectedItem?.link, selectedItem?.fullContentLoaded]);

  const combinedItems = React.useMemo(() => {
    const rawList = [
      ...news.map(n => ({ ...n, itemType: 'Haber', badge: '🔥 Resmî Haber' })),
      ...announcements.map(a => ({ ...a, itemType: 'Duyuru', badge: '📢 Duyuru' }))
    ];
    const seen = new Set();
    const seenImgs = new Set();
    const result = [];

    for (const item of rawList) {
      if (!item) continue;
      const cleanTitle = cleanScrapedText(item.title || item.name || '');
      const key = normalizeTitleForDedup(cleanTitle);
      if (!key || key.length < 6 || seen.has(key)) continue;

      const fallbackType = item.itemType === 'Duyuru' ? 'announcement' : 'news';
      const rawCandidate = item.imageUrl || item.image || '';
      const normalizedImg = (rawCandidate && !isStaleRecycledFallbackImage(rawCandidate, cleanTitle))
        ? normalizeScrapedImageUrl(rawCandidate, fallbackType)
        : '';
      const isUniqueUpload = normalizedImg.includes('/uploads/');

      if (isUniqueUpload && seenImgs.has(normalizedImg)) continue;

      seen.add(key);
      if (isUniqueUpload) seenImgs.add(normalizedImg);

      const cleanDesc = cleanScrapedText(item.description || item.content || item.summary || cleanTitle);
      result.push({
        ...item,
        title: cleanTitle,
        description: cleanDesc,
        summary: cleanDesc,
        imageUrl: normalizedImg
      });
    }

    return result;
  }, [news, announcements]);

  const filteredItems = combinedItems.filter(item => {
    const titleMatch = (item.title || item.name || '').toLocaleLowerCase('tr-TR').includes(searchQuery.toLocaleLowerCase('tr-TR'));
    const typeMatch = activeTab === 'all' || (activeTab === 'news' && item.itemType === 'Haber') || (activeTab === 'announcements' && item.itemType === 'Duyuru');
    return titleMatch && typeMatch;
  });

  return (
    <div className="min-h-screen bg-[#f8f9fc] text-slate-800 font-sans selection:bg-red-600 selection:text-white flex flex-col justify-between">
      
      {/* ─── ANA GİRİŞ HEADER'I ─── */}
      <MainHeader setView={setView} currentUser={currentUser} userRole={userRole} />

      {/* ─── KOMPAKT MODERN BAŞLIK ─── */}
      <main className="flex-1">
        <section className="py-6 sm:py-8 px-4 sm:px-8 max-w-7xl mx-auto text-center relative overflow-hidden">
          <span className="inline-flex items-center gap-2 text-[10px] font-black uppercase tracking-widest text-[#990000] bg-red-50 px-3.5 py-1 rounded-full border border-red-200/80 mb-2.5">
            <Megaphone size={13} className="text-[#990000]" /> Resmî Basın &amp; Duyuru Portalı
          </span>
          
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-slate-900 dark:text-white mb-1.5">
            Kampüste Neler Oluyor?
          </h1>
          <p className="text-slate-600 dark:text-slate-400 font-medium text-xs sm:text-sm max-w-2xl mx-auto">
            İstanbul Esenyurt Üniversitesi Kariyer Geliştirme Merkezi en güncel resmî duyuruları, başarı haberleri ve kampüs etkinlikleri.
          </p>

          {/* AÇIK TEMALI ARAMA & FİLTRE PANELİ */}
          <div className="mt-8 max-w-3xl mx-auto flex flex-col sm:flex-row gap-3 p-3 bg-white rounded-3xl border border-slate-200 shadow-xl">
            <div className="relative flex-1">
              <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
              <input 
                type="text"
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                placeholder="Haber veya duyuru ara..."
                className="w-full pl-11 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl text-xs font-bold text-slate-800 placeholder-slate-400 focus:outline-none focus:border-red-500 focus:bg-white transition"
              />
            </div>
            <div className="flex gap-2">
              {[
                { id: 'all', label: 'Tümü' },
                { id: 'news', label: 'Haberler' },
                { id: 'announcements', label: 'Duyurular' }
              ].map(tab => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`px-5 py-3 rounded-2xl text-xs font-black transition cursor-pointer ${
                    activeTab === tab.id
                      ? 'bg-[#990000] text-white shadow-md shadow-red-900/20'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* ─── AÇIK RENK HABER KARTLARI (SİTEYE UYGUN ARAYÜZ) ─── */}
        <section className="max-w-7xl mx-auto px-4 sm:px-8 pb-20">
          {filteredItems.length === 0 ? (
            <div className="text-center py-16 bg-white rounded-3xl border border-slate-200 shadow-sm">
              <Megaphone size={40} className="text-slate-400 mx-auto mb-3" />
              <p className="font-bold text-slate-700 text-base">Aradığınız kriterde resmî duyuru bulunamadı.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              {filteredItems.map((item, idx) => (
                <div 
                  key={item.id || idx}
                  onClick={() => setSelectedItem(item)}
                  className="group bg-white border border-slate-200/80 hover:border-red-500/40 rounded-3xl overflow-hidden shadow-sm hover:shadow-xl hover:-translate-y-1.5 transition-all duration-300 cursor-pointer flex flex-col justify-between relative"
                >
                  <div className="absolute top-0 left-0 right-0 h-1.5 z-30 bg-[#990000]"></div>

                  <div>
                    {item.imageUrl ? (
                      <div className="w-full h-56 bg-slate-100 overflow-hidden relative">
                        <SafeEventImage
                          src={item.imageUrl}
                          alt={item.title}
                          fallbackType={item.itemType === 'Duyuru' ? 'announcement' : 'news'}
                          mode="poster"
                          className="w-full h-full"
                        />
                        <div className="absolute top-4 left-4 z-20">
                          <span className="bg-white/95 backdrop-blur-md text-[#990000] text-[10px] font-black px-3 py-1 rounded-full border border-red-100 shadow-sm">
                            {item.badge}
                          </span>
                        </div>
                      </div>
                    ) : (
                      <div className="w-full px-6 pt-6 pb-2 flex items-center justify-between gap-3">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="w-9 h-9 rounded-xl bg-red-50 border border-red-100 flex items-center justify-center shrink-0 p-1.5">
                            <img src="/iesu-logo.svg" alt="İESÜ" className="w-full h-full object-contain" />
                          </div>
                          <div className="min-w-0">
                            <span className="text-[10px] font-black uppercase tracking-wider text-[#990000] block truncate">
                              İstanbul Esenyurt Üniversitesi
                            </span>
                            <span className="text-[10px] font-bold text-slate-400 block">
                              Resmî {item.itemType} Bülteni
                            </span>
                          </div>
                        </div>
                        <span className="bg-red-50 text-[#990000] text-[10px] font-black px-2.5 py-1 rounded-full border border-red-100 shrink-0">
                          {item.badge}
                        </span>
                      </div>
                    )}

                    <div className="p-6">
                      <div className="flex items-center justify-between text-xs text-slate-500 mb-3 font-semibold">
                        <span className="flex items-center gap-1.5"><Calendar size={13} className="text-[#990000]" /> {item.date || '02 Ocak 2026'}</span>
                        <span className="bg-red-50 text-[#990000] border border-red-100 px-2.5 py-0.5 rounded font-black text-[10px] uppercase">{item.itemType}</span>
                      </div>

                      <h2 className="text-lg font-black text-slate-900 group-hover:text-[#990000] transition-colors leading-snug mb-3">
                        {item.title}
                      </h2>

                      <p className="text-slate-600 text-xs leading-relaxed line-clamp-3 font-medium">
                        {item.description || item.summary}
                      </p>
                    </div>
                  </div>

                  <div className="p-6 pt-0">
                    <div className="pt-4 border-t border-slate-100 flex items-center justify-between text-xs font-black text-[#990000] group-hover:text-red-700 transition-colors">
                      <span>Resmî Detayı Okuyun</span>
                      <div className="w-8 h-8 rounded-xl bg-red-50 text-[#990000] flex items-center justify-center group-hover:bg-[#990000] group-hover:text-white transition-all shadow-xs">
                        <ArrowRight size={15} />
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </main>

      {/* ─── DETAY MODALI (TAM GÖRSEL & TAM RESMÎ İÇERİK) ─── */}
      {selectedItem && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5"
          onClick={() => setSelectedItem(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 w-full max-w-4xl rounded-3xl overflow-hidden shadow-2xl relative max-h-[92vh] flex flex-col animate-modal-enter"
          >
            {/* Header Bar */}
            <div className="p-5 sm:p-6 border-b border-slate-100 dark:border-slate-800 flex items-start justify-between gap-4 shrink-0">
              <div className="space-y-1.5 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="bg-[#990000] text-white font-black text-[10px] px-3 py-0.5 rounded-full uppercase">
                    {selectedItem.itemType}
                  </span>
                  <span className="text-xs text-slate-500 dark:text-slate-400 font-bold flex items-center gap-1">
                    <Calendar size={13} /> {selectedItem.date || 'Güncel'}
                    {selectedItem.time ? ` • ${selectedItem.time}` : ''}
                  </span>
                  {selectedItem.location && (
                    <span className="text-xs text-slate-500 dark:text-slate-400 font-bold flex items-center gap-1">
                      <MapPin size={13} className="text-[#990000]" /> {selectedItem.location}
                    </span>
                  )}
                </div>
                <h2 className="text-lg sm:text-xl font-black text-slate-900 dark:text-white leading-snug">
                  {selectedItem.title}
                </h2>
              </div>
              <button 
                onClick={() => setSelectedItem(null)}
                className="w-9 h-9 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-full flex items-center justify-center transition shrink-0 cursor-pointer"
                title="Kapat"
              >
                <X size={18} />
              </button>
            </div>

            {/* Scrollable Body: Full Uncropped Image + Complete Content + Attachments */}
            <div className="p-5 sm:p-8 overflow-y-auto no-scrollbar space-y-6 text-slate-800 dark:text-slate-100 flex-1">
              {selectedItem.imageUrl && (
                <div className="w-full rounded-2xl bg-slate-950/95 p-2 sm:p-3 flex items-center justify-center overflow-hidden">
                  <img
                    src={normalizeScrapedImageUrl(selectedItem.imageUrl, selectedItem.itemType === 'Duyuru' ? 'announcement' : 'news')}
                    alt={selectedItem.title}
                    className="w-auto max-w-full max-h-[65vh] object-contain rounded-xl mx-auto"
                    onError={(e) => { e.currentTarget.style.display = 'none'; }}
                  />
                </div>
              )}

              {isLoadingDetail && (
                <div className="flex items-center gap-2.5 text-xs font-bold text-slate-500 dark:text-slate-400 bg-slate-50 dark:bg-slate-800/60 px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700">
                  <span className="w-4 h-4 border-2 border-[#990000] border-t-transparent rounded-full animate-spin shrink-0" />
                  <span>Resmî içerik esenyurt.edu.tr üzerinden tam olarak yükleniyor...</span>
                </div>
              )}

              <RichContentRenderer content={selectedItem.content || selectedItem.description || selectedItem.summary} />

              {Array.isArray(selectedItem.attachments) && selectedItem.attachments.length > 0 && (
                <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-2">
                  <p className="text-[11px] font-black uppercase tracking-wider text-slate-400">Resmî Ekler &amp; Dosyalar</p>
                  <div className="flex flex-wrap gap-2">
                    {selectedItem.attachments.map((att, idx) => (
                      <a
                        key={idx}
                        href={att.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-red-50 dark:bg-red-950/50 text-[#990000] dark:text-red-300 border border-red-200 dark:border-red-900/50 text-xs font-bold hover:bg-red-100 transition"
                      >
                        <Download size={13} /> {att.label}
                      </a>
                    ))}
                  </div>
                </div>
              )}

              {Array.isArray(selectedItem.galleryImages) && selectedItem.galleryImages.length > 1 && (
                <div className="pt-4 border-t border-slate-100 dark:border-slate-800 grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {selectedItem.galleryImages.slice(1, 7).map((imgUrl, idx) => (
                    <div key={idx} className="rounded-xl overflow-hidden bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                      <img src={imgUrl} alt={`${selectedItem.title} - ${idx + 2}`} className="w-full max-h-60 object-contain mx-auto" loading="lazy" />
                    </div>
                  ))}
                </div>
              )}

              <div className="pt-5 border-t border-slate-100 dark:border-slate-800 flex flex-wrap justify-between items-center gap-3 text-xs text-slate-500 dark:text-slate-400 font-bold">
                <span className="flex items-center gap-1.5">
                  <ShieldCheck size={16} className="text-emerald-600" /> İESÜ Kariyer Geliştirme Merkezi Resmî Bildirimidir.
                </span>
                {(selectedItem.url || selectedItem.link) && (
                  <a
                    href={selectedItem.url || selectedItem.link}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-[#990000] dark:text-red-400 hover:underline font-black"
                  >
                    Orijinal Sayfayı Aç <ExternalLink size={14} />
                  </a>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ─── ANA GİRİŞ FOOTER'I ─── */}
      <MainFooter setView={setView} />

      {/* Floating Dock for Logged in Users */}
      {currentUser && setView && (
        <SubPanelFloatingDock 
          currentUser={currentUser} 
          setView={setView} 
          userRole={userRole || currentUser?.role || 'student'} 
          activeTab="news" 
        />
      )}
    </div>
  );
}
