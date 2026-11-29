import React, { useState, useEffect, useMemo } from 'react';
import {
  Search, Bell, MessageCircle, Briefcase, Send, Plus, Users, X,
  ShieldCheck, Crown, CheckCircle2, Star, FileText, Calendar, Home,
  Building2, FlaskConical, Award, ArrowLeft, Lock, Clock
} from 'lucide-react';
import useAppStore from '../store/useAppStore';
import BranchNewsWidget from './BranchNewsWidget';
import ConnectionSuggestions from './ConnectionSuggestions';
import MessagingInterface from './MessagingInterface';
import PostComposer from './PostComposer';
import CareerShorts from './CareerShorts';
import { combineFeedItems } from '../utils/feedCombiner';
import PostCard from './PostCard';
import Logo from './Logo';
import TopProfileMenu from './TopProfileMenu';
import CalendarPlanning from './CalendarPlanning';
import ApplicationsPanel from './ApplicationsPanel';
import CompanySurveys from './CompanySurveys';
import ExploreFeed from './ExploreFeed';
import FooterModals from './FooterModals';
import JobCreator from './JobCreator';
import SafeAvatar from './shared/SafeAvatar';
import CorporateProtocolCRM from './protocol/CorporateProtocolCRM';
import ProtocolEditorModal from './protocol/ProtocolEditorModal';
import CompanyCampusEventsDesk from './company/CompanyCampusEventsDesk';
import CompanyIndustryProjectsDesk from './company/CompanyIndustryProjectsDesk';
import CompanyTalentShowcaseDesk from './company/CompanyTalentShowcaseDesk';
import { maskSensitiveData } from '../services/obsVerificationWorkflow';

const WORKSPACE_TABS = [
  { id: 'feed', label: 'Kurumsal Akış', icon: Home },
  { id: 'protocols', label: 'Kurumsal Protokol Masası', icon: FileText },
  { id: 'campus_events', label: 'Kariyer Günü & Etkinlik', icon: Calendar },
  { id: 'industry_projects', label: '2209-B & Sanayi Projeleri', icon: FlaskConical },
  { id: 'talent_showcase', label: 'Yetenek Havuzu & Vitrin', icon: Award },
];

