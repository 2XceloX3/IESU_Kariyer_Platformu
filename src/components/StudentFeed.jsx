import useAppStore from '../store/useAppStore';
import { computeCareerProgress, gradeFromPercent } from '../utils/careerProgress';
import React, { useState, useEffect, useMemo } from 'react';
import { Search, Bell, MessageCircle, Briefcase, Bookmark, Heart, Send, Plus, Users, Compass, UserCircle2, MoreHorizontal, X, CreditCard, CheckCircle, Clock, ShieldCheck, Crown, CheckCircle2, LayoutDashboard, Star, UserCheck, ArrowRight, ChevronRight, FileText, Calendar, Wand2, Home, ClipboardList, Target, Globe, ChevronDown, Sparkles, Newspaper, MapPin, Share2, Award, User, Settings, BookOpen, GraduationCap, Rocket, Zap, Radar, Coffee } from 'lucide-react';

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
import StudentSurveys from './StudentSurveys';
import ClubsDirectory from './ClubsDirectory';
import ExploreFeed from './ExploreFeed';
import TeamUpMentorHub from './TeamUpMentorHub';
import SafeAvatar from './shared/SafeAvatar';
import FooterModals from './FooterModals';
import ConnectionSuggestions from './ConnectionSuggestions';
import BranchNewsWidget from './BranchNewsWidget';
import MentorRequestModal from './modals/MentorRequestModal';
import CareerReadinessWidget from './student/CareerReadinessWidget';
import AlumniCoffeeChatModal from './student/AlumniCoffeeChatModal';
import ATSResumeScannerModal from './student/ATSResumeScannerModal';
import { VERIFIED_MENTORS } from '../data/mentorsData';
import { initialClubs } from '../data/mockClubsData';
import { canManageClub, getClubMembershipState, canViewClubContent } from '../utils/clubSocialNetwork';

const EMPTY_ARRAY = [];

