import React, { useState, useMemo, useEffect } from 'react';
import { 
  Newspaper, Bell, Calendar, Search, Filter, 
  ArrowRight, Clock, Users, MapPin, Tag, ChevronRight, 
  ShieldCheck, Share2, Bookmark, CheckCircle2, Megaphone,
  ArrowLeft, Flame, Award, Building2, UserCheck, MessageCircle, Heart, X, Home, ExternalLink, Download
} from 'lucide-react';
import useAppStore from '../store/useAppStore';
import Logo from './Logo';
import TopProfileMenu from './TopProfileMenu';
import ConnectionSuggestions from './ConnectionSuggestions';
import SafeAvatar from './shared/SafeAvatar';
import SafeEventImage from './shared/SafeEventImage';
import SubPanelFloatingDock from './SubPanelFloatingDock';
import RichContentRenderer from './RichContentRenderer';
import { cleanScrapedText, normalizeTitleForDedup, normalizeScrapedImageUrl, fetchIesuArticleDetail } from '../services/scraper';

export default function NewsEvents({ 
  setView, 
  currentUser, 
  userRole = 'student', 
  setSelectedUserId, 
  category, 
  news: propNews, 
  announcements: propAnnouncements, 
  events: propEvents 
}) {
  const storeNews = useAppStore(state => state.news) || [];
  const storeAnnouncements = useAppStore(state => state.announcements) || [];
  const storeEvents = useAppStore(state => state.events) || [];
  const news = propNews !== undefined ? propNews : storeNews;
  const announcements = propAnnouncements !== undefined ? propAnnouncements : storeAnnouncements;
  const events = propEvents !== undefined ? propEvents : storeEvents;
  const students = useAppStore(state => state.students) || [];
  const alumni = useAppStore(state => state.alumni) || [];
  const companies = useAppStore(state => state.companies) || [];
  const academicStaff = useAppStore(state => state.academicStaff) || [];
  const posts = useAppStore(state => state.posts) || [];

  const effectiveRole = userRole || currentUser?.role || 'student';
  const isAlumni = effectiveRole === 'alumni';
  const isAcademic = effectiveRole === 'academic' || effectiveRole === 'academic_staff';
  const isCompany = effectiveRole === 'company' || effectiveRole === 'employer';
  const isAdmin = effectiveRole === 'admin';
  const isStudent = !isAlumni && !isAcademic && !isCompany && !isAdmin;

  const homeView = isAdmin ? 'admin' : isAlumni ? 'alumni' : isAcademic ? 'academic' : isCompany ? 'company' : 'student';

  const activeCategoryClass = 
    isAlumni ? 'bg-emerald-50 text-[#059669] border border-emerald-100 shadow-xs' :
    isAcademic ? 'bg-purple-50 text-[#7c3aed] border border-purple-100 shadow-xs' :
    isCompany ? 'bg-blue-50 text-[#1e3a5f] border border-blue-100 shadow-xs' :
    isAdmin ? 'bg-amber-50 text-[#b45309] border border-amber-100 shadow-xs' :
    'bg-red-50 text-[#990000] border border-red-100 shadow-xs';

  const activeBadgeClass = 
    isAlumni ? 'bg-[#059669] text-white' :
    isAcademic ? 'bg-[#7c3aed] text-white' :
    isCompany ? 'bg-[#1e3a5f] text-white' :
    isAdmin ? 'bg-[#b45309] text-white' :
    'bg-[#990000] text-white';

  const activeIconColor = 
    isAlumni ? 'text-[#059669]' :
    isAcademic ? 'text-[#7c3aed]' :
    isCompany ? 'text-[#1e3a5f]' :
    isAdmin ? 'text-[#b45309]' :
    'text-[#990000]';

  const bannerGradient = 
    isAlumni ? 'bg-gradient-to-r from-slate-950 via-[#065F46] to-slate-900 border-emerald-900' :
    isAcademic ? 'bg-gradient-to-r from-slate-950 via-[#4C1D95] to-slate-900 border-purple-900' :
    isCompany ? 'bg-gradient-to-r from-slate-950 via-[#1e3a5f] to-slate-900 border-blue-900' :
    isAdmin ? 'bg-gradient-to-r from-slate-950 via-[#78350F] to-slate-900 border-amber-900' :
    'bg-gradient-to-r from-slate-950 via-[#7A0000] to-slate-900 border-red-900';

  const primaryBtnClass = 
    isAlumni ? 'bg-[#059669] hover:bg-emerald-700' :
    isAcademic ? 'bg-[#7c3aed] hover:bg-purple-700' :
    isCompany ? 'bg-[#1e3a5f] hover:bg-slate-800' :
    isAdmin ? 'bg-[#b45309] hover:bg-amber-700' :
    'bg-[#990000] hover:bg-red-800';

  const userSubtitle = 
    currentUser?.department || (
      isAlumni ? 'İESÜ Mezunu' :
      isAcademic ? 'Akademik Personel' :
      isCompany ? 'Kurumsal İşveren' :
      isAdmin ? 'Kariyer Yöneticisi' :
      'İESÜ Öğrencisi'
    );

  const initialCat = category === 'haberler' ? 'news' : category === 'duyurular' ? 'announcement' : category === 'etkinlikler' ? 'event' : (category || 'all');
  const [activeCategory, setActiveCategory] = useState(initialCat); // all, news, announcement, event
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedNewsItem, setSelectedNewsItem] = useState(null);
  const [isLoadingNewsDetail, setIsLoadingNewsDetail] = useState(false);
  const [likedNews, setLikedNews] = useState({});

  useEffect(() => {
    let cancelled = false;
    const targetUrl = selectedNewsItem?.url || selectedNewsItem?.link || '';
    if (!selectedNewsItem || selectedNewsItem.fullContentLoaded || !targetUrl) {
      setIsLoadingNewsDetail(false);
      return () => { cancelled = true; };
    }
    if (!/^https?:\/\/(www\.)?esenyurt\.edu\.tr\/(haber|etkinlik|duyuru|icerik)\//i.test(targetUrl)) {
      setIsLoadingNewsDetail(false);
      return () => { cancelled = true; };
    }
    setIsLoadingNewsDetail(true);
    fetchIesuArticleDetail(targetUrl)
      .then((detail) => {
        if (cancelled || !detail?.ok) return;
        setSelectedNewsItem((prev) => prev ? ({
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
        if (!cancelled) setIsLoadingNewsDetail(false);
      });
    return () => { cancelled = true; };
  }, [selectedNewsItem?.url, selectedNewsItem?.link, selectedNewsItem?.fullContentLoaded]);

  // Unified Store Automation Data Fetching with strict cross-category deduplication
  const allItems = useMemo(() => {
    let rawList = [];
    if (news && news.length > 0) {
      rawList = [...rawList, ...news.map((item, i) => ({ ...item, id: item.id || `n_${i}`, itemType: 'news' }))];
    }
    if (announcements && announcements.length > 0) {
      rawList = [...rawList, ...announcements.map((item, i) => ({ ...item, id: item.id || `a_${i}`, itemType: 'announcement' }))];
    }
    if (events && events.length > 0) {
      rawList = [...rawList, ...events.map((item, i) => ({ ...item, id: item.id || `e_${i}`, itemType: 'event' }))];
    }

    const seenTitles = new Set();
    const seenImages = new Set();
    const list = [];

    for (const raw of rawList) {
      if (!raw || !raw.title) continue;
      const cleanTitle = cleanScrapedText(raw.title);
      const normKey = normalizeTitleForDedup(cleanTitle);
      if (!normKey || normKey.length < 6 || seenTitles.has(normKey)) continue;

      const fallbackType = raw.itemType === 'event' ? 'event' : raw.itemType === 'announcement' ? 'announcement' : 'news';
      const normalizedImg = normalizeScrapedImageUrl(raw.imageUrl || raw.image || '', fallbackType);
      const isUniqueUpload =
        normalizedImg.includes('/uploads/') &&
        !normalizedImg.includes('bm3ic54a7zlig-2026-ozyes') &&
        !normalizedImg.includes('ygwdtig4tykmo-cumhuriyetimizin-103-yil-donumu') &&
        !normalizedImg.includes('nz19buzmdccs4-mimari-kultur-ve-sanat-kulubunden');

      if (isUniqueUpload && seenImages.has(normalizedImg)) continue;

      seenTitles.add(normKey);
      if (isUniqueUpload) seenImages.add(normalizedImg);

      const cleanDesc = cleanScrapedText(raw.description || raw.summary || raw.content || cleanTitle);
      list.push({
        ...raw,
        title: cleanTitle,
        description: cleanDesc,
        summary: cleanDesc,
        imageUrl: normalizedImg
      });
    }

    return list;
  }, [news, announcements, events]);

  const filteredItems = useMemo(() => {
    return allItems.filter(item => {
      const matchCat = activeCategory === 'all' || item.itemType === activeCategory;
      const matchQuery = !searchQuery || 
        (item.title && item.title.toLowerCase().includes(searchQuery.toLowerCase())) ||
        (item.description && item.description.toLowerCase().includes(searchQuery.toLowerCase()));
      return matchCat && matchQuery;
    });
  }, [allItems, activeCategory, searchQuery]);

  const toggleLike = (id) => {
    setLikedNews(prev => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900 flex flex-col font-sans pb-32">
      
      {/* ─── 1. TOP HEADER BAR (SOL LOGO & ÜNİVERSİTE İSMİ, ORTA ARAMA, SAĞ PROFİL) ─── */}
      <header className="bg-white/90 backdrop-blur-xl border-b border-slate-200/80 sticky top-0 z-40 px-4 sm:px-8 py-3 flex items-center justify-between shadow-xs">
        {/* SOL: LOGO & ÜNİVERSİTE İSMİ (Sol üst eski geri tuşu kaldırıldı) */}
        <div
          onClick={() => setView ? setView(homeView) : null}
          className="flex items-center gap-3 cursor-pointer group"
        >
          <Logo size="sm" />
          <div className="hidden sm:flex flex-col border-l border-slate-200 pl-3">
            <span className="font-black text-slate-900 text-xs tracking-tight group-hover:text-[#990000] transition-colors">İSTANBUL ESENYURT ÜNİVERSİTESİ</span>
            <span className={`text-[10px] font-bold uppercase tracking-wider ${activeIconColor}`}>Kariyer Geliştirme Merkezi</span>
          </div>
        </div>

        {/* ORTA: ARAMA ÇUBUĞU */}
        <div className="flex-1 max-w-md mx-4">
          <div className="relative">
            <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              placeholder="Resmi haber, duyuru veya etkinlik ara..."
              className="w-full pl-9 pr-4 py-2 bg-slate-100/80 focus:bg-white border border-transparent focus:border-red-300 rounded-2xl text-xs font-semibold text-slate-800 placeholder-slate-400 focus:outline-none transition-all"
            />
          </div>
        </div>

        {/* SAĞ: TOP PROFILE MENU */}
        <div className="flex items-center gap-2">
          <TopProfileMenu currentUser={currentUser} setView={setView} userRole={userRole} />
        </div>
      </header>

      {/* ─── 2. MAIN 3-COLUMN IN-FEED LAYOUT CONTAINER ─── */}
      <div className="w-full max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 pt-6 flex gap-6 justify-center">
        
        {/* ─── LEFT PANEL (w-[270px]): PROFİL KARTI VE HABER FİLTRELERİ ─── */}
        <div className="hidden lg:block w-[270px] shrink-0 space-y-6">
          <div className="bg-white rounded-3xl border border-slate-200/80 p-5 shadow-sm space-y-3">
            <div className="flex items-center gap-3">
              <SafeAvatar 
                src={currentUser?.avatar} 
                name={currentUser?.name || 'Kullanıcı'} 
                size="lg" 
                rounded="rounded-2xl" 
                className="border border-slate-200 shadow-xs" 
                alt={currentUser?.name}
              />
              <div className="min-w-0">
                <h4 className="font-bold text-slate-900 text-sm truncate flex items-center gap-1">
                  {currentUser?.name || 'Kullanıcı'} <ShieldCheck size={14} className={activeIconColor} />
                </h4>
                <p className="text-[11px] font-semibold text-slate-500 truncate">{userSubtitle}</p>
              </div>
            </div>
          </div>

          {/* KGM Kategorileri Widget */}
          <div className="bg-white rounded-3xl border border-slate-200/80 p-5 shadow-sm">
            <h3 className="font-black text-xs uppercase tracking-wider text-slate-400 mb-3">Haber Filtreleri</h3>
            <div className="space-y-1.5">
              {[
                { id: 'all', label: 'Tüm Gönderiler', count: allItems.length, icon: Newspaper },
                { id: 'news', label: 'Resmi Haberler', count: (news || []).length || 2, icon: Flame },
                { id: 'announcement', label: 'Duyurular', count: (announcements || []).length || 3, icon: Bell },
                { id: 'event', label: 'Etkinlikler & Zirveler', count: (events || []).length || 2, icon: Calendar },
              ].map(cat => {
                const Icon = cat.icon;
                const isActive = activeCategory === cat.id;
                return (
                  <button
                    key={cat.id}
                    onClick={() => setActiveCategory(cat.id)}
                    className={`w-full p-2.5 rounded-xl text-xs font-bold transition flex items-center justify-between cursor-pointer ${
                      isActive 
                        ? activeCategoryClass 
                        : 'text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <Icon size={15} className={isActive ? activeIconColor : 'text-slate-400'} />
                      <span>{cat.label}</span>
                    </div>
                    <span className={`text-[10px] font-extrabold px-2 py-0.5 rounded-full ${isActive ? activeBadgeClass : 'bg-slate-100 text-slate-500'}`}>
                      {cat.count}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* ─── CENTER PANEL (max-w-[620px]): AKIŞ GÖNDERİLERİ GİBİ HABER AKIŞI ─── */}
        <div className="w-full max-w-[620px] shrink-0 space-y-6">
          
          {/* Header Card Banner */}
          <div className={`text-white rounded-3xl p-6 shadow-xl relative overflow-hidden ${bannerGradient}`}>
            <div className="flex items-center justify-between mb-2">
              <span className="bg-amber-400/20 text-amber-300 border border-amber-400/30 text-[10px] font-black px-2.5 py-0.5 rounded-full uppercase tracking-wider flex items-center gap-1">
                <Megaphone size={11} className="shrink-0" /> KGM Basın &amp; Duyuru Portalı
              </span>
              <span className="w-2 h-2 bg-emerald-400 rounded-full shadow-[0_0_8px_rgba(52,211,153,0.75)]"></span>
            </div>
            <h2 className="text-xl font-black text-white leading-tight mb-1">Resmi Kariyer Haber Akışı</h2>
            <p className="text-xs text-slate-200 font-medium">İstanbul Esenyurt Üniversitesi Kariyer Geliştirme Merkezi tüm resmi duyuruları.</p>
          </div>

          {/* Feed List Items */}
          <div className="space-y-5">
            {filteredItems.map(item => (
              <div 
                key={item.id}
                className="bg-white rounded-3xl border border-slate-200/80 shadow-sm hover:shadow-md transition-all duration-300 overflow-hidden"
              >
                {/* News Card Header */}
                <div className="p-5 pb-3 flex items-center justify-between border-b border-slate-100">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-2xl bg-red-50 text-[#990000] flex items-center justify-center font-black border border-red-100 shadow-inner shrink-0">
                      <Building2 size={20} />
                    </div>
                    <div className="min-w-0">
                      <h4 className="font-bold text-slate-900 text-xs flex items-center gap-1 truncate">
                        Kariyer Geliştirme Merkezi <CheckCircle2 size={13} className="text-[#990000] shrink-0" />
                      </h4>
                      <p className="text-[10px] text-slate-400 font-medium flex items-center gap-1 mt-0.5">
                        <Clock size={11} /> {item.time || item.date || 'Bugün'} • {item.category || 'Resmi Duyuru'}
                      </p>
                    </div>
                  </div>
                  <span className="bg-slate-100 text-slate-600 text-[10px] font-black px-2.5 py-1 rounded-lg uppercase tracking-wider">
                    {item.itemType === 'event' ? 'Etkinlik' : item.itemType === 'announcement' ? 'Duyuru' : 'Haber'}
                  </span>
                </div>

                {/* News Image Header (If available) */}
                {(item.imageUrl || item.image) && (
                  <div 
                    onClick={() => setSelectedNewsItem(item)}
                    className={`w-full ${item.itemType === 'event' ? 'aspect-[4/5] max-h-[520px]' : 'h-64 sm:h-72'} bg-slate-100 relative overflow-hidden cursor-pointer group`}
                  >
                    <SafeEventImage
                      src={item.imageUrl || item.image}
                      alt={item.title}
                      fallbackType={item.itemType === 'event' ? 'event' : item.itemType === 'announcement' ? 'announcement' : 'news'}
                      mode="poster"
                      className="w-full h-full"
                    />
                  </div>
                )}

                {/* News Content Body */}
                <div className="p-5 space-y-2">
                  <h3 
                    onClick={() => setSelectedNewsItem(item)}
                    className="text-base font-black text-slate-900 hover:text-[#990000] transition-colors leading-snug cursor-pointer"
                  >
                    {item.title}
                  </h3>
                  <p className="text-xs text-slate-600 font-medium leading-relaxed line-clamp-3">
                    {item.description || item.summary || item.content}
                  </p>

                  {item.location && (
                    <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-500 pt-2">
                      <MapPin size={13} className="text-[#990000]" /> {item.location}
                    </div>
                  )}
                </div>

                {/* News Action Footer (Social Interactivity) */}
                <div className="p-4 bg-slate-50/60 border-t border-slate-100 flex items-center justify-between text-xs font-bold text-slate-500">
                  <div className="flex items-center gap-4">
                    <button 
                      onClick={() => toggleLike(item.id)}
                      className={`flex items-center gap-1.5 transition cursor-pointer ${likedNews[item.id] ? 'text-[#990000]' : 'hover:text-slate-900'}`}
                    >
                      <Heart size={16} className={likedNews[item.id] ? 'fill-current text-[#990000]' : ''} />
                      <span>{likedNews[item.id] ? 'Beğenildi' : 'Beğen'}</span>
                    </button>
                    <button 
                      onClick={() => setSelectedNewsItem(item)}
                      className="flex items-center gap-1.5 hover:text-slate-900 transition cursor-pointer"
                    >
                      <MessageCircle size={16} />
                      <span>Detay Gör</span>
                    </button>
                  </div>

                  <button 
                    onClick={() => setSelectedNewsItem(item)}
                    className="text-[#990000] hover:text-red-800 font-black text-xs flex items-center gap-1 cursor-pointer"
                  >
                    Tamamını Oku <ArrowRight size={13} />
                  </button>
                </div>
              </div>
            ))}
          </div>

        </div>

        {/* ─── RIGHT PANEL (w-[300px]): SAĞ SÜTUN BAĞLANTI & MENTÖR KARTLARI ─── */}
        <div className="hidden xl:block w-[300px] shrink-0 space-y-6">
          <ConnectionSuggestions 
            currentUser={currentUser}
            students={students}
            alumni={alumni}
            companies={companies}
            academicStaff={academicStaff}
            setView={setView}
            setSelectedUserId={setSelectedUserId}
            maxSuggestions={3}
          />


        </div>

      </div>

      {/* IN-APP DETAIL MODAL (FULL UNCROPPED IMAGE + COMPLETE OFFICIAL CONTENT) */}
      {selectedNewsItem && (
        <div
          className="fixed inset-0 z-[200] bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-3 sm:p-5 animate-fade-in"
          onClick={() => setSelectedNewsItem(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white dark:bg-slate-900 rounded-3xl w-full max-w-3xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden flex flex-col max-h-[90vh] relative animate-modal-enter"
          >
            <div className="p-4 sm:p-5 bg-gradient-to-r from-slate-900 via-slate-800 to-[#990000] text-white flex items-center justify-between shrink-0">
              <h3 className="font-black text-sm text-white flex items-center gap-2">
                <Newspaper size={17} className="text-amber-400" /> KGM Resmî İçerik Detayı
              </h3>
              <button 
                onClick={() => setSelectedNewsItem(null)} 
                className="w-8 h-8 rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center text-white transition cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            <div className="p-5 sm:p-7 overflow-y-auto space-y-5 flex-1 text-slate-700 dark:text-slate-200 no-scrollbar">
              <div className="space-y-1.5">
                <h2 className="text-lg sm:text-xl font-black text-slate-900 dark:text-white leading-snug">{selectedNewsItem.title}</h2>
                <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500 dark:text-slate-400 font-semibold">
                  <span className="flex items-center gap-1"><Clock size={12} /> {selectedNewsItem.date || selectedNewsItem.time || 'Güncel'}{selectedNewsItem.time && selectedNewsItem.date ? ` • ${selectedNewsItem.time}` : ''}</span>
                  {selectedNewsItem.location && <span className="flex items-center gap-1"><MapPin size={12} className="text-[#990000]" /> {selectedNewsItem.location}</span>}
                </div>
              </div>

              {(selectedNewsItem.imageUrl || selectedNewsItem.image) && (
                <div className="w-full rounded-2xl bg-slate-950/95 p-2 sm:p-3 flex items-center justify-center overflow-hidden">
                  <img
                    src={normalizeScrapedImageUrl(selectedNewsItem.imageUrl || selectedNewsItem.image, selectedNewsItem.itemType === 'event' ? 'event' : selectedNewsItem.itemType === 'announcement' ? 'announcement' : 'news')}
                    alt={selectedNewsItem.title}
                    className="w-auto max-w-full max-h-[60vh] object-contain rounded-xl mx-auto"
                    onError={(e) => { e.currentTarget.style.display = 'none'; }}
                  />
                </div>
              )}

              {isLoadingNewsDetail && (
                <div className="flex items-center gap-2.5 text-xs font-bold text-slate-500 dark:text-slate-400 bg-slate-50 dark:bg-slate-800/60 px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700">
                  <span className="w-4 h-4 border-2 border-[#990000] border-t-transparent rounded-full animate-spin shrink-0" />
                  <span>Resmî içerik esenyurt.edu.tr üzerinden tam olarak yükleniyor...</span>
                </div>
              )}

              <div className="border-t border-slate-100 dark:border-slate-800 pt-4">
                <RichContentRenderer content={selectedNewsItem.content || selectedNewsItem.description || selectedNewsItem.summary} />
              </div>

              {Array.isArray(selectedNewsItem.attachments) && selectedNewsItem.attachments.length > 0 && (
                <div className="flex flex-wrap gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                  {selectedNewsItem.attachments.map((att, idx) => (
                    <a
                      key={idx}
                      href={att.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-red-50 text-[#990000] border border-red-200 text-xs font-bold hover:bg-red-100 transition"
                    >
                      <Download size={13} /> {att.label}
                    </a>
                  ))}
                </div>
              )}
            </div>

            <div className="p-4 bg-slate-50 dark:bg-slate-900/90 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3 shrink-0">
              {(selectedNewsItem.url || selectedNewsItem.link) && (
                <a
                  href={selectedNewsItem.url || selectedNewsItem.link}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-black text-[#990000] dark:text-red-400 hover:underline"
                >
                  Orijinal Sayfayı Aç <ExternalLink size={14} />
                </a>
              )}
              <button 
                onClick={() => setSelectedNewsItem(null)}
                className={`ml-auto px-5 py-2 text-white rounded-xl text-xs font-bold transition cursor-pointer ${primaryBtnClass}`}
              >
                Kapat
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ─── 3. SUBPANEL FLOATING DOCK (KURUMSAL STANDART ALTI DOCK) ─── */}
      <SubPanelFloatingDock 
        currentUser={currentUser} 
        setView={setView} 
        setSelectedUserId={setSelectedUserId} 
        userRole={effectiveRole} 
        activeTab="news" 
      />

    </div>
  );
}