export default function CompanyFeed({
  setView,
  setSelectedUserId,
  currentUser,
  userRole,
  academicRole,
  initialTab = 'feed'
}) {
  const storeCurrentUser = useAppStore(state => state.currentUser);
  const effectiveCurrentUser = currentUser || storeCurrentUser;
  const [footerModal, setFooterModal] = useState(null);

  const posts = useAppStore(state => state.posts);
  const setPosts = useAppStore(state => state.setPosts);
  const stories = useAppStore(state => state.stories);
  const setStories = useAppStore(state => state.setStories);
  const notifications = useAppStore(state => state.notifications);
  const setNotifications = useAppStore(state => state.setNotifications);
  const surveys = useAppStore(state => state.surveys);
  const events = useAppStore(state => state.events);
  const news = useAppStore(state => state.news);
  const generalEvents = useAppStore(state => state.generalEvents);
  const careerOpportunities = useAppStore(state => state.careerOpportunities);
  const students = useAppStore(state => state.students);
  const alumni = useAppStore(state => state.alumni);
  const companies = useAppStore(state => state.companies);
  const applications = useAppStore(state => state.applications);
  const setApplications = useAppStore(state => state.setApplications);
  const jobs = useAppStore(state => state.jobs);
  const setAdminMessages = useAppStore(state => state.setAdminMessages);
  const academicStaff = useAppStore(state => state.academicStaff);
  const announcements = useAppStore(state => state.announcements);
  const groups = useAppStore(state => state.groups);
  const setGroups = useAppStore(state => state.setGroups);
  const featureSurveys = useAppStore(state => state.featureSurveys);
  const corporateProtocols = useAppStore(state => state.corporateProtocols) || [];
  const setCorporateProtocols = useAppStore(state => state.setCorporateProtocols);

  const [isCreatingJob, setIsCreatingJob] = useState(false);
  const [showAdminMsgModal, setShowAdminMsgModal] = useState(false);
  const [showProtocolEditor, setShowProtocolEditor] = useState(false);
  const [adminMsgForm, setAdminMsgForm] = useState({ subject: '', email: '', phone: '', message: '' });
  const [activeTab, setActiveTab] = useState(() => initialTab || 'feed');
  const [showShorts, setShowShorts] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    if (initialTab) {
      setActiveTab(initialTab);
    }
  }, [initialTab]);

  const isWideWorkspace = ['protocols', 'campus_events', 'industry_projects', 'talent_showcase', 'surveys'].includes(activeTab);

  // Company's own jobs (for live status monitoring)
  const myCompanyJobs = useMemo(() => {
    const uid = effectiveCurrentUser?.id || effectiveCurrentUser?.uid;
    const compName = (effectiveCurrentUser?.name || '').toLowerCase();
    return (jobs || []).filter(j => {
      if (uid && j.companyId === uid) return true;
      if (compName && j.company && j.company.toLowerCase() === compName) return true;
      return false;
    });
  }, [jobs, effectiveCurrentUser]);

  // Company's own protocols
  const myProtocols = useMemo(() => {
    const uid = effectiveCurrentUser?.id || effectiveCurrentUser?.uid;
    const compName = (effectiveCurrentUser?.name || '').toLowerCase();
    return (corporateProtocols || []).filter(p => {
      if (uid && p.companyId === uid) return true;
      if (compName && p.companyName && p.companyName.toLowerCase() === compName) return true;
      return false;
    });
  }, [corporateProtocols, effectiveCurrentUser]);

  // KVKK-safe candidate applications for this company
  const allCandidateApps = useMemo(() => {
    const uid = effectiveCurrentUser?.id || effectiveCurrentUser?.uid || null;
    if (!uid) return [];
    const storeApps = (applications || []).filter(a => a.companyId === uid);
    return storeApps.map(a => {
      const hasConsent = a.kvkkConsentAccepted === true;
      const sanitized = maskSensitiveData(a, {
        viewerRole: 'company',
        viewerId: uid,
        explicitConsent: hasConsent,
        hasExplicitConsent: hasConsent,
      });
      const profile = a.candidateProfileSnapshot && typeof a.candidateProfileSnapshot === 'object'
        ? a.candidateProfileSnapshot
        : {};
      return {
        id: a.id,
        applicantName: a.applicantName || a.name || profile.name || 'Aday',
        applicantDept: a.applicantDept || a.department || profile.department || 'Belirtilmedi',
        jobTitle: a.jobTitle || 'İlan',
        status: a.status || 'Beklemede',
        applicantPhone: hasConsent ? (a.applicantPhone || a.phone || null) : (sanitized.applicantPhone || sanitized.phone || '***'),
        applicantEmail: hasConsent ? (a.applicantEmail || a.email || null) : (sanitized.applicantEmail || sanitized.email || '***'),
        applicantAvatar: profile.avatar || a.applicantAvatar || null,
        kvkkConsentAccepted: hasConsent,
        isMasked: Boolean(sanitized.isMasked || !hasConsent),
        companyId: a.companyId,
      };
    });
  }, [applications, effectiveCurrentUser]);

  useEffect(() => {
    let active = true;
    const uid = effectiveCurrentUser?.uid || effectiveCurrentUser?.id;
    if (!uid) return () => { active = false; };
    (async () => {
      try {
        const { fetchApplicationsForCompany } = await import('../services/jobsApplicationsFs');
        const remote = await fetchApplicationsForCompany(uid);
        if (!active || !Array.isArray(remote)) return;
        setApplications((previous) => {
          const merged = new Map((previous || []).map((application) => [application.id, application]));
          remote.forEach((application) => merged.set(application.id, application));
          return [...merged.values()];
        });
      } catch (error) {
        console.warn('Firma başvuruları yüklenemedi:', error);
      }
    })();
    return () => { active = false; };
  }, [effectiveCurrentUser?.uid, effectiveCurrentUser?.id, setApplications]);

  const updateCandidateStatus = async (appId, newStatus) => {
    try {
      const { updateApplicationStatusFs } = await import('../services/jobsApplicationsFs');
      await updateApplicationStatusFs(appId, newStatus);
    } catch {
      // Fallback to local Zustand store update in demo/offline mode
    }
    if (setApplications) {
      setApplications(prev => (prev || []).map(a => a.id === appId ? { ...a, status: newStatus } : a));
    }
    const targetCandidate = allCandidateApps.find(a => a.id === appId);
    window.toast?.success?.(`Aday (${targetCandidate?.applicantName || 'Öğrenci'}) durumu "${newStatus}" olarak güncellendi.`);
  };

  const handleProtocolRequest = async (protocolData) => {
    try {
      if (typeof setNotifications === 'function') {
        setNotifications([
          {
            id: 'notif_proto_' + Date.now(),
            userId: 'admin',
            title: `Yeni Üniversite-Sanayi Protokol Talebi: ${protocolData?.companyName || effectiveCurrentUser?.name || 'Kurumsal Firma'}`,
            message: `${protocolData?.companyName || effectiveCurrentUser?.name || 'Kurumsal Firma'} (${protocolData?.protocolCode || 'Taslak'}) kurumsal iş birliği protokolü başvurusu gönderdi.`,
            createdAt: new Date().toISOString(),
            read: false
          },
          ...(notifications || [])
        ]);
      }
    } catch (err) {
      console.warn('Protocol notification error:', err);
    }
  };

  const openOwnProfile = () => {
    useAppStore.getState().setActivePortalBranch?.('company');
    const ownId = effectiveCurrentUser?.role === 'admin'
      ? 'admin_1513'
      : (effectiveCurrentUser?.id || effectiveCurrentUser?.uid || 'self');
    if (setSelectedUserId) setSelectedUserId(ownId);
    useAppStore.getState().setSelectedUserId?.(ownId);
    setView?.('user_profile');
  };

  if (isCreatingJob) {
    return (
      <JobCreator
        setView={(view) => {
          if (view === 'company') setIsCreatingJob(false);
          else if (setView) setView(view);
          else setIsCreatingJob(false);
        }}
        currentUser={effectiveCurrentUser}
        userRole={userRole || 'company'}
        addNotification={(notif) => {
          if (setNotifications) setNotifications(prev => [notif, ...(prev || [])]);
        }}
      />
    );
  }

  const isAdminViewer = userRole === 'admin' || effectiveCurrentUser?.role === 'admin';
  const unreadNotifCount = (notifications || []).filter(n => n.userId === effectiveCurrentUser?.id && !n.read).length;

  return (
    <div className="min-h-screen bg-[#F8FAFC] dark:bg-[#0b1120] text-slate-800 dark:text-slate-100 font-sans">
      {/* ─── CORPORATE NAVY GLASS NAVBAR ─── */}
      <nav className="fixed top-0 w-full bg-white/90 dark:bg-[#0f172a]/90 backdrop-blur-xl border-b border-slate-200/80 dark:border-slate-800 z-40">
        <div className="w-full max-w-[1380px] mx-auto px-4 h-16 flex items-center justify-between relative">
          {/* LEFT: Logo & University Title */}
          <div
            role="button"
            tabIndex={0}
            onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.currentTarget.click(); } }}
            className="flex items-center gap-3 cursor-pointer"
            onClick={() => {
              useAppStore.getState().setActivePortalBranch?.('company');
              setActiveTab('feed');
              setView?.('company');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          >
            <Logo color="blue" className="h-10 w-auto hover:scale-105 transition-transform shrink-0" />
            <div className="hidden sm:block text-left">
              <h1 className="text-[13px] font-black text-[#0A2342] dark:text-blue-200 tracking-tight leading-none mb-0.5">
                İstanbul Esenyurt Üniversitesi
              </h1>
              <p className="text-[10px] font-bold text-slate-500 dark:text-slate-400 tracking-wider">
                Kariyer Geliştirme Koordinatörlüğü
              </p>
            </div>
          </div>

          {/* CENTER: Corporate Portal Badge */}
          <div className="absolute left-1/2 -translate-x-1/2 hidden md:flex items-center justify-center pointer-events-none z-20">
            <span className="px-4 py-1.5 rounded-full text-[11px] font-black uppercase tracking-wider text-white bg-gradient-to-r from-slate-950 via-[#0A2342] to-blue-950 shadow-md shadow-blue-950/30 border border-blue-400/30 flex items-center gap-2 whitespace-nowrap shrink-0">
              <span className="w-2 h-2 rounded-full bg-amber-300 animate-pulse shrink-0" />
              FİRMA &amp; SANAYİ İŞ BİRLİĞİ PORTALI
            </span>
          </div>

          {/* RIGHT: Notifications & Profile Menu */}
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <button
              onClick={() => setView?.('notifications')}
              className="p-2 rounded-full transition-all flex items-center justify-center hover:bg-blue-50 dark:hover:bg-blue-950/40 text-[#0A2342] dark:text-blue-300 cursor-pointer"
              title="Bildirimler"
            >
              <div className="relative">
                <Bell size={22} strokeWidth={2.3} />
                {unreadNotifCount > 0 && (
                  <span className="absolute -top-1 -right-1 w-3 h-3 bg-blue-600 rounded-full border-2 border-white dark:border-[#0f172a]" />
                )}
              </div>
            </button>
            <TopProfileMenu
              currentUser={effectiveCurrentUser}
              userRole={userRole || 'company'}
              setView={setView}
              setSelectedUserId={setSelectedUserId}
              academicRole={academicRole}
              currentView="company"
            />
          </div>
        </div>
      </nav>

      {/* ─── UNIVERSITY–INDUSTRY WORKSPACE PILL NAVIGATION ─── */}
      <div className="pt-20 pb-2 px-4 max-w-[1320px] mx-auto">
        <div className="bg-white/95 dark:bg-[#131c31]/95 backdrop-blur-md rounded-2xl border border-slate-200/80 dark:border-slate-800 p-1.5 shadow-xs flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          {WORKSPACE_TABS.map(tab => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setActiveTab(tab.id);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 transition-all cursor-pointer ${
                  isActive
                    ? 'bg-gradient-to-r from-slate-950 via-[#0A2342] to-blue-950 text-white shadow-sm font-black'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-[#0A2342] dark:hover:text-white'
                }`}
              >
                <Icon size={14} />
                <span>{tab.label}</span>
              </button>
            );
          })}
          {featureSurveys && (
            <button
              type="button"
              onClick={() => {
                setActiveTab('surveys');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 transition-all cursor-pointer ${
                activeTab === 'surveys'
                  ? 'bg-gradient-to-r from-slate-950 via-[#0A2342] to-blue-950 text-white shadow-sm font-black'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-[#0A2342] dark:hover:text-white'
              }`}
            >
              <CheckCircle2 size={14} />
              <span>İşveren Anketleri</span>
            </button>
          )}
        </div>
      </div>

      {/* ─── MAIN ADAPTIVE WORKSPACE ─── */}
      {isWideWorkspace ? (
        <div className="max-w-[1160px] mx-auto px-4 pt-3 pb-28 sm:pb-24 space-y-4 animate-fade-in">
          {/* Compact Workspace Return Strip */}
          <div className="flex items-center justify-between flex-wrap gap-3 bg-white dark:bg-[#131c31] rounded-2xl border border-slate-200/80 dark:border-slate-800 px-4 py-3 shadow-xs">
            <button
              type="button"
              onClick={() => setActiveTab('feed')}
              className="inline-flex items-center gap-1.5 text-xs font-black text-[#0A2342] dark:text-blue-300 hover:underline cursor-pointer"
            >
              <ArrowLeft size={14} /> Kurumsal Akışa Dön
            </button>
            <div className="flex items-center gap-2">
              {activeTab === 'protocols' && (
                <button
                  type="button"
                  onClick={() => setShowProtocolEditor(true)}
                  className="px-3.5 py-1.5 rounded-xl bg-[#0A2342] hover:bg-blue-950 text-white text-xs font-black flex items-center gap-1.5 shadow-xs cursor-pointer transition"
                >
                  <FileText size={13} /> Özel Sözleşme Taslağı Hazırla
                </button>
              )}
              <button
                type="button"
                onClick={() => setIsCreatingJob(true)}
                className="px-3.5 py-1.5 rounded-xl bg-blue-50 dark:bg-blue-950/50 hover:bg-blue-100 dark:hover:bg-blue-900/60 text-[#0A2342] dark:text-blue-200 border border-blue-200 dark:border-blue-800 text-xs font-black flex items-center gap-1.5 cursor-pointer transition"
              >
                <Plus size={13} /> Yeni İlan Oluştur
              </button>
            </div>
          </div>

          {activeTab === 'protocols' && (
            <CorporateProtocolCRM
              mode="company"
              currentUser={effectiveCurrentUser}
              onProtocolRequest={handleProtocolRequest}
            />
          )}

          {activeTab === 'campus_events' && (
            <CompanyCampusEventsDesk currentUser={effectiveCurrentUser} />
          )}

          {activeTab === 'industry_projects' && (
            <CompanyIndustryProjectsDesk currentUser={effectiveCurrentUser} />
          )}

          {activeTab === 'talent_showcase' && (
            <CompanyTalentShowcaseDesk
              currentUser={effectiveCurrentUser}
              onOpenCreateJob={() => setIsCreatingJob(true)}
              onOpenProtocolModal={() => setShowProtocolEditor(true)}
              onOpenProfile={openOwnProfile}
            />
          )}

          {featureSurveys && activeTab === 'surveys' && (
            <CompanySurveys surveys={surveys} currentUser={effectiveCurrentUser} />
          )}
        </div>
      ) : (
        /* ─── 3-COLUMN GLASS FEED ARCHITECTURE (max-w-[1320px]) ─── */
        <div className="pt-3 max-w-[1320px] mx-auto px-4 flex justify-center gap-6 pb-28 sm:pb-24">
          {/* LEFT PANEL: Corporate Identity & Live Job Statuses */}
          <div className="hidden lg:block w-[280px] shrink-0 sticky top-24 self-start max-h-[calc(100vh-6.5rem)] overflow-y-auto overscroll-contain no-scrollbar pb-24 space-y-4 z-20">
            <div className="bg-white dark:bg-[#131c31] rounded-2xl border border-slate-200/80 dark:border-slate-800 overflow-hidden shadow-sm">
              {/* Sleek Corporate Navy Cover Strip */}
              <div className="h-16 bg-gradient-to-r from-slate-950 via-[#0A2342] to-blue-900 relative">
                {isAdminViewer && (
                  <span className="absolute top-2.5 right-2.5 px-2 py-0.5 rounded-full text-[9px] font-black uppercase bg-amber-400/20 text-amber-200 border border-amber-400/40">
                    KGM Yetkili
                  </span>
                )}
              </div>

              <div className="px-4 pb-5 -mt-8 text-center">
                <div className="relative inline-block">
                  <SafeAvatar
                    src={isAdminViewer ? '/iesu-logo.svg' : (effectiveCurrentUser?.avatar || effectiveCurrentUser?.logo)}
                    name={isAdminViewer ? 'Kariyer Geliştirme Koordinatörlüğü' : (effectiveCurrentUser?.name || 'Kurumsal Firma')}
                    size="xl"
                    rounded="rounded-2xl"
                    className="w-16 h-16 border-2 border-white dark:border-[#131c31] bg-white shadow-md mx-auto p-1"
                    alt="Company"
                  />
                  <span className="absolute -bottom-1 -right-1 w-5 h-5 rounded-lg bg-[#0A2342] text-amber-300 flex items-center justify-center border-2 border-white dark:border-[#131c31]" title="Doğrulanmış Kurumsal İş Ortağı">
                    <ShieldCheck size={11} />
                  </span>
                </div>

                <h2
                  onClick={openOwnProfile}
                  className="text-[15px] font-black text-slate-900 dark:text-white leading-tight mt-2.5 cursor-pointer hover:text-[#0A2342] dark:hover:text-blue-300 transition-colors"
                  title="Kurumsal Profilimi Görüntüle"
                >
                  {isAdminViewer ? 'Kariyer Geliştirme Koordinatörlüğü' : (effectiveCurrentUser?.name || 'Kurumsal Firma')}
                </h2>
                <p className="text-[11px] font-bold text-[#0A2342] dark:text-blue-300 bg-blue-50 dark:bg-blue-950/50 px-2.5 py-0.5 rounded-full inline-block mt-1 border border-blue-100 dark:border-blue-800/60">
                  {isAdminViewer ? 'Üniversite–Sanayi İş Birliği' : (effectiveCurrentUser?.sector || 'Kurumsal Sanayi Ortağı')}
                </p>

                {/* Live 3-Stat Strip */}
                <div className="grid grid-cols-3 gap-1.5 mt-4 pt-3 border-t border-slate-100 dark:border-slate-800">
                  <div className="p-2 rounded-xl bg-slate-50 dark:bg-slate-900/60">
                    <p className="text-sm font-black text-slate-900 dark:text-white">{myCompanyJobs.length}</p>
                    <p className="text-[9px] font-bold text-slate-500 dark:text-slate-400 uppercase">İlan</p>
                  </div>
                  <div className="p-2 rounded-xl bg-slate-50 dark:bg-slate-900/60">
                    <p className="text-sm font-black text-blue-700 dark:text-blue-400">{allCandidateApps.length}</p>
                    <p className="text-[9px] font-bold text-slate-500 dark:text-slate-400 uppercase">Başvuru</p>
                  </div>
                  <div className="p-2 rounded-xl bg-slate-50 dark:bg-slate-900/60">
                    <p className="text-sm font-black text-emerald-700 dark:text-emerald-400">{myProtocols.length}</p>
                    <p className="text-[9px] font-bold text-slate-500 dark:text-slate-400 uppercase">Protokol</p>
                  </div>
                </div>

                {/* Single Clean Profile Action */}
                <div className="mt-3.5">
                  <button
                    type="button"
                    onClick={openOwnProfile}
                    className="w-full py-2.5 bg-[#0A2342] hover:bg-blue-950 text-white rounded-xl text-xs font-black transition-all shadow-xs flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Building2 size={14} /> Kurumsal Profilimi Görüntüle
                  </button>
                </div>
              </div>
            </div>

            {/* Live Company Job Status Monitor */}
            <div className="bg-white dark:bg-[#131c31] rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 shadow-sm space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-black text-slate-900 dark:text-white flex items-center gap-1.5">
                  <Briefcase size={14} className="text-[#0A2342] dark:text-blue-400" /> İlan Onay Takibi
                </h3>
                <span className="text-[10px] font-bold text-slate-400">{myCompanyJobs.length} kayıt</span>
              </div>
              {myCompanyJobs.length === 0 ? (
                <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                  Henüz aktif ilanınız yok. Sağdaki veya aşağıdaki araçtan 3308 staj veya iş ilanı yayınlayabilirsiniz.
                </p>
              ) : (
                <div className="space-y-2 max-h-48 overflow-y-auto no-scrollbar">
                  {myCompanyJobs.slice(0, 4).map(j => {
                    const isPending = j.status === 'Beklemede' || j.status === 'Onay Bekliyor';
                    const isRejected = j.status === 'Reddedildi';
                    return (
                      <div key={j.id} className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-100 dark:border-slate-800">
                        <div className="flex items-start justify-between gap-2">
                          <p className="text-[11px] font-bold text-slate-800 dark:text-slate-100 line-clamp-1">{j.title}</p>
                          <span className={`text-[9px] font-black px-1.5 py-0.5 rounded-md shrink-0 ${
                            isPending ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300' :
                            isRejected ? 'bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300' :
                            'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                          }`}>
                            {j.status || 'Aktif'}
                          </span>
                        </div>
                        <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5 flex items-center gap-1">
                          <Clock size={10} /> {j.type || 'STAJ'} • {j.location || 'İstanbul'}
                        </p>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* CENTER PANEL: Feed, Composer, Quick 3-Col Actions */}
          <div className="w-full max-w-[600px] shrink-0 space-y-5">
            {activeTab === 'create_post' && (
              <div className="bg-white dark:bg-[#131c31] rounded-2xl w-full p-4 sm:p-5 shadow-xs border border-slate-200/90 dark:border-slate-800 animate-fade-in">
                <div className="flex items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-3 mb-4">
                  <div className="flex items-center gap-2.5">
                    <div className="w-9 h-9 rounded-xl bg-blue-50 dark:bg-blue-950/50 text-[#0A2342] dark:text-blue-400 flex items-center justify-center shrink-0">
                      <Star className="fill-current" size={17} />
                    </div>
                    <div>
                      <h2 className="text-base font-black text-slate-900 dark:text-slate-100 leading-tight">
                        Kurumsal Duyuru &amp; Gönderi Paylaş
                      </h2>
                      <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">
                        Şirket haberlerinizi, staj programlarınızı ve kampüs etkinliklerinizi paylaşın.
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveTab('feed')}
                    className="px-3 py-1.5 rounded-xl text-xs font-bold bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 transition cursor-pointer shrink-0"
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
            )}

            {activeTab === 'search' && (
              <ExploreFeed
                posts={posts}
                setView={setView}
                setSelectedUserId={setSelectedUserId}
                currentUser={effectiveCurrentUser}
                hideDock={true}
                onBack={() => setActiveTab('feed')}
              />
            )}

            {activeTab === 'feed' && (
              <div className="w-full shrink-0 flex flex-col gap-5 animate-fade-in">
                <PostComposer
                  currentUser={effectiveCurrentUser}
                  userRole={userRole}
                  posts={posts}
                  setPosts={setPosts}
                />

                {/* Kurumsal İşe Alım & Yönetim (3-Col Compact Action Strip) */}
                <div className="bg-white dark:bg-[#131c31] rounded-2xl p-4 border border-slate-200/80 dark:border-slate-800 shadow-xs">
                  <div className="flex items-center justify-between mb-3 px-0.5">
                    <div className="flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full bg-[#0A2342] dark:bg-blue-400 inline-block" />
                      <h3 className="text-xs font-black text-slate-900 dark:text-white uppercase tracking-wider">
                        Kurumsal İşe Alım &amp; Yönetim
                      </h3>
                    </div>
                    <span className="text-[11px] font-bold text-[#0A2342] dark:text-blue-300">İESÜ İşveren Ağı</span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    <button
                      type="button"
                      onClick={() => setView?.('company_ats')}
                      className="group flex flex-col items-start p-3 rounded-xl border border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 hover:border-blue-300 dark:hover:border-blue-700 hover:bg-blue-50/40 dark:hover:bg-blue-950/30 transition-all text-left cursor-pointer"
                    >
                      <div className="w-8 h-8 rounded-lg bg-blue-100/80 dark:bg-blue-950 text-[#0A2342] dark:text-blue-300 flex items-center justify-center mb-2 group-hover:scale-105 transition-transform">
                        <Briefcase size={15} />
                      </div>
                      <span className="text-xs font-black text-slate-900 dark:text-white leading-tight">ATS Panosu</span>
                      <span className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 line-clamp-1">Aday &amp; başvuru yönetimi</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setIsCreatingJob(true)}
                      className="group flex flex-col items-start p-3 rounded-xl border border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 hover:border-emerald-300 dark:hover:border-emerald-700 hover:bg-emerald-50/40 dark:hover:bg-emerald-950/30 transition-all text-left cursor-pointer"
                    >
                      <div className="w-8 h-8 rounded-lg bg-emerald-100/80 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 flex items-center justify-center mb-2 group-hover:scale-105 transition-transform">
                        <Plus size={15} />
                      </div>
                      <span className="text-xs font-black text-slate-900 dark:text-white leading-tight">Yeni İlan Yayınla</span>
                      <span className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 line-clamp-1">Staj &amp; iş ilanı oluştur</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setActiveTab('talent_showcase')}
                      className="group flex flex-col items-start p-3 rounded-xl border border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 hover:border-indigo-300 dark:hover:border-indigo-700 hover:bg-indigo-50/40 dark:hover:bg-indigo-950/30 transition-all text-left cursor-pointer"
                    >
                      <div className="w-8 h-8 rounded-lg bg-indigo-100/80 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 flex items-center justify-center mb-2 group-hover:scale-105 transition-transform">
                        <Users size={15} />
                      </div>
                      <span className="text-xs font-black text-slate-900 dark:text-white leading-tight">Yetenek Havuzu</span>
                      <span className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 line-clamp-1">Fakülte &amp; mezun ağı</span>
                    </button>
                  </div>
                </div>

                {/* Feed Header + Search */}
                <div className="flex items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-2.5 px-1">
                  <div className="font-black text-sm text-slate-900 dark:text-white relative pb-2.5 -mb-3">
                    Kurumsal &amp; Kampüs Akışı
                    <div className="absolute bottom-0 left-0 w-full h-[3px] bg-[#0A2342] dark:bg-blue-400 rounded-t-full" />
                  </div>
                  <div className="relative w-48 sm:w-56">
                    <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={e => setSearchQuery(e.target.value)}
                      placeholder="Akışta ara..."
                      className="w-full pl-8 pr-3 py-1.5 text-xs bg-white dark:bg-[#131c31] border border-slate-200 dark:border-slate-700 rounded-xl outline-none focus:border-[#0A2342] dark:text-slate-100"
                    />
                  </div>
                </div>

                {/* Feed Posts */}
                <div className="space-y-5">
                  {(() => {
                    const allItems = combineFeedItems(posts, events, news, announcements, jobs, generalEvents, careerOpportunities);
                    const q = searchQuery.trim().toLowerCase();
                    const filtered = !q ? allItems : allItems.filter(post =>
                      (post.content || post.title || '').toLowerCase().includes(q) ||
                      (post.author?.name || post.authorName || (typeof post.author === 'string' ? post.author : '')).toLowerCase().includes(q)
                    );

                    if (filtered.length === 0) {
                      return (
                        <div className="p-10 text-center bg-white dark:bg-[#131c31] rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs flex flex-col items-center justify-center min-h-[260px]">
                          <div className="w-14 h-14 bg-blue-50 dark:bg-blue-950/60 text-[#0A2342] dark:text-blue-300 rounded-2xl flex items-center justify-center mb-4">
                            <FileText size={26} />
                          </div>
                          <h3 className="text-base font-black text-slate-900 dark:text-white mb-1">Henüz görüntülenecek yayın bulunmuyor.</h3>
                          <p className="text-xs text-slate-500 dark:text-slate-400 font-medium max-w-sm leading-relaxed">
                            Kurumsal duyuru, kariyer günü ve staj içerikleri yayınlandığında burada görüntülenecektir.
                          </p>
                        </div>
                      );
                    }

                    return filtered.map(post => (
                      <PostCard
                        key={post.id}
                        post={post}
                        currentUser={effectiveCurrentUser}
                        students={students || []}
                        alumni={alumni || []}
                        setPosts={setPosts}
                        setView={setView}
                        setSelectedUserId={setSelectedUserId}
                      />
                    ));
                  })()}
                </div>
              </div>
            )}
          </div>

          {/* RIGHT PANEL: News, Network, Live ATS Card & KGM Direct Line */}
          <div className="hidden xl:block w-[300px] shrink-0 space-y-5 sticky top-24 self-start max-h-[calc(100vh-6.5rem)] overflow-y-auto overscroll-contain no-scrollbar pb-24">
            <BranchNewsWidget branch="company" currentUser={effectiveCurrentUser} setView={setView} />

            <ConnectionSuggestions
              branch="company"
              currentUser={effectiveCurrentUser}
              students={students || []}
              alumni={alumni || []}
              companies={companies || []}
              academicStaff={academicStaff || []}
              setView={setView}
              setSelectedUserId={setSelectedUserId}
              maxSuggestions={3}
            />

            {/* Compact Corporate Navy Live ATS Summary Card */}
            <div id="candidate-pool-panel" className="bg-gradient-to-br from-slate-950 via-[#0A2342] to-slate-900 text-white rounded-2xl p-4 shadow-md border border-blue-800/50 space-y-3.5 relative overflow-hidden">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-8 h-8 rounded-xl bg-blue-600/30 border border-blue-400/30 text-blue-200 flex items-center justify-center shrink-0">
                    <Briefcase size={15} />
                  </div>
                  <div className="min-w-0">
                    <h3 className="font-black text-white text-xs tracking-tight truncate">Aday Takip &amp; Staj Havuzu</h3>
                    <p className="text-[10px] text-blue-200/80 font-medium">KVKK Uyumlu Canlı Akış</p>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-1.5 bg-black/30 border border-white/10 p-2 rounded-xl text-center">
                <div>
                  <p className="text-[9px] text-slate-300 font-bold uppercase">Başvuru</p>
                  <p className="font-black text-white text-sm">{allCandidateApps.length}</p>
                </div>
                <div className="border-x border-white/10">
                  <p className="text-[9px] text-sky-300 font-bold uppercase">İletişim</p>
                  <p className="font-black text-sky-300 text-sm">
                    {allCandidateApps.filter(a => ['İletişime Geçildi', 'Mülakata Çağrıldı', 'Mülakat', 'Kabul Edildi'].includes(a.status)).length}
                  </p>
                </div>
                <div>
                  <p className="text-[9px] text-emerald-300 font-bold uppercase">Kabul</p>
                  <p className="font-black text-emerald-400 text-sm">
                    {allCandidateApps.filter(a => a.status === 'Kabul Edildi').length}
                  </p>
                </div>
              </div>

              {allCandidateApps.length > 0 && (
                <div className="space-y-2 max-h-[220px] overflow-y-auto no-scrollbar">
                  {allCandidateApps.slice(0, 4).map(app => (
                    <div key={app.id} className="p-2.5 bg-white/5 hover:bg-white/10 border border-white/10 rounded-xl space-y-1.5 transition">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <SafeAvatar src={app.applicantAvatar} name={app.applicantName} size="xs" className="w-7 h-7 rounded-full shrink-0 border border-blue-400/30" />
                          <div className="min-w-0">
                            <p className="text-[11px] font-black text-white truncate">{app.applicantName}</p>
                            <p className="text-[10px] text-blue-200/80 truncate">{app.applicantDept}</p>
                          </div>
                        </div>
                        {app.isMasked && <Lock size={11} className="text-amber-300 shrink-0" title="KVKK Maskeli" />}
                      </div>
                      <div className="flex items-center justify-between text-[10px] pt-1 border-t border-white/10 gap-2">
                        <span className="truncate text-slate-300">{app.jobTitle}</span>
                        <button
                          type="button"
                          onClick={() => {
                            if (app.status === 'Beklemede') updateCandidateStatus(app.id, 'İletişime Geçildi');
                            window.dispatchEvent(new CustomEvent('iesu_open_chat', {
                              detail: {
                                candidateId: app.id,
                                candidateName: app.applicantName,
                                candidateAvatar: app.applicantAvatar || null,
                                candidateDept: app.applicantDept,
                                candidateRole: app.jobTitle,
                                initialMessage: `Merhaba ${app.applicantName}, "${app.jobTitle}" başvurunuzla ilgili görüşmek isteriz.`
                              }
                            }));
                          }}
                          className="text-emerald-300 hover:underline font-bold shrink-0 cursor-pointer flex items-center gap-1"
                        >
                          <MessageCircle size={10} /> Mesaj
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <button
                type="button"
                onClick={() => setView?.('company_ats')}
                className="w-full py-2.5 bg-white text-[#0A2342] hover:bg-blue-50 rounded-xl text-xs font-black transition-all shadow-sm flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Briefcase size={14} /> ATS Aday Panosunu Aç
              </button>
            </div>

            {/* Compact KGM Direct Line Card */}
            <div className="bg-white dark:bg-[#131c31] rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 shadow-sm space-y-2.5">
              <p className="text-[10px] font-black text-[#0A2342] dark:text-blue-300 uppercase tracking-wider flex items-center gap-1.5">
                <Crown size={12} className="text-amber-500" /> Kariyer Geliştirme Koordinatörlüğü
              </p>
              <h3 className="font-black text-sm text-slate-900 dark:text-white leading-tight">Kurumsal İlişkiler Hattı</h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 font-medium leading-relaxed">
                Özel protokoller, 3308 staj kontenjanları ve kampüs etkinlikleri için doğrudan KGM uzmanlarımızla yazışın.
              </p>
              <button
                type="button"
                onClick={() => {
                  setAdminMsgForm({
                    subject: '',
                    email: effectiveCurrentUser?.email || '',
                    phone: effectiveCurrentUser?.phone || '',
                    message: ''
                  });
                  setShowAdminMsgModal(true);
                }}
                className="w-full py-2.5 bg-[#0A2342] hover:bg-blue-950 text-white rounded-xl text-xs font-black transition flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <MessageCircle size={13} /> KGM Yetkilisine Mesaj Gönder
              </button>
            </div>

            {/* Footer */}
            <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-[11px] text-slate-500 dark:text-slate-400 font-bold px-2 text-center">
              <button onClick={() => setFooterModal('privacy')} className="hover:text-[#0A2342] dark:hover:text-blue-300 transition-colors cursor-pointer">Kurumsal Sözleşme &amp; KVKK</button>
              <button onClick={() => setFooterModal('help')} className="hover:text-[#0A2342] dark:hover:text-blue-300 transition-colors cursor-pointer">Destek &amp; İletişim</button>
              <button onClick={() => setFooterModal('about')} className="hover:text-[#0A2342] dark:hover:text-blue-300 transition-colors cursor-pointer">Hakkımızda</button>
              <button onClick={() => setFooterModal('accessibility')} className="hover:text-[#0A2342] dark:hover:text-blue-300 transition-colors cursor-pointer">Erişilebilirlik</button>
              <div className="w-full flex items-center justify-center gap-1 mt-1.5">
                <span className="font-black text-[#0A2342] dark:text-blue-300">İESÜ Kurumsal Portalı</span>
                <span>© 2026</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ─── OVERLAYS: APPLICATIONS / MESSAGING / CALENDAR ─── */}
      {activeTab === 'applications' && (
        <div className="fixed inset-0 z-[60] bg-slate-950/60 flex items-center justify-center p-4 sm:p-6 backdrop-blur-sm">
          <div className="bg-white dark:bg-[#131c31] rounded-2xl w-full max-w-5xl max-h-[85vh] overflow-y-auto no-scrollbar flex flex-col shadow-2xl relative">
            <button
              onClick={() => setActiveTab('feed')}
              className="absolute top-4 right-4 z-50 p-2 bg-white dark:bg-slate-800 text-slate-500 hover:text-slate-900 dark:text-slate-300 rounded-full shadow-md transition border border-slate-200 dark:border-slate-700 cursor-pointer"
            >
              <X size={18} />
            </button>
            <div className="p-4">
              <ApplicationsPanel
                applications={applications}
                setApplications={setApplications}
                jobs={jobs}
                currentUser={effectiveCurrentUser || { id: 'cmp-1', name: 'Kurumsal Firma', role: 'company' }}
                userRole={userRole || 'company'}
                setView={setView}
              />
            </div>
          </div>
        </div>
      )}

      {activeTab === 'messaging' && (
        <div className="fixed inset-0 z-[60] bg-slate-950/50 flex items-end sm:items-center justify-center p-0 sm:p-6 backdrop-blur-sm">
          <div className="bg-white dark:bg-[#131c31] w-full max-w-5xl h-[95vh] sm:h-[85vh] sm:rounded-2xl rounded-t-3xl overflow-hidden flex flex-col shadow-2xl relative">
            <div className="h-12 w-full bg-white dark:bg-[#131c31] border-b border-slate-100 dark:border-slate-800 shrink-0 flex items-center justify-between px-4 z-50">
              <div className="font-bold text-slate-800 dark:text-white text-sm">Kurumsal Mesajlar</div>
              <button onClick={() => setActiveTab('feed')} className="w-8 h-8 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-600 dark:text-slate-300 rounded-full flex items-center justify-center transition cursor-pointer">
                <X size={16} />
              </button>
            </div>
            <div className="w-full flex-1 overflow-hidden flex flex-col relative">
              <MessagingInterface
                currentUser={effectiveCurrentUser || { id: 'cmp-1', name: 'Kurumsal Firma', avatar: null }}
                userRole={userRole || 'company'}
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

      {activeTab === 'calendar' && (
        <div className="fixed inset-0 z-[60] bg-slate-950/60 flex items-center justify-center p-4 sm:p-6 backdrop-blur-sm">
          <div className="bg-white dark:bg-[#131c31] rounded-2xl w-full max-w-5xl h-[85vh] overflow-hidden flex flex-col shadow-2xl relative">
            <button
              onClick={() => setActiveTab('feed')}
              className="absolute top-4 right-4 z-50 p-2 bg-white dark:bg-slate-800 text-slate-500 hover:text-slate-900 dark:text-slate-300 rounded-full shadow-md transition border border-slate-200 dark:border-slate-700 cursor-pointer"
            >
              <X size={18} />
            </button>
            <CalendarPlanning events={events} jobs={jobs} userRole={userRole} />
          </div>
        </div>
      )}

      {/* ─── PROTOCOL EDITOR MODAL (COMPANY DRAFT MODE — MASTER TEMPLATE LOCKED) ─── */}
      {showProtocolEditor && (
        <ProtocolEditorModal
          isOpen={showProtocolEditor}
          onClose={() => setShowProtocolEditor(false)}
          allowTemplateEdit={false}
          companyMode={true}
          protocol={{
            companyName: effectiveCurrentUser?.name || '',
            companyId: effectiveCurrentUser?.id || effectiveCurrentUser?.uid || '',
            sector: effectiveCurrentUser?.sector || '',
            contactPerson: effectiveCurrentUser?.authorizedPerson || effectiveCurrentUser?.name || '',
            contactEmail: effectiveCurrentUser?.email || '',
            contactPhone: effectiveCurrentUser?.phone || '',
          }}
          onSaveProtocol={(savedProtocol) => {
            if (setCorporateProtocols) {
              setCorporateProtocols(prev => [savedProtocol, ...(prev || [])]);
            }
            handleProtocolRequest(savedProtocol);
            setShowProtocolEditor(false);
            window.toast?.success?.('Protokol taslağınız KGM inceleme kuyruğuna iletildi.');
          }}
        />
      )}

      {/* ─── KGM DIRECT MESSAGE MODAL (CORPORATE NAVY #0A2342) ─── */}
      {showAdminMsgModal && (
        <div className="fixed inset-0 z-[100] bg-slate-950/60 backdrop-blur-md flex items-center justify-center p-4 animate-fade-in font-sans">
          <div className="bg-white dark:bg-[#131c31] rounded-3xl w-full max-w-lg overflow-hidden shadow-2xl border border-slate-200 dark:border-slate-800 relative">
            <div className="bg-gradient-to-r from-slate-950 via-[#0A2342] to-blue-900 p-5 text-white relative border-b border-blue-800/50">
              <button
                onClick={() => setShowAdminMsgModal(false)}
                className="absolute top-4 right-4 p-1.5 bg-white/10 hover:bg-white/20 rounded-full transition text-white cursor-pointer"
              >
                <X size={16} />
              </button>
              <div className="flex items-center gap-2 text-amber-300 text-[10px] font-black uppercase tracking-wider mb-1">
                <Crown size={14} /> Kariyer Geliştirme Koordinatörlüğü
              </div>
              <h2 className="text-lg font-black">Kurumsal İlişkiler &amp; KGM İletişim Formu</h2>
              <p className="text-blue-200 text-xs mt-0.5">
                Özel protokoller, iş birliği ve staj talepleriniz doğrudan KGM koordinatörlüğüne iletilir.
              </p>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const newMsg = {
                  id: 'ADM-MSG-' + Date.now(),
                  companyId: effectiveCurrentUser?.id || effectiveCurrentUser?.uid || null,
                  companyName: effectiveCurrentUser?.name || 'Kurumsal Firma',
                  email: adminMsgForm.email || effectiveCurrentUser?.email || 'Belirtilmedi',
                  phone: adminMsgForm.phone || 'Belirtilmedi',
                  subject: adminMsgForm.subject,
                  message: adminMsgForm.message,
                  date: new Date().toLocaleString('tr-TR'),
                  status: 'Beklemede'
                };
                if (setAdminMessages) {
                  setAdminMessages(prev => [newMsg, ...(prev || [])]);
                }
                try {
                  const stored = JSON.parse(localStorage.getItem('iesu_admin_messages_v1') || '[]');
                  localStorage.setItem('iesu_admin_messages_v1', JSON.stringify([newMsg, ...stored]));
                } catch { /* ignore */ }
                setShowAdminMsgModal(false);
                setAdminMsgForm({ subject: '', email: '', phone: '', message: '' });
                window.toast?.success?.('Mesajınız Kariyer Geliştirme Koordinatörlüğüne iletildi.');
              }}
              className="p-5 space-y-3.5"
            >
              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">Kurum / Firma Adı</label>
                <input
                  type="text"
                  disabled
                  value={effectiveCurrentUser?.name || 'Kurumsal Firma'}
                  className="w-full border border-slate-200 dark:border-slate-700 rounded-xl px-3.5 py-2 text-xs bg-slate-50 dark:bg-slate-900 text-slate-500 dark:text-slate-400 font-bold"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">Konu Başlığı *</label>
                <input
                  type="text"
                  required
                  value={adminMsgForm.subject}
                  onChange={e => setAdminMsgForm({ ...adminMsgForm, subject: e.target.value })}
                  placeholder="Örn: 2026 Mühendislik Staj Kontenjanı Talebi"
                  className="w-full border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 rounded-xl px-3.5 py-2 text-xs text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-200 focus:border-[#0A2342] outline-none"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">E-Posta Adresi *</label>
                  <input
                    type="email"
                    required
                    value={adminMsgForm.email}
                    onChange={e => setAdminMsgForm({ ...adminMsgForm, email: e.target.value })}
                    placeholder="kurumsal@sirket.com"
                    className="w-full border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 rounded-xl px-3.5 py-2 text-xs text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-200 focus:border-[#0A2342] outline-none"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">İletişim Telefonu *</label>
                  <input
                    type="tel"
                    required
                    value={adminMsgForm.phone}
                    onChange={e => setAdminMsgForm({ ...adminMsgForm, phone: e.target.value })}
                    placeholder="0212 XXX XX XX"
                    className="w-full border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 rounded-xl px-3.5 py-2 text-xs text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-200 focus:border-[#0A2342] outline-none"
                  />
                </div>
              </div>
              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">Mesajınız &amp; İş Birliği Detayı *</label>
                <textarea
                  required
                  rows={4}
                  value={adminMsgForm.message}
                  onChange={e => setAdminMsgForm({ ...adminMsgForm, message: e.target.value })}
                  placeholder="Talebinizi ve detaylarını açıklayın..."
                  className="w-full border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 rounded-xl p-3 text-xs text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-200 focus:border-[#0A2342] outline-none"
                />
              </div>
              <div className="pt-1 flex gap-2.5">
                <button
                  type="button"
                  onClick={() => setShowAdminMsgModal(false)}
                  className="flex-1 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 py-2.5 rounded-xl font-bold text-xs hover:bg-slate-200 dark:hover:bg-slate-700 transition cursor-pointer"
                >
                  İptal
                </button>
                <button
                  type="submit"
                  className="flex-[2] bg-gradient-to-r from-slate-950 via-[#0A2342] to-blue-900 hover:from-slate-900 hover:to-blue-800 text-white py-2.5 rounded-xl font-black text-xs transition-all shadow-sm flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Send size={14} /> KGM Koordinatörlüğüne İlet
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showShorts && <CareerShorts setView={setView} onClose={() => setShowShorts(false)} />}
      <FooterModals activeModal={footerModal} onClose={() => setFooterModal(null)} setView={setView} />

      {/* ─── CORPORATE NAVY FLOATING 4-BUTTON DOCK (#0A2342) ─── */}
      <div className="fixed bottom-4 sm:bottom-6 left-1/2 -translate-x-1/2 z-50 animate-fade-in-up w-[95%] max-w-[420px]">
        <div className="bg-white/95 dark:bg-[#131c31]/95 backdrop-blur-2xl border-2 border-blue-200 dark:border-blue-500/40 p-2 sm:p-2.5 rounded-full shadow-[0_15px_40px_rgba(10,35,66,0.22)] flex items-center justify-between px-4 text-slate-800 dark:text-slate-100">
          <button
            onClick={() => {
              useAppStore.getState().setActivePortalBranch?.('company');
              setActiveTab('feed');
              setView?.('company');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className={`p-2.5 rounded-full transition-all flex items-center justify-center cursor-pointer ${
              activeTab === 'feed'
                ? 'bg-gradient-to-r from-slate-950 via-[#0A2342] to-blue-950 text-white shadow-md shadow-blue-950/40'
                : 'text-slate-600 dark:text-slate-300 hover:text-[#0A2342] dark:hover:text-sky-300 hover:bg-blue-50 dark:hover:bg-slate-800'
            }`}
            title="Kurumsal Akış"
          >
            <Home size={22} strokeWidth={2.2} />
          </button>

          <button
            onClick={() => {
              useAppStore.getState().setActivePortalBranch?.('company');
              setIsCreatingJob(true);
            }}
            className="w-12 h-10 sm:w-14 sm:h-11 rounded-2xl bg-gradient-to-tr from-blue-700 via-[#0A2342] to-indigo-800 text-white shadow-lg shadow-blue-950/40 flex items-center justify-center hover:scale-105 active:scale-95 transition-all mx-1 shrink-0 border border-blue-300/40 cursor-pointer"
            title="Yeni İlan Yayınla"
          >
            <Plus size={24} strokeWidth={2.5} />
          </button>

          <button
            onClick={() => {
              useAppStore.getState().setActivePortalBranch?.('company');
              setView?.('company_ats');
            }}
            className="w-12 h-10 sm:w-14 sm:h-11 rounded-2xl bg-gradient-to-tr from-indigo-600 via-blue-600 to-sky-600 text-white shadow-lg shadow-blue-600/40 flex items-center justify-center hover:scale-105 active:scale-95 transition-all mx-1 shrink-0 border border-white/50 cursor-pointer"
            title="ATS Aday Takip Panosu"
          >
            <Briefcase size={22} strokeWidth={2.5} />
          </button>

          <button
            onClick={openOwnProfile}
            className="w-9 h-9 rounded-full flex items-center justify-center bg-white border-2 border-[#0A2342] shadow-sm hover:scale-105 transition-all shrink-0 p-0.5 overflow-hidden cursor-pointer"
            title="Kurumsal Firma Profilim"
          >
            <SafeAvatar
              src={effectiveCurrentUser?.avatar || effectiveCurrentUser?.logo}
              name={effectiveCurrentUser?.name || 'Firma'}
              size="xs"
              alt="Profile"
            />
          </button>
        </div>
      </div>
    </div>
  );
}