export default function StudentFeed({ setView, setSelectedUserId, currentUser, userRole, academicRole, setSelectedGroupId, initialTab = 'feed' }) {
  const [footerModal, setFooterModal] = useState(null);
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
  const storeFollowedClubIds = useAppStore(state => state.followedClubIds);
  const followedClubIds = Array.isArray(storeFollowedClubIds) ? storeFollowedClubIds : EMPTY_ARRAY;
  const toggleFollowClub = useAppStore(state => state.toggleFollowClub);
  const setSelectedClubId = useAppStore(state => state.setSelectedClubId);
  const [stories, setStories] = useState(() => {
    const defaults = [
      { id: 'st-1', authorName: 'İESÜ Kariyer Merkezi', authorAvatar: '/official_pdf_logo.png', mediaUrl: '/official_pdf_logo.png', caption: '2026 Bahar Dönemi Zorunlu Staj & KGM Başvuruları Başladı!', createdAt: '1s önce' },
      { id: 'st-2', authorName: 'İESÜ Kariyer Geliştirme Merkezi', authorAvatar: '/official_pdf_logo.png', mediaUrl: '/official_pdf_logo.png', caption: 'Ulusal Staj Programı (USP) & Özgeçmiş Atölyesi B-Blok Amfide!', createdAt: '3s önce' },
      { id: 'st-3', authorName: 'İESÜ Mezunlar Portalı', authorAvatar: '/official_pdf_logo.png', mediaUrl: '/official_pdf_logo.png', caption: 'Mezun-Öğrenci Mentorluk Eşleşmeleri Açıldı!', createdAt: '5s önce' }
    ];
    try {
      const saved = JSON.parse(localStorage.getItem('iesu_campus_stories_v1') || '[]');
      return [...saved, ...defaults];
    } catch (_) {
      return defaults;
    }
  });
  const [mentorships, setMentorships] = useState(() => {
    try {
      const saved = localStorage.getItem('iesu_mentorships_v2');
      return saved ? JSON.parse(saved) : [];
    } catch { return []; }
  });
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
  const [activeTab, setActiveTab] = useState(() => initialTab || 'feed');
  useEffect(() => {
    if (initialTab) {
      setActiveTab(initialTab);
    }
  }, [initialTab]);
  const [feedFilter, setFeedFilter] = useState('for_you'); // for_you, following // feed, jobs, network
  const [showShorts, setShowShorts] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [showMentorshipModal, setShowMentorshipModal] = useState(false);
  const [showMentorsModal, setShowMentorsModal] = useState(false);
  const [mentorshipForm, setMentorshipForm] = useState({ title: '', hours: '', mode: 'Online', motivation: '' });
  const [selectedNewsItem, setSelectedNewsItem] = useState(null);
  const [showAllNewsModal, setShowAllNewsModal] = useState(false);
  const [selectedMentorForRequest, setSelectedMentorForRequest] = useState(null);
  const [showCoffeeChatModal, setShowCoffeeChatModal] = useState(false);
  const [selectedAlumnusForChat, setSelectedAlumnusForChat] = useState(null);
  const [showAtsModal, setShowAtsModal] = useState(false);
  const [showCareerHubModal, setShowCareerHubModal] = useState(false);
  const storeFollowedUserIds = useAppStore(state => state.followedUserIds);
  const followedUserIds = Array.isArray(storeFollowedUserIds) ? storeFollowedUserIds : EMPTY_ARRAY;

  // Guarantee Student branch isolation
  useEffect(() => {
    const store = useAppStore.getState();
    if (store.setActivePortalBranch) store.setActivePortalBranch('student');
  }, []);

  const storeCurrentUser = useAppStore(state => state.currentUser);
  const effectiveCurrentUser = currentUser || storeCurrentUser;

  const isAdmin = userRole === 'admin' || effectiveCurrentUser?.role === 'admin';
  const studentName = effectiveCurrentUser?.name || 'Öğrenci';
  const studentDept = isAdmin ? 'Kariyer Geliştirme Koordinatörlüğü' : (effectiveCurrentUser?.department || 'Bölüm Belirtilmemiş');
  const studentYear = effectiveCurrentUser?.year || effectiveCurrentUser?.classLevel || effectiveCurrentUser?.graduationYear || '';
  const studentAvatar = effectiveCurrentUser?.avatar || '/iesu-logo.svg';
  const studentId = effectiveCurrentUser?.id || effectiveCurrentUser?.uid || effectiveCurrentUser?.studentNo || 'self';
  const authoredPostCount = useMemo(() => (posts || []).filter(post => {
    const authorId = post.author?.id || post.authorId || post.userId;
    const sameId = authorId && String(authorId) === String(studentId);
    const authorName = post.author?.name || post.authorName;
    const sameName = authorName && effectiveCurrentUser?.name && authorName === effectiveCurrentUser.name;
    return sameId || sameName;
  }).length, [posts, studentId, effectiveCurrentUser?.name]);
  const [visibleFeedCount, setVisibleFeedCount] = useState(12);

  const clubList = useMemo(() => (clubs && clubs.length > 0) ? clubs : initialClubs, [clubs]);

  // KGB Kariyer Karnesi İlerleme Hesaplaması (Render içi 3x IIFE yerine tek useMemo)
  const careerProgress = useMemo(() => {
    return computeCareerProgress({ user: effectiveCurrentUser || currentUser, applications: applications || [] });
  }, [effectiveCurrentUser, currentUser, applications]);

  const careerGrade = useMemo(() => {
    return gradeFromPercent(careerProgress.percent);
  }, [careerProgress.percent]);

  const allFeedItems = useMemo(() => {
    const combined = combineFeedItems({
      posts,
      clubs: clubList,
      events,
      news,
      announcements,
      jobs,
      generalEvents,
      careerOpportunities,
      user: effectiveCurrentUser,
      followedClubIds,
      followedUserIds,
    });
    const seen = new Set(combined.map(i => String(i.id)));
    const fallbackPosts = (posts || []).filter(p => p && typeof p === 'object' && !seen.has(String(p.id)) && p.status !== 'draft' && p.status !== 'cancelled');
    return [...combined, ...fallbackPosts];
  }, [posts, clubList, events, news, announcements, jobs, generalEvents, careerOpportunities, effectiveCurrentUser, followedClubIds, followedUserIds]);

  const clubFeedItems = useMemo(() => {
    return allFeedItems.filter(p => p && (p.isClubPost || p.clubId || p.author?.role === 'club' || (typeof p.feedType === 'string' && p.feedType.startsWith('club'))));
  }, [allFeedItems]);

  const filteredFeedItems = useMemo(() => {
    const q = searchQuery ? searchQuery.trim().toLocaleLowerCase('tr-TR') : '';

    return allFeedItems.filter(post => {
      if (q) {
        const c = (post.content || post.title || '').toLocaleLowerCase('tr-TR');
        const a = (typeof post.author === 'string' ? post.author : (post.author?.name || post.clubName || '')).toLocaleLowerCase('tr-TR');
        if (!c.includes(q) && !a.includes(q)) return false;
      }
      if (feedFilter === 'jobs') {
        const text = `${post.content || ''} ${post.title || ''} ${post.type || ''}`.toLocaleLowerCase('tr-TR');
        return post.sourceType === 'job' || post.sourceType === 'opportunity' || post.type === 'job' || post.isJob || text.includes('staj') || text.includes('yeni ilan');
      }
      if (feedFilter === 'events') {
        return post.sourceType === 'event' || post.sourceType === 'announcement' || post.sourceType === 'news' || post.type === 'event';
      }
      if (feedFilter === 'following') {
        const isFollowedClubPost = post.clubId && followedClubIds.map(String).includes(String(post.clubId));
        const isMemberClubPost = post.membershipState?.isMember;
        if (isFollowedClubPost || isMemberClubPost) return true;
        if (followedUserIds.length === 0 && followedClubIds.length === 0) return true;
        return followedUserIds.includes(post.author?.id) || followedUserIds.includes(post.authorId) || post.author?.id === effectiveCurrentUser?.id;
      }
      return true;
    });
  }, [allFeedItems, searchQuery, feedFilter, followedUserIds, followedClubIds, effectiveCurrentUser?.id]);

  const getManagedClubs = () => {
    return (clubList || []).filter(c => canManageClub(c, effectiveCurrentUser));
  };
  const isClubAdmin = getManagedClubs().length > 0;

  return (
    <div className="min-h-screen bg-transparent font-sans">
      {/* Hyper-Modern Navbar (Z-40 — Sağ panel ve içeriklerin üstünde, Modaller z-9999 altında) */}
      <nav className="fixed top-0 w-full bg-white/90 dark:bg-[#0f172a]/90 backdrop-blur-xl border-b border-gray-100 dark:border-slate-800 z-40 transition-colors">
        <div className="w-full max-w-[1400px] mx-auto px-4 h-16 flex items-center justify-between relative">
          {/* LEFT: Logo & University Title */}
          <div className="flex items-center gap-3">
            <button 
              onClick={() => setActiveTab('create_post')} 
              className={`p-2 rounded-full transition-all flex items-center justify-center hover:bg-red-50 dark:hover:bg-rose-950/50 cursor-pointer ${activeTab === 'create_post' ? 'text-white bg-[#990000] shadow-sm' : 'text-[#990000] dark:text-rose-400'}`} 
              title="Yeni Gönderi Paylaş"
            >
              <Plus size={22} strokeWidth={2.5} />
            </button>
            
            <div role="button" tabIndex={0} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.currentTarget.click(); } }} className="flex items-center gap-3 cursor-pointer" onClick={() => { useAppStore.getState().setActivePortalBranch?.('student'); setActiveTab('feed'); setView?.('student'); window.scrollTo({ top: 0, behavior: 'smooth' }); }}>
              <Logo color="red" className="h-10 w-auto hover:scale-105 transition-transform shrink-0" />
              <div className="hidden sm:block text-left">
                <h1 className="text-[13px] font-black text-[#990000] dark:text-rose-400 tracking-tight leading-none mb-0.5">İstanbul Esenyurt Üniversitesi</h1>
                <p className="text-[10px] font-bold text-gray-500 dark:text-slate-400 tracking-wider">Kariyer Geliştirme Koordinatörlüğü</p>
              </div>
            </div>
          </div>

          {/* CENTER: Portal Badge */}
          <div className="absolute left-1/2 -translate-x-1/2 hidden md:flex items-center justify-center pointer-events-none z-20">
            <span className="px-4 py-1.5 rounded-full text-xs font-black uppercase tracking-wider text-white bg-gradient-to-r from-red-900 via-[#990000] to-red-700 shadow-md shadow-red-900/30 border border-red-300/60 flex items-center gap-2 whitespace-nowrap shrink-0">
              <span className="w-2 h-2 rounded-full bg-white animate-pulse shrink-0"></span>
              🎓 ÖĞRENCİ AĞI & KARİYER PORTALI
            </span>
          </div>


          
          <div className="flex items-center gap-2 sm:gap-4 shrink-0">
            <button onClick={() => setView('notifications')} className={`p-2 rounded-full transition-all flex items-center justify-center hover:bg-red-50 dark:hover:bg-rose-950/50 text-[#990000] dark:text-rose-400 cursor-pointer`} title="Bildirimler">
              <div className="relative">
                <Bell size={24} strokeWidth={2.5} className="fill-current text-[#990000]/10" />
                {((notifications || []).filter(n => n.userId === effectiveCurrentUser?.id && !n.read).length > 0) && (
                  <span className="absolute -top-1 -right-1 w-3 h-3 bg-red-500 rounded-full border-2 border-white dark:border-slate-900"></span>
                )}
              </div>
            </button>
            <TopProfileMenu currentUser={effectiveCurrentUser} userRole={userRole || 'student'} setView={setView} setSelectedUserId={setSelectedUserId} academicRole={academicRole} currentView="student" />
          </div>
        </div>
      </nav>

      {/* Main Container - Padded for Navbar */}
      <div className="pt-24 max-w-[1320px] mx-auto px-4 flex items-start justify-center gap-6 pb-28 sm:pb-20">
        
        {/* LEFT PANEL: Profile & KGB Kariyer Karnesi */}
        <div className="hidden lg:block w-[280px] shrink-0 sticky top-24 space-y-3 self-start max-h-[calc(100vh-6.5rem)] overflow-y-auto overscroll-contain no-scrollbar pb-24 z-20">
          <div className="bg-white dark:bg-[#131c31] rounded-2xl border border-gray-100 dark:border-slate-800 overflow-hidden shadow-[0_4px_20px_rgb(0,0,0,0.03)]">
            <div className="h-20 bg-gradient-to-r from-[#8F0808] to-[#990000] relative">
              <div className="absolute -bottom-8 left-1/2 -translate-x-1/2">
                <div className="w-16 h-16 rounded-full border-3 border-white dark:border-[#131c31] overflow-hidden bg-white shadow-md flex items-center justify-center">
                  <SafeAvatar 
                    src={studentAvatar} 
                    name={studentName} 
                    size="2xl" 
                    className="w-full h-full" 
                    alt="User" 
                  />
                </div>
              </div>
            </div>
            <div className="pt-10 pb-4 px-4 text-center">
              <h2 onClick={() => { if (setSelectedUserId) setSelectedUserId(studentId); useAppStore.getState().setSelectedUserId?.(studentId); setView('user_profile'); }} className="text-[16px] font-black text-gray-900 dark:text-slate-100 leading-tight mb-0.5 cursor-pointer hover:text-[#990000] dark:hover:text-rose-400 transition">{studentName}</h2>
              <p className="text-[12px] font-medium text-gray-500 dark:text-slate-400 mb-3">
                {isAdmin ? 'Kariyer Geliştirme Koordinatörlüğü' : `${studentDept}${studentYear ? ` • ${studentYear}` : ''}`}
              </p>
                  
              <div className="flex justify-center gap-6 border-y border-gray-100 dark:border-slate-800 py-2.5 mb-3">
                <button
                  type="button"
                  onClick={() => setView('network')}
                  className="text-center cursor-pointer group"
                >
                  <p className="text-slate-600 dark:text-slate-400 text-[10px] font-bold uppercase tracking-wider mb-0.5">Takip</p>
                  <p className="text-[14px] font-black text-gray-900 dark:text-slate-100 group-hover:text-[#990000] dark:group-hover:text-rose-400 transition">{followedUserIds.length}</p>
                </button>
                <div className="w-px bg-gray-100 dark:bg-slate-800"></div>
                <button
                  type="button"
                  onClick={() => { setActiveTab('feed'); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
                  className="text-center cursor-pointer group"
                >
                  <p className="text-slate-600 dark:text-slate-400 text-[10px] font-bold uppercase tracking-wider mb-0.5">Gönderi</p>
                  <p className="text-[14px] font-black text-gray-900 dark:text-slate-100 group-hover:text-[#990000] dark:group-hover:text-rose-400 transition">{authoredPostCount}</p>
                </button>
              </div>
              <div className="flex flex-col gap-1.5">
                <button 
                  onClick={() => { if (setSelectedUserId) setSelectedUserId(studentId); useAppStore.getState().setSelectedUserId?.(studentId); setView('user_profile'); }} 
                  className="w-full py-2 bg-gradient-to-r from-red-900 via-[#990000] to-red-700 hover:from-red-800 hover:to-red-600 text-white rounded-xl text-[11px] font-black transition-all flex items-center justify-center gap-2 cursor-pointer shadow-2xs border border-red-400/30"
                >
                  <User size={13} /> Öğrenci Profilimi Görüntüle
                </button>
                <button 
                  onClick={() => setView('profile_update')} 
                  className="w-full py-1.5 bg-red-50 dark:bg-rose-950/50 text-[#990000] dark:text-rose-300 hover:bg-red-100 dark:hover:bg-rose-900/50 rounded-xl text-[11px] font-bold transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Settings size={12} /> Kariyer Durumunu Güncelle
                </button>
              </div>
            </div>
          </div>

          {/* Öğrenci KGB — Kariyer Gelişim Belgesi & Yetenek Karnesi Özeti */}
          <div className="bg-white dark:bg-[#131c31] rounded-2xl border border-red-100 dark:border-slate-800 shadow-[0_4px_20px_rgb(153,0,0,0.03)] p-3.5 text-left transition-all hover:border-red-200 dark:hover:border-rose-900/60">
            <div className="flex items-center justify-between mb-2.5">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-xl bg-red-50 dark:bg-rose-950/60 border border-red-200/60 dark:border-rose-900/50 flex items-center justify-center text-[#990000] dark:text-rose-400 shadow-2xs">
                  <GraduationCap size={15} />
                </div>
                <div>
                  <h4 className="text-[12px] font-black leading-tight text-gray-900 dark:text-slate-100">KGB Kariyer Karnem</h4>
                  <p className="text-[9px] font-semibold text-gray-500 dark:text-slate-400">Profil ilerlemesi</p>
                </div>
              </div>
              <span className="px-2 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-900/50 text-[9px] font-black">
                {careerProgress.percent == null ? 'Veri yok' : `Aktif • %${careerProgress.percent}`}
              </span>
            </div>

            {/* İlerleme Çubuğu */}
            <div className="mb-2.5">
              <div className="flex justify-between text-[10px] font-bold text-gray-500 dark:text-slate-400 mb-1">
                <span>Profil tamamlama</span>
                <span className="text-[#990000] dark:text-rose-400 font-black">{careerGrade.letter === '—' ? 'Veri yok' : careerGrade.letter}</span>
              </div>
              <div className="h-1.5 w-full bg-red-50 dark:bg-slate-800 rounded-full overflow-hidden">
                <div className="h-full bg-gradient-to-r from-amber-500 via-[#990000] to-emerald-500 rounded-full" style={{ width: `${careerProgress.percent == null ? 0 : careerProgress.percent}%` }} />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-1.5 py-2 border-y border-gray-100 dark:border-slate-800 mb-2.5 text-center">
              <div className="bg-slate-50 dark:bg-slate-800/60 rounded-xl p-1.5 border border-gray-100/80 dark:border-slate-700/60">
                <span className="block text-sm font-black text-[#990000] dark:text-rose-400">{effectiveCurrentUser?.internships ?? 0}</span>
                <span className="block text-[8px] font-bold text-gray-500 dark:text-slate-400 uppercase tracking-wider">Staj</span>
              </div>
              <div className="bg-slate-50 dark:bg-slate-800/60 rounded-xl p-1.5 border border-gray-100/80 dark:border-slate-700/60">
                <span className="block text-sm font-black text-amber-700 dark:text-amber-400">{effectiveCurrentUser?.certifications ?? 0}</span>
                <span className="block text-[8px] font-bold text-gray-500 dark:text-slate-400 uppercase tracking-wider">Sertifika</span>
              </div>
              <div className="bg-slate-50 dark:bg-slate-800/60 rounded-xl p-1.5 border border-gray-100/80 dark:border-slate-700/60">
                <span className="block text-sm font-black text-blue-700 dark:text-blue-400">{effectiveCurrentUser?.workshopsAttended ?? 0}</span>
                <span className="block text-[8px] font-bold text-gray-500 dark:text-slate-400 uppercase tracking-wider">Workshop</span>
              </div>
            </div>

            <button
              onClick={() => setView('student_kgb')}
              className="w-full py-2 bg-gradient-to-r from-red-900 via-[#990000] to-red-700 hover:from-red-800 hover:to-red-600 text-white rounded-xl text-[11px] font-black transition-all flex items-center justify-center gap-1.5 cursor-pointer shadow-xs border border-red-400/30"
            >
              <BookOpen size={13} /> Detaylı KGB Karnesini Aç
            </button>
          </div>

          {/* TARGET AREA A: KARİYER & GELİŞİM ARAÇLARI (Önceliklendirilmiş Öğrenci Deneyimi) */}
          <div className="bg-white dark:bg-[#131c31] rounded-2xl border border-gray-100 dark:border-slate-800 shadow-[0_4px_20px_rgb(0,0,0,0.03)] p-4 text-left transition-all hover:border-red-200 dark:hover:border-rose-900/60">
            <div className="flex items-center justify-between mb-3 pb-2.5 border-b border-gray-100 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-[#990000] inline-block animate-pulse shrink-0"></span>
                <div>
                  <h4 className="text-[12px] font-black leading-tight text-gray-900 dark:text-white">Kariyer & Gelişim Araçları</h4>
                  <p className="text-[10px] text-slate-500 dark:text-slate-400 font-medium">Adım adım kariyer hazırlığı</p>
                </div>
              </div>
            </div>

            {/* Kişiselleştirilmiş Sıradaki Önerilen Adım */}
            {(() => {
              const safePct = Number(careerProgress.percent ?? 0);
              const myAppCount = (applications || []).filter(a => a.applicantId === effectiveCurrentUser?.id || a.applicantEmail === effectiveCurrentUser?.email).length;
              const openJobCount = (jobs || []).filter(j => j?.status === 'Yayında' || j?.status === 'Aktif' || !j?.status).length;
              const nextStep = safePct < 50
                ? {
                    label: 'Sıradaki Adım: Özgeçmiş & ATS Kontrolü',
                    desc: 'Staj başvuruları öncesi CV uyumunu analiz et',
                    cta: 'CV Analizini Aç',
                    onClick: () => setShowAtsModal(true),
                  }
                : myAppCount === 0
                ? {
                    label: 'Sıradaki Adım: Staj & İş Fırsatlarını İncele',
                    desc: openJobCount > 0 ? `${openJobCount} açık pozisyon seni bekliyor` : 'Yeni staj ve kariyer fırsatlarına göz at',
                    cta: 'İlanlara Göz At',
                    onClick: () => setView('jobs'),
                  }
                : {
                    label: 'Sıradaki Adım: Mezun Mentörle Görüş',
                    desc: 'Sektördeki İESÜ mezunlarından 15 dk kariyer tavsiyesi al',
                    cta: 'Mentör Bul',
                    onClick: () => setShowCoffeeChatModal(true),
                  };

              return (
                <div className="mb-3 p-2.5 rounded-xl bg-gradient-to-br from-red-50/80 via-white to-amber-50/50 dark:from-rose-950/30 dark:via-slate-900 dark:to-slate-900 border border-red-100 dark:border-rose-900/40">
                  <div className="flex items-center justify-between gap-1 mb-1">
                    <span className="text-[10px] font-black text-[#990000] dark:text-rose-400 uppercase tracking-wider flex items-center gap-1">
                      <Sparkles size={11} /> Önerilen Adım
                    </span>
                    <span className="text-[10px] font-bold text-slate-600 dark:text-slate-300">%{safePct} Hazır</span>
                  </div>
                  <p className="text-[11px] font-bold text-slate-900 dark:text-white leading-snug">{nextStep.label}</p>
                  <p className="text-[10px] text-slate-600 dark:text-slate-400 mt-0.5">{nextStep.desc}</p>
                  <button
                    type="button"
                    onClick={nextStep.onClick}
                    className="mt-2 w-full py-1.5 px-2.5 bg-[#990000] hover:bg-red-800 text-white rounded-lg text-[10px] font-bold transition flex items-center justify-center gap-1 cursor-pointer shadow-2xs"
                  >
                    <span>{nextStep.cta}</span>
                    <ArrowRight size={11} />
                  </button>
                </div>
              );
            })()}

            {/* Birincil Kariyer Araçları (Öncelikli Eylemler) */}
            <div className="space-y-1">
              <button
                onClick={() => setView('cvbuilder')}
                className="w-full p-2 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800 transition-all flex items-center justify-between group cursor-pointer text-left"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-7 h-7 rounded-lg bg-indigo-50 text-indigo-700 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                    <FileText size={14} />
                  </div>
                  <div className="min-w-0">
                    <span className="text-[11px] font-bold text-gray-800 dark:text-slate-100 group-hover:text-indigo-700 transition-colors block truncate">Özgeçmiş (CV) & ATS</span>
                    <span className="text-[9px] text-gray-500 dark:text-slate-400 block truncate">CV oluştur ve İK uyumunu ölç</span>
                  </div>
                </div>
                <span className="text-[9px] font-black px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700">CV</span>
              </button>

              <button
                onClick={() => setView('jobs')}
                className="w-full p-2 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800 transition-all flex items-center justify-between group cursor-pointer text-left"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-7 h-7 rounded-lg bg-blue-50 text-blue-700 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                    <Briefcase size={14} />
                  </div>
                  <div className="min-w-0">
                    <span className="text-[11px] font-bold text-gray-800 dark:text-slate-100 group-hover:text-blue-700 transition-colors block truncate">Açık İş & Staj İlanları</span>
                    <span className="text-[9px] text-gray-500 dark:text-slate-400 block truncate">Staj, USP ve yarı zamanlı fırsatlar</span>
                  </div>
                </div>
                <span className="text-[9px] font-black px-2 py-0.5 rounded-full bg-blue-50 text-blue-700">{(jobs || []).length} İlan</span>
              </button>

              <button
                onClick={() => setView('radar')}
                className="w-full p-2 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800 transition-all flex items-center justify-between group cursor-pointer text-left"
                data-testid="student-feed-quick-radar-btn"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-7 h-7 rounded-lg bg-red-50 text-[#990000] flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                    <Radar size={14} />
                  </div>
                  <div className="min-w-0">
                    <span className="text-[11px] font-bold text-gray-800 dark:text-slate-100 group-hover:text-[#990000] transition-colors block truncate">Başvuru Radarım</span>
                    <span className="text-[9px] text-gray-500 dark:text-slate-400 block truncate">Yaptığın başvuruların canlı durumu</span>
                  </div>
                </div>
                <span className="text-[9px] font-black px-2 py-0.5 rounded-full bg-red-50 text-[#990000]">Canlı</span>
              </button>

              <button
                onClick={() => setShowMentorsModal(true)}
                className="w-full p-2 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800 transition-all flex items-center justify-between group cursor-pointer text-left"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-7 h-7 rounded-lg bg-amber-50 text-amber-700 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                    <GraduationCap size={14} />
                  </div>
                  <div className="min-w-0">
                    <span className="text-[11px] font-bold text-gray-800 dark:text-slate-100 group-hover:text-amber-700 transition-colors block truncate">Mezun Mentörlük</span>
                    <span className="text-[9px] text-gray-500 dark:text-slate-400 block truncate">İESÜ mezunlarından 15 dk rehberlik</span>
                  </div>
                </div>
                <ChevronRight size={13} className="text-gray-400 group-hover:text-amber-700 transition-colors" />
              </button>

              <button
                onClick={() => setView('staj')}
                className="w-full p-2 rounded-xl hover:bg-red-50/70 transition-all flex items-center justify-between group cursor-pointer text-left border border-red-100/70 bg-red-50/30 dark:bg-rose-950/30 dark:border-rose-900/40"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-7 h-7 rounded-lg bg-[#990000] text-white flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                    <Briefcase size={14} />
                  </div>
                  <div className="min-w-0">
                    <span className="text-[11px] font-black text-gray-900 dark:text-white group-hover:text-[#990000] transition-colors block truncate">Staj & Ulusal Staj (USP)</span>
                    <span className="text-[9px] text-gray-600 dark:text-slate-400 block truncate">Form-1, SGK & Dijital Defter</span>
                  </div>
                </div>
                <span className="text-[9px] font-black px-2 py-0.5 rounded-full bg-red-100 text-[#990000]">Aktif</span>
              </button>
            </div>

            {/* Tek ve Net Gelişim Araçları Merkezi Butonu */}
            <button
              onClick={() => setShowCareerHubModal(true)}
              className="w-full mt-3 py-2 px-3 bg-slate-50 dark:bg-slate-800 hover:bg-red-50 hover:text-[#990000] text-slate-700 dark:text-slate-200 rounded-xl text-[11px] font-bold border border-slate-200/80 dark:border-slate-700 transition-all flex items-center justify-center gap-1.5 cursor-pointer shadow-2xs group"
            >
              <Compass size={13} className="text-[#990000] group-hover:scale-110 transition-transform" />
              <span>Tüm Kariyer Araçları</span>
              <ChevronRight size={12} className="text-slate-400 group-hover:text-[#990000] transition-colors" />
            </button>
          </div>
        </div>

        {/* CENTER PANEL: Stories & Feed */}
        <div className="w-full max-w-[600px] shrink-0 space-y-6">
          
        {/* Create Post Native View */}
        {activeTab === 'create_post' && (
          <div className="space-y-5 animate-fade-in mb-6">
            <div className="bg-white dark:bg-[#131c31] rounded-2xl w-full p-4 sm:p-6 shadow-xs border border-slate-200/90 dark:border-slate-800">
              <div className="flex items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-3.5 mb-4">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-red-50 dark:bg-rose-950/50 text-[#990000] dark:text-rose-400 flex items-center justify-center shrink-0">
                    <Plus size={20} strokeWidth={2.5} />
                  </div>
                  <div>
                    <h2 className="text-base sm:text-lg font-black text-slate-900 dark:text-slate-100 leading-tight">
                      Gönderi Paylaş & Düzenle
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">
                      Proje, staj deneyimi, etkinlik veya kampüs paylaşımınızı yayınlayın.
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
                  className="text-xs font-bold text-[#990000] dark:text-rose-400 hover:underline cursor-pointer"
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

        {/* Explore Native View */}
        {activeTab === 'search' && (
          <ExploreFeed posts={posts} setView={setView} setSelectedUserId={setSelectedUserId} currentUser={effectiveCurrentUser} hideDock={true} onBack={() => setActiveTab('feed')} />
        )}

        {/* FEED TAB */}
        {activeTab === 'feed' && (
          <div className="w-full shrink-0 flex flex-col gap-5 animate-fade-in">
          {/* YENİ ÖĞRENCİ KARİYER & STAJ KOKPİTİ (MODERN ALBENİLİ HERO + ÖNE ÇIKAN STAJ/İŞ FIRSATLARI) */}
          <div className="bg-gradient-to-br from-slate-950 via-[#6B0000] to-[#990000] text-white rounded-3xl p-5 sm:p-6 shadow-xl border border-red-500/30 relative overflow-hidden">
            <div className="absolute -top-12 -right-12 w-56 h-56 bg-amber-400/15 rounded-full blur-3xl pointer-events-none" />
            <div className="relative z-10 space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/15 border border-white/20 text-[10px] font-black uppercase tracking-wider text-amber-200 mb-1.5">
                    <Sparkles size={11} /> İESÜ Öğrenci Kariyer & Staj Kokpiti
                  </span>
                  <h2 className="text-lg sm:text-xl font-black tracking-tight text-white">
                    Hoş Geldin, {isAdmin ? 'Kariyer Geliştirme Koordinatörlüğü' : studentName.split(' ')[0]}
                  </h2>
                  <p className="text-xs text-rose-100/90 mt-0.5">
                    {studentDept} • Staj, Ulusal Staj Programı (USP) ve kariyer fırsatların tek merkezde.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setView('student_kgb')}
                  className="px-3 py-1.5 rounded-xl bg-white/15 hover:bg-white/25 border border-white/20 text-white text-xs font-black flex items-center gap-1.5 transition cursor-pointer shrink-0"
                >
                  <GraduationCap size={14} className="text-amber-300" />
                  KGB: %{careerProgress.percent ?? 0}
                </button>
              </div>

              {/* 4 Şık Hızlı Aksiyon Kutusu */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                <button
                  type="button"
                  onClick={() => setView('staj')}
                  className="p-3 rounded-2xl bg-white/10 hover:bg-white/20 border border-white/15 text-left transition cursor-pointer group"
                >
                  <Briefcase size={16} className="text-amber-300 mb-1.5 group-hover:scale-110 transition-transform" />
                  <div className="text-xs font-black text-white leading-tight">Staj & USP</div>
                  <div className="text-[10px] text-rose-100/80 mt-0.5">Form-1 & SGK</div>
                </button>
                <button
                  type="button"
                  onClick={() => setView('jobs')}
                  className="p-3 rounded-2xl bg-white/10 hover:bg-white/20 border border-white/15 text-left transition cursor-pointer group"
                >
                  <Sparkles size={16} className="text-emerald-300 mb-1.5 group-hover:scale-110 transition-transform" />
                  <div className="text-xs font-black text-white leading-tight">İş & Staj ({(jobs || []).length})</div>
                  <div className="text-[10px] text-rose-100/80 mt-0.5">Hemen Başvur</div>
                </button>
                <button
                  type="button"
                  onClick={() => setView('cvbuilder')}
                  className="p-3 rounded-2xl bg-white/10 hover:bg-white/20 border border-white/15 text-left transition cursor-pointer group"
                >
                  <FileText size={16} className="text-sky-300 mb-1.5 group-hover:scale-110 transition-transform" />
                  <div className="text-xs font-black text-white leading-tight">Özgeçmiş & ATS</div>
                  <div className="text-[10px] text-rose-100/80 mt-0.5">2 Dk’da Hazırla</div>
                </button>
                <button
                  type="button"
                  onClick={() => setShowCoffeeChatModal(true)}
                  className="p-3 rounded-2xl bg-white/10 hover:bg-white/20 border border-white/15 text-left transition cursor-pointer group"
                >
                  <Coffee size={16} className="text-teal-300 mb-1.5 group-hover:scale-110 transition-transform" />
                  <div className="text-xs font-black text-white leading-tight">Mezun Mentör</div>
                  <div className="text-[10px] text-rose-100/80 mt-0.5">15 Dk Sohbet</div>
                </button>
              </div>

              {/* Canlı Staj & İş Fırsatları Şeridi (Gerçek Store Verisinden) */}
              {(() => {
                const matchedJobs = (jobs || [])
                  .filter(j => j && j.status !== 'Reddedildi' && j.status !== 'Beklemede')
                  .sort((a, b) => {
                    const aStaj = String(a.type || a.title || '').toLowerCase().includes('staj') ? 1 : 0;
                    const bStaj = String(b.type || b.title || '').toLowerCase().includes('staj') ? 1 : 0;
                    return bStaj - aStaj;
                  })
                  .slice(0, 3);
                if (matchedJobs.length === 0) return null;
                return (
                  <div className="pt-3 border-t border-white/15 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-black uppercase tracking-wider text-rose-100">Sana Uygun Güncel Fırsatlar</span>
                      <button type="button" onClick={() => setView('jobs')} className="text-[11px] font-black text-amber-200 hover:underline cursor-pointer">
                        Tümünü Gör →
                      </button>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      {matchedJobs.map(job => (
                        <button
                          key={job.id}
                          type="button"
                          onClick={() => setView('jobs')}
                          className="p-2.5 rounded-xl bg-black/25 hover:bg-black/40 border border-white/10 text-left transition cursor-pointer"
                        >
                          <p className="text-[11px] font-black text-white truncate">{job.title}</p>
                          <p className="text-[10px] text-rose-200 truncate mt-0.5">{job.company || 'Kurumsal İşveren'}</p>
                          <span className="inline-block mt-1.5 px-2 py-0.5 rounded-md bg-white/15 text-[9px] font-black text-amber-200">
                            {job.type || 'Staj / İş'}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                );
              })()}
            </div>
          </div>

          <PostComposer currentUser={effectiveCurrentUser} userRole={userRole} posts={posts} setPosts={setPosts} />
          {/* FEED TABS (LINKEDIN STYLE) */}
          <div className="flex items-center gap-5 sm:gap-6 border-b border-gray-200 dark:border-slate-800 mb-4 px-2 overflow-x-auto no-scrollbar">
            {[
              { id: 'for_you', label: 'Senin İçin' },
              { id: 'jobs', label: 'Staj & İlanlar' },
              { id: 'events', label: 'Duyuru & Etkinlik' },
              { id: 'following', label: 'Ağım' }
            ].map(tab => (
              <button
                key={tab.id}
                type="button"
                onClick={() => { setFeedFilter(tab.id); setVisibleFeedCount(12); }}
                className={`pb-3 font-bold text-[14px] transition-colors relative shrink-0 whitespace-nowrap cursor-pointer ${
                  feedFilter === tab.id
                    ? 'text-[#990000] dark:text-rose-400'
                    : 'text-gray-500 dark:text-slate-400 hover:text-gray-800 dark:hover:text-slate-200'
                }`}
              >
                {tab.label}
                {feedFilter === tab.id && (
                  <div className="absolute bottom-0 left-0 w-full h-[3px] bg-[#990000] dark:bg-rose-400 rounded-t-full"></div>
                )}
              </button>
            ))}
          </div>

          {/* FEED POSTS (5M Ölçekli Sayfalamalı ve Optimize) */}
          <div className="space-y-6">
            {filteredFeedItems.length === 0 ? (
              <div className="p-10 text-center bg-white dark:bg-[#131c31] rounded-2xl border border-gray-100 dark:border-slate-800 shadow-sm flex flex-col items-center justify-center min-h-[280px]">
                <div className="w-16 h-16 bg-red-50 dark:bg-rose-950/60 text-[#990000] dark:text-rose-400 rounded-2xl flex items-center justify-center mb-5 shadow-sm"><FileText size={30} /></div>
                <h3 className="text-base sm:text-lg font-black text-gray-900 dark:text-slate-100 mb-2">
                  Bu filtrede görüntülenecek yayın bulunmuyor.
                </h3>
                <p className="text-xs sm:text-sm text-gray-500 dark:text-slate-400 font-medium max-w-sm leading-relaxed mb-5">
                  {feedFilter !== 'for_you'
                    ? 'Tüm öğrenci duyurularını, staj ilanlarını ve kampüs paylaşımlarını görmek için "Senin İçin" sekmesine dönebilirsiniz.'
                    : 'Duyuru, etkinlik, staj ve mentorluk içerikleri yayınlandığında burada görünecek.'}
                </p>
                <div className="flex flex-wrap justify-center gap-2">
                  {feedFilter !== 'for_you' && (
                    <button
                      type="button"
                      onClick={() => setFeedFilter('for_you')}
                      className="rounded-xl bg-[#990000] px-4 py-2.5 text-xs font-bold text-white transition hover:bg-red-800 cursor-pointer"
                    >
                      Tüm Akışı Göster
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setView('jobs')}
                    className="rounded-xl bg-[#990000] px-4 py-2.5 text-xs font-bold text-white transition hover:bg-red-800 cursor-pointer"
                  >
                    İş ve staj fırsatlarına bak
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('create_post')}
                    className="rounded-xl border border-slate-200 dark:border-slate-700 px-4 py-2.5 text-xs font-bold text-slate-700 dark:text-slate-200 transition hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    İlk paylaşımını yap
                  </button>
                </div>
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
                      className="px-6 py-3 bg-white dark:bg-[#131c31] hover:bg-red-50 dark:hover:bg-rose-950/40 text-[#990000] dark:text-rose-400 border-2 border-red-100 dark:border-rose-900/50 hover:border-[#990000] font-bold text-sm rounded-2xl shadow-sm transition-all active:scale-95 cursor-pointer"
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

        {/* TEAM & MENTOR TAB */}
        {activeTab === 'team_mentor' && (
          <TeamUpMentorHub currentUser={effectiveCurrentUser} />
        )}

        {/* SURVEYS TAB */}
        {featureSurveys && activeTab === 'surveys' && (
          <div className="w-full shrink-0 animate-fade-in mb-6">
            <StudentSurveys surveys={surveys} currentUser={effectiveCurrentUser} />
          </div>
        )}

        </div>

        {/* RIGHT PANEL: Dynamic Data */}
        <div className="hidden xl:block w-[300px] shrink-0 space-y-6 sticky top-24 self-start max-h-[calc(100vh-6.5rem)] overflow-y-auto overscroll-contain no-scrollbar pb-24">
          {/* 0. KİŞİSELLEŞTİRİLMİŞ KARİYER HAZIRLIK SKORU & TAVSİYE KARTI */}
          <CareerReadinessWidget
            currentUser={effectiveCurrentUser}
            setView={setView}
            onOpenCoffeeChat={(alumnus) => {
              setSelectedAlumnusForChat(alumnus || null);
              setShowCoffeeChatModal(true);
            }}
          />

          {/* 0.1 CANLI BAŞVURU RADARI & MİKRO-GERİ BİLDİRİM KARTI */}
          {(() => {
            const myStudentAppCount = (applications || []).filter(
              a => a.applicantId === effectiveCurrentUser?.id || a.applicantEmail === effectiveCurrentUser?.email
            ).length;
            return (
              <div
                className="bg-gradient-to-br from-slate-900 via-red-950 to-slate-900 text-white rounded-3xl p-5 shadow-xl border border-red-800/40 relative overflow-hidden"
                data-testid="student-radar-banner-widget"
              >
                <div className="flex items-center justify-between mb-3">
                  <span className="bg-red-500/20 text-red-300 border border-red-500/30 text-[10px] font-black px-2.5 py-0.5 rounded-full uppercase tracking-wider flex items-center gap-1">
                    <Radar size={11} className="animate-spin text-red-400" /> Başvuru Takip
                  </span>
                  <span className="text-[10px] font-bold text-amber-200 bg-amber-500/20 border border-amber-400/30 px-2 py-0.5 rounded-full">
                    {myStudentAppCount > 0 ? `${myStudentAppCount} Başvuru` : 'Canlı Takip'}
                  </span>
                </div>

                <h3 className="font-black text-lg text-white leading-tight mb-1">Başvuru Radarı</h3>
                <p className="text-xs text-slate-300 font-medium mb-4 leading-relaxed">
                  Staj ve iş başvurularınızın İK inceleme, mülakat ve sonuç aşamalarını şeffaf biçimde tek ekrandan izleyin.
                </p>

                <button
                  type="button"
                  onClick={() => setView('radar')}
                  className="w-full py-2.5 bg-white text-[#990000] hover:bg-red-50 rounded-2xl text-xs font-black uppercase tracking-wider transition-all shadow-md flex items-center justify-center gap-2 cursor-pointer"
                >
                  <span>Radara Git</span>
                  <ArrowRight size={14} />
                </button>
              </div>
            );
          })()}

          {/* 1. ÖĞRENCİ DALI ÖZEL GÜNDEM & HABERLER WIDGET'I */}
          <BranchNewsWidget branch="student" currentUser={effectiveCurrentUser} setView={setView} />

          {/* 2. ÖĞRENCİ DALI ÖZEL BAĞLANTI & AKRAN/MENTÖR ÖNERİLERİ */}
          <ConnectionSuggestions 
            branch="student"
            currentUser={effectiveCurrentUser}
            students={students}
            alumni={alumni}
            companies={companies}
            academicStaff={academicStaff}
            setView={setView}
            setSelectedUserId={setSelectedUserId}
            maxSuggestions={4}
          />



          {/* 3. MEZUN MENTÖRLÜK REHBERİ KARTI */}
          <div className="bg-gradient-to-br from-slate-900 via-[#0F766E] to-teal-950 text-white rounded-3xl p-5 shadow-xl border border-teal-800/40 relative overflow-hidden">
            <div className="absolute top-0 right-0 w-32 h-32 bg-teal-400/10 rounded-full blur-2xl pointer-events-none"></div>
            
            <div className="flex items-center justify-between mb-2.5">
              <span className="bg-teal-400/20 text-teal-300 border border-teal-400/30 text-[10px] font-black px-2.5 py-0.5 rounded-full uppercase tracking-wider">
                Birebir Mezun Rehberliği
              </span>
              <span className="w-2 h-2 bg-emerald-400 rounded-full animate-pulse"></span>
            </div>

            <h3 className="font-black text-lg text-white leading-tight mb-1.5">Mezun Mentör Bul</h3>
            <p className="text-xs text-teal-100 font-medium mb-4 leading-relaxed">
              Sektörde aktif çalışan İESÜ mezunlarından 15 dakikalık birebir kariyer ve mülakat rehberliği al.
            </p>

            <button
              onClick={() => setShowMentorsModal(true)}
              className="w-full py-2.5 bg-white text-teal-900 hover:bg-slate-100 rounded-2xl text-xs font-black uppercase tracking-wider transition-all shadow-lg hover:scale-[1.02] active:scale-95 cursor-pointer flex items-center justify-center gap-2"
            >
              Mentörleri İncele <ArrowRight size={15} />
            </button>
          </div>

          {/* ─── IN-APP MENTORS REHBERİ MODALI (Z-300 ABSOLUTE OVERLAY & ZERO HEADER BLEED) ─── */}
          {showMentorsModal && (
            <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-md z-[9999] flex items-center justify-center p-4 animate-fade-in">
              <div className="bg-white rounded-3xl w-full max-w-2xl shadow-2xl border border-slate-100 overflow-hidden flex flex-col max-h-[75vh]">
                
                {/* Modal Header */}
                <div className="p-6 bg-gradient-to-r from-teal-900 via-teal-800 to-slate-900 text-white flex items-center justify-between shrink-0">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-white/10 rounded-2xl flex items-center justify-center text-emerald-400">
                      <Award size={22} />
                    </div>
                    <div>
                      <h3 className="font-black text-lg text-white">Doğrulanmış İESÜ Mentör Rehberi</h3>
                      <p className="text-xs text-teal-200 font-medium">Birebir Mentörlük Desteği Veren Akademisyen ve Mezunlarımız</p>
                    </div>
                  </div>
                  <button 
                    onClick={() => setShowMentorsModal(false)}
                    className="w-9 h-9 rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center text-white transition cursor-pointer"
                  >
                    <X size={20} />
                  </button>
                </div>

                {/* Mentors List */}
                <div className="p-6 overflow-y-auto space-y-4 flex-1">
                  {VERIFIED_MENTORS.map((mentorItem) => (
                    <div 
                      key={mentorItem.id}
                      className="p-4 bg-slate-50 hover:bg-teal-50/50 rounded-2xl border border-slate-100 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 transition"
                    >
                      <div 
                        className="flex items-center gap-3.5 min-w-0 cursor-pointer flex-1"
                        onClick={() => { 
                          setShowMentorsModal(false); 
                          const isSelf = mentorItem.id === 'self' || (effectiveCurrentUser && (
                            String(mentorItem.id) === String(effectiveCurrentUser.id) ||
                            String(mentorItem.id) === String(effectiveCurrentUser.uid) ||
                            (effectiveCurrentUser.name && mentorItem.name && effectiveCurrentUser.name.trim().toLowerCase() === mentorItem.name.trim().toLowerCase())
                          ));
                          const targetId = isSelf ? (effectiveCurrentUser?.id || mentorItem.id) : mentorItem.id;
                          if (setSelectedUserId) setSelectedUserId(targetId);
                          useAppStore.getState().setSelectedUserId?.(targetId);
                          if (setView) setView(isSelf ? 'user_profile' : 'public_profile');
                        }}
                      >
                        <div className="w-12 h-12 rounded-2xl overflow-hidden bg-white border border-slate-200 shrink-0">
                          <SafeAvatar 
                            src={mentorItem?.avatar || null} 
                            name={mentorItem.name} 
                            rounded="rounded-2xl"
                            className="w-full h-full" 
                          />
                        </div>
                        <div className="min-w-0">
                          <h4 className="font-bold text-slate-900 text-sm flex items-center gap-1.5 hover:text-teal-700 transition">
                            {mentorItem.name} <ShieldCheck size={16} className="text-teal-600" />
                          </h4>
                          <p className="text-xs font-semibold text-teal-700">{mentorItem.title || mentorItem.department || 'Onaylı Mentör'}</p>
                          <p className="text-[11px] text-slate-600 font-medium mt-0.5">
                            {mentorItem.company ? `${mentorItem.company} • ` : ''}İstanbul Esenyurt Üniversitesi Mentörlük Ağı
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 w-full sm:w-auto shrink-0">
                        <button 
                          type="button"
                          onClick={() => { 
                            setShowMentorsModal(false); 
                            const isSelf = mentorItem.id === 'self' || (effectiveCurrentUser && (
                              String(mentorItem.id) === String(effectiveCurrentUser.id) ||
                              String(mentorItem.id) === String(effectiveCurrentUser.uid) ||
                              (effectiveCurrentUser.name && mentorItem.name && effectiveCurrentUser.name.trim().toLowerCase() === mentorItem.name.trim().toLowerCase())
                            ));
                            const targetId = isSelf ? (effectiveCurrentUser?.id || mentorItem.id) : mentorItem.id;
                            if (setSelectedUserId) setSelectedUserId(targetId);
                            useAppStore.getState().setSelectedUserId?.(targetId);
                            if (setView) setView(isSelf ? 'user_profile' : 'public_profile');
                          }}
                          className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition cursor-pointer"
                        >
                          Profili Gör
                        </button>
                        <button 
                          type="button"
                          onClick={() => { 
                            setShowMentorsModal(false); 
                            setSelectedMentorForRequest(mentorItem);
                          }}
                          className="px-4 py-2 bg-emerald-600 text-white hover:bg-emerald-700 rounded-xl text-xs font-black transition cursor-pointer shadow-md"
                        >
                          Mentörlük İste
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setShowMentorsModal(false);
                            setSelectedAlumnusForChat(mentorItem);
                            setShowCoffeeChatModal(true);
                          }}
                          className="px-3.5 py-2 bg-amber-600 text-white hover:bg-amber-700 rounded-xl text-xs font-black transition cursor-pointer shadow-md flex items-center gap-1"
                        >
                          <Coffee size={13} /> 15 Dk Kahve
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

              </div>
            </div>
          )}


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
                      {feat.banner ? <img src={feat.banner} alt={feat.title || 'Fırsat'} className="w-full h-full object-cover group-hover:scale-105 transition" /> : <div className="w-full h-full bg-gradient-to-r from-[#8F0808] to-[#990000]"></div>}
                      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent group-hover:opacity-90 transition"></div>
                      <div className="absolute bottom-2.5 left-3 right-3">
                        <p className="text-white text-[12px] font-black truncate">{feat.title}</p>
                        <p className="text-rose-100/90 text-[10px] font-medium truncate">{feat.organization}</p>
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
                <UserCheck size={17} className="text-[#990000] dark:text-rose-400" /> Aktif Mentorluk Programları
              </h3>
              <div className="space-y-2.5">
                {(mentorships || []).filter(m => m.status === 'Aktif').slice(0,3).map(mnt => (
                  <button
                    key={mnt.id}
                    type="button"
                    onClick={() => setShowMentorsModal(true)}
                    className="w-full text-left p-3 bg-red-50/60 dark:bg-rose-950/30 rounded-xl border border-red-100 dark:border-rose-900/50 hover:border-red-300 dark:hover:border-rose-700 transition cursor-pointer group"
                  >
                    <p className="text-[12px] font-black text-slate-900 dark:text-slate-100 group-hover:text-[#990000] dark:group-hover:text-rose-400 transition">{mnt.programTitle}</p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">{mnt.mentorName} • {mnt.department}</p>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* PROFESSIONAL RIGHT SIDEBAR FOOTER */}
          <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 mt-6 text-[12px] text-gray-500 dark:text-slate-400 font-medium px-4 text-center">
            <button onClick={() => setFooterModal('about')} className="hover:text-[#990000] dark:hover:text-rose-400 transition-colors cursor-pointer">Hakkımızda</button>
            <button onClick={() => setFooterModal('accessibility')} className="hover:text-[#990000] dark:hover:text-rose-400 transition-colors cursor-pointer">Erişilebilirlik</button>
            <button onClick={() => setFooterModal('help')} className="hover:text-[#990000] dark:hover:text-rose-400 transition-colors cursor-pointer">Yardım Merkezi</button>
            <button onClick={() => setFooterModal('privacy')} className="hover:text-[#990000] dark:hover:text-rose-400 transition-colors cursor-pointer">Gizlilik ve KVKK</button>
            <button onClick={() => setFooterModal('careers')} className="hover:text-[#990000] dark:hover:text-rose-400 transition-colors cursor-pointer">Kariyer</button>
            <div className="w-full flex items-center justify-center gap-1 mt-2">
              <span className="font-bold text-[#990000] dark:text-rose-400">İESÜ Kariyer Portalı</span>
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
                  userRole="student" 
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
                onClose={() => setActiveTab('feed')}
              />
              </div>
            </div>
          </div>
        )}

        {/* KGM HABER MERKEZİ MODALI (APPLICATION SAFE Z-120 & GOOGLE STITCH DESIGN) */}
        {showAllNewsModal && (
          <div className="fixed inset-0 z-[120] flex items-center justify-center p-4 sm:p-6 pb-24 animate-fade-in">
            {/* Premium Blurred Backdrop */}
            <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-md" onClick={() => setShowAllNewsModal(false)}></div>
            
            <div className="bg-white w-full max-w-4xl max-h-[80vh] rounded-[32px] shadow-2xl relative z-10 flex flex-col overflow-hidden border border-slate-100/50 transform transition-all">
              {/* Header */}
              <div className="px-6 py-5 sm:px-8 sm:py-6 border-b border-slate-100 flex items-center justify-between bg-gradient-to-r from-slate-900 via-slate-800 to-[#990000] text-white sticky top-0 z-20">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-2xl bg-white/10 text-amber-400 flex items-center justify-center shadow-inner">
                    <Newspaper size={20} strokeWidth={2.5} />
                  </div>
                  <div>
                    <h2 className="text-xl font-black text-white tracking-tight">KGM Basın & Duyuru Haber Merkezi</h2>
                    <p className="text-xs font-semibold text-red-200 mt-0.5 flex items-center gap-1"><Sparkles size={12} className="text-amber-400" /> Kariyer, etkinlik, staj ve kampüs haberleri</p>
                  </div>
                </div>
                <button onClick={() => setShowAllNewsModal(false)} className="w-9 h-9 flex items-center justify-center rounded-xl bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer">
                  <X size={18} strokeWidth={2.5} />
                </button>
              </div>
              
              {/* Content */}
              <div className="flex-1 overflow-y-auto p-6 sm:p-8 custom-scrollbar bg-slate-50/50">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  {[
                    { id: 'h1', title: '2026 Ulusal Kariyer Fuarı Başlıyor', time: '12 saat önce', readers: '4.2B okuyucu', category: 'Fuar', summary: 'İstanbul Esenyurt Üniversitesi Kariyer Geliştirme Merkezi tarafından düzenlenen 2026 Ulusal Kariyer Fuarı için kayıtlar başladı. 50+ lider savunma, bilişim ve sanayi firması kampüsümüzde stajyer ve mezun adaylarla buluşuyor.', location: 'Ana Kampüs Konferans Salonu', date: '15 Nisan 2026' },
                    { id: 'h2', title: 'İleri Bilişim ve Geleceğin Meslekleri Raporu', time: '1 gün önce', readers: '3.1B okuyucu', category: 'Rapor', summary: 'İESÜ Araştırma Merkezi tarafından hazırlanan 2026 Dijital Dönüşüm ve Geleceğin Meslekleri raporu yayımlandı. Rapor, veri analitiği, bulut mimarileri ve modern teknoloji entegrasyonunun mezun istihdamındaki %45 artışını belgeliyor.', location: 'İESÜ Ar-Ge Merkezi', date: '10 Nisan 2026' },
                    { id: 'h3', title: 'Geleneksel Mezunlar ve Sektör Zirvesi', time: '2 gün önce', readers: '8.4B okuyucu', category: 'Zirve', summary: 'Geleneksel İESÜ Mezunlar ve Sektör Zirvesi bu yıl hibrit katılım modeliyle kapılarını açıyor. Türkiye ve dünyadaki mezunlarımız deneyimlerini aktif öğrencilerimizle paylaşacak.', location: 'İESÜ Kültür Merkezi & Online Stream', date: '22 Nisan 2026' },
                    { id: 'h4', title: 'Erasmus+ & Uluslararası Staj Kontenjanları', time: '3 gün önce', readers: '5.2B okuyucu', category: 'Staj', summary: 'Erasmus+ ve uluslararası konsorsiyum ortaklıkları çerçevesinde 2026-2027 dönemi yurt dışı zorunlu/gönüllü staj başvuruları ve hibe kontenjanları açıklandı.', location: 'Dış İlişkiler & Erasmus Ofisi', date: '01 Mayıs 2026' }
                  ].map((item) => (
                    <div 
                      key={item.id} 
                      onClick={() => {
                        setShowAllNewsModal(false);
                        setTimeout(() => setSelectedNewsItem(item), 100);
                      }}
                      className="bg-white rounded-2xl p-5 border border-slate-200 hover:border-red-300 shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300 cursor-pointer group flex flex-col justify-between"
                    >
                      <div>
                        <div className="flex justify-between items-start mb-3">
                          <span className="px-2.5 py-1 rounded-lg bg-red-50 text-[#990000] text-[10px] font-black uppercase tracking-wider group-hover:bg-[#990000] group-hover:text-white transition-colors">{item.category}</span>
                          <span className="text-[10px] font-bold text-slate-600 flex items-center gap-1"><Clock size={12} /> {item.time}</span>
                        </div>
                        <h3 className="text-[15px] font-black text-slate-900 leading-snug mb-2 group-hover:text-[#990000] transition-colors">{item.title}</h3>
                        <p className="text-xs text-slate-500 font-medium leading-relaxed line-clamp-2">{item.summary}</p>
                      </div>
                      <div className="mt-4 pt-4 border-t border-slate-50 flex items-center justify-between">
                        <span className="text-[10px] font-bold text-slate-600 flex items-center gap-1.5"><Users size={12} /> {item.readers}</span>
                        <div className="w-7 h-7 rounded-xl bg-slate-100 flex items-center justify-center text-slate-500 group-hover:bg-[#990000] group-hover:text-white transition-colors">
                          <ArrowRight size={13} strokeWidth={2.5} />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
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
                  mentorName: effectiveCurrentUser?.name || 'Öğrenci',
                  department: effectiveCurrentUser?.department || 'Bölüm Belirtilmemiş',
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
      {/* FLOATING DOCK (DEDICATED STUDENT CRIMSON DOCK - 100% INDEPENDENT BRANCH) */}
      <div className="fixed bottom-4 sm:bottom-6 left-1/2 -translate-x-1/2 z-50 animate-fade-in-up w-[95%] max-w-[420px]">
        <div className="bg-white/95 dark:bg-[#131c31]/95 backdrop-blur-2xl border-2 border-red-100 dark:border-rose-500/40 p-2 sm:p-2.5 rounded-full shadow-[0_15px_40px_rgba(153,0,0,0.18)] flex items-center justify-between px-4 text-gray-800 dark:text-slate-100">
          
          {/* HOME - CRIMSON RED */}
          <button onClick={() => { useAppStore.getState().setActivePortalBranch?.('student'); setActiveTab('feed'); setView?.('student'); window.scrollTo({ top: 0, behavior: 'smooth' }); }} className={`p-2.5 rounded-full transition-all flex items-center justify-center cursor-pointer ${activeTab === 'feed' ? 'bg-[#990000] text-white shadow-md shadow-red-900/30' : 'text-slate-600 dark:text-slate-300 hover:text-[#990000] dark:hover:text-rose-300 hover:bg-red-50 dark:hover:bg-slate-800'}`} title="Akış">
            <Home size={24} strokeWidth={2.2} />
          </button>
          
          {/* JOBS - VIBRANT GRADIENT CRIMSON */}
          <button onClick={() => { useAppStore.getState().setActivePortalBranch?.('student'); setView('jobs'); }} className="w-12 h-10 sm:w-14 sm:h-11 rounded-2xl bg-gradient-to-tr from-red-900 via-[#990000] to-rose-700 text-white shadow-lg shadow-red-900/40 flex items-center justify-center hover:scale-105 active:scale-95 transition-all mx-1 shrink-0 border border-red-300/40 cursor-pointer" title="İş & Staj Olanakları">
            <Briefcase size={22} strokeWidth={2.5} />
          </button>
          
          {/* CENTER: SEARCH ICON (VIBRANT CRIMSON GRADIENT - KEŞFET & SOSYAL AĞ PORTALI) */}
          <button onClick={() => { useAppStore.getState().setActivePortalBranch?.('student'); setActiveTab('search'); window.scrollTo({ top: 0, behavior: 'smooth' }); }} className={`w-12 h-10 sm:w-14 sm:h-11 rounded-2xl bg-gradient-to-tr from-red-900 via-[#990000] to-rose-700 text-white shadow-lg shadow-red-900/40 flex items-center justify-center hover:scale-105 active:scale-95 transition-all mx-1 shrink-0 border border-red-300/40 cursor-pointer ${activeTab === 'search' ? 'ring-2 ring-white/80 ring-offset-2' : ''}`} title="Keşfet & Sosyal Ağ Portalı">
            <Search size={22} strokeWidth={2.8} />
          </button>
          
          {/* PROFILE AVATAR */}
          <button 
            onClick={() => {
              const store = useAppStore.getState();
              store.setActivePortalBranch?.('student');
              if (setSelectedUserId) setSelectedUserId(studentId);
              store.setSelectedUserId?.(studentId);
              setView('user_profile');
            }} 
            className="w-9 h-9 rounded-full flex items-center justify-center bg-white border-2 border-[#990000] shadow-sm hover:scale-105 transition-all shrink-0 p-0.5 overflow-hidden cursor-pointer" 
            title="Profilim"
          >
            <SafeAvatar src={studentAvatar} name={studentName} size="xs" alt="Profile" />
          </button>
        </div>
      </div>
      
      {/* KGM HABERLERİ POP-UP MODAL (Google Stitch Ultra Design) */}
      {selectedNewsItem && (
        <div className="fixed inset-0 z-[99999] bg-slate-900/60 backdrop-blur-md flex items-center justify-center p-4 animate-fade-in font-sans">
          <div className="bg-white rounded-3xl max-w-xl w-full max-h-[85vh] overflow-hidden shadow-2xl flex flex-col border border-slate-100 animate-slide-up relative">
            {/* Modal Header */}
            <div className="bg-gradient-to-r from-red-800 via-[#990000] to-rose-900 p-6 text-white shrink-0 relative">
              <button 
                onClick={() => setSelectedNewsItem(null)} 
                className="absolute top-4 right-4 p-2 bg-white/10 hover:bg-white/20 rounded-full transition text-white cursor-pointer"
              >
                <X size={18} />
              </button>
              <div className="flex items-center gap-2 mb-2">
                <span className="text-[10px] font-black uppercase tracking-widest text-amber-300 bg-amber-400/20 px-2.5 py-0.5 rounded-full border border-amber-300/30">
                  {selectedNewsItem.category || 'KGM Duyuru'}
                </span>
                <span className="text-[10px] text-red-200 font-semibold">• {selectedNewsItem.time}</span>
              </div>
              <h3 className="text-xl font-black text-white leading-tight">{selectedNewsItem.title}</h3>
            </div>

            {/* Modal Content */}
            <div className="p-6 space-y-4 overflow-y-auto flex-1 text-slate-700">
              <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100 space-y-2">
                <div className="flex items-center justify-between text-xs text-slate-500 font-bold">
                  <span className="flex items-center gap-1.5"><Calendar size={14} className="text-[#990000]"/> Tarih: {selectedNewsItem.date || 'Bugün'}</span>
                  <span className="flex items-center gap-1.5"><MapPin size={14} className="text-[#990000]"/> Konum: {selectedNewsItem.location || 'Kampüs'}</span>
                </div>
              </div>

              <div className="space-y-2">
                <h4 className="text-xs font-black uppercase text-[#990000] tracking-wider">Haber & İçerik Detayı</h4>
                <p className="text-sm font-medium leading-relaxed text-slate-800 bg-white p-4 rounded-2xl border border-slate-100">
                  {selectedNewsItem.summary}
                </p>
              </div>

              <div className="flex items-center justify-between p-3.5 bg-emerald-50 rounded-2xl border border-emerald-100 text-emerald-800 text-xs font-bold">
                <span>İlgili Birim: Kariyer Geliştirme Merkezi</span>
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

      {/* BIREBIR MENTORLUK ISTEK FORMU MODALI */}
      <MentorRequestModal
        isOpen={Boolean(selectedMentorForRequest)}
        onClose={() => setSelectedMentorForRequest(null)}
        mentor={selectedMentorForRequest}
        currentUser={effectiveCurrentUser}
      />

      {/* 15 DAKİKA KAHVE & MİKRO-MENTORLUK MODALI */}
      {showCoffeeChatModal && (
        <AlumniCoffeeChatModal
          isOpen={showCoffeeChatModal}
          onClose={() => {
            setShowCoffeeChatModal(false);
            setSelectedAlumnusForChat(null);
          }}
          currentUser={effectiveCurrentUser}
          selectedAlumnus={selectedAlumnusForChat}
        />
      )}

      {/* ATS ÖZGEÇMİŞ TARAYICI MODALI (Akış Üzerinde Kesintisiz) */}
      {showAtsModal && (
        <ATSResumeScannerModal
          isOpen={showAtsModal}
          onClose={() => setShowAtsModal(false)}
        />
      )}

      {/* TARGET AREA A: KARİYER & GELİŞİM ARAÇLARI MERKEZİ (Yapılandırılmış Öğrenci Kariyer Deneyimi) */}
      {showCareerHubModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 animate-fade-in">
          <div className="bg-white rounded-3xl max-w-4xl w-full max-h-[90vh] overflow-y-auto shadow-2xl border border-slate-200 p-6 sm:p-8 relative space-y-6">
            <button
              onClick={() => setShowCareerHubModal(false)}
              className="absolute top-5 right-5 w-9 h-9 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 hover:text-slate-900 flex items-center justify-center transition cursor-pointer"
              title="Kapat"
            >
              <X size={18} />
            </button>

            {/* Başlık & Kurumsal Bağlam */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-5 pr-10">
              <div className="flex items-center gap-3.5">
                <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-red-700 to-[#990000] text-white flex items-center justify-center shadow-md shrink-0">
                  <Compass size={24} />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-[#990000] inline-block animate-pulse"></span>
                    <span className="text-[11px] font-bold text-[#990000] uppercase tracking-wider">İESÜ Öğrenci Gelişim Ekosistemi • Kariyer Geliştirme Koordinatörlüğü</span>
                  </div>
                  <h3 className="text-xl sm:text-2xl font-black text-slate-900">Kariyer & Gelişim Araçları Merkezi</h3>
                  <p className="text-xs text-slate-600 font-medium mt-0.5">
                    Özgeçmiş hazırlığından staj başvurusuna, mezun mentörlüğünden kampüs topluluklarına kadar tüm kariyer adımlarınız tek merkezde.
                  </p>
                </div>
              </div>
            </div>

            {/* 1. BÖLÜM: KİŞİSEL KARİYER DURUMU & ÖNERİLEN SONRAKİ ADIM */}
            {(() => {
              const myApps = (applications || []).filter(a => a.applicantId === effectiveCurrentUser?.id || a.applicantEmail === effectiveCurrentUser?.email);
              const myClubsCount = (clubList || []).filter(c => getClubMembershipState(c, effectiveCurrentUser, followedClubIds).isMember).length;
              const recommended = careerProgress.percent < 50
                ? {
                    title: 'Özgeçmişini (CV) Oluştur ve ATS Uyumunu Kontrol Et',
                    reason: 'Staj ve iş başvurularında İK sistemlerinden yüksek skor almak için ilk adım olarak özgeçmişinizi tamamlayın.',
                    actionLabel: 'Özgeçmiş & ATS Kontrolüne Başla',
                    action: () => { setShowCareerHubModal(false); setShowAtsModal(true); },
                  }
                : myApps.length === 0
                ? {
                    title: 'Bölümüne Uygun Staj ve İş İlanlarına Başvur',
                    reason: `Kariyer hazırlık skorun %${careerProgress.percent}. Şimdi açık staj ve yarı zamanlı iş fırsatlarına başvurarak deneyim kazanabilirsin.`,
                    actionLabel: 'Açık İlanları İncele',
                    action: () => { setShowCareerHubModal(false); setView('jobs'); },
                  }
                : {
                    title: 'Mezun Mentörlerle 15 Dakikalık Online Kariyer Görüşmesi Planla',
                    reason: 'Başvuruların devam ederken sektördeki İESÜ mezunlarından mülakat ve kariyer planlama tavsiyesi al.',
                    actionLabel: 'Mezun Mentörleri Gör',
                    action: () => { setShowCareerHubModal(false); setShowCoffeeChatModal(true); },
                  };

              return (
                <div className="rounded-2xl bg-gradient-to-r from-slate-900 via-slate-800 to-[#990000] text-white p-5 sm:p-6 shadow-md">
                  <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-center">
                    <div className="lg:col-span-2 space-y-2">
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-white/15 text-amber-300 border border-white/15">
                        <Sparkles size={12} /> Senin İçin Önerilen Sonraki Adım
                      </span>
                      <h4 className="text-base sm:text-lg font-black text-white leading-snug">{recommended.title}</h4>
                      <p className="text-xs text-slate-200 leading-relaxed">{recommended.reason}</p>
                      <div className="pt-2 flex flex-wrap items-center gap-2.5">
                        <button
                          type="button"
                          onClick={recommended.action}
                          className="px-4 py-2.5 bg-white text-[#990000] hover:bg-red-50 rounded-xl text-xs font-black transition flex items-center gap-1.5 cursor-pointer shadow-sm"
                        >
                          <span>{recommended.actionLabel}</span>
                          <ArrowRight size={14} />
                        </button>
                        <button
                          type="button"
                          onClick={() => { setShowCareerHubModal(false); setView('student_kgb'); }}
                          className="px-3.5 py-2.5 bg-white/10 hover:bg-white/20 text-white border border-white/20 rounded-xl text-xs font-bold transition cursor-pointer"
                        >
                          KGB Transkript Karnem (%{careerProgress.percent})
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-3 lg:grid-cols-1 gap-2.5 bg-white/10 backdrop-blur-md rounded-2xl p-3.5 border border-white/15 text-xs">
                      <div className="flex items-center justify-between">
                        <span className="text-slate-300 font-semibold">KGB Hazırlık</span>
                        <strong className="text-amber-300 font-black">%{careerProgress.percent ?? 0} ({careerGrade?.letter || 'BA'})</strong>
                      </div>
                      <div className="flex items-center justify-between border-t border-white/10 pt-2">
                        <span className="text-slate-300 font-semibold">Aktif Başvurularım</span>
                        <strong className="text-white font-black">{myApps.length} Başvuru</strong>
                      </div>
                      <div className="flex items-center justify-between border-t border-white/10 pt-2">
                        <span className="text-slate-300 font-semibold">Açık Staj & İlan</span>
                        <strong className="text-emerald-300 font-black">{(jobs || []).filter(j => j.status !== 'Pasif' && j.status !== 'Reddedildi').length} Fırsat</strong>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })()}

            {/* 2. BÖLÜM: ÖNCELİKLİ KARİYER & BAŞVURU İŞLEMLERİ (3 Ana Sütun) */}
            <div>
              <div className="flex items-center justify-between mb-3">
                <h4 className="text-xs font-black uppercase tracking-wider text-slate-700">1. Öncelikli Kariyer & Başvuru İşlemleri</h4>
                <span className="text-[11px] font-semibold text-slate-500">Temel öğrenci iş akışları</span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {/* Özgeçmiş & ATS */}
                <div className="p-5 rounded-2xl bg-white border-2 border-slate-200 hover:border-indigo-300 transition-all flex flex-col justify-between shadow-2xs">
                  <div>
                    <div className="flex items-center justify-between mb-3">
                      <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-700 flex items-center justify-center border border-indigo-100">
                        <FileText size={20} />
                      </div>
                      <span className="text-[10px] font-bold bg-indigo-50 text-indigo-800 px-2.5 py-0.5 rounded-full">CV & ATS</span>
                    </div>
                    <h5 className="font-black text-slate-900 text-sm">ATS CV Tarayıcı & Optimizasyon</h5>
                    <p className="text-xs text-slate-600 font-medium mt-1.5 leading-relaxed">
                      Kurumsal standartlarda özgeçmiş oluşturun veya mevcut CV'nizi İK filtrelerine (ATS) karşı test edin.
                    </p>
                  </div>
                  <div className="mt-4 pt-3 border-t border-slate-100 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => { setShowCareerHubModal(false); setShowAtsModal(true); }}
                      className="flex-1 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold transition cursor-pointer text-center"
                    >
                      CV'mi Tara (Akışta Aç)
                    </button>
                    <button
                      type="button"
                      onClick={() => { setShowCareerHubModal(false); setView('cvbuilder'); }}
                      className="py-2 px-3 bg-indigo-50 hover:bg-indigo-100 text-indigo-800 rounded-xl text-xs font-bold transition cursor-pointer text-center"
                    >
                      CV Oluştur
                    </button>
                  </div>
                </div>

                {/* Staj & İş Fırsatları */}
                <div className="p-5 rounded-2xl bg-white border-2 border-slate-200 hover:border-[#990000]/40 transition-all flex flex-col justify-between shadow-2xs">
                  <div>
                    <div className="flex items-center justify-between mb-3">
                      <div className="w-10 h-10 rounded-xl bg-red-50 text-[#990000] flex items-center justify-center border border-red-100">
                        <Briefcase size={20} />
                      </div>
                      <span className="text-[10px] font-bold bg-red-50 text-[#990000] px-2.5 py-0.5 rounded-full">{(jobs || []).length || 12} Açık İlan</span>
                    </div>
                    <h5 className="font-black text-slate-900 text-sm">Resmî Staj Portalı</h5>
                    <p className="text-xs text-slate-600 font-medium mt-1.5 leading-relaxed">
                      Zorunlu/gönüllü staj süreçlerini yönetin, açık iş ilanlarına başvurun ve Başvuru Radarından durumu izleyin.
                    </p>
                  </div>
                  <div className="mt-4 pt-3 border-t border-slate-100 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => { setShowCareerHubModal(false); setView('jobs'); }}
                      className="flex-1 py-2 bg-[#990000] hover:bg-red-800 text-white rounded-xl text-xs font-bold transition cursor-pointer text-center"
                    >
                      İlanlara Git
                    </button>
                    <button
                      type="button"
                      onClick={() => { setShowCareerHubModal(false); setView('staj'); }}
                      className="flex-1 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-xl text-xs font-bold transition cursor-pointer text-center"
                    >
                      Staj Masası
                    </button>
                  </div>
                </div>

                {/* Mentörlük & Kariyer Danışmanlığı */}
                <div className="p-5 rounded-2xl bg-white border-2 border-slate-200 hover:border-emerald-300 transition-all flex flex-col justify-between shadow-2xs">
                  <div>
                    <div className="flex items-center justify-between mb-3">
                      <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center border border-emerald-100">
                        <GraduationCap size={20} />
                      </div>
                      <span className="text-[10px] font-bold bg-emerald-50 text-emerald-800 px-2.5 py-0.5 rounded-full">{VERIFIED_MENTORS?.length || 8} Aktif Mentör</span>
                    </div>
                    <h5 className="font-black text-slate-900 text-sm">Mentörlük & Kariyer Rehberliği</h5>
                    <p className="text-xs text-slate-600 font-medium mt-1.5 leading-relaxed">
                      Mezun profesyoneller ve akademisyenlerle birebir mentörlük eşleşmesi yapın veya 15 dk online görüşme planlayın.
                    </p>
                  </div>
                  <div className="mt-4 pt-3 border-t border-slate-100 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => { setShowCareerHubModal(false); setShowMentorsModal(true); }}
                      className="flex-1 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition cursor-pointer text-center"
                    >
                      Mentör Eşleşmesi
                    </button>
                    <button
                      type="button"
                      onClick={() => { setShowCareerHubModal(false); setShowCoffeeChatModal(true); }}
                      className="flex-1 py-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 rounded-xl text-xs font-bold transition cursor-pointer text-center"
                    >
                      15 Dk Sohbet
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* 3. BÖLÜM: KARİYER PLANLAMA, BECERİ GELİŞİMİ VE TOPLULUKLAR */}
            <div>
              <div className="flex items-center justify-between mb-3">
                <h4 className="text-xs font-black uppercase tracking-wider text-slate-700">2. Kariyer Planlama, Beceri Gelişimi & Kampüs</h4>
                <span className="text-[11px] font-semibold text-slate-500">Tamamlanan her adım KGB puanınızı artırır</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                <div
                  onClick={() => { setShowCareerHubModal(false); setView('career_roadmap'); }}
                  className="p-3.5 rounded-2xl bg-slate-50 hover:bg-blue-50/60 border border-slate-200 hover:border-blue-300 transition flex items-start gap-3 text-left cursor-pointer group"
                >
                  <div className="w-9 h-9 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center shrink-0">
                    <Compass size={18} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between">
                      <h5 className="font-bold text-slate-900 text-xs group-hover:text-blue-700">Kariyer Haritası & Yol Planı</h5>
                      <span className="text-[10px] font-black text-blue-700">Yol Haritasına Git</span>
                    </div>
                    <p className="text-[11px] text-slate-600 mt-0.5 line-clamp-2">Sınıf seviyene göre dönemlik gelişim hedefleri ve kontrol listesi.</p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => { setShowCareerHubModal(false); setView('interview_sim'); }}
                  className="p-3.5 rounded-2xl bg-slate-50 hover:bg-emerald-50/60 border border-slate-200 hover:border-emerald-300 transition flex items-start gap-3 text-left cursor-pointer group"
                >
                  <div className="w-9 h-9 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
                    <Sparkles size={18} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between">
                      <h5 className="font-bold text-slate-900 text-xs group-hover:text-emerald-700">Mülakat Hazırlık & STAR Pratiği</h5>
                      <span className="text-[10px] font-bold text-emerald-700">+10 KGB Puanı</span>
                    </div>
                    <p className="text-[11px] text-slate-600 mt-0.5 line-clamp-2">Gerçekçi İK sorularıyla pratik yap ve STAR tekniğiyle değerlendirme al.</p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => { setShowCareerHubModal(false); setView('career_test'); }}
                  className="p-3.5 rounded-2xl bg-slate-50 hover:bg-purple-50/60 border border-slate-200 hover:border-purple-300 transition flex items-start gap-3 text-left cursor-pointer group"
                >
                  <div className="w-9 h-9 rounded-xl bg-purple-100 text-purple-700 flex items-center justify-center shrink-0">
                    <Target size={18} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between">
                      <h5 className="font-bold text-slate-900 text-xs group-hover:text-purple-700">Holland Kariyer Eğilim Testi</h5>
                      <ChevronRight size={14} className="text-slate-400 group-hover:text-purple-700" />
                    </div>
                    <p className="text-[11px] text-slate-600 mt-0.5 line-clamp-2">İlgi alanlarını ve güçlü yönlerini ölçerek uygun uzmanlık alanlarını keşfet.</p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => { setShowCareerHubModal(false); setView('radar'); }}
                  className="p-3.5 rounded-2xl bg-slate-50 hover:bg-red-50/60 border border-slate-200 hover:border-red-300 transition flex items-start gap-3 text-left cursor-pointer group"
                >
                  <div className="w-9 h-9 rounded-xl bg-red-100 text-[#990000] flex items-center justify-center shrink-0">
                    <Radar size={18} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between">
                      <h5 className="font-bold text-slate-900 text-xs group-hover:text-[#990000]">Başvuru Radarım</h5>
                      <ChevronRight size={14} className="text-slate-400 group-hover:text-[#990000]" />
                    </div>
                    <p className="text-[11px] text-slate-600 mt-0.5 line-clamp-2">Staj ve iş başvurularının kurumsal İK inceleme aşamalarını takip et.</p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => { setShowCareerHubModal(false); setView('startup_incubator'); }}
                  className="p-3.5 rounded-2xl bg-slate-50 hover:bg-amber-50/60 border border-slate-200 hover:border-amber-300 transition flex items-start gap-3 text-left cursor-pointer group"
                >
                  <div className="w-9 h-9 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
                    <Rocket size={18} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between">
                      <h5 className="font-bold text-slate-900 text-xs group-hover:text-amber-700">Kuluçka Merkezi (TTO)</h5>
                      <ChevronRight size={14} className="text-slate-400 group-hover:text-amber-700" />
                    </div>
                    <p className="text-[11px] text-slate-600 mt-0.5 line-clamp-2">Proje ve girişim fikirlerin için ön kuluçka ve mentorluk başvurusu yap.</p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => { setShowCareerHubModal(false); setView('staj'); }}
                  className="p-3.5 rounded-2xl bg-slate-50 hover:bg-rose-50/60 border border-slate-200 hover:border-rose-300 transition flex items-start gap-3 text-left cursor-pointer group"
                >
                  <div className="w-9 h-9 rounded-xl bg-rose-100 text-[#990000] flex items-center justify-center shrink-0">
                    <Briefcase size={18} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between">
                      <h5 className="font-bold text-slate-900 text-xs group-hover:text-[#990000]">Zorunlu & Ulusal Staj (USP)</h5>
                      <span className="text-[10px] font-bold text-[#990000]">3308 / SGK</span>
                    </div>
                    <p className="text-[11px] text-slate-600 mt-0.5 line-clamp-2">Form-1 staj başvurusu, Ulusal Staj Programı rehberi ve dijital staj defteri.</p>
                  </div>
                </button>
              </div>
            </div>

            {/* 4. BÖLÜM: YAKLAŞAN KARİYER ETKİNLİKLERİ & DUYURULAR */}
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-white border border-slate-200 text-[#990000] flex items-center justify-center shrink-0">
                  <Calendar size={18} />
                </div>
                <div>
                  <span className="text-[10px] font-bold text-[#990000] uppercase tracking-wider block">Yaklaşan Kariyer & Kampüs Etkinliği</span>
                  <h5 className="text-xs sm:text-sm font-black text-slate-900">
                    {(events && events[0]?.title) || 'İESÜ Güz Dönemi Kariyer Günleri & Sektör Buluşması'}
                  </h5>
                  <p className="text-[11px] text-slate-600 font-medium">
                    {(events && events[0]?.date) || '15 Ekim 2026'} • {(events && events[0]?.location) || 'Ömer Halisdemir Konferans Salonu'}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => { setShowCareerHubModal(false); setView('events'); }}
                  className="px-3.5 py-2 bg-white hover:bg-slate-100 text-slate-800 border border-slate-200 rounded-xl text-xs font-bold transition cursor-pointer"
                >
                  Tüm Etkinlikler
                </button>
                <button
                  type="button"
                  onClick={() => setShowCareerHubModal(false)}
                  className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold transition cursor-pointer"
                >
                  Kapat
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}







