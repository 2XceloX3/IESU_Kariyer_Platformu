import useAppStore from '../store/useAppStore';
import React, { useState, useEffect, useMemo } from 'react';
import { Search, Bell, MessageCircle, Briefcase, Bookmark, Heart, Send, Plus, Users, Compass, UserCircle2, User, MoreHorizontal, X, CreditCard, CheckCircle, Clock, ShieldCheck, Crown, CheckCircle2, LayoutDashboard, Star, UserCheck, ArrowRight, FileText, Calendar, Wand2, Home, ClipboardList, Target, Globe, ChevronDown, MapPin, Newspaper, Camera, GraduationCap, BookOpen, Coffee } from 'lucide-react';
import ConnectionSuggestions from './ConnectionSuggestions';
import BranchNewsWidget from './BranchNewsWidget';
import JobsAndInternships from './JobsAndInternships';
import MessagingInterface from './MessagingInterface';
import PostComposer from './PostComposer';
import CareerShorts from './CareerShorts';
import { combineFeedItems } from '../utils/feedCombiner';
import PostCard from './PostCard';
import CareerNetwork from './CareerNetwork';
import Logo from './Logo';
import TopProfileMenu from './TopProfileMenu';
import CalendarPlanning from './CalendarPlanning';

import AICVBuilder from './AICVBuilder';
import ApplicationsPanel from './ApplicationsPanel';
import NavIcon from './shared/NavIcon';
import AlumniSurveys from './AlumniSurveys';
import ClubsDirectory from './ClubsDirectory';
import ExploreFeed from './ExploreFeed';
import SafeAvatar from './shared/SafeAvatar';
import FooterModals from './FooterModals';
import AlumniCoffeeChatModal from './student/AlumniCoffeeChatModal';

export default function AlumniFeed({ setView, setSelectedUserId, currentUser, userRole, academicRole, setSelectedGroupId, initialTab = 'feed' }) {
  const posts = useAppStore(state => state.posts);
  const setPosts = useAppStore(state => state.setPosts);
  const notifications = useAppStore(state => state.notifications);
  const setNotifications = useAppStore(state => state.setNotifications);
  const surveys = useAppStore(state => state.surveys);
  const news = useAppStore(state => state.news);
  const events = useAppStore(state => state.events);
  const generalEvents = useAppStore(state => state.generalEvents);
  const careerOpportunities = useAppStore(state => state.careerOpportunities);
  const students = useAppStore(state => state.students);
  const alumni = useAppStore(state => state.alumni);
  const companies = useAppStore(state => state.companies);
  const featuredOpportunities = useAppStore(state => state.featuredOpportunities);
  const mentorships = useAppStore(state => state.mentorships);
  const voluntaryInternships = useAppStore(state => state.voluntaryInternships);
  const applications = useAppStore(state => state.applications);
  const setApplications = useAppStore(state => state.setApplications);
  const jobs = useAppStore(state => state.jobs);
  const academicStaff = useAppStore(state => state.academicStaff);
  const announcements = useAppStore(state => state.announcements);
  const groups = useAppStore(state => state.groups);
  const setGroups = useAppStore(state => state.setGroups);
  const featureClubsShowcase = useAppStore(state => state.featureClubsShowcase);
  const featureClubApplications = useAppStore(state => state.featureClubApplications);
  const clubs = useAppStore(state => state.clubs);
  const setClubs = useAppStore(state => state.setClubs);
  const clubApplications = useAppStore(state => state.clubApplications);
  const setClubApplications = useAppStore(state => state.setClubApplications);
  const messages = useAppStore(state => state.messages);
  const setMessages = useAppStore(state => state.setMessages);
  const featureSurveys = useAppStore(state => state.featureSurveys);
  const featureAlumniCard = useAppStore(state => state.featureAlumniCard);
  const alumniCardApplications = useAppStore(state => state.alumniCardApplications);
  const setAlumniCardApplications = useAppStore(state => state.setAlumniCardApplications);
  const alumniCardForms = useAppStore(state => state.alumniCardForms);
  const [activeTab, setActiveTab] = useState(() => initialTab || 'feed');
  useEffect(() => {
    if (initialTab) {
      setActiveTab(initialTab);
    }
  }, [initialTab]); 
  const [footerModal, setFooterModal] = useState(null);
  const [feedFilter, setFeedFilter] = useState('for_you'); // for_you, following // feed, jobs, network
  const [showShorts, setShowShorts] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [showMentorshipModal, setShowMentorshipModal] = useState(false);
  const [mentorshipForm, setMentorshipForm] = useState({ title: '', hours: '', mode: 'Online', motivation: '' });
  const [showCardModal, setShowCardModal] = useState(false);
  const [cardForm, setCardForm] = useState({ tc: '', phone: '' });
  const [showEventsModal, setShowEventsModal] = useState(false);
  const [selectedNewsItem, setSelectedNewsItem] = useState(null);
  const [stories, setStories] = useState(() => {
    const defaults = [
      { id: 'st-1', authorName: 'İESÜ Mezunlar Portalı', authorAvatar: '/official_pdf_logo.png', mediaUrl: '/official_pdf_logo.png', caption: '2026 Mezunlar Buluşması ve Sektörel Komite Kayıtları Başladı!', createdAt: '1s önce' },
      { id: 'st-2', authorName: 'Kariyer Geliştirme Koordinatörlüğü', authorAvatar: '/official_pdf_logo.png', mediaUrl: '/official_pdf_logo.png', caption: 'Dijital Mezun Kartı & Küresel Mezun Ağı güncellendi!', createdAt: '3s önce' },
      { id: 'st-3', authorName: 'İESÜ Mezunlar Portalı', authorAvatar: '/official_pdf_logo.png', mediaUrl: '/official_pdf_logo.png', caption: 'Mezun-Öğrenci Kariyer Mentörlüğü Başvuruları Açıldı!', createdAt: '5s önce' }
    ];
    try {
      const saved = JSON.parse(localStorage.getItem('iesu_campus_stories_v1') || '[]');
      return [...saved, ...defaults];
    } catch (_) {
      return defaults;
    }
  });
  const setMentorships = useAppStore(state => state.setMentorships) || null;
  const followedUserIds = useAppStore(state => state.followedUserIds) || [];
  const coffeeChats = useAppStore(state => state.coffeeChats) || [];
  const updateCoffeeChatStatus = useAppStore(state => state.updateCoffeeChatStatus);
  const [showCoffeeChatModal, setShowCoffeeChatModal] = useState(false);
  const [visibleFeedCount, setVisibleFeedCount] = useState(12);

  const storeCurrentUser = useAppStore(state => state.currentUser);
  const effectiveCurrentUser = currentUser || storeCurrentUser;
  const EMPTY_ARRAY = useMemo(() => [], []);

  const allFeedItems = useMemo(() => {
    const isInternshipText = (text) => {
      const s = String(text || '').toLocaleLowerCase('tr-TR');
      return (
        s.includes('stajyer') ||
        s.includes('staj alımı') ||
        s.includes('staj ilanı') ||
        s.includes('#staj') ||
        s.includes('zorunlu staj') ||
        s.includes('yaz stajı') ||
        s.includes('ulusal staj')
      );
    };
    const alumniPosts = (posts || []).filter(p => {
      const targetAudience = String(p?.targetAudience || p?.audience || '').toLocaleLowerCase('tr-TR');
      if (targetAudience === 'student' || targetAudience === 'ogrenci') return false;
      const itemType = String(p?.type || p?.jobType || p?.badge || '').toLocaleLowerCase('tr-TR');
      if (itemType.includes('staj')) return false;
      if (isInternshipText(p?.content) || isInternshipText(p?.title) || isInternshipText(p?.jobTitle)) return false;
      return true;
    });
    const alumniJobs = (jobs || []).filter(j => {
      const t = String(j?.type || j?.jobType || j?.category || '').toLocaleLowerCase('tr-TR');
      if (t.includes('staj')) return false;
      if (isInternshipText(j?.title)) return false;
      return true;
    });
    const alumniOpportunities = (careerOpportunities || []).filter(o => {
      const t = String(o?.type || o?.category || '').toLocaleLowerCase('tr-TR');
      if (t.includes('staj') || isInternshipText(o?.title)) return false;
      return true;
    });
    return combineFeedItems({
      posts: alumniPosts,
      clubs: EMPTY_ARRAY,
      events,
      news,
      announcements,
      jobs: alumniJobs,
      generalEvents,
      careerOpportunities: alumniOpportunities,
      user: effectiveCurrentUser,
      followedUserIds,
    });
  }, [posts, EMPTY_ARRAY, events, news, announcements, jobs, generalEvents, careerOpportunities, effectiveCurrentUser, followedUserIds]);

  const filteredFeedItems = useMemo(() => {
    const q = searchQuery ? searchQuery.trim().toLocaleLowerCase('tr-TR') : '';
    return allFeedItems.filter(post => {
      if (q) {
        const c = (post.content || '').toLocaleLowerCase('tr-TR');
        const a = (post.author?.name || '').toLocaleLowerCase('tr-TR');
        if (!c.includes(q) && !a.includes(q)) return false;
      }
      if (feedFilter === 'jobs') {
        return post.sourceType === 'job' || post.sourceType === 'opportunity' || post.type === 'job' || post.isJob;
      }
      if (feedFilter === 'events') {
        return post.sourceType === 'event' || post.sourceType === 'announcement' || post.sourceType === 'news' || post.type === 'event';
      }
      if (feedFilter === 'following') {
        if (followedUserIds.length === 0) return true;
        return followedUserIds.includes(post.author?.id) || followedUserIds.includes(post.authorId) || post.author?.id === effectiveCurrentUser?.id;
      }
      return true;
    });
  }, [allFeedItems, searchQuery, feedFilter, followedUserIds, effectiveCurrentUser?.id]);

  const isAdmin = effectiveCurrentUser?.role === 'admin' || userRole === 'admin';
  const isStaff = !isAdmin && (effectiveCurrentUser?.role === 'staff' || userRole === 'staff');

  // Guarantee Alumni branch isolation for real alumni sessions without hijacking Admin/Staff preview
  useEffect(() => {
    if (!isAdmin && !isStaff) {
      const store = useAppStore.getState();
      if (store.setActivePortalBranch) store.setActivePortalBranch('alumni');
    }
  }, [isAdmin, isStaff]);
  const alumniName = effectiveCurrentUser?.name || (isAdmin ? 'Kariyer Geliştirme Koordinatörlüğü' : isStaff ? 'Kurumsal Personel' : 'Mezun');
  const alumniDept = isAdmin
    ? 'Kariyer Geliştirme Koordinatörlüğü'
    : isStaff
      ? (effectiveCurrentUser?.department || 'Kariyer Geliştirme Merkezi')
      : (effectiveCurrentUser?.department || 'Bölüm Belirtilmemiş');
  const alumniGradYear = (effectiveCurrentUser?.role === 'alumni' && (effectiveCurrentUser?.gradYear || effectiveCurrentUser?.graduationYear))
    ? (effectiveCurrentUser.gradYear || effectiveCurrentUser.graduationYear)
    : '';
  const alumniAvatar = effectiveCurrentUser?.avatar || '/iesu-logo.svg';
  const alumniId = effectiveCurrentUser?.id || effectiveCurrentUser?.uid || (isAdmin ? 'admin_1513' : 'self');

  const existingApp = (alumniCardApplications || []).find(a => a.tc === effectiveCurrentUser?.tc || a.email === effectiveCurrentUser?.email || a.name === effectiveCurrentUser?.name);
  const isFormActive = (alumniCardForms || []).length > 0 ? alumniCardForms[0]?.isActive : true;

  const handleCardSubmit = (e) => {
    e.preventDefault();
    const newApp = {
      id: `KART-${Date.now()}`,
      name: effectiveCurrentUser?.name || 'Mezun',
      tc: cardForm.tc,
      department: effectiveCurrentUser?.department || 'Mezun',
      gradYear: effectiveCurrentUser?.graduationYear || '2023',
      email: effectiveCurrentUser?.email || 'mezun@esenyurt.edu.tr',
      phone: cardForm.phone,
      date: new Date().toLocaleDateString('tr-TR'),
      status: 'Bekliyor'
    };
    if (setAlumniCardApplications) {
      setAlumniCardApplications([newApp, ...(alumniCardApplications || [])]);
    }
    setShowCardModal(false);
  };

  // Removed mock stories and defaultPosts
  
  const getManagedClubs = () => {
    if (userRole === 'admin' || currentUser?.role === 'admin') return clubs || [];
    if (!currentUser?.name) return [];
    return (clubs || []).filter(c => c.president?.name === currentUser?.name);
  };
  const isClubAdmin = getManagedClubs().length > 0;

  return (
    <div className="min-h-screen bg-transparent font-sans">
      {/* Hyper-Modern Navbar (Glassmorphism) */}
      <nav className="fixed top-0 w-full bg-white/90 dark:bg-[#0f172a]/90 backdrop-blur-xl border-b border-gray-100 dark:border-slate-800 z-50 transition-colors">
        <div className="w-full max-w-[1400px] mx-auto px-4 h-16 flex items-center justify-between relative">
          {/* LEFT: Logo & University Title */}
          <div className="flex items-center gap-3">
            <button onClick={() => setActiveTab('create_post')} className={`p-2 rounded-full transition-all flex items-center justify-center hover:bg-gray-100 dark:hover:bg-slate-800 cursor-pointer ${activeTab === 'create_post' ? 'text-emerald-600 bg-emerald-50 dark:bg-emerald-950/50 dark:text-emerald-400' : 'text-gray-600 dark:text-slate-300'}`} title="Gönderi Düzenle/Paylaş">
              <Star size={22} strokeWidth={activeTab === 'create_post' ? 2.5 : 2} className={activeTab === 'create_post' ? 'fill-current text-emerald-500/20' : ''} />
            </button>
            
            <div role="button" tabIndex={0} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.currentTarget.click(); } }}  className="flex items-center gap-3 cursor-pointer" onClick={() => { setActiveTab('feed'); setView('alumni'); window.scrollTo({ top: 0, behavior: 'smooth' }); }}>
              <Logo color="emerald" className="h-10 w-auto hover:scale-105 transition-transform shrink-0" />
              <div className="hidden sm:block text-left">
                <h1 className="text-[13px] font-black text-emerald-800 dark:text-emerald-300 tracking-tight leading-none mb-0.5">İstanbul Esenyurt Üniversitesi</h1>
                <p className="text-[10px] font-bold text-gray-500 dark:text-slate-400 tracking-wider">Kariyer Geliştirme Koordinatörlüğü</p>
              </div>
            </div>
          </div>

          {/* CENTER: Portal Badge */}
          <div className="absolute left-1/2 -translate-x-1/2 hidden md:flex items-center justify-center pointer-events-none z-20">
            <span className="px-4 py-1.5 rounded-full text-xs font-black uppercase tracking-wider text-white bg-gradient-to-r from-emerald-600 via-teal-600 to-emerald-700 shadow-md shadow-emerald-600/30 border border-emerald-300/60 flex items-center gap-2 whitespace-nowrap shrink-0">
              <span className="w-2 h-2 rounded-full bg-white animate-pulse shrink-0"></span>
              🎓 MEZUN AĞI & KARİYER PORTALI
            </span>
          </div>


          
          <div className="flex items-center gap-2 sm:gap-4 shrink-0">
            <button onClick={() => setView('notifications')} className={`p-2 rounded-full transition-all flex items-center justify-center hover:bg-emerald-50 dark:hover:bg-emerald-950/50 text-emerald-700 dark:text-emerald-400 cursor-pointer`} title="Bildirimler">
              <div className="relative">
                <Bell size={24} strokeWidth={2.5} className="fill-current text-emerald-700/10" />
                {((notifications || []).filter(n => n.userId === effectiveCurrentUser?.id && !n.read).length > 0) && (
                  <span className="absolute -top-1 -right-1 w-3 h-3 bg-emerald-500 rounded-full border-2 border-white dark:border-slate-900"></span>
                )}
              </div>
            </button>
            <TopProfileMenu currentUser={effectiveCurrentUser} userRole={userRole || 'alumni'} setView={setView} setSelectedUserId={setSelectedUserId} academicRole={academicRole} currentView="alumni" />
          </div>
        </div>
      </nav>

      <div className="pt-24 max-w-6xl mx-auto px-4 flex justify-center gap-6 pb-28 sm:pb-20">
        <div className="hidden lg:block w-[300px] shrink-0 sticky top-24 self-start max-h-[calc(100vh-6.5rem)] overflow-y-auto overscroll-contain no-scrollbar pb-24 z-20">
          <div className="bg-white dark:bg-[#131c31] rounded-2xl border border-gray-100 dark:border-slate-800 p-0 shadow-[0_8px_30px_rgb(0,0,0,0.04)] relative overflow-hidden text-center">
            <div className="h-24 bg-gradient-to-r from-emerald-800 via-teal-700 to-emerald-900 relative">
              <div className="absolute -bottom-10 left-1/2 -translate-x-1/2">
                <div className="w-20 h-20 rounded-full border-4 border-white dark:border-[#131c31] overflow-hidden bg-white shadow-md flex items-center justify-center">
                  <SafeAvatar 
                    src={alumniAvatar} 
                    name={alumniName} 
                    size="2xl" 
                    className="w-full h-full" 
                    alt="Mezun Avatar" 
                  />
                </div>
              </div>
            </div>
            <div className="pt-12 pb-6 px-6 text-center">
                  <h2 
                    onClick={() => {
                      if (setSelectedUserId) setSelectedUserId(alumniId);
                      useAppStore.getState().setSelectedUserId?.(alumniId);
                      setView('user_profile');
                    }}
                    className="text-[17px] font-black text-gray-900 dark:text-slate-100 leading-tight mb-1 cursor-pointer hover:text-emerald-700 dark:hover:text-emerald-400 transition flex items-center justify-center gap-1.5"
                    title="Mezun Profilini Aç"
                  >
                    {alumniName}
                    <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" title="Mezun Durumu Aktif"></span>
                  </h2>
                  <p className="text-[12px] font-bold text-gray-500 dark:text-slate-400 mb-4">
                    {isAdmin
                      ? 'Süper Yönetici & Koordinatör'
                      : isStaff
                        ? `${effectiveCurrentUser?.staffTitle || 'Kurumsal Personel'} • ${alumniDept}`
                        : (alumniGradYear ? `${alumniDept} • Mezuniyet: ${alumniGradYear}` : alumniDept)}
                  </p>
                  
                  <div className="flex justify-center gap-6 border-y border-gray-100 dark:border-slate-800 py-3 mb-4">
                    <button
                      type="button"
                      onClick={() => setView('network')}
                      className="text-center cursor-pointer group"
                    >
                      <p className="text-slate-600 dark:text-slate-400 text-[10px] font-black uppercase tracking-wider mb-0.5">Mezun Ağı</p>
                      <p className="text-[15px] font-black text-gray-900 dark:text-slate-100 group-hover:text-emerald-700 dark:group-hover:text-emerald-400 transition">{(followedUserIds || []).length} Bağlantı</p>
                    </button>
                    <div className="w-px bg-gray-100 dark:bg-slate-800"></div>
                    <button
                      type="button"
                      onClick={() => { setActiveTab('feed'); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
                      className="text-center cursor-pointer group"
                    >
                      <p className="text-slate-600 dark:text-slate-400 text-[10px] font-black uppercase tracking-wider mb-0.5">Paylaşım</p>
                      <p className="text-[15px] font-black text-gray-900 dark:text-slate-100 group-hover:text-emerald-700 dark:group-hover:text-emerald-400 transition">{(posts || []).filter(p => p?.author?.id === alumniId).length} Gönderi</p>
                    </button>
                  </div>

                  <div className="flex flex-col gap-2">
                    <button 
                      onClick={() => {
                        if (setSelectedUserId) setSelectedUserId(alumniId);
                        useAppStore.getState().setSelectedUserId?.(alumniId);
                        setView('user_profile');
                      }} 
                      className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-[12px] font-black transition-colors flex items-center justify-center gap-2 cursor-pointer shadow-xs"
                    >
                      <User size={14} /> Mezun Profilimi Görüntüle
                    </button>
                    <button 
                      onClick={() => setView('mbs')} 
                      className="w-full py-2 bg-gradient-to-r from-teal-700 to-emerald-700 hover:from-teal-800 hover:to-emerald-800 text-white rounded-xl text-[11px] font-black transition-all flex items-center justify-center gap-2 cursor-pointer shadow-xs"
                    >
                      <GraduationCap size={14} /> Mezun Bilgi Sistemi (MBS)
                    </button>
                  </div>
                </div>
          </div>

          {/* Mezun Mentörlük & Kariyer Katkısı */}
          <div className="mt-4 bg-gradient-to-br from-teal-950 via-slate-900 to-emerald-950 rounded-2xl p-4 text-white shadow-sm border border-emerald-800/40 text-left">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-lg bg-emerald-500/20 border border-emerald-400/30 flex items-center justify-center text-emerald-300">
                  <BookOpen size={14} />
                </div>
                <div>
                  <h4 className="text-[12px] font-black leading-tight text-white">Mezun Katkı & Mentörlük</h4>
                  <p className="text-[9px] text-emerald-200/70">Mezun Ağı & Kariyer Etkisi</p>
                </div>
              </div>
              <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-400/30 text-[9px] font-black">
                Aktif Ağ
              </span>
            </div>

            <div className="grid grid-cols-3 gap-2 py-2.5 border-y border-white/10 mb-3 text-center">
              <div className="bg-white/5 rounded-xl p-2">
                <span className="block text-base font-black text-emerald-300">{effectiveCurrentUser?.mentoringSessions ?? (mentorships || []).filter(m => m.mentorId === alumniId).length}</span>
                <span className="block text-[8px] font-bold text-emerald-200 uppercase tracking-wider">Mentörlük</span>
              </div>
              <div className="bg-white/5 rounded-xl p-2">
                <span className="block text-base font-black text-teal-300">{(posts || []).filter(p => p.author?.id === alumniId).length}</span>
                <span className="block text-[8px] font-bold text-teal-200 uppercase tracking-wider">Paylaşım</span>
              </div>
              <div className="bg-white/5 rounded-xl p-2">
                <span className="block text-base font-black text-cyan-300">{(coffeeChats || []).filter(c => c.alumniId === alumniId).length}</span>
                <span className="block text-[8px] font-bold text-cyan-200 uppercase tracking-wider">Görüşme</span>
              </div>
            </div>

            <button
              onClick={() => {
                if (setSelectedUserId) setSelectedUserId(alumniId);
                useAppStore.getState().setSelectedUserId?.(alumniId);
                setView('user_profile');
              }}
              className="w-full py-2 bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/40 text-emerald-200 hover:text-white rounded-xl text-[11px] font-bold transition flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <BookOpen size={12} /> Mezun Katkı Profilimi Gör
            </button>
          </div>
        </div>

        <div className="w-full max-w-[600px] shrink-0 space-y-6">
        {activeTab === 'create_post' && (
          <div className="space-y-5 animate-fade-in mb-6">
            <div className="bg-white dark:bg-[#131c31] rounded-2xl w-full p-4 sm:p-6 shadow-xs border border-slate-200/90 dark:border-slate-800">
              <div className="flex items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-3.5 mb-4">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                    <Star className="fill-current" size={18} />
                  </div>
                  <div>
                    <h2 className="text-base sm:text-lg font-black text-slate-900 dark:text-slate-100 leading-tight">
                      Gönderi Paylaş & Düzenle
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">
                      Mezunlar ağıyla kariyer güncellemelerinizi, mentorluk ve iş fırsatlarını paylaşın.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab('feed')}
                  className="px-3 py-1.5 rounded-xl text-xs font-bold bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-200/80 dark:border-slate-700 transition cursor-pointer shrink-0"
                >
                  ← Akışa Dön
                </button>
              </div>
              <PostComposer
                currentUser={effectiveCurrentUser}
                userRole={userRole}
                posts={posts}
                setPosts={setPosts}
                defaultExpanded={true}
                embedded={true}
              />
            </div>

            <div className="space-y-4">
              <div className="flex items-center justify-between px-1">
                <h3 className="text-xs font-black uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Son Paylaşımlar ({filteredFeedItems.length})
                </h3>
                <button
                  type="button"
                  onClick={() => setActiveTab('feed')}
                  className="text-xs font-bold text-emerald-600 dark:text-emerald-400 hover:underline cursor-pointer"
                >
                  Tüm Akışı Gör →
                </button>
              </div>
              {filteredFeedItems.slice(0, 5).map(post => (
                <PostCard key={post.id} post={post} currentUser={effectiveCurrentUser} students={students || EMPTY_ARRAY} alumni={alumni || EMPTY_ARRAY} setPosts={setPosts} setView={setView} setSelectedUserId={setSelectedUserId} />
              ))}
            </div>
          </div>
        )}

        {activeTab === 'search' && (
          <ExploreFeed posts={posts} setView={setView} setSelectedUserId={setSelectedUserId} currentUser={effectiveCurrentUser} hideDock={true} onBack={() => setActiveTab('feed')} />
        )}

        {activeTab === 'feed' && (
          <div className="w-full shrink-0 flex flex-col gap-6 animate-fade-in">
          <PostComposer currentUser={effectiveCurrentUser} userRole={userRole} posts={posts} setPosts={setPosts} />
          {/* Mezun Hızlı Erişim & Ekosistem Araçları */}
          <div className="bg-white dark:bg-[#131c31] rounded-2xl p-4 sm:p-5 border border-emerald-100 dark:border-slate-800 shadow-xs">
            <div className="flex items-center justify-between mb-3.5 px-1">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-emerald-600 inline-block animate-pulse"></span>
                <h3 className="text-sm font-black text-gray-900 dark:text-slate-100 tracking-tight">Mezun Ekosistem Araçları</h3>
              </div>
              <span className="text-[11px] font-bold text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/60 px-2.5 py-0.5 rounded-full border border-emerald-100 dark:border-emerald-900/50">İESÜ Mezunlar Portalı</span>
            </div>
            
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              <button
                type="button"
                onClick={() => {
                  const store = useAppStore.getState();
                  if (store.setActivePortalBranch) store.setActivePortalBranch('alumni');
                  setView('global_map');
                }}
                className="group flex flex-col items-start justify-between p-3.5 rounded-xl border border-slate-100 dark:border-slate-800 bg-gradient-to-b from-emerald-50/50 to-white dark:from-emerald-950/30 dark:to-[#131c31] hover:border-emerald-300 dark:hover:border-emerald-700 hover:shadow-sm transition-all text-left cursor-pointer min-h-[104px]"
              >
                <div className="w-8 h-8 rounded-lg bg-emerald-100/80 dark:bg-emerald-900/50 text-emerald-700 dark:text-emerald-300 flex items-center justify-center mb-2 group-hover:scale-105 transition-transform">
                  <Globe size={16} />
                </div>
                <div>
                  <span className="block text-[12px] font-extrabold text-slate-900 dark:text-slate-100 group-hover:text-emerald-700 dark:group-hover:text-emerald-400 transition-colors leading-snug">Küresel Harita</span>
                  <span className="block text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 leading-tight">Dünya mezun ağı</span>
                </div>
              </button>

              <button
                type="button"
                onClick={() => {
                  const store = useAppStore.getState();
                  if (store.setActivePortalBranch) store.setActivePortalBranch('alumni');
                  setView('alumni_card');
                }}
                className="group flex flex-col items-start justify-between p-3.5 rounded-xl border border-slate-100 dark:border-slate-800 bg-gradient-to-b from-teal-50/50 to-white dark:from-teal-950/30 dark:to-[#131c31] hover:border-teal-300 dark:hover:border-teal-700 hover:shadow-sm transition-all text-left cursor-pointer min-h-[104px]"
              >
                <div className="w-8 h-8 rounded-lg bg-teal-100/80 dark:bg-teal-900/50 text-teal-700 dark:text-teal-300 flex items-center justify-center mb-2 group-hover:scale-105 transition-transform">
                  <CreditCard size={16} />
                </div>
                <div>
                  <span className="block text-[12px] font-extrabold text-slate-900 dark:text-slate-100 group-hover:text-teal-700 dark:group-hover:text-teal-400 transition-colors leading-snug">Mezun Kartı</span>
                  <span className="block text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 leading-tight">Dijital kimlik</span>
                </div>
              </button>

              <button
                type="button"
                onClick={() => {
                  const store = useAppStore.getState();
                  if (store.setActivePortalBranch) store.setActivePortalBranch('alumni');
                  setView('birlik_agi');
                }}
                className="group flex flex-col items-start justify-between p-3.5 rounded-xl border border-slate-100 dark:border-slate-800 bg-gradient-to-b from-cyan-50/50 to-white dark:from-cyan-950/30 dark:to-[#131c31] hover:border-cyan-300 dark:hover:border-cyan-700 hover:shadow-sm transition-all text-left cursor-pointer min-h-[104px]"
              >
                <div className="w-8 h-8 rounded-lg bg-cyan-100/80 dark:bg-cyan-900/50 text-cyan-700 dark:text-cyan-300 flex items-center justify-center mb-2 group-hover:scale-105 transition-transform">
                  <GraduationCap size={16} />
                </div>
                <div>
                  <span className="block text-[12px] font-extrabold text-slate-900 dark:text-slate-100 group-hover:text-cyan-700 dark:group-hover:text-cyan-400 transition-colors leading-snug">Mezun Ağı</span>
                  <span className="block text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 leading-tight">Komite & birlik</span>
                </div>
              </button>

              <button
                type="button"
                onClick={() => {
                  const store = useAppStore.getState();
                  if (store.setActivePortalBranch) store.setActivePortalBranch('alumni');
                  setView('cvbuilder');
                }}
                className="group flex flex-col items-start justify-between p-3.5 rounded-xl border border-slate-100 dark:border-slate-800 bg-gradient-to-b from-slate-50/80 to-white dark:from-slate-800/40 dark:to-[#131c31] hover:border-slate-300 dark:hover:border-slate-600 hover:shadow-sm transition-all text-left cursor-pointer min-h-[104px]"
              >
                <div className="w-8 h-8 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 flex items-center justify-center mb-2 group-hover:scale-105 transition-transform">
                  <FileText size={16} />
                </div>
                <div>
                  <span className="block text-[12px] font-extrabold text-slate-900 dark:text-slate-100 group-hover:text-emerald-700 dark:group-hover:text-emerald-400 transition-colors leading-snug">Özgeçmiş (CV)</span>
                  <span className="block text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 leading-tight">Kariyer belgesi</span>
                </div>
              </button>
            </div>
          </div>

          <div className="flex items-center gap-5 sm:gap-6 border-b border-gray-200 dark:border-slate-800 px-2 overflow-x-auto no-scrollbar">
            {[
              { id: 'for_you', label: 'Senin İçin' },
              { id: 'jobs', label: 'İş & Kariyer' },
              { id: 'events', label: 'Etkinlik & Duyuru' },
              { id: 'following', label: 'Ağım' }
            ].map(tab => (
              <button
                key={tab.id}
                type="button"
                onClick={() => { setFeedFilter(tab.id); setVisibleFeedCount(12); }}
                className={`pb-3 font-bold text-[14px] whitespace-nowrap transition-colors relative cursor-pointer ${
                  feedFilter === tab.id
                    ? 'text-emerald-800 dark:text-emerald-300'
                    : 'text-gray-500 dark:text-slate-400 hover:text-gray-800 dark:hover:text-slate-200'
                }`}
              >
                {tab.label}
                {feedFilter === tab.id && (
                  <div className="absolute bottom-0 left-0 w-full h-[3px] bg-emerald-600 dark:bg-emerald-400 rounded-t-full"></div>
                )}
              </button>
            ))}
          </div>

          {/* Mezun Kariyer & Memnuniyet Değerlendirme Davet Kartı */}
          {(() => {
            const isSurveyCompleted = (() => {
              try {
                const uId = effectiveCurrentUser?.id || 'guest';
                return (
                  localStorage.getItem('survey_filled_SRV-101') === 'true' ||
                  localStorage.getItem(`survey_filled_SRV-101_${uId}`) === 'true' ||
                  localStorage.getItem('iesu_survey_completed_alumni') === 'true' ||
                  sessionStorage.getItem('survey_filled_SRV-101') === 'true' ||
                  sessionStorage.getItem('iesu_survey_completed_alumni') === 'true'
                );
              } catch {
                return false;
              }
            })();

            return (
              <div className="bg-gradient-to-r from-slate-950 via-emerald-950 to-slate-900 text-white rounded-2xl p-5 shadow-sm border border-emerald-500/30 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 animate-fade-in">
                <div className="flex items-start gap-3.5 min-w-0">
                  <div className="w-11 h-11 rounded-2xl bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 flex items-center justify-center shrink-0 mt-0.5">
                    <ClipboardList size={21} />
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h4 className="text-[14px] font-black text-white leading-snug">Resmî Mezun Değerlendirme Anketi</h4>
                      <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 text-[10px] font-bold shrink-0">
                        {isSurveyCompleted ? 'Katılım Sağlandı ✓' : '10 Soru'}
                      </span>
                    </div>
                    <p className="text-[12px] text-emerald-100/80 font-medium leading-relaxed mt-1">
                      {isSurveyCompleted 
                        ? 'Değerlendirmeniz başarıyla kaydedilmiştir. Üniversitemize katkınız için teşekkür ederiz.'
                        : 'Üniversitemizin akreditasyon ve kariyer kalitesini artırmak için mezuniyet sonrası deneyimlerinizi paylaşın.'}
                    </p>
                  </div>
                </div>
                {isSurveyCompleted ? (
                  <div className="w-full sm:w-auto px-4 py-2 bg-emerald-800/60 text-emerald-200 text-xs font-bold rounded-xl border border-emerald-500/40 flex items-center justify-center gap-1.5 shrink-0">
                    <CheckCircle2 size={14} className="text-emerald-300" />
                    <span>Katılımınız Alındı</span>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => window.dispatchEvent(new CustomEvent('open-survey-popup'))}
                    className="w-full sm:w-auto px-4 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black rounded-xl transition shadow-md shadow-emerald-600/30 flex items-center justify-center gap-1.5 shrink-0 cursor-pointer border border-emerald-400/30 whitespace-nowrap"
                  >
                    <span>Soruları Yanıtla</span>
                    <ArrowRight size={14} className="text-white" />
                  </button>
                )}
              </div>
            );
          })()}

          <div className="space-y-6">
            {filteredFeedItems.length === 0 ? (
              <div className="p-10 text-center bg-white dark:bg-[#131c31] rounded-2xl border border-gray-100 dark:border-slate-800 shadow-sm flex flex-col items-center justify-center min-h-[260px]">
                <div className="w-14 h-14 bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 rounded-2xl flex items-center justify-center mb-4 shadow-sm"><FileText size={28} /></div>
                <h3 className="text-base sm:text-lg font-black text-gray-900 dark:text-slate-100 mb-1.5">Bu filtrede görüntülenecek yayın bulunmuyor.</h3>
                <p className="text-xs sm:text-sm text-gray-500 dark:text-slate-400 font-medium max-w-sm leading-relaxed">
                  {feedFilter !== 'for_you'
                    ? 'Tüm mezun duyurularını, kariyer fırsatlarını ve ağ paylaşımlarını görmek için "Senin İçin" sekmesine geçebilirsiniz.'
                    : 'Mezun duyuruları, sektörel komite etkinlikleri ve kariyer paylaşımları yayınlandığında burada görünecek.'}
                </p>
                {feedFilter !== 'for_you' && (
                  <button
                    type="button"
                    onClick={() => setFeedFilter('for_you')}
                    className="mt-4 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl transition cursor-pointer"
                  >
                    Tüm Akışı Göster
                  </button>
                )}
              </div>
            ) : (
              <>
                {filteredFeedItems.slice(0, visibleFeedCount).map(post => (
                  <PostCard key={post.id} post={post} currentUser={effectiveCurrentUser} students={students || EMPTY_ARRAY} alumni={alumni || EMPTY_ARRAY} setPosts={setPosts} setView={setView} setSelectedUserId={setSelectedUserId} />
                ))}

                {visibleFeedCount < filteredFeedItems.length && (
                  <div className="pt-4 pb-2 text-center">
                    <button
                      type="button"
                      onClick={() => setVisibleFeedCount(prev => prev + 12)}
                      className="px-6 py-3 bg-white dark:bg-[#131c31] hover:bg-emerald-50 dark:hover:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 border-2 border-emerald-100 dark:border-emerald-900/60 hover:border-emerald-600 font-bold text-sm rounded-2xl shadow-sm transition-all active:scale-95 cursor-pointer"
                    >
                      Daha Fazla Gönderi Yükle ({filteredFeedItems.length - visibleFeedCount} kalan)
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
          </div>
        )}

        {featureSurveys && activeTab === 'surveys' && (
          <div className="w-full shrink-0 animate-fade-in mb-6">
            <AlumniSurveys surveys={surveys} currentUser={effectiveCurrentUser} />
          </div>
        )}

        </div>

        <div className="hidden xl:block w-[300px] shrink-0 space-y-6 sticky top-24 self-start max-h-[calc(100vh-6.5rem)] overflow-y-auto overscroll-contain no-scrollbar pb-24">
          {/* 1. MEZUN DALI ÖZEL GÜNDEM & HABERLER WIDGET'I */}
          <BranchNewsWidget branch="alumni" currentUser={effectiveCurrentUser} setView={setView} />

          {/* 2. MEZUN DALI ÖZEL BAĞLANTI & AĞ ÖNERİLERİ */}
          <ConnectionSuggestions 
            branch="alumni"
            currentUser={effectiveCurrentUser}
            students={students}
            alumni={alumni}
            companies={companies}
            academicStaff={academicStaff}
            setView={setView}
            setSelectedUserId={setSelectedUserId}
            maxSuggestions={4}
          />

          {/* 15 DAKİKA KAHVE & MİKRO-MENTORLUK RANDEVULARI (ALUMNI PANEL) */}
          <div
            className="bg-white/95 dark:bg-[#131c31] backdrop-blur-xl rounded-2xl border border-amber-200/90 dark:border-amber-900/50 p-5 shadow-sm space-y-3"
            data-testid="alumni-coffee-chat-widget"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 flex items-center justify-center font-black">
                  <Coffee size={16} />
                </div>
                <div>
                  <h3 className="font-black text-sm text-slate-900 dark:text-slate-100 leading-tight">
                    15 Dk Kahve Sohbeti
                  </h3>
                  <p className="text-[10px] font-bold text-amber-700 dark:text-amber-400 uppercase tracking-wider">
                    Öğrenci Mikro-Mentorluk
                  </p>
                </div>
              </div>

              <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-amber-50 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-900/60">
                {coffeeChats.filter(c => c.alumniId === alumniId && c.status === 'PENDING').length} Bekleyen
              </span>
            </div>

            <p className="text-xs text-slate-600 dark:text-slate-400 font-medium leading-relaxed">
              İESÜ öğrencileriyle 15 dakikalık hızlı kariyer provası, CV incelemesi ve sektör tecrübesi paylaşımı.
            </p>

            {/* Quick status counters */}
            <div className="grid grid-cols-3 gap-2 py-1 text-center">
              <div className="p-2 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-100 dark:border-slate-700/60">
                <p className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase">Bekleyen</p>
                <p className="text-base font-black text-amber-700 dark:text-amber-400 mt-0.5">
                  {coffeeChats.filter(c => c.alumniId === alumniId && c.status === 'PENDING').length}
                </p>
              </div>
              <div className="p-2 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-100 dark:border-slate-700/60">
                <p className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase">Onaylanan</p>
                <p className="text-base font-black text-emerald-700 dark:text-emerald-400 mt-0.5">
                  {coffeeChats.filter(c => c.alumniId === alumniId && c.status === 'CONFIRMED').length}
                </p>
              </div>
              <div className="p-2 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-100 dark:border-slate-700/60">
                <p className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase">Tamamlanan</p>
                <p className="text-base font-black text-blue-700 dark:text-blue-400 mt-0.5">
                  {coffeeChats.filter(c => c.alumniId === alumniId && c.status === 'COMPLETED').length}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setShowCoffeeChatModal(true)}
              className="w-full py-2.5 bg-gradient-to-r from-amber-700 to-amber-800 hover:from-amber-800 hover:to-amber-900 text-white rounded-xl text-xs font-black uppercase tracking-wider transition-all shadow-md flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Coffee size={14} />
              <span>Randevuları Yönet</span>
            </button>
          </div>

          <div className="bg-white/95 dark:bg-[#131c31] backdrop-blur-xl rounded-2xl border border-slate-100 dark:border-slate-800 p-5 shadow-[var(--shadow-soft)]">
            <h3 className="font-black text-gray-900 dark:text-slate-100 mb-2">Mezun Mentör Olun</h3>
            <p className="text-xs text-gray-500 dark:text-slate-400 font-medium mb-4 leading-relaxed">Mezun olarak tecrübelerinizi İESÜ öğrencileriyle paylaşın ve onlara kariyer yolculuklarında rehberlik edin.</p>
            <button
              type="button"
              onClick={() => setShowMentorshipModal(true)}
              className="w-full py-2.5 bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 border border-emerald-200/70 dark:border-emerald-800/60 rounded-xl text-[13px] font-bold transition-colors cursor-pointer"
            >
              Mentorluk Başvurusu Yap
            </button>
          </div>

          <div className="bg-gradient-to-br from-emerald-950 via-teal-800 to-emerald-900 rounded-2xl p-6 shadow-2xl text-white border border-emerald-700/50 relative overflow-hidden">
            <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full blur-2xl pointer-events-none"></div>
            <p className="text-[11px] font-black text-amber-300 uppercase tracking-widest mb-1.5 flex items-center gap-1.5 drop-shadow-[0_2px_4px_rgba(0,0,0,0.8)]">
              <Star size={13} className="text-amber-300 fill-current" /> Hızlı Erişim
            </p>
            <h3 className="font-black text-xl leading-tight mb-2 text-white drop-shadow-[0_2px_4px_rgba(0,0,0,0.9)]">
              Mezun Bilgi Sistemi
            </h3>
            <p className="text-xs text-white font-bold mb-5 leading-relaxed drop-shadow-[0_2px_4px_rgba(0,0,0,0.9)]">
              Kariyer Check-up, Mezun Kartı ve profil güncellemeleriniz için MBS'yi ziyaret edin.
            </p>
            <button 
              type="button"
              onClick={() => setView('mbs')} 
              className="w-full py-3.5 bg-white text-emerald-900 hover:bg-slate-100 rounded-xl text-xs font-black uppercase tracking-wider transition-all shadow-xl hover:scale-[1.02] active:scale-95 cursor-pointer flex items-center justify-center gap-2 border border-white"
            >
              Mezun Bilgi Sistemi'ne Git <ArrowRight size={16} />
            </button>
          </div>

          {/* Featured Opportunities */}
          {featuredOpportunities && (featuredOpportunities || []).filter(f => f.status === 'Yayında').length > 0 && (
            <div className="bg-white/95 dark:bg-[#131c31] backdrop-blur-xl rounded-2xl border border-slate-100 dark:border-slate-800 p-5 shadow-[var(--shadow-soft)]">
              <h3 className="font-black text-gray-900 dark:text-slate-100 mb-4 flex items-center gap-2 text-sm">
                <Star size={17} className="text-amber-500 fill-current" /> Öne Çıkan Fırsatlar
              </h3>
              <div className="space-y-3">
                {(featuredOpportunities || []).filter(f => f.status === 'Yayında').slice(0,2).map(feat => (
                  <button
                    key={feat.id}
                    type="button"
                    onClick={() => setView('jobs')}
                    className="w-full text-left group cursor-pointer block"
                  >
                    <div className="h-24 bg-slate-200 dark:bg-slate-800 rounded-xl overflow-hidden relative">
                      {feat.banner ? <img src={feat.banner} alt={feat.title || 'Fırsat'} className="w-full h-full object-cover group-hover:scale-105 transition" /> : <div className="w-full h-full bg-gradient-to-r from-emerald-700 to-teal-900"></div>}
                      <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/25 to-transparent group-hover:from-black/65 transition"></div>
                      <div className="absolute bottom-2.5 left-3 right-3">
                        <p className="text-white text-[12px] font-black truncate">{feat.title}</p>
                        <p className="text-emerald-100/90 text-[10px] font-medium truncate">{feat.organization}</p>
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Mentorships */}
          {mentorships && (mentorships || []).filter(m => m.status === 'Aktif').length > 0 && (
            <div className="bg-white/95 dark:bg-[#131c31] backdrop-blur-xl rounded-2xl border border-slate-100 dark:border-slate-800 p-5 shadow-[var(--shadow-soft)]">
              <h3 className="font-black text-gray-900 dark:text-slate-100 mb-4 flex items-center gap-2 text-sm">
                <UserCheck size={17} className="text-emerald-600 dark:text-emerald-400" /> Aktif Mentorluk Programları
              </h3>
              <div className="space-y-2.5">
                {(mentorships || []).filter(m => m.status === 'Aktif').slice(0,3).map(mnt => (
                  <button
                    key={mnt.id}
                    type="button"
                    onClick={() => setShowMentorshipModal(true)}
                    className="w-full text-left p-3 bg-emerald-50/60 dark:bg-emerald-950/30 rounded-xl border border-emerald-100 dark:border-emerald-900/50 hover:border-emerald-300 dark:hover:border-emerald-700 transition cursor-pointer group"
                  >
                    <p className="text-[12px] font-black text-slate-900 dark:text-slate-100 group-hover:text-emerald-700 dark:group-hover:text-emerald-400 transition">{mnt.programTitle}</p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">{mnt.mentorName} • {mnt.department}</p>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* PROFESSIONAL RIGHT SIDEBAR FOOTER */}
          <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 mt-6 text-[12px] text-gray-500 dark:text-slate-400 font-medium px-4 text-center">
            <button onClick={() => setFooterModal('about')} className="hover:text-emerald-700 dark:hover:text-emerald-400 transition-colors cursor-pointer">Hakkımızda</button>
            <button onClick={() => setFooterModal('accessibility')} className="hover:text-emerald-700 dark:hover:text-emerald-400 transition-colors cursor-pointer">Erişilebilirlik</button>
            <button onClick={() => setFooterModal('help')} className="hover:text-emerald-700 dark:hover:text-emerald-400 transition-colors cursor-pointer">Yardım Merkezi</button>
            <button onClick={() => setFooterModal('privacy')} className="hover:text-emerald-700 dark:hover:text-emerald-400 transition-colors cursor-pointer">Gizlilik ve KVKK</button>
            <button onClick={() => setFooterModal('careers')} className="hover:text-emerald-700 dark:hover:text-emerald-400 transition-colors cursor-pointer">Kariyer</button>
            <div className="w-full flex items-center justify-center gap-1 mt-2">
              <span className="font-bold text-emerald-700 dark:text-emerald-400">İESÜ Mezunlar Portalı</span>
              <span>© 2026</span>
            </div>
          </div>

        </div>

        {/* Applications Interface Overlay */}
        {activeTab === 'applications' && (
          <div className="fixed inset-0 z-[60] bg-gray-900/50 flex items-center justify-center p-4 sm:p-6 backdrop-blur-sm">
            <div className="bg-white rounded-xl w-full max-w-5xl max-h-[85vh] overflow-y-auto flex flex-col shadow-2xl animate-fade-in relative">
              <button 
                onClick={() => setActiveTab('feed')}
                className="absolute top-4 right-4 z-50 p-2 bg-white text-gray-500 hover:text-gray-900 hover:bg-gray-100 rounded-full shadow-md transition border border-gray-100"
              >
                <X size={20} />
              </button>
              <div className="p-4">
                <ApplicationsPanel 
                  applications={applications} 
                  setApplications={setApplications} 
                  jobs={jobs} 
                  currentUser={effectiveCurrentUser} 
                  userRole={userRole || "alumni"} 
                />
              </div>
            </div>
          </div>
        )}

        {activeTab === 'messaging' && (
          <div className="fixed inset-0 z-[60] bg-gray-900/40 flex items-end sm:items-center justify-center p-0 sm:p-6 backdrop-blur-sm">
            <div className="bg-white w-full max-w-5xl h-[95vh] sm:h-[85vh] sm:rounded-xl rounded-t-3xl overflow-hidden flex flex-col shadow-2xl animate-slide-up sm:animate-fade-in relative">
              {/* Modal Native Header */}
              <div className="h-12 w-full bg-white border-b border-gray-100 shrink-0 flex items-center justify-between px-4 z-50">
                <div className="w-10 h-1 bg-gray-200 rounded-full absolute left-1/2 -translate-x-1/2 top-2 sm:hidden"></div>
                <div className="font-bold text-gray-800 text-[15px] mx-auto sm:ml-2 mt-2 sm:mt-0">Mesajlar</div>
                <button onClick={() => setActiveTab('feed')} className="w-8 h-8 bg-gray-100 hover:bg-gray-200 text-gray-600 rounded-full flex items-center justify-center transition absolute right-3 top-2">
                  <X size={18} strokeWidth={2.5} />
                </button>
              </div>
              <div className="w-full flex-1 overflow-hidden flex flex-col relative">
              <MessagingInterface 
                 
                 
                currentUser={effectiveCurrentUser} 
                userRole={userRole} 
                contacts={[...(students || []), ...(alumni || []), ...(companies || []), ...(academicStaff || [])]} 
                groups={groups}
                setGroups={setGroups}
                stories={stories}
                setStories={setStories}
                setView={setView}
                setSelectedUserId={setSelectedUserId}
                isOverlay={true}
              />
              </div>
            </div>
          </div>
        )}

        {/* Calendar Overlay */}
        {activeTab === 'calendar' && (
          <div className="fixed inset-0 z-[60] bg-gray-900/50 flex items-center justify-center p-4 sm:p-6 backdrop-blur-sm">
            <div className="bg-white rounded-xl w-full max-w-5xl h-[85vh] overflow-hidden flex flex-col shadow-2xl animate-fade-in relative">
              <button 
                onClick={() => setActiveTab('feed')}
                className="absolute top-4 right-4 z-50 p-2 bg-white text-gray-500 hover:text-gray-900 hover:bg-gray-100 rounded-full shadow-md transition border border-gray-100"
              >
                <X size={20} />
              </button>
              <CalendarPlanning events={events} jobs={jobs} userRole={userRole} />
            </div>
          </div>
        )}

        {/* CV Builder Overlay */}
        {activeTab === 'cvbuilder' && (
          <div className="fixed inset-0 z-[60] bg-gray-900/50 flex items-center justify-center p-4 sm:p-6 backdrop-blur-sm">
            <div className="bg-white rounded-xl w-full max-w-6xl h-[90vh] overflow-hidden flex flex-col shadow-2xl animate-fade-in relative">
              <button 
                onClick={() => setActiveTab('feed')}
                className="absolute top-4 right-4 z-50 p-2 bg-white text-gray-500 hover:text-gray-900 hover:bg-gray-100 rounded-full shadow-md transition border border-gray-100"
              >
                <X size={20} />
              </button>
              <div className="h-full mt-12">
                <AICVBuilder currentUser={effectiveCurrentUser} />
              </div>
            </div>
          </div>
        )}

        {/* Mezun Kartı Modal */}
        {showCardModal && (
          <div className="fixed inset-0 z-[100] bg-gray-900/60 flex items-center justify-center p-4 backdrop-blur-sm">
            <div className="bg-white rounded-xl w-full max-w-md overflow-hidden shadow-2xl animate-fade-in">
              <div className="bg-gradient-to-r from-iesu-navy to-iesu-navy p-6 text-white relative">
                <button onClick={() => setShowCardModal(false)} className="absolute top-4 right-4 p-2 bg-white/10 hover:bg-white/20 rounded-full transition"><X size={16}/></button>
                <CreditCard size={32} className="mb-3 opacity-90"/>
                <h2 className="text-xl font-black">Mezun Kartı Başvurusu</h2>
                <p className="text-red-100 text-sm mt-1">Kartınızı almak için bilgilerinizi doğrulayın.</p>
              </div>
              <form onSubmit={handleCardSubmit} className="p-6 space-y-4">
                <div>
                  <label className="text-xs font-bold text-gray-600 block mb-1">Ad Soyad</label>
                  <input type="text" disabled value={effectiveCurrentUser?.name || 'Mezun'} className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm bg-gray-50 text-gray-500" />
                </div>
                <div>
                  <label className="text-xs font-bold text-gray-600 block mb-1">Bölüm & Mezuniyet Yılı</label>
                  <input type="text" disabled value={`${effectiveCurrentUser?.department || 'Mezun'} - ${effectiveCurrentUser?.graduationYear || '2023'}`} className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm bg-gray-50 text-gray-500" />
                </div>
                <div>
                  <label className="text-xs font-bold text-gray-600 block mb-1">E-posta Adresi</label>
                  <input type="email" disabled value={effectiveCurrentUser?.email || 'mezun@esenyurt.edu.tr'} className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm bg-gray-50 text-gray-500" />
                </div>
                <div>
                  <label className="text-xs font-bold text-gray-600 block mb-1">TC Kimlik No (Zorunlu)</label>
                  <input type="text" required maxLength="11" pattern="\d{11}" value={cardForm.tc} onChange={e => setCardForm({...cardForm, tc: e.target.value.replace(/\D/g,'')})} placeholder="11 Haneli TC Kimlik No" className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:ring-2 focus:ring-red-300 outline-none" />
                </div>
                <div>
                  <label className="text-xs font-bold text-gray-600 block mb-1">Telefon Numarası</label>
                  <input type="tel" required value={cardForm.phone} onChange={e => setCardForm({...cardForm, phone: e.target.value})} placeholder="05XX XXX XX XX" className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:ring-2 focus:ring-red-300 outline-none" />
                </div>
                
                <div className="pt-2">
                  <label className="flex items-start gap-3 cursor-pointer group">
                    <div className="relative flex items-start pt-1">
                      <input type="checkbox" required className="w-4 h-4 border-gray-300 rounded text-red-600 focus:ring-red-500 cursor-pointer" />
                    </div>
                    <span className="text-xs text-gray-500 font-medium leading-relaxed group-hover:text-gray-700 transition">
                      Kişisel verilerimin Mezun Kartı basımı ve işlemleri amacıyla işlenmesine dair <button type="button" onClick={() => { setShowCardModal(false); setView?.('kvkk'); }} className="text-red-600 font-bold hover:underline cursor-pointer">KVKK Aydınlatma Metni&apos;ni</button> okudum ve onaylıyorum.
                    </span>
                  </label>
                </div>
                
                <div className="pt-4 mt-4 border-t border-gray-100 flex gap-3">
                  <button type="button" onClick={() => setShowCardModal(false)} className="flex-1 bg-gray-100 text-gray-700 py-2.5 rounded-xl font-bold text-sm hover:bg-gray-200 transition">İptal</button>
                  <button type="submit" className="flex-[2] bg-[#990000] text-white py-2.5 rounded-xl font-bold text-sm hover:bg-red-700 transition shadow-sm">Başvuruyu Tamamla</button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Mentorship Application Modal */}
        {showMentorshipModal && (
          <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-fade-in">
            <div className="bg-white rounded-xl w-full max-w-md shadow-2xl overflow-hidden border border-gray-100">
              <div className="flex justify-between items-center p-5 border-b border-gray-100">
                <h3 className="font-black text-gray-900 text-lg">Mentorluk Başvurusu</h3>
                <button onClick={() => setShowMentorshipModal(false)} className="text-gray-500 hover:text-gray-600 p-1 rounded-lg hover:bg-gray-100 transition"><X size={20} /></button>
              </div>
              <form onSubmit={(e) => {
                e.preventDefault();
                const newMentorship = {
                  id: Date.now(),
                  mentorId: alumniId,
                  mentorName: effectiveCurrentUser?.name || 'Mezun',
                  department: effectiveCurrentUser?.department || 'Mezun',
                  programTitle: mentorshipForm.title,
                  status: 'Beklemede', // PENDING ADMIN APPROVAL
                  avatar: effectiveCurrentUser?.avatar || null,
                  hours: mentorshipForm.hours,
                  mode: mentorshipForm.mode,
                  motivation: mentorshipForm.motivation
                };
                
                if (setMentorships) {
                  setMentorships([newMentorship, ...(mentorships || [])]);
                } else {
                    try {
                    const storedMentorships = JSON.parse(localStorage.getItem('iesu_mentorships_v2') || '[]');
                    localStorage.setItem('iesu_mentorships_v2', JSON.stringify([newMentorship, ...storedMentorships]));
                  } catch (err) {}
                }

                window.toast?.success?.("Başvurunuz başarıyla alınmıştır. Kariyer Geliştirme Koordinatörlüğü yöneticisi tarafından onaylandıktan sonra ilan edilecektir.");
                setShowMentorshipModal(false);
                setMentorshipForm({ title: '', hours: '', mode: 'Online', motivation: '' });
              }} className="p-5 space-y-4">
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">Uzmanlık / Program Başlığı</label>
                  <input required type="text" value={mentorshipForm.title} onChange={e => setMentorshipForm({...mentorshipForm, title: e.target.value})} placeholder="Örn: Yazılım Mühendisliği Kariyer Rehberliği" className="w-full p-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-orange-500" />
                </div>
                <div className="flex gap-4">
                  <div className="flex-1">
                    <label className="block text-xs font-bold text-gray-700 mb-1">Haftalık Uygunluk (Saat)</label>
                    <input required type="number" min="1" max="20" value={mentorshipForm.hours} onChange={e => setMentorshipForm({...mentorshipForm, hours: e.target.value})} placeholder="Örn: 2" className="w-full p-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-orange-500" />
                  </div>
                  <div className="flex-1">
                    <label className="block text-xs font-bold text-gray-700 mb-1">Çalışma Şekli</label>
                    <select value={mentorshipForm.mode} onChange={e => setMentorshipForm({...mentorshipForm, mode: e.target.value})} className="w-full p-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-orange-500">
                      <option value="Online">Online</option>
                      <option value="Yüz Yüze">Yüz Yüze</option>
                      <option value="Hibrit">Hibrit</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">Motivasyon / Kısa Özgeçmiş</label>
                  <textarea required rows={3} value={mentorshipForm.motivation} onChange={e => setMentorshipForm({...mentorshipForm, motivation: e.target.value})} placeholder="Öğrencilerimize nasıl destek olabileceğinizi kısaca anlatın..." className="w-full p-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-orange-500"></textarea>
                </div>
                <div className="pt-2">
                  <button type="submit" className="w-full py-3 bg-teal-600 hover:bg-teal-700 text-white rounded-xl text-sm font-bold transition-colors">Başvuruyu Gönder</button>
                </div>
              </form>
            </div>
          </div>
        )}

      </div>
      {/* FLOATING DOCK (DEDICATED ALUMNI EMERALD DOCK - 100% INDEPENDENT BRANCH) */}
      <div className="fixed bottom-4 sm:bottom-6 left-1/2 -translate-x-1/2 z-50 animate-fade-in-up w-[95%] max-w-[420px]">
        <div className="bg-white/95 dark:bg-[#131c31]/95 backdrop-blur-2xl border-2 border-emerald-100 dark:border-emerald-500/40 p-2 sm:p-2.5 rounded-full shadow-[0_15px_40px_rgba(5,150,105,0.18)] flex items-center justify-between px-4 text-gray-800 dark:text-slate-100">
          
          {/* HOME - EMERALD GREEN */}
          <button onClick={() => { useAppStore.getState().setActivePortalBranch?.('alumni'); setActiveTab('feed'); setView?.('alumni'); window.scrollTo({ top: 0, behavior: 'smooth' }); }} className={`p-2.5 rounded-full transition-all flex items-center justify-center cursor-pointer ${activeTab === 'feed' ? 'bg-emerald-600 text-white shadow-md shadow-emerald-500/30' : 'text-slate-600 dark:text-slate-300 hover:text-emerald-600 dark:hover:text-emerald-300 hover:bg-emerald-50 dark:hover:bg-slate-800'}`} title="Mezun Akışı">
            <Home size={24} strokeWidth={2.2} />
          </button>
          
          {/* JOBS - VIBRANT GRADIENT EMERALD */}
          <button onClick={() => { useAppStore.getState().setActivePortalBranch?.('alumni'); setView('jobs'); }} className="w-12 h-10 sm:w-14 sm:h-11 rounded-2xl bg-gradient-to-tr from-emerald-600 via-teal-600 to-emerald-800 text-white shadow-lg shadow-emerald-500/40 flex items-center justify-center hover:scale-105 active:scale-95 transition-all mx-1 shrink-0 border border-emerald-300/40 cursor-pointer" title="İş & Kariyer Fırsatları">
            <Briefcase size={22} strokeWidth={2.5} />
          </button>
          
          {/* CENTER: SEARCH ICON (VIBRANT GRADIENT TEAL/EMERALD - KEŞFET & SOSYAL AĞ PORTALI) */}
          <button onClick={() => { useAppStore.getState().setActivePortalBranch?.('alumni'); setActiveTab('search'); window.scrollTo({ top: 0, behavior: 'smooth' }); }} className={`w-12 h-10 sm:w-14 sm:h-11 rounded-2xl bg-gradient-to-tr from-teal-500 via-emerald-500 to-emerald-700 text-white shadow-lg shadow-teal-500/40 flex items-center justify-center hover:scale-105 active:scale-95 transition-all mx-1 shrink-0 border border-white/50 cursor-pointer ${activeTab === 'search' ? 'ring-2 ring-white/80 ring-offset-2' : ''}`} title="Keşfet & Sosyal Ağ Portalı">
            <Search size={22} strokeWidth={2.8} />
          </button>
          
          {/* PROFILE AVATAR */}
          <button 
            onClick={() => {
              useAppStore.getState().setActivePortalBranch?.('alumni');
              if (setSelectedUserId) setSelectedUserId(alumniId);
              useAppStore.getState().setSelectedUserId?.(alumniId);
              setView('user_profile');
            }} 
            className="w-9 h-9 rounded-full flex items-center justify-center bg-white border-2 border-emerald-500 shadow-sm hover:scale-105 transition-all shrink-0 p-0.5 overflow-hidden cursor-pointer" 
            title="Mezun Profilim"
          >
            <SafeAvatar src={alumniAvatar} name={alumniName} size="xs" alt="Profile" />
          </button>
        </div>
      </div>
      

      {/* EVENTS MODAL */}
      {showEventsModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm">
          <div className="bg-white rounded-2xl w-full max-w-lg max-h-[80vh] overflow-y-auto mx-4 shadow-2xl animate-scale-in">
            <div className="flex items-center justify-between p-5 border-b border-gray-100">
              <h3 className="font-bold text-lg text-gray-900">Etkinlikler</h3>
              <button onClick={() => setShowEventsModal(false)} className="w-8 h-8 rounded-full hover:bg-gray-100 flex items-center justify-center transition"><X size={18} className="text-gray-500"/></button>
            </div>
            <div className="p-5 space-y-4">
              {(events || []).length === 0 ? (
                <div className="text-center py-10 text-gray-400">
                  <Calendar size={40} className="mx-auto mb-3 opacity-30" />
                  <p className="font-semibold">Henuz etkinlik bulunmuyor</p>
                  <p className="text-sm">Yeni etkinlikler eklendiginde burada gorunecek</p>
                </div>
              ) : (
                (events || []).map(e => (
                  <div key={e?.id} className="flex gap-4 p-4 bg-gray-50 rounded-xl hover:bg-gray-100 transition group cursor-pointer">
                    <div className="w-14 h-14 rounded-xl bg-red-50 flex flex-col items-center justify-center shrink-0">
                      <span className="text-lg font-black text-red-600 leading-none">{(e?.date || '').split(' ')[0] || '--'}</span>
                      <span className="text-[10px] font-bold text-red-500 uppercase">{(e?.date || '').split(' ')[1] || ''}</span>
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="font-bold text-gray-900 text-sm group-hover:text-red-600 transition">{e?.title}</p>
                      <p className="text-xs text-gray-500 mt-1">{e?.description || e?.location || ''}</p>
                      <div className="flex items-center gap-3 mt-2 text-[11px] text-gray-400">
                        <span className="flex items-center gap-1"><Calendar size={11}/> {e?.date || 'TBD'}</span>
                        {e?.location && <span className="flex items-center gap-1"><MapPin size={11}/> {e?.location}</span>}
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

            {/* SELECTED NEWS DETAIL MODAL */}
      {selectedNewsItem && (
        <div className="fixed inset-0 z-[9999] bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4 animate-fade-in font-sans">
          <div className="bg-white rounded-3xl max-w-xl w-full shadow-2xl border border-slate-100 overflow-hidden flex flex-col max-h-[90vh] relative">
            
            {/* Modal Header */}
            <div className="p-6 bg-gradient-to-r from-red-950 via-[#7A0000] to-slate-900 text-white flex items-center justify-between shrink-0">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-white/10 text-amber-300 flex items-center justify-center font-black">
                  <Newspaper size={22} />
                </div>
                <div>
                  <span className="text-[10px] font-black uppercase text-amber-300 tracking-wider bg-amber-400/20 px-2 py-0.5 rounded-full border border-amber-400/30">
                    {selectedNewsItem.category || 'Resmî Haber'}
                  </span>
                  <h3 className="font-black text-base text-white mt-1 leading-snug">{selectedNewsItem.title}</h3>
                </div>
              </div>

              <button 
                onClick={() => setSelectedNewsItem(null)} 
                className="w-8 h-8 rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center text-white transition cursor-pointer shrink-0"
              >
                <X size={18} />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 overflow-y-auto space-y-4 flex-1 text-slate-700 bg-slate-50/50">
              <div className="flex items-center gap-3 text-xs font-bold text-slate-500 bg-white p-3 rounded-2xl border border-slate-100">
                <span>📅 {selectedNewsItem.date || selectedNewsItem.time}</span>
                <span>•</span>
                <span>📍 {selectedNewsItem.location || 'İESÜ Kampüsü'}</span>
                <span>•</span>
                <span>👁️ {selectedNewsItem.readers || 'Resmî Yayın'}</span>
              </div>

              <div className="space-y-2">
                <h4 className="text-xs font-black uppercase text-[#990000] tracking-wider">Haber & İçerik Detayı</h4>
                <p className="text-sm font-medium leading-relaxed text-slate-800 bg-white p-4 rounded-2xl border border-slate-100">
                  {selectedNewsItem.summary}
                </p>
              </div>

              <div className="flex items-center justify-between p-3.5 bg-emerald-50 rounded-2xl border border-emerald-100 text-emerald-800 text-xs font-bold">
                <span>İlgili Birim: Kariyer Geliştirme Koordinatörlüğü</span>
                <span className="bg-emerald-600 text-white px-2.5 py-1 rounded-full text-[10px] uppercase font-black">Resmî Haber</span>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="p-4 bg-slate-50 border-t border-slate-100 flex justify-end shrink-0">
              <button 
                onClick={() => setSelectedNewsItem(null)} 
                className="px-6 py-2.5 bg-slate-900 hover:bg-black text-white rounded-xl text-xs font-bold transition cursor-pointer"
              >
                Kapat
              </button>
            </div>
          </div>
        </div>
      )}

      {/* CAREER SHORTS FULLSCREEN MODAL */}
      {showShorts && <CareerShorts setView={setView} onClose={() => setShowShorts(false)} />}

      {/* INTERACTIVE FOOTER MODALS */}
      <FooterModals activeModal={footerModal} onClose={() => setFooterModal(null)} setView={setView} />

      {/* 15 DAKİKA KAHVE & MİKRO-MENTORLUK MODALI (ALUMNI GÖRÜNÜMÜ) */}
      {showCoffeeChatModal && (
        <AlumniCoffeeChatModal
          isOpen={showCoffeeChatModal}
          onClose={() => setShowCoffeeChatModal(false)}
          currentUser={effectiveCurrentUser}
          userRole="alumni"
        />
      )}
    </div>
  );
}







