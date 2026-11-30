import { collection, addDoc, setDoc, doc, serverTimestamp } from 'firebase/firestore';
import { auth, db } from '../utils/firebase';
import useAppStore from '../store/useAppStore';
import React, { useState, useEffect } from 'react';
import { ExternalLink, Calendar, MapPin, Building2, Search, Briefcase, FileText, CheckCircle2, Download, Home, MessageCircle, Bell, Heart, X, Flame, Star, ArrowRight, Target, Users, TrendingUp, Clock, Crown, LayoutDashboard, ChevronRight, Scale, ShieldCheck } from 'lucide-react';
import Logo from './Logo';
import TopProfileMenu from './TopProfileMenu';
import JobCreator from './JobCreator';
import FooterModals from './FooterModals';
import StudentDocumentSubmitModal from './StudentDocumentSubmitModal';
import SubPanelFloatingDock from './SubPanelFloatingDock';
import AdminOmniDock from './AdminOmniDock';
import JobMatchScoreCard from './JobMatchScoreCard';
import SafeAvatar from './shared/SafeAvatar';
import eventBus from '../brain/eventBus';
import useAdminStore from '../brain/useAdminStore';
import { getTenantConfig } from '../config/tenantConfig';
import { OFFICIAL_STAJ_DOCUMENTS, OFFICIAL_KGM_FORMS_PAGE_URL } from '../config/officialStajDocuments';

export default function JobsAndInternships({ 
  userRole, 
  setView, 
  currentUser, 
  jobs: propsJobs, 
  previousView: propsPreviousView 
}) {
  const storeCurrentUser = useAppStore(state => state.currentUser);
  const effectiveCurrentUser = currentUser || storeCurrentUser;
  const storePreviousView = useAppStore(state => state.previousView);
  const effectivePreviousView = propsPreviousView || storePreviousView;
  const activePortalBranch = useAppStore(state => state.activePortalBranch);
  const isAdminUser = userRole === 'admin' || effectiveCurrentUser?.role === 'admin';
  // Misafir (giriş yok): mock öğrenci kimliğine düşülmez; başvuru login ister.
  const isGuest = !effectiveCurrentUser?.id;

  const effectiveRole = (() => {
    // 1. Caller bileşenden açıkça iletilen spesifik rol (admin harici) her zaman önceliklidir
    if (userRole && userRole !== 'admin') {
      if (['student', 'alumni', 'staff', 'company', 'employer'].includes(userRole)) {
        return userRole === 'employer' ? 'company' : userRole;
      }
    }

    // 2. Caller bileşenden iletilen veya store'daki previousView
    if (effectivePreviousView) {
      if (effectivePreviousView === 'student') return 'student';
      if (effectivePreviousView === 'alumni') return 'alumni';
      if (effectivePreviousView === 'staff') return 'staff';
      if (effectivePreviousView === 'company') return 'company';
      if (['admin', 'admin_cms', 'yonetim_konsolu', 'admin_console'].includes(effectivePreviousView)) return 'admin';
    }

    // 3. Aktif portal dalı (Her dal kendi yaprağını ve temasını korur)
    if (activePortalBranch) {
      if (activePortalBranch === 'student') return 'student';
      if (activePortalBranch === 'alumni') return 'alumni';
      if (activePortalBranch === 'staff') return 'staff';
      if (activePortalBranch === 'company') return 'company';
      if (activePortalBranch === 'admin' && isAdminUser) return 'admin';
    }

    // 4. Kullanıcının kendi birincil rolü
    const r = effectiveCurrentUser?.role || userRole;
    if (r === 'employer') return 'company';
    if (r === 'admin') return 'admin';
    if (r && ['student', 'alumni', 'staff', 'company'].includes(r)) return r;

    return isGuest ? 'guest' : 'student';
  })();

  const branchTargetId = (
    effectiveCurrentUser?.id || effectiveCurrentUser?.uid || null
  );

  const requireLoginForApply = () => {
    if (!isGuest) return true;
    window.toast?.error?.('Başvuru yapmak için giriş yapmalısınız.');
    setView?.('login');
    return false;
  };

  const openApplyModal = (job) => {
    if (!requireLoginForApply()) return;
    setAppForm({
      coverLetter: effectiveCurrentUser?.coverLetter || '',
      phone: effectiveCurrentUser?.phone || '',
      email: effectiveCurrentUser?.email || auth?.currentUser?.email || '',
      cvType: effectiveCurrentUser?.cvUrl ? 'uploaded_cv' : 'profile',
      kvkkConsentAccepted: false
    });
    setApplyModalJob(job);
  };

  const branchName = effectiveCurrentUser?.name || (effectiveRole === 'admin' ? 'Kariyer Geliştirme Merkezi' : (isGuest ? 'Misafir' : 'Kullanıcı'));

  const branchAvatar = effectiveCurrentUser?.avatar || (effectiveRole === 'admin' ? '/iesu-logo.svg' : '/iesu-logo.svg');

  const branchDept = effectiveCurrentUser?.department || (effectiveRole === 'admin' ? 'Kariyer Geliştirme Koordinatörlüğü' : (isGuest ? '' : ''));

  const setSelectedUserId = useAppStore(state => state.setSelectedUserId);
  const storeJobs = useAppStore(state => state.jobs);
  const jobs = (propsJobs && propsJobs.length) ? propsJobs : storeJobs;
  const setJobs = useAppStore(state => state.setJobs);
  const applications = useAppStore(state => state.applications) || [];
  const setApplications = useAppStore(state => state.setApplications);
  const setNotifications = useAppStore(state => state.setNotifications);
  const swipedJobs = useAppStore(state => state.swipedJobs) || [];
  const setSwipedJobs = useAppStore(state => state.setSwipedJobs);
  const notifications = useAppStore(state => state.notifications) || [];
  const [viewMode, setViewMode] = useState('list');
  const [swipeIndex, setSwipeIndex] = useState(0);
  const [searchQuery, setSearchQuery] = useState(() => {
    try {
      const initialQuery = sessionStorage.getItem('iesu_jobs_search_query') || '';
      sessionStorage.removeItem('iesu_jobs_search_query');
      return initialQuery;
    } catch (_) {
      return '';
    }
  });
  const [filterType, setFilterType] = useState('all');
  const [guaranteeFilter, setGuaranteeFilter] = useState('all');
  const [activeTab, setActiveTab] = useState('ilanlar');
  const [isCreatingJob, setIsCreatingJob] = useState(false);
  const [showDocSubmitModal, setShowDocSubmitModal] = useState(false);
  const [selectedJob, setSelectedJob] = useState(null);
  const [footerModal, setFooterModal] = useState(null);
  const [applyModalJob, setApplyModalJob] = useState(null);
  const [postApplyHint, setPostApplyHint] = useState(false);
  const [appForm, setAppForm] = useState({ coverLetter: '', phone: '', email: '', cvType: 'profile', kvkkConsentAccepted: false });
  const addNotification = (notif) => { setNotifications(prev => [notif, ...prev]); };

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const { fetchJobsFromFirestore } = await import('../services/jobsApplicationsFs');
        const remote = await fetchJobsFromFirestore();
        if (cancelled || !Array.isArray(remote) || !remote.length) return;
        // Prefer Firestore jobs in production; merge by id over store mocks
        if (import.meta.env.PROD) {
          setJobs?.(remote);
        } else {
          setJobs?.(prev => {
            const map = new Map((prev || []).map(j => [j.id, j]));
            remote.forEach(j => map.set(j.id, { ...map.get(j.id), ...j }));
            return [...map.values()];
          });
        }
      } catch (e) {
        console.warn('Firestore jobs load failed', e?.message);
      }
    })();
    return () => { cancelled = true; };
  }, [setJobs]);


  const getJobMatchScore = (job) => {
    if (typeof job?.matchScore === 'number') return job.matchScore;
    if (typeof job?.match === 'number') return job.match;
    return null; // no invented 76–84 scores
  };
  const getFeedView = () => {
    if (effectivePreviousView && ['student', 'alumni', 'academic', 'company', 'admin'].includes(effectivePreviousView)) {
      return effectivePreviousView;
    }
    if (activePortalBranch && ['student', 'alumni', 'academic', 'company', 'admin'].includes(activePortalBranch)) {
      return activePortalBranch;
    }
    if (effectiveRole === 'admin') return 'admin';
    if (effectiveRole === 'employer' || effectiveRole === 'company') return 'company';
    if (effectiveRole === 'alumni') return 'alumni';
    if (effectiveRole === 'academic') return 'academic';
    return 'student';
  };

  const handleApproveJob = async (jobId) => {
    if (effectiveRole !== 'admin' && effectiveRole !== 'staff') {
      window.toast?.error?.('Yalnızca Kariyer Geliştirme Koordinatörlüğü ilan onaylayabilir.');
      return;
    }
    try {
      const { updateJobStatusFs } = await import('../services/jobsApplicationsFs');
      await updateJobStatusFs(jobId, 'Aktif');
    } catch (e) {
      // ignore or log
    }
    if (setJobs) {
      setJobs(prev => (prev || []).map(j => j.id === jobId ? { ...j, status: 'Aktif' } : j));
    }
    window.toast?.success?.("✅ İlan onaylandı ve tüm üniversite portallarında yayına alındı.");
  };

  const handleRejectJob = async (jobId) => {
    if (effectiveRole !== 'admin' && effectiveRole !== 'staff') {
      window.toast?.error?.('Yalnızca Kariyer Geliştirme Koordinatörlüğü ilan reddedebilir.');
      return;
    }
    try {
      const { updateJobStatusFs } = await import('../services/jobsApplicationsFs');
      await updateJobStatusFs(jobId, 'Reddedildi');
    } catch (e) {
      // ignore or log
    }
    if (setJobs) {
      setJobs(prev => (prev || []).map(j => j.id === jobId ? { ...j, status: 'Reddedildi' } : j));
    }
    window.toast?.info?.("İlan reddedildi.");
  };

  const handleToggleJobStatus = async (jobId, currentStatus) => {
    const newStatus = currentStatus === 'Pasif' ? 'Aktif' : 'Pasif';
    const uid = auth?.currentUser?.uid || effectiveCurrentUser?.id || effectiveCurrentUser?.uid;
    const job = (jobs || []).find(j => j.id === jobId);
    const canToggle = effectiveRole === 'admin' || effectiveRole === 'staff' || (effectiveRole === 'company' && job && uid && job.companyId === uid);
    if (!canToggle) {
      window.toast?.error?.('Bu ilanı pasife alma yetkiniz yok.');
      return;
    }
    try {
      const { updateJobStatusFs } = await import('../services/jobsApplicationsFs');
      await updateJobStatusFs(jobId, newStatus);
    } catch (e) {
      window.toast?.error?.(e?.message || 'İlan durumu güncellenemedi');
      return;
    }
    if (setJobs) {
      setJobs(prev => (prev || []).map(j => j.id === jobId ? { ...j, status: newStatus } : j));
    }
  };
  const isAlumniOnly = effectiveRole === 'alumni';
  const isStaffOrAdmin = effectiveRole === 'admin' || effectiveRole === 'staff';
  const isCompanyBranch = effectiveRole === 'company' || effectiveRole === 'employer';
  const isStudentBranch = effectiveRole === 'student';

  useEffect(() => {
    if (activeTab === 'onay_bekleyen' && !isStaffOrAdmin) {
      setActiveTab('ilanlar');
    } else if ((activeTab === 'ulusal' || activeTab === 'gonullu') && !isStudentBranch) {
      setActiveTab('ilanlar');
    }
  }, [activeTab, isStaffOrAdmin, isStudentBranch]);

  if (isCreatingJob && (isStaffOrAdmin || isCompanyBranch)) {
    return <JobCreator setView={() => setIsCreatingJob(false)} currentUser={effectiveCurrentUser} userRole={effectiveRole} jobs={jobs} setJobs={setJobs} addNotification={addNotification} />;
  }
  
  const handleCompleteApplication = async (e) => {
    e.preventDefault();
    if (!applyModalJob) return;
    if (!requireLoginForApply()) return;
    if (!branchTargetId) { window.toast?.error("Başvuru için geçerli bir kullanıcı kimliği bulunamadı. Lütfen tekrar giriş yapın."); setView?.('login'); return; }
    if (effectiveRole !== 'student' && effectiveRole !== 'alumni') { window.toast?.error("Sadece öğrenciler ve mezunlar başvuru yapabilir."); return; }
    if (!appForm.kvkkConsentAccepted) { window.toast?.error('Başvurudaki bilgilerin ilan sahibiyle paylaşılması için onay vermeniz gerekiyor.'); return; }
    const applicantEmail = (appForm.email || effectiveCurrentUser?.email || auth?.currentUser?.email || '').trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(applicantEmail)) { window.toast?.error('Başvuruda kullanılacak geçerli bir e-posta adresi girin.'); return; }
    if (!appForm.phone.trim()) { window.toast?.error('Başvuruda kullanılacak telefon numarasını girin.'); return; }
    if (appForm.cvType === 'uploaded_cv' && !effectiveCurrentUser?.cvUrl) { window.toast?.error('Profilinizde yüklenmiş bir CV bulunamadı. Profilinize CV ekleyin veya profil özetinizi paylaşın.'); return; }
    const authUid = auth?.currentUser?.uid || null;
    const applicantUid = authUid || branchTargetId;
    if (applications.some(a => String(a.jobId) === String(applyModalJob.id) && String(a.applicantId) === String(applicantUid))) { window.toast?.info("Bu ilana zaten başvurdunuz."); setApplyModalJob(null); return; }

    const tenant = getTenantConfig();
    if (!applyModalJob.companyId) {
      window.toast?.error?.('İlan firma kimliği eksik; başvuru kaydedilemedi.');
      setApplyModalJob(null);
      return;
    }
    if (!applicantUid) {
      window.toast?.error?.('Başvuru için giriş gerekli.');
      setView?.('login');
      return;
    }
    if (appForm.cvType === 'uploaded_cv' && /^data:/i.test(effectiveCurrentUser?.cvUrl || '')) {
      window.toast?.error?.('Yüklediğiniz CV dosyası hesap depolamasına taşınmamış. Önce profilinizden yeniden yükleyin.');
      return;
    }
    const newApp = { 
      id: 'APP-' + Date.now(), 
      tenantId: applyModalJob.tenantId || tenant.id,
      jobId: applyModalJob.id, 
      jobTitle: applyModalJob.title, 
      company: applyModalJob.company, 
      companyId: applyModalJob.companyId,
      applicantId: applicantUid, 
      applicantName: branchName, 
      applicantEmail,
      applicantPhone: appForm.phone.trim(),
      applicantAvatar: effectiveCurrentUser?.avatar || '',
      applicantDept: branchDept,
      coverLetter: appForm.coverLetter.trim(),
      cvType: appForm.cvType === 'uploaded_cv' ? 'Yüklenen özgeçmiş' : 'Kariyer profili özeti',
      cvUrl: appForm.cvType === 'uploaded_cv' ? effectiveCurrentUser?.cvUrl : '',
      cvFileName: appForm.cvType === 'uploaded_cv' ? effectiveCurrentUser?.cvFileName || '' : '',
      kvkkConsentAccepted: true,
      candidateProfileSnapshot: {
        name: branchName,
        email: applicantEmail,
        phone: appForm.phone.trim(),
        avatar: effectiveCurrentUser?.avatar || '',
        faculty: effectiveCurrentUser?.faculty || '',
        department: effectiveCurrentUser?.department || '',
        year: effectiveCurrentUser?.year || effectiveCurrentUser?.classLevel || '',
        graduationExpectedYear: effectiveCurrentUser?.graduationExpectedYear || effectiveCurrentUser?.graduationYear || '',
        gpa: effectiveCurrentUser?.gpa ?? effectiveCurrentUser?.agno ?? '',
        bio: effectiveCurrentUser?.bio || effectiveCurrentUser?.summary || '',
        skills: Array.isArray(effectiveCurrentUser?.skills) ? effectiveCurrentUser.skills : [],
        experiences: Array.isArray(effectiveCurrentUser?.experiences) ? effectiveCurrentUser.experiences : [],
        projects: Array.isArray(effectiveCurrentUser?.projects) ? effectiveCurrentUser.projects : [],
        certificates: Array.isArray(effectiveCurrentUser?.certificates) ? effectiveCurrentUser.certificates : [],
        languages: Array.isArray(effectiveCurrentUser?.languages) ? effectiveCurrentUser.languages : [],
        linkedin: effectiveCurrentUser?.linkedin || '',
        cvUrl: appForm.cvType === 'uploaded_cv' ? effectiveCurrentUser?.cvUrl || '' : ''
      },
      status: 'Beklemede', 
      companyContacted: false,
      date: new Date().toLocaleDateString('tr-TR'),
      timestamp: new Date().toISOString()
    };
    
    
    
    if (!authUid) {
      window.toast?.error?.('Başvuru için Firebase oturumu gerekli.');
      return;
    }
    try {
      const { saveApplicationToFirestore } = await import('../services/jobsApplicationsFs');
      await saveApplicationToFirestore({
        ...newApp,
        applicantId: authUid,
        status: 'Onay Bekliyor',
      });
    } catch (e) {
      window.toast?.error?.(e?.message || 'Başvuru kaydedilemedi');
      return;
    }
    setApplications(prev => [...(prev || []), { ...newApp, applicantId: authUid, status: 'Onay Bekliyor' }]);

    try {
      eventBus.emit('application:status', { 
        type: 'applied', 
        application: newApp,
        role: effectiveRole,
        jobTitle: applyModalJob.title, 
        applicant: branchName
      });
    } catch (_) {}

    try {
      useAdminStore.getState().logAuditAction?.(
        branchName,
        `İş/Staj Başvurusu: ${applyModalJob.title} (${applyModalJob.company})`,
        'Başvuru & Kariyer',
        'info',
        { jobId: applyModalJob.id, applicantId: branchTargetId, company: applyModalJob.company, tenantId: tenant.id }
      );
    } catch { /* intentional */ }

    window.toast?.success("İş & Staj başvurunuz KGM ve Firma Havuzuna başarıyla iletildi!");
    addNotification({ id:'N-'+Date.now(), userId:branchTargetId, text:`${applyModalJob.title} ilanına başvurunuz iletildi.`, read:false, time:'Az önce' });
    setApplyModalJob(null);
    setAppForm({ coverLetter: '', phone: '', email: '', cvType: 'profile', kvkkConsentAccepted: false });
    // Post-apply next step: offer CV builder refresh + applications list
    setPostApplyHint(true);
  };
  const isInternshipListing = (job) => {
    const t = String(job?.type || job?.jobType || job?.category || '').toLocaleLowerCase('tr-TR');
    const title = String(job?.title || '').toLocaleLowerCase('tr-TR');
    return t.includes('staj') || title.includes('stajyer') || title.includes('staj ');
  };

  const activeJobs = (jobs||[]).filter(j => {
    const visibleByStatus = j.status === 'Aktif' || !j.status ||
      (effectiveRole === 'company' && j.companyId === effectiveCurrentUser?.id) ||
      isStaffOrAdmin;
    if (!visibleByStatus) return false;
    // Rol Sınırı: Mezun portalında staj/ulusal staj ilanları listelenmez
    if (isAlumniOnly && isInternshipListing(j)) return false;
    return true;
  });

  const filteredJobs = (activeJobs || []).filter(job => {
    const q = searchQuery.toLocaleLowerCase('tr-TR');
    const matchesSearch = !q || 
      (job.title || '').toLocaleLowerCase('tr-TR').includes(q) ||
      (job.company || job.companyName || '').toLocaleLowerCase('tr-TR').includes(q) ||
      (job.location || job.city || '').toLocaleLowerCase('tr-TR').includes(q);
    const isStaj = isInternshipListing(job);
    const matchesType = filterType === 'all' ||
      (filterType === 'staj' ? isStaj :
        filterType === 'fulltime' ? !isStaj :
        (job.type || job.jobType || '').toLocaleLowerCase('tr-TR').includes(filterType));

    const is3308 = job.isLaw3308Guaranteed !== undefined ? Boolean(job.isLaw3308Guaranteed) : isStaj;
    const hasMeal = job.hasMealAndTransport !== undefined ? Boolean(job.hasMealAndTransport) : isStaj;
    const hasSgk = job.isUniversitySgkApproved !== undefined ? Boolean(job.isUniversitySgkApproved) : isStaj;

    if (!isAlumniOnly) {
      if (guaranteeFilter === 'law3308' && !is3308) return false;
      if (guaranteeFilter === 'meal_transport' && !hasMeal) return false;
      if (guaranteeFilter === 'sgk_approved' && !hasSgk) return false;
    }

    return matchesSearch && matchesType;
  });


  const pendingJobs = (jobs||[]).filter(j => j.status === 'Onay Bekliyor' || j.status === 'Beklemede' || j.status === 'Pending');
  const myApplicationsCount = applications.filter(a => a.applicantId === branchTargetId || a.applicantId === currentUser?.id).length;
  const unreadNotifCount = notifications.filter(n => (n.userId === branchTargetId || n.userId === currentUser?.id) && !n.read).length;
  const roleTheme = {
    admin: {
      accentLine: 'from-amber-600 via-orange-500 to-amber-700',
      iconBox: 'bg-gradient-to-tr from-amber-600 via-orange-500 to-amber-700 shadow-amber-500/20 text-white',
      activeTab: 'bg-gradient-to-r from-amber-600 via-orange-500 to-amber-700 text-white shadow-md shadow-amber-500/20',
      trendingIcon: 'text-amber-600',
      matchText: 'text-amber-700',
      matchBar: 'from-amber-500 via-orange-500 to-amber-600',
      hoverBorder: 'hover:border-amber-300',
      titleHover: 'group-hover:text-amber-700',
      detailHover: 'hover:text-amber-700',
      applyBtn: 'bg-gradient-to-r from-amber-600 via-orange-500 to-amber-700 text-white hover:shadow-md hover:shadow-amber-500/30 hover:-translate-y-0.5 active:scale-95'
    },
    alumni: {
      accentLine: 'from-emerald-600 via-teal-600 to-emerald-800',
      iconBox: 'bg-gradient-to-tr from-emerald-600 to-teal-700 shadow-emerald-500/20 text-white',
      activeTab: 'bg-gradient-to-r from-emerald-600 to-teal-700 text-white shadow-md shadow-emerald-500/20',
      trendingIcon: 'text-emerald-600',
      matchText: 'text-emerald-700',
      matchBar: 'from-emerald-500 to-teal-600',
      hoverBorder: 'hover:border-emerald-200',
      titleHover: 'group-hover:text-emerald-700',
      detailHover: 'hover:text-emerald-700',
      applyBtn: 'bg-gradient-to-r from-emerald-600 via-teal-600 to-emerald-800 text-white hover:shadow-md hover:shadow-emerald-500/30 hover:-translate-y-0.5 active:scale-95'
    },
    academic: {
      accentLine: 'from-indigo-900 via-purple-900 to-slate-900',
      iconBox: 'bg-gradient-to-tr from-indigo-800 to-purple-900 shadow-purple-950/20 text-white',
      activeTab: 'bg-gradient-to-r from-indigo-800 to-purple-900 text-white shadow-md shadow-purple-950/20',
      trendingIcon: 'text-purple-600',
      matchText: 'text-purple-700',
      matchBar: 'from-indigo-600 to-purple-800',
      hoverBorder: 'hover:border-purple-200',
      titleHover: 'group-hover:text-purple-700',
      detailHover: 'hover:text-purple-700',
      applyBtn: 'bg-gradient-to-r from-indigo-900 via-purple-900 to-slate-900 text-white hover:shadow-md hover:shadow-purple-950/30 hover:-translate-y-0.5 active:scale-95'
    },
    staff: {
      accentLine: 'from-indigo-950 via-indigo-800 to-blue-800',
      iconBox: 'bg-gradient-to-tr from-indigo-800 to-blue-800 shadow-indigo-950/20 text-white',
      activeTab: 'bg-gradient-to-r from-indigo-800 to-blue-800 text-white shadow-md shadow-indigo-950/20',
      trendingIcon: 'text-indigo-700',
      matchText: 'text-indigo-700',
      matchBar: 'from-indigo-600 to-blue-700',
      hoverBorder: 'hover:border-indigo-200',
      titleHover: 'group-hover:text-indigo-700',
      detailHover: 'hover:text-indigo-700',
      applyBtn: 'bg-gradient-to-r from-indigo-800 to-blue-800 text-white hover:shadow-md hover:shadow-indigo-950/30 hover:-translate-y-0.5 active:scale-95'
    },
    company: {
      accentLine: 'from-blue-950 via-indigo-900 to-sky-900',
      iconBox: 'bg-gradient-to-tr from-blue-900 to-sky-800 shadow-blue-950/20 text-white',
      activeTab: 'bg-gradient-to-r from-blue-900 to-sky-800 text-white shadow-md shadow-blue-950/20',
      trendingIcon: 'text-sky-600',
      matchText: 'text-sky-700',
      matchBar: 'from-blue-600 to-sky-700',
      hoverBorder: 'hover:border-sky-200',
      titleHover: 'group-hover:text-sky-700',
      detailHover: 'hover:text-sky-700',
      applyBtn: 'bg-gradient-to-r from-blue-950 via-indigo-900 to-sky-900 text-white hover:shadow-md hover:shadow-blue-950/30 hover:-translate-y-0.5 active:scale-95'
    },
    student: {
      accentLine: 'from-red-900 via-[#990000] to-rose-700',
      iconBox: 'bg-gradient-to-tr from-red-800 to-[#990000] shadow-red-900/20 text-white',
      activeTab: 'bg-gradient-to-r from-red-900 to-[#990000] text-white shadow-md shadow-red-900/20',
      trendingIcon: 'text-[#990000]',
      matchText: 'text-[#990000]',
      matchBar: 'from-red-800 via-[#990000] to-rose-600',
      hoverBorder: 'hover:border-red-200',
      titleHover: 'group-hover:text-[#990000]',
      detailHover: 'hover:text-[#990000]',
      applyBtn: 'bg-gradient-to-r from-red-800 via-[#990000] to-rose-700 text-white hover:shadow-md hover:shadow-red-900/30 hover:-translate-y-0.5 active:scale-95'
    }
  };

  const theme = roleTheme[effectiveRole === 'admin' ? 'admin' : effectiveRole === 'staff' ? 'staff' : effectiveRole === 'alumni' ? 'alumni' : effectiveRole === 'academic' ? 'academic' : (effectiveRole === 'employer' || effectiveRole === 'company') ? 'company' : 'student'];
  const typeColors = { 'TAM ZAMANLI':'bg-blue-50 text-blue-700', 'STAJ':'bg-purple-50 text-purple-700', 'YARI ZAMANLI':'bg-amber-50 text-amber-700', 'UZAKTAN':'bg-emerald-50 text-emerald-700', 'SERBEST':'bg-rose-50 text-rose-700' };
  return (
    <div className="min-h-screen bg-[#f3f2ee] font-sans">

      {postApplyHint && (effectiveRole === 'student' || effectiveRole === 'alumni') && (
        <div className="fixed bottom-24 left-1/2 -translate-x-1/2 z-[80] max-w-md w-[92%] bg-white border border-emerald-200 shadow-2xl rounded-2xl p-4 flex flex-col gap-2" data-testid="post-apply-next-step">
          <p className="text-sm font-black text-slate-900">Başvurunuz alındı — sonraki adım</p>
          <p className="text-xs text-slate-600 font-medium">CV&#39;nizi güncelleyin veya başvurularınızı kontrol edin.</p>
          <div className="flex gap-2 mt-1">
            <button type="button" data-testid="jobs-to-cvbuilder" onClick={() => { setPostApplyHint(false); setView?.('cvbuilder'); }} className="flex-1 py-2 rounded-xl bg-[#990000] text-white text-xs font-black">CV Oluşturucuya Git</button>
            <button type="button" onClick={() => setPostApplyHint(false)} className="px-3 py-2 rounded-xl bg-slate-100 text-slate-700 text-xs font-bold">Kapat</button>
          </div>
        </div>
      )}

      <nav className="fixed top-0 w-full bg-white/90 backdrop-blur-xl border-b border-gray-100 z-50">
        <div className="w-full max-w-[1400px] mx-auto px-4 h-16 flex items-center justify-between">
          <div role="button" tabIndex={0} onKeyDown={(e)=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();e.currentTarget.click();}}} className="flex items-center gap-3 cursor-pointer" onClick={()=>setView(getFeedView())}>
            <Logo color={effectiveRole === 'admin' ? 'amber' : effectiveRole === 'alumni' ? 'emerald' : (effectiveRole === 'academic' || effectiveRole === 'staff') ? 'indigo' : (effectiveRole === 'employer' || effectiveRole === 'company') ? 'blue' : 'red'} className="h-10 w-auto hover:scale-105 transition-transform shrink-0" />
            <div className="hidden sm:block text-left">
              <h1 className={`text-[13px] font-black tracking-tight leading-none mb-0.5 ${
                effectiveRole === 'admin' ? 'text-amber-800' :
                effectiveRole === 'alumni' ? 'text-emerald-800' :
                (effectiveRole === 'academic' || effectiveRole === 'staff') ? 'text-indigo-900' :
                (effectiveRole === 'company' || effectiveRole === 'employer') ? 'text-blue-900' : 'text-[#990000]'
              }`}>
                İstanbul Esenyurt Üniversitesi
              </h1>
              <p className="text-[10px] font-bold text-gray-500 tracking-wider">
                Kariyer Geliştirme Koordinatörlüğü
              </p>
            </div>
          </div>

          {/* TOP CENTER ROLE PORTAL PILL BADGE */}
          <div className="hidden md:flex items-center justify-center pointer-events-none z-20">
            <div className={`px-4 py-1.5 rounded-full text-white font-black text-xs shadow-md border border-white/50 flex items-center gap-2 tracking-wider uppercase whitespace-nowrap shrink-0 bg-gradient-to-r ${theme.accentLine}`}>
              <span className="w-2 h-2 rounded-full animate-pulse shrink-0 bg-white"></span>
              {isStaffOrAdmin
                ? 'KGM İLAN & STAJ DENETİM MASASI'
                : isCompanyBranch
                  ? 'KURUMSAL İLAN & ADAY HAVUZU'
                  : isAlumniOnly
                    ? 'MEZUN KARİYER FIRSATLARI'
                    : 'ÖĞRENCİ İŞ & STAJ OLANAKLARI'}
            </div>
          </div>

          {effectiveRole ? (
            <div className="flex items-center gap-2 sm:gap-4 shrink-0">
              <button onClick={()=>setView('notifications')} className={`p-2 rounded-full transition-all flex items-center justify-center ${effectiveRole === 'admin' ? 'hover:bg-amber-50 text-amber-700' : 'hover:bg-red-50 text-[#990000]'}`} title="Bildirimler">
                <div className="relative">
                  <Bell size={24} strokeWidth={2.5} className="fill-current opacity-10" />
                  {unreadNotifCount > 0 && <span className="absolute -top-1 -right-1 w-3 h-3 bg-red-500 rounded-full border-2 border-white"></span>}
                </div>
              </button>
              <TopProfileMenu currentUser={currentUser || { name: isGuest ? 'Misafir' : 'Kullanıcı' }} userRole={effectiveRole || 'student'} setView={setView} setSelectedUserId={setSelectedUserId} currentView="jobs" />
            </div>
          ) : <div className="w-10"></div>}
        </div>
      </nav>
      <div className="pt-20 max-w-6xl mx-auto px-4 flex justify-center gap-6 pb-28">
        <div className="hidden lg:block w-[280px] shrink-0">
          <div className="space-y-4" style={{position:'sticky',top:'88px'}}>
            <div className="bg-white rounded-xl border border-gray-100 overflow-hidden shadow-[0_8px_30px_rgb(0,0,0,0.04)]">
              {effectiveRole === 'admin' ? (
                <div className="p-6 text-center">
                  <div className="relative inline-block mb-2">
                    <div className="w-20 h-20 bg-white rounded-2xl flex items-center justify-center border border-amber-200 shadow-sm mx-auto p-2"><Logo size="lg" className="w-full h-full justify-center" /></div>
                    <div className="absolute -bottom-2 -right-2 bg-amber-500 text-white p-1.5 rounded-xl shadow-md border-2 border-white"><Crown size={14} /></div>
                  </div>
                  <h2 className="text-[16px] font-black text-gray-900 mt-4 leading-tight">Kariyer Geliştirme Merkezi</h2>
                  <p className="text-[12px] font-bold text-amber-600 mt-1 uppercase tracking-wider">SÜPER YÖNETİCİ & KOORDİNATÖR</p>
                  <div className="mt-4 space-y-2 text-left">
                    <button onClick={()=>setView('admin')} className="w-full flex items-center justify-center gap-2 bg-gradient-to-r from-amber-600 to-orange-600 hover:from-amber-700 hover:to-orange-700 text-white text-[13px] font-bold py-2.5 rounded-xl transition-all shadow-md cursor-pointer"><LayoutDashboard size={15}/> Yönetici Masası (Feed)</button>
                    <button onClick={()=>setView('yonetim_konsolu')} className="w-full flex items-center justify-center gap-2 bg-slate-900 hover:bg-black text-white text-[12px] font-bold py-2 rounded-xl transition-all shadow-sm cursor-pointer"><Scale size={14}/> Karar & Talep Konsolu</button>
                    <button onClick={()=>setView('company_ats')} className="w-full flex items-center justify-center gap-2 bg-blue-50 hover:bg-blue-100 text-blue-900 text-[12px] font-bold py-2 rounded-xl transition-all border border-blue-200 cursor-pointer"><Briefcase size={14}/> ATS Aday Havuzu</button>
                  </div>
                </div>
              ) : (
                <>
                  <div className={`h-20 bg-gradient-to-r ${theme.accentLine} relative`}>
                    <div className="absolute -bottom-9 left-1/2 -translate-x-1/2">
                      <div className="w-[72px] h-[72px] rounded-full border-4 border-white overflow-hidden bg-white shadow-md flex items-center justify-center">
                        <SafeAvatar src={branchAvatar} name={branchName} size="xl" alt="User" />
                      </div>
                    </div>
                  </div>
                  <div className="pt-12 pb-5 px-5 text-center">
                    <h2 onClick={() => { if (setSelectedUserId) setSelectedUserId(branchTargetId); useAppStore.getState().setSelectedUserId?.(branchTargetId); setView('user_profile'); }} className="text-[17px] font-black text-gray-900 leading-none mb-1 cursor-pointer hover:underline">{branchName}</h2>
                    <p className="text-[12px] font-medium text-gray-500 mb-4">{branchDept}</p>
                    <div className="flex justify-center gap-5 border-y border-gray-50 py-3 mb-4">
                      <div className="text-center"><p className="text-gray-500 text-[11px] font-bold uppercase">Başvurum</p><p className="text-[18px] font-black text-gray-900">{myApplicationsCount}</p></div>
                      <div className="w-px bg-gray-100"></div>
                      <div className="text-center"><p className="text-gray-500 text-[11px] font-bold uppercase">Aktif İlan</p><p className="text-[18px] font-black text-gray-900">{activeJobs.length}</p></div>
                    </div>
                    <button onClick={() => { if (setSelectedUserId) setSelectedUserId(branchTargetId); useAppStore.getState().setSelectedUserId?.(branchTargetId); setView('user_profile'); }} className={`w-full py-2.5 rounded-xl text-[13px] font-bold transition-colors cursor-pointer ${
                      effectiveRole === 'alumni' ? 'bg-emerald-50 text-emerald-800 hover:bg-emerald-100' : 'bg-red-50 text-[#990000] hover:bg-red-100'
                    }`}>Profili Görüntüle</button>
                  </div>
                </>
              )}
            </div>
            <div className={`rounded-2xl p-5 shadow-md text-white border relative overflow-hidden bg-gradient-to-br ${theme.accentLine}`}>
              <div className="absolute top-0 right-0 w-24 h-24 bg-white/10 rounded-full blur-2xl pointer-events-none"></div>
              <p className="text-[10px] font-black text-amber-300 uppercase tracking-widest mb-1.5 flex items-center gap-1.5"><Briefcase size={12} className="text-amber-300" /> Kariyer Merkezi</p>
              <h3 className="font-black text-base leading-tight mb-2 text-white">
                {effectiveRole === 'admin' || effectiveRole === 'staff' ? 'İlan & Staj Koordinasyonu' : (effectiveRole === 'company' || effectiveRole === 'employer') ? 'Aday Değerlendirme (ATS)' : "CV'nizi Güncelleyin"}
              </h3>
              <p className="text-[11px] text-white/80 font-medium mb-4 leading-relaxed">
                {effectiveRole === 'admin' || effectiveRole === 'staff' ? 'Kurumsal ilan onaylarını ve staj protokol kuyruğunu yönetin.' : (effectiveRole === 'company' || effectiveRole === 'employer') ? 'İlanlarınıza gelen öğrenci ve mezun başvurularını ATS masasında inceleyin.' : 'Profesyonel özgeçmiş ve güncel profil ile kariyer hedefinize ulaşın.'}
              </p>
              <button onClick={() => {
                if (effectiveRole === 'company' || effectiveRole === 'employer') {
                  setView?.('company_ats');
                } else if (effectiveRole === 'staff') {
                  setView?.('staff_portal');
                } else if (effectiveRole === 'admin') {
                  setView?.('admin_dashboard');
                } else {
                  setView?.(effectiveRole === 'alumni' ? 'mbs' : 'profile_update');
                }
              }} className="w-full py-2.5 bg-white text-slate-900 hover:bg-slate-100 rounded-xl text-[12px] font-black uppercase tracking-wider transition-all shadow-sm active:scale-95 flex items-center justify-center gap-2 cursor-pointer">
                {effectiveRole === 'company' || effectiveRole === 'employer' ? 'ATS Aday Havuzu' : (effectiveRole === 'admin' || effectiveRole === 'staff') ? 'Onay & Staj Masası' : 'Profili Düzenle'} <ArrowRight size={14} />
              </button>
            </div>
          </div>
        </div>
        <div className="flex-1 min-w-0 max-w-[680px] space-y-4">
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
            <div className={`h-2 bg-gradient-to-r ${theme.accentLine}`}></div>
            <div className="p-5 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className={`w-11 h-11 rounded-xl flex items-center justify-center text-white shrink-0 ${theme.iconBox}`}><Briefcase size={20} strokeWidth={2.5} /></div>
                <div>
                  <h2 className="text-lg font-black text-gray-900 tracking-tight leading-none">
                    {isStaffOrAdmin
                      ? 'İlan & Staj Denetim Masası'
                      : isCompanyBranch
                        ? 'Kurumsal İlan & Yetenek Havuzu'
                        : isAlumniOnly
                          ? 'Mezun İş & Kariyer Fırsatları'
                          : 'İş, Staj & Ulusal Staj Olanakları'}
                  </h2>
                  <p className="text-[12px] text-gray-500 font-medium mt-0.5">
                    {isStaffOrAdmin
                      ? `${activeJobs.length} aktif ilan • ${pendingJobs.length} onay bekleyen`
                      : isCompanyBranch
                        ? `${activeJobs.length} aktif kurumsal ilan`
                        : `${activeJobs.length} aktif ilan • ${myApplicationsCount} başvurum`}
                  </p>
                </div>
              </div>
              {(isCompanyBranch || isStaffOrAdmin) && (
                <button onClick={()=>setIsCreatingJob(true)} className={`text-white px-4 py-2 rounded-xl font-black text-[13px] shadow-md hover:shadow-lg flex items-center gap-1.5 shrink-0 hover:-translate-y-0.5 ui-press cursor-pointer ${isStaffOrAdmin ? 'bg-gradient-to-r from-amber-600 to-orange-600 hover:from-amber-700 hover:to-orange-700' : 'bg-blue-950 hover:bg-slate-900'}`}>
                  <span className="text-lg leading-none">+</span> <span className="hidden sm:inline">Yeni İlan Oluştur</span>
                </button>
              )}
              {(isStudentBranch || isAlumniOnly) && (
                <button
                  type="button"
                  onClick={() => setView?.('applications')}
                  className={`inline-flex min-h-10 items-center gap-2 rounded-xl border px-3 py-2 text-xs font-black transition focus-visible:outline-none focus-visible:ring-2 cursor-pointer ${
                    isAlumniOnly
                      ? 'border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100 focus-visible:ring-emerald-600'
                      : 'border-red-100 bg-red-50 text-[#990000] hover:bg-red-100 focus-visible:ring-[#990000]'
                  }`}
                >
                  Başvurularım <span className="rounded-full bg-white px-2 py-0.5">{myApplicationsCount}</span>
                </button>
              )}
            </div>
            <div className="px-5 pb-4 flex items-center gap-2 overflow-x-auto no-scrollbar">
              {[
                {id:'ilanlar',label: isAlumniOnly ? 'Aktif Kariyer İlanları' : 'Aktif İlanlar',icon:<Briefcase size={14}/>},
                ...(isStaffOrAdmin ? [{id:'onay_bekleyen',label:`Onay Bekleyenler (${pendingJobs.length})`,icon:<Clock size={14}/>}] : []),
                ...(isStudentBranch ? [
                  {id:'ulusal',label:'Ulusal Staj (USP)',icon:<Target size={14}/>},
                  {id:'gonullu',label:'İsteğe Bağlı Staj',icon:<Heart size={14}/>}
                ] : [])
              ].map(tab=>(
                <button key={tab.id} onClick={()=>setActiveTab(tab.id)} className={`flex items-center gap-1.5 px-4 py-2 rounded-full text-[13px] font-bold transition-all whitespace-nowrap active:scale-95 cursor-pointer ${activeTab===tab.id?theme.activeTab:'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}>
                  {tab.icon} {tab.label}
                </button>
              ))}

              {isStudentBranch && (
                <button 
                  onClick={() => setShowDocSubmitModal(true)} 
                  className={`px-4 py-2 bg-gradient-to-r ${theme.accentLine} text-white rounded-full text-[12px] font-black shadow-md ui-press ui-hover-scale flex items-center gap-1.5 shrink-0 cursor-pointer ml-auto border border-white/30`}
                >
                  <FileText size={14} /> Staj & Evrak Yükle (Havuz)
                </button>
              )}
            </div>
          </div>

          {activeTab==='ilanlar'&&(
            <div className="space-y-4 animate-fade-in">
              <div className="flex flex-col gap-3 bg-white rounded-xl border border-gray-100 px-4 py-3 shadow-sm">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <p className="text-[13px] font-bold text-gray-700 flex items-center gap-1.5"><TrendingUp size={15} className={theme.trendingIcon} />{filteredJobs.length} güncel fırsat listeleniyor</p>
                  <label className="relative w-full sm:max-w-sm">
                    <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                    <input
                      type="search"
                      value={searchQuery}
                      onChange={(event) => setSearchQuery(event.target.value)}
                      placeholder="Pozisyon, şirket veya şehir ara"
                      aria-label="Pozisyon, şirket veya şehir ara"
                      className="w-full rounded-xl border border-gray-200 bg-slate-50 py-2.5 pl-9 pr-3 text-sm text-slate-800 placeholder:text-slate-400 focus:border-[#990000] focus:bg-white focus:outline-none focus:ring-2 focus:ring-red-100"
                    />
                  </label>
                </div>
                {!isAlumniOnly && (
                  <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-slate-100">
                    {[
                      { id: 'all', label: 'Tümü' },
                      { id: 'staj', label: 'Staj İlanları' },
                      { id: 'fulltime', label: 'Tam / Yarı Zamanlı' },
                    ].map(f => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => setFilterType(f.id)}
                        className={`px-3 py-1 rounded-full text-[11px] font-bold transition cursor-pointer ${filterType === f.id ? 'bg-[#990000] text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}
                      >
                        {f.label}
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={() => setGuaranteeFilter(guaranteeFilter === 'law3308' ? 'all' : 'law3308')}
                      className={`px-3 py-1 rounded-full text-[11px] font-bold transition cursor-pointer ${guaranteeFilter === 'law3308' ? 'bg-emerald-700 text-white' : 'bg-emerald-50 text-emerald-800 border border-emerald-200 hover:bg-emerald-100'}`}
                    >
                      3308 Ücret Güvenceli
                    </button>
                    <button
                      type="button"
                      onClick={() => setGuaranteeFilter(guaranteeFilter === 'sgk_approved' ? 'all' : 'sgk_approved')}
                      className={`px-3 py-1 rounded-full text-[11px] font-bold transition cursor-pointer ${guaranteeFilter === 'sgk_approved' ? 'bg-blue-700 text-white' : 'bg-blue-50 text-blue-800 border border-blue-200 hover:bg-blue-100'}`}
                    >
                      SGK Onaylı
                    </button>
                  </div>
                )}
              </div>
              {(()=>{
                if(filteredJobs.length===0) return(
                  <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-gray-200 bg-white p-10 text-center sm:p-14">
                    <Briefcase size={40} className="mb-4 text-gray-300" />
                    <p className="mb-1 text-lg font-black text-gray-900">{activeJobs.length ? 'Aramana uygun ilan bulunamadı' : 'Şu anda aktif ilan yok'}</p>
                    <p className="max-w-md text-sm leading-6 text-gray-500">{activeJobs.length ? 'Arama kelimeni veya ilan türünü değiştirerek tekrar dene.' : 'Yeni ilanlar yayımlandığında burada görüntülenecek. Kariyer hizmetlerini inceleyebilir veya daha sonra tekrar gelebilirsin.'}</p>
                    <div className="mt-5 flex flex-wrap justify-center gap-2">
                      {(searchQuery || filterType !== 'all' || guaranteeFilter !== 'all') && (
                        <button type="button" onClick={() => { setSearchQuery(''); setFilterType('all'); setGuaranteeFilter('all'); }} className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-bold text-slate-700 hover:bg-slate-50">
                          Aramayı ve filtreleri temizle
                        </button>
                      )}
                      {(effectiveRole === 'student' || effectiveRole === 'alumni') && (
                        <button type="button" onClick={() => setView?.('applications')} className="rounded-xl bg-[#990000] px-4 py-2.5 text-sm font-bold text-white hover:bg-red-800">
                          Başvurularımı görüntüle
                        </button>
                      )}
                    </div>
                  </div>
                );
                if(viewMode==='swipe'){
                  const unswipedJobs=activeJobs.filter(j=>!swipedJobs.includes(j.id));
                  const currentJob=unswipedJobs[swipeIndex];
                  if(!currentJob) return(<div className="flex flex-col items-center justify-center p-12 bg-white border border-gray-100 rounded-2xl h-[400px] shadow-sm"><CheckCircle2 size={48} className="text-emerald-400 mb-4" /><p className="text-gray-900 font-black text-xl mb-2 text-center">Harikasın!</p><p className="text-gray-500 font-medium text-center">Bütün ilanları inceledin.</p><button onClick={()=>{setSwipedJobs([]);setSwipeIndex(0);}} className={`mt-6 text-sm font-bold hover:underline ${theme.matchText}`}>Başa Dön</button></div>);
                  const hasApplied=applications.some(a=>a.jobId===currentJob.id&&(a.applicantId===branchTargetId||a.applicantId===currentUser?.id));
                  return(
                    <div className="flex flex-col items-center py-4">
                      <div className="w-full max-w-sm">
                        <div className="relative h-[460px] w-full bg-white rounded-2xl border border-gray-200 shadow-xl overflow-hidden">
                          <SafeAvatar src={currentJob.logo} name={currentJob.company} size={40} className="absolute inset-0 w-full h-full object-cover opacity-10" />
                          <div className="absolute inset-0 bg-gradient-to-b from-white/90 via-white/80 to-white/95"></div>
                          <div className="relative z-10 p-6 flex flex-col h-full">
                            <div className="flex justify-between items-start mb-4">
                              <SafeAvatar src={currentJob.logo} name={currentJob.company} size={40} className="w-16 h-16 rounded-2xl shadow-sm border border-gray-100 object-cover bg-white" />
                              <div className={`px-3 py-1 rounded-full text-xs font-black ${typeColors[currentJob.type]||'bg-gray-100 text-gray-700'}`}>{currentJob.type}</div>
                            </div>
                            <h2 className="text-2xl font-black text-gray-900 leading-tight mb-1">{currentJob.title}</h2>
                            <p className="text-gray-600 font-bold mb-4 flex items-center gap-2"><Building2 size={15}/> {currentJob.company}</p>
                            <div className="space-y-2 mb-4">
                              <p className="text-sm font-medium text-gray-700 flex items-center gap-2 bg-gray-50 p-2.5 rounded-xl border border-gray-100"><MapPin size={15} className="text-red-500 shrink-0"/> {currentJob.location}</p>
                              <p className="text-sm font-medium text-gray-700 flex items-center gap-2 bg-gray-50 p-2.5 rounded-xl border border-gray-100"><Calendar size={15} className="text-amber-500 shrink-0"/> Son: {currentJob.deadline}</p>
                            </div>
                            <div className="w-full mb-5">
                              {getJobMatchScore(currentJob) != null ? (<>
                              <div className="flex justify-between items-center mb-1"><span className="text-[11px] font-bold text-gray-500 uppercase tracking-wider">Profil Eşleşme</span><span className={`text-sm font-black ${theme.matchText}`}>%{getJobMatchScore(currentJob)}</span></div>
                              <div className="w-full h-2 bg-gray-100 rounded-full overflow-hidden"><div className={`h-full bg-gradient-to-r ${theme.matchBar} rounded-full`} style={{width:`${getJobMatchScore(currentJob)}%`}}></div></div>
                              </>) : null}
                            </div>
                            <div className="mt-auto flex justify-center gap-6">
                              <button onClick={()=>setSwipedJobs([...swipedJobs,currentJob.id])} className="w-16 h-16 rounded-full bg-white border-2 border-red-100 flex items-center justify-center text-red-500 hover:bg-red-50 hover:scale-110 transition-transform shadow-sm"><X size={28} strokeWidth={3} /></button>
                              <button onClick={()=>{if(!hasApplied)openApplyModal(currentJob);setSwipedJobs([...swipedJobs,currentJob.id]);}} className={`w-16 h-16 rounded-full flex items-center justify-center transition-transform shadow-lg ${hasApplied?'bg-gray-200 text-gray-400 cursor-not-allowed':theme.applyBtn}`}>{hasApplied?<CheckCircle2 size={28}/>:<Heart size={28} strokeWidth={3} className="fill-emerald-500" />}</button>
                            </div>
                          </div>
                        </div>
                        <p className="text-center text-gray-400 text-xs font-bold mt-4 animate-pulse">Sola geç, sağa başvur!</p>
                      </div>
                    </div>
                  );
                }
                return(
                  <div className="space-y-3">
                    {filteredJobs.map(job=>{
                      const hasApplied=applications.some(a=>a.jobId===job.id&&(a.applicantId===branchTargetId||a.applicantId===currentUser?.id));
                      const matchScore = getJobMatchScore(job);
                      return(
                        <div key={job.id} className={`bg-white rounded-2xl border border-gray-100 shadow-sm hover:shadow-lg transition-all duration-300 overflow-hidden group ${theme.hoverBorder}`}>
                          <div className="p-5">
                            <div className="flex items-start gap-4">
                              <div className="w-14 h-14 rounded-xl bg-gray-50 border border-gray-100 overflow-hidden flex-shrink-0 flex items-center justify-center shadow-sm">
                                <SafeAvatar src={job.logo} name={job.company || job.title || 'Firma'} size="md" rounded="rounded-xl" className="w-full h-full object-cover" />
                              </div>
                              <div className="flex-1 min-w-0">
                                <div className="flex items-start justify-between gap-2 flex-wrap">
                                  <div>
                                    <h3 className={`text-[15px] font-black text-gray-900 leading-tight transition-colors cursor-pointer ${theme.titleHover}`} onClick={()=>setSelectedJob(job)}>{job.title}</h3>
                                    <p className="text-[13px] font-bold text-[#990000] mt-0.5">{job.company}</p>
                                  </div>
                                  <div className="flex items-center gap-1.5 flex-wrap">
                                    {((job.type || '').toUpperCase().includes('STAJ') || (job.title || '').toLocaleLowerCase('tr-TR').includes('staj') || job.isLaw3308Guaranteed) && (
                                      <>
                                        {job.isLaw3308Guaranteed !== false && (
                                          <span className="px-2 py-0.5 bg-blue-50 text-blue-800 border border-blue-200/80 rounded-md text-[10px] font-black" title="3308 Sayılı Kanun Kapsamında Ücret Güvenceli: Net asgari ücretin %30'u yasal güvencede">
                                            ⚖️ 3308 Ücret Güvenceli
                                          </span>
                                        )}
                                        {job.isUniversitySgkCovered !== false && (
                                          <span className="px-2 py-0.5 bg-emerald-50 text-emerald-800 border border-emerald-200/80 rounded-md text-[10px] font-black" title="İş kazası ve meslek hastalığı primleri İESÜ Rektörlüğü tarafından ödenir">
                                            🏛️ Üniversite SGK Onaylı
                                          </span>
                                        )}
                                        {job.hasTransportFood !== false && (
                                          <span className="px-2 py-0.5 bg-amber-50 text-amber-800 border border-amber-200/80 rounded-md text-[10px] font-black" title="İşveren yol ve yemek masraflarını karşılamaktadır">
                                            🍽️ Yol & Yemek
                                          </span>
                                        )}
                                      </>
                                    )}
                                    {effectiveRole === 'student' && ((job.type || '').toUpperCase().includes('STAJ') || (job.type || '').toLowerCase().includes('yarı') || job.studentFriendly) && (
                                      <span className="px-2 py-0.5 bg-emerald-50 text-emerald-700 border border-emerald-200/60 rounded-md text-[10px] font-extrabold">🎓 Öğrenci Dostu</span>
                                    )}
                                    <span className={`px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wide shrink-0 ${typeColors[job.type]||'bg-gray-100 text-gray-600'}`}>{job.type||'İlan'}</span>
                                  </div>
                                </div>
                                <div className="flex flex-wrap items-center gap-3 mt-2">
                                  <span className="flex items-center gap-1 text-[12px] text-gray-500 font-medium"><MapPin size={12} className="text-gray-400"/> {job.location||'Belirtilmedi'}</span>
                                  <span className="w-1 h-1 bg-gray-300 rounded-full"></span>
                                  <span className="flex items-center gap-1 text-[12px] text-gray-500 font-medium"><Clock size={12} className="text-amber-500"/> Son: {job.deadline||'Belirtilmedi'}</span>
                                </div>
                                {matchScore != null ? (<div className="mt-3 flex items-center gap-2"><div className="flex-1 h-1.5 bg-gray-100 rounded-full overflow-hidden"><div className={`h-full bg-gradient-to-r ${theme.matchBar} rounded-full`} style={{width:`${matchScore}%`}}></div></div><span className={`text-[11px] font-black shrink-0 ${theme.matchText}`}>%{matchScore} eşleşme</span></div>) : null}
                              </div>
                            </div>
                            <div className="flex items-center justify-between mt-4 pt-4 border-t border-gray-50 gap-2 flex-wrap">
                              <button onClick={()=>setSelectedJob(job)} className={`text-[12px] font-bold text-gray-500 transition-colors flex items-center gap-1 ${theme.detailHover}`}>Detayları Gör <ChevronRight size={14} /></button>
                              {(isStaffOrAdmin || (effectiveRole === 'company' && job.companyId && (job.companyId === (auth?.currentUser?.uid || effectiveCurrentUser?.id || effectiveCurrentUser?.uid)))) ? (
                                <div className="flex items-center gap-2">
                                  <button onClick={() => setView('company_ats')} className="px-3 py-1.5 rounded-xl text-xs font-bold bg-blue-50 text-blue-900 border border-blue-200 hover:bg-blue-100 transition cursor-pointer flex items-center gap-1">
                                    <Briefcase size={13} /> ATS Adayları
                                  </button>
                                  <button onClick={() => handleToggleJobStatus(job.id, job.status)} className={`px-3 py-1.5 rounded-xl text-xs font-black transition cursor-pointer ${job.status === 'Pasif' ? 'bg-emerald-600 text-white hover:bg-emerald-700' : 'bg-amber-100 text-amber-900 border border-amber-300 hover:bg-amber-200'}`}>
                                    {job.status === 'Pasif' ? 'Aktife Al' : 'Pasife Al'}
                                  </button>
                                </div>
                              ) : effectiveRole === 'company' ? (
                                <span className="px-3 py-1.5 rounded-xl text-[11px] font-bold bg-slate-100 text-slate-500">Kurumsal Görünüm</span>
                              ) : (
                                <button onClick={() => openApplyModal(job)} disabled={hasApplied} className={`px-5 py-2 rounded-xl font-black text-[13px] transition-all flex items-center gap-1.5 cursor-pointer ${hasApplied?'bg-gray-100 text-gray-400 cursor-not-allowed':theme.applyBtn}`}>{hasApplied?<><CheckCircle2 size={14}/> Başvuruldu</>:'Hemen Başvur'}</button>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                );
              })()}
            </div>
          )}

          {activeTab==='onay_bekleyen' && isStaffOrAdmin && (
            <div className="space-y-4 animate-fade-in">
              <div className="flex items-center justify-between bg-amber-50 border border-amber-200 rounded-2xl p-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-amber-500 text-slate-950 flex items-center justify-center font-black">
                    <Clock size={20} />
                  </div>
                  <div>
                    <h3 className="text-sm font-black text-slate-900">Onay Bekleyen Firma İlanları</h3>
                    <p className="text-xs text-slate-600 font-medium">{pendingJobs.length} ilan KGM onayı bekliyor.</p>
                  </div>
                </div>
              </div>

              {pendingJobs.length === 0 ? (
                <div className="p-12 text-center bg-white rounded-2xl border border-gray-100">
                  <CheckCircle2 size={40} className="text-emerald-500 mx-auto mb-2" />
                  <p className="font-black text-gray-900">Tüm İlanlar İncelendi</p>
                  <p className="text-xs text-gray-500 mt-1">Şu anda onay bekleyen yeni firma ilanı bulunmuyor.</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {pendingJobs.map(job => (
                    <div key={job.id} className="bg-white rounded-2xl border border-amber-200 p-5 shadow-xs flex items-center justify-between gap-4">
                      <div className="flex items-start gap-3 min-w-0">
                        <div className="w-12 h-12 rounded-xl bg-amber-50 border border-amber-100 overflow-hidden flex items-center justify-center shrink-0">
                          <SafeAvatar src={job.logo} name={job.companyName || job.company || 'Firma'} size="md" className="w-full h-full rounded-xl" />
                        </div>
                        <div className="min-w-0">
                          <h4 className="font-black text-slate-900 text-sm truncate">{job.title}</h4>
                          <p className="text-xs font-bold text-amber-700">{job.companyName || job.company}</p>
                          <div className="flex items-center gap-2 mt-1 text-[11px] text-slate-500">
                            <span>{job.location || 'Türkiye'}</span> • <span>{job.type || 'Staj / İş'}</span>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <button onClick={() => handleRejectJob(job.id)} className="px-3 py-2 bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold text-xs rounded-xl transition cursor-pointer">
                          Reddet
                        </button>
                        <button onClick={() => handleApproveJob(job.id)} className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs rounded-xl shadow-xs transition cursor-pointer">
                          Onayla ve Yayınla
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
          {activeTab==='ulusal' && isStudentBranch && (
            <div className="animate-fade-in space-y-4">
              <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-blue-50 flex items-center justify-center text-blue-700"><Target size={20}/></div>
                    <div>
                      <h3 className="text-xl font-black text-gray-900">T.C. Ulusal Staj Programı (USP)</h3>
                      <p className="text-[12px] text-gray-500 font-medium">Cumhurbaşkanlığı İnsan Kaynakları Ofisi & İŞKUR koordinasyonunda</p>
                    </div>
                  </div>
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-[11px] font-black">
                    <CheckCircle2 size={13} /> GANO ≥ 2.00 Şartı (Ön Lisans 1. Sınıf Muaf)
                  </span>
                </div>
                <ul className="space-y-3 mb-5">
                  {['Kariyer Kapısı (kariyerkapisi.cbiko.gov.tr) veya ulusalstajprogrami.iskur.gov.tr adresine gidin.','e-Devlet şifrenizle sisteme giriş yaparak öğrencilik ve not ortalaması (GANO) doğrulamanızı tamamlayın.','Staj Başvurusu menüsünden güncel yılın Ulusal Staj Programı başvuru formunu doldurun.','Teklif aldığınız kurumun kabul onayını İESÜ Kariyer Geliştirme Koordinatörlüğü evrak havuzuna yükleyin.','SGK 5510/5-b giriş bildirgeniz onaylandıktan sonra stajınıza başlayın.'].map((step,i)=>(
                    <li key={i} className="flex gap-3 items-start bg-gray-50 rounded-xl p-3 border border-gray-100"><span className="w-6 h-6 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center font-black text-[12px] flex-shrink-0">{i+1}</span><span className="text-[13px] text-gray-700 font-medium leading-relaxed">{step}</span></li>
                  ))}
                </ul>
                <div className="flex flex-wrap gap-2.5 pt-2">
                  <a href="https://kariyerkapisi.cbiko.gov.tr" target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-xs font-black transition">
                    Kariyer Kapısına Git <ExternalLink size={14} />
                  </a>
                  <button type="button" onClick={() => setShowDocSubmitModal(true)} className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#990000] hover:bg-red-800 text-white text-xs font-black transition cursor-pointer">
                    <FileText size={14} /> USP Evraklarını KGM Havuzuna Yükle
                  </button>
                  <button type="button" onClick={() => setView?.('staj')} className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold transition cursor-pointer">
                    Resmî Staj & SGK Masası
                  </button>
                </div>
              </div>
              <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
                <div className="flex items-center justify-between gap-2 mb-4">
                  <h4 className="font-extrabold text-[15px] text-gray-900 flex items-center gap-2"><FileText size={18} className="text-[#990000]" /> İESÜ Resmî Formlar ve Belgeler</h4>
                  <a href={OFFICIAL_KGM_FORMS_PAGE_URL} target="_blank" rel="noopener noreferrer" className="text-[11px] font-black text-[#990000] hover:underline flex items-center gap-1 shrink-0">
                    esenyurt.edu.tr <ExternalLink size={12} />
                  </a>
                </div>
                <div className="space-y-2.5">
                  {OFFICIAL_STAJ_DOCUMENTS.map((doc) => (
                    <a
                      key={doc.id}
                      href={doc.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      download
                      className="ui-press w-full flex items-center justify-between gap-3 p-3.5 bg-gray-50 rounded-xl border border-gray-100 hover:border-blue-200 hover:bg-blue-50 transition group cursor-pointer text-left"
                    >
                      <div className="min-w-0">
                        <span className="font-semibold text-[13px] text-gray-800 group-hover:text-blue-700 transition block truncate">{doc.title}</span>
                        <span className="text-[10px] font-bold text-gray-500 uppercase">{doc.ext} • {doc.size} • Resmî Belge</span>
                      </div>
                      <Download size={16} className="text-gray-400 group-hover:text-blue-600 transition shrink-0" />
                    </a>
                  ))}
                </div>
                <div className="mt-5 p-4 bg-amber-50 rounded-xl border border-amber-100 text-[12px] text-amber-800 font-medium"><strong>Not:</strong> Tüm belgeler doğrudan İstanbul Esenyurt Üniversitesi resmî sunucusundan indirilir. İstenilen evrakların eksiksiz doldurulması zorunludur.</div>
              </div>
            </div>
          )}

          {activeTab==='gonullu' && isStudentBranch && (
            <div className="animate-fade-in space-y-4">
              <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-emerald-50 flex items-center justify-center text-emerald-600"><Heart size={20}/></div>
                    <div>
                      <h3 className="text-xl font-black text-gray-900">İsteğe Bağlı (Gönüllü) Staj Süreci</h3>
                      <p className="text-[12px] text-gray-500 font-medium">Zorunlu stajı olmayan öğrenciler için SGK destekli ek sektör deneyimi</p>
                    </div>
                  </div>
                  <button type="button" onClick={() => setShowDocSubmitModal(true)} className="px-4 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-black transition cursor-pointer shrink-0">
                    Gönüllü Staj Başvurusu Yap
                  </button>
                </div>
                <div className="relative border-l-2 border-emerald-100 ml-4 space-y-6 pb-4">
                  {[{num:1,title:'Başvuru Formunun Doldurulması',desc:'Uygulamalı Eğitim Başvuru Formu doldurulmalıdır. Öğrenci, kurum yetkilisi ve bölüm staj sorumlusu tarafından ıslak imzalı olmalıdır.'},{num:2,title:'SGK Müstehaklık Belgesi',desc:'e-Devlet sistemi üzerinden barkodlu olarak güncel tarihli temin edilmelidir.',link:{href:'https://www.turkiye.gov.tr/spas-mustahaklik-sorgulama',label:'e-Devlet Sorgulama'}},{num:3,title:'Kimlik Fotokopisi',desc:'Öğrencinin geçerli T.C. Kimlik Kartı fotokopisi dosyaya eklenmelidir.'},{num:4,title:'Evrak Teslimi (3 Suret)',desc:'Tüm belgeler 3 takım halinde hazırlanmalıdır.',done:true}].map((step,i)=>(
                    <div key={i} className="relative pl-8">
                      <span className={`absolute -left-[17px] top-1 w-8 h-8 rounded-full border-4 border-white flex items-center justify-center font-black text-[13px] shadow-sm ${step.done?'bg-emerald-100 text-emerald-700':'bg-red-100 text-[#990000]'}`}>{step.done?<CheckCircle2 size={16}/>:step.num}</span>
                      <h5 className="font-extrabold text-gray-900 text-[15px] mb-1">{step.title}</h5>
                      <p className="text-gray-600 text-[13px] leading-relaxed mb-2">{step.desc}</p>
                      {step.link&&<a href={step.link.href} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 text-[12px] font-bold text-white bg-gray-800 px-3 py-1.5 rounded-lg hover:bg-gray-900 transition">{step.link.label} <ExternalLink size={12}/></a>}
                    </div>
                  ))}
                </div>
              </div>
              <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
                <div className="bg-emerald-50 px-5 py-4 border-b border-emerald-100 flex items-center gap-2"><FileText size={16} className="text-emerald-700"/><h4 className="font-bold text-emerald-800 text-[14px]">Görsel Kılavuz ve Formlar</h4></div>
                <div className="p-5 flex items-center justify-center bg-gray-50 h-52 overflow-hidden group">
                  <img src="https://www.esenyurt.edu.tr/uploads/2025/08/y2j65ag3nsq19-gonullu-staj-formu.jpg" alt="İsteğe Bağlı Staj İnfografik" className="w-full h-full object-contain cursor-zoom-in group-hover:scale-105 transition-transform duration-200 ease-emil-out" onError={(e)=>{if(e.target.src.includes('2025/08')){e.target.src='https://www.esenyurt.edu.tr/uploads/2023/11/y2j65ag3nsq19-gonullu-staj-formu.jpg';}}} />
                </div>
                <div className="p-5 border-t border-gray-100"><a href={OFFICIAL_KGM_FORMS_PAGE_URL} target="_blank" rel="noreferrer" className="ui-press w-full bg-[#990000] hover:bg-red-800 text-white py-3 rounded-xl font-bold text-[13px] transition flex items-center justify-center gap-2">Tüm Resmî Formlar Sayfasına Git <ExternalLink size={15}/></a></div>
              </div>
            </div>
          )}
        </div>
        <div className="hidden xl:block w-[280px] shrink-0">
          <div className="space-y-4" style={{position:'sticky',top:'88px'}}>
            <div className="bg-white rounded-xl border border-gray-100 shadow-[0_4px_20px_rgb(0,0,0,0.03)] p-5">
              <h3 className="font-black text-gray-900 text-[14px] mb-4 flex items-center gap-2"><TrendingUp size={16} className={isAlumniOnly ? 'text-emerald-600' : 'text-[#990000]'} /> İlan Havuzu</h3>
              <div className="space-y-3">
                {[
                  {label:'Aktif İlan',value:activeJobs.length,color:'text-slate-700 bg-slate-100',icon:<Briefcase size={16}/>},
                  ...(isAlumniOnly
                    ? [{label:'Tam Zamanlı / Uzman',value:activeJobs.length,color:'text-emerald-700 bg-emerald-50',icon:<Target size={16}/>}]
                    : [{label:'Staj Fırsatı',value:activeJobs.filter(j=>isInternshipListing(j)).length,color:'text-[#990000] bg-red-50',icon:<Target size={16}/>}]
                  ),
                  ...(isStaffOrAdmin
                    ? [
                        {label:'Onay Bekleyen',value:pendingJobs.length,color:'text-amber-700 bg-amber-50',icon:<Clock size={16}/>},
                        {label:'Toplam Başvuru',value:applications.length,color:'text-emerald-700 bg-emerald-50',icon:<Users size={16}/>}
                      ]
                    : isCompanyBranch
                      ? [{label:'Kurum İlanlarım',value:(jobs||[]).filter(j=>j.companyId && j.companyId===(auth?.currentUser?.uid || effectiveCurrentUser?.id || effectiveCurrentUser?.uid)).length,color:'text-blue-700 bg-blue-50',icon:<Building2 size={16}/>}]
                      : [{label:'Başvurularım',value:myApplicationsCount,color:'text-amber-700 bg-amber-50',icon:<CheckCircle2 size={16}/>}]
                  )
                ].map((item,i)=>(
                  <div key={i} className="flex items-center justify-between p-3 rounded-xl bg-gray-50 border border-gray-100">
                    <div className="flex items-center gap-2"><span className={`w-8 h-8 rounded-lg flex items-center justify-center ${item.color}`}>{item.icon}</span><span className="text-[12px] font-semibold text-gray-700">{item.label}</span></div>
                    <span className="text-[16px] font-black text-gray-900">{item.value}</span>
                  </div>
                ))}
              </div>
            </div>
            <div className="bg-white rounded-xl border border-gray-100 shadow-[0_4px_20px_rgb(0,0,0,0.03)] p-5">
              <h3 className="font-black text-gray-900 text-[14px] mb-4 flex items-center gap-2"><Star size={15} className="text-amber-500 fill-current" /> İşveren Partnerler</h3>
              <div className="space-y-3">
                {[...new Map((activeJobs||[]).map(j=>[j.company,j])).values()].slice(0,4).map((job,i)=>(
                  <div key={i} className="flex items-center gap-3"><div className="w-9 h-9 rounded-xl bg-gray-50 border border-gray-100 overflow-hidden flex-shrink-0 flex items-center justify-center"><SafeAvatar src={job.logo} name={job.company || 'Firma'} size="sm" className="w-full h-full rounded-xl" /></div><div className="flex-1 min-w-0"><p className="text-[12px] font-bold text-gray-900 truncate">{job.company}</p><p className="text-[10px] text-gray-500">{(activeJobs||[]).filter(j=>j.company===job.company).length} açık pozisyon</p></div></div>
                ))}
              </div>
              <div className="mt-5 pt-4 border-t border-gray-50 text-[11px] text-gray-400 flex flex-wrap gap-x-2 gap-y-1">
                <button onClick={()=>setFooterModal('about')} className="hover:text-red-600 transition-colors">Hakkında</button> ·
                <button onClick={()=>setFooterModal('privacy')} className="hover:text-red-600 transition-colors">Gizlilik</button> ·
                <button onClick={()=>setFooterModal('help')} className="hover:text-red-600 transition-colors">Yardım</button>
                <p className="w-full mt-1.5 uppercase tracking-wider text-[9px] text-gray-500 font-bold">2026 ISTANBUL ESENYURT UNIVERSITESI KGM</p>
              </div>
            </div>
          </div>
        </div>
      </div>
      {selectedJob&&(
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <div role="button" tabIndex={0} onKeyDown={(e)=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();e.currentTarget.click();}}} className="absolute inset-0 bg-gray-900/60 backdrop-blur-sm" onClick={()=>setSelectedJob(null)}></div>
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto no-scrollbar relative z-10 flex flex-col animate-modal-enter">
            <div className={`h-1.5 bg-gradient-to-r ${theme.accentLine} rounded-t-2xl`}></div>
            <div className="p-7">
              <button onClick={()=>setSelectedJob(null)} className="ui-press absolute top-5 right-5 w-9 h-9 bg-gray-100 hover:bg-gray-200 rounded-full flex items-center justify-center text-gray-600 z-10 cursor-pointer"><X size={18}/></button>
              <div className="flex items-start gap-4 mb-6 pr-10">
                <div className="w-16 h-16 bg-gray-100 rounded-2xl flex items-center justify-center overflow-hidden flex-shrink-0 shadow-sm border border-gray-200">
                  <SafeAvatar src={selectedJob.logo} name={selectedJob.company || 'Firma'} size="lg" className="w-full h-full rounded-2xl" />
                </div>
                <div><h2 className="text-2xl font-black text-gray-900 leading-tight mb-1">{selectedJob.title}</h2><p className="text-[15px] font-bold text-[#990000]">{selectedJob.company}</p></div>
              </div>
              <div className="flex flex-wrap gap-2 mb-6">
                <span className="bg-red-50 text-red-700 px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5"><MapPin size={13}/> {selectedJob.location}</span>
                <span className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 ${typeColors[selectedJob.type]||'bg-gray-100 text-gray-700'}`}><Briefcase size={13}/> {selectedJob.type}</span>
                <span className="bg-amber-50 text-amber-700 px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5"><Calendar size={13}/> {selectedJob.deadline}</span>
                {((selectedJob.type || '').toUpperCase().includes('STAJ') || (selectedJob.title || '').toLocaleLowerCase('tr-TR').includes('staj') || selectedJob.isLaw3308Guaranteed) && (
                  <div className="w-full flex items-center gap-2 flex-wrap pt-1" data-testid="selected-job-3308-guarantee">
                    <span className="px-2.5 py-1 bg-blue-50 text-blue-900 border border-blue-200 rounded-lg text-xs font-black shadow-xs flex items-center gap-1">
                      ⚖️ 3308 Kanun Ücret Güvenceli
                    </span>
                    <span className="px-2.5 py-1 bg-emerald-50 text-emerald-900 border border-emerald-200 rounded-lg text-xs font-black shadow-xs flex items-center gap-1">
                      🏛️ Üniversite SGK Onaylı
                    </span>
                    <span className="px-2.5 py-1 bg-amber-50 text-amber-900 border border-amber-200 rounded-lg text-xs font-black shadow-xs flex items-center gap-1">
                      🍽️ Yol & Yemek Karşılanıyor
                    </span>
                  </div>
                )}
              </div>

              {/* İlan Yetkinlik & Profil Uyum Kartı */}
              <div className="mb-6">
                <JobMatchScoreCard studentProfile={currentUser} job={selectedJob} />
              </div>

              <div className="space-y-5">
                <div><h4 className="text-[13px] font-black text-gray-900 mb-2 uppercase tracking-wide">İş Tanımı</h4><p className="text-[14px] text-gray-600 leading-relaxed whitespace-pre-wrap">{selectedJob.description||'İş tanımı belirtilmemiş.'}</p></div>
                {selectedJob.requirements&&selectedJob.requirements.length>0&&(<div><h4 className="text-[13px] font-black text-gray-900 mb-3 uppercase tracking-wide">Aranan Nitelikler</h4><ul className="space-y-2">{selectedJob.requirements.map((req,i)=>(<li key={i} className="flex gap-2 items-start text-[13.5px] text-gray-700"><CheckCircle2 size={16} className="text-emerald-500 mt-0.5 flex-shrink-0"/><span>{req}</span></li>))}</ul></div>)}
              </div>
              <div className="mt-7 pt-5 border-t border-gray-100 flex gap-3">
                <button onClick={()=>setSelectedJob(null)} className="px-5 py-3 rounded-xl font-bold text-[14px] text-gray-600 hover:bg-gray-100 transition-all">Kapat</button>
                {(!isStaffOrAdmin && effectiveRole !== 'company') && (
                  <button onClick={() => { const target = selectedJob; setSelectedJob(null); openApplyModal(target); }} disabled={applications.some(a=>a.jobId===selectedJob.id&&(a.applicantId===branchTargetId||a.applicantId===currentUser?.id))} className={`flex-1 py-3 rounded-xl font-black text-[14px] shadow-lg transition-all flex items-center justify-center gap-2 cursor-pointer ${applications.some(a=>a.jobId===selectedJob.id&&(a.applicantId===branchTargetId||a.applicantId===currentUser?.id))?'bg-gray-200 text-gray-500 cursor-not-allowed shadow-none':theme.applyBtn}`}>
                    {applications.some(a=>a.jobId===selectedJob.id&&(a.applicantId===branchTargetId||a.applicantId===currentUser?.id))?<><CheckCircle2 size={16}/> Başvuruldu</>:'Hemen Başvur'}
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ─── KGM İŞ & STAJ BAŞVURU FORM MODALI (Z-[9999] OVERLAY) ─── */}
      {applyModalJob && (
        <div className="fixed inset-0 z-[9999] bg-slate-950/90 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl w-full max-w-xl shadow-2xl border border-slate-100 overflow-hidden flex flex-col max-h-[90vh] relative animate-modal-enter">
            
            {/* Modal Header */}
            <div className={`p-5 bg-gradient-to-r ${theme.accentLine} text-white flex items-center justify-between shrink-0`}>
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-white/15 text-white flex items-center justify-center font-black">
                  <Briefcase size={20} />
                </div>
                <div>
                  <h3 className="font-black text-sm text-white">İş & Staj Başvuru Formu</h3>
                  <p className="text-[11px] text-white/80 font-medium">KGM & Firma Denetimli Başvuru Paneli</p>
                </div>
              </div>

              <button 
                onClick={() => setApplyModalJob(null)}
                className="w-8 h-8 rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center text-white transition cursor-pointer"
              >
                ✕
              </button>
            </div>

            {/* Modal Form Body */}
            <form onSubmit={handleCompleteApplication} className="p-6 overflow-y-auto space-y-4 flex-1 text-slate-700 bg-white no-scrollbar">
              
              {/* Selected Job Banner */}
              <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-12 h-12 rounded-xl bg-white border border-slate-200 overflow-hidden flex items-center justify-center shrink-0">
                    <SafeAvatar src={applyModalJob.logo} name={applyModalJob.company || 'Firma'} size="md" className="w-full h-full rounded-xl" />
                  </div>
                  <div className="min-w-0">
                    <p className={`text-[10px] font-bold uppercase tracking-wider ${theme.matchText}`}>Başvurulan Pozisyon</p>
                    <h4 className="font-black text-slate-900 text-sm truncate">{applyModalJob.title}</h4>
                    <p className="text-[11px] text-slate-500 font-semibold truncate">{applyModalJob.company} • {applyModalJob.location}</p>
                  </div>
                </div>
                <div className="flex flex-col items-end gap-1 shrink-0">
                  <span className={`text-[10px] font-black px-2.5 py-1 rounded-full uppercase tracking-wider ${typeColors[applyModalJob.type] || 'bg-slate-900 text-white'}`}>
                    {applyModalJob.type || 'İlan'}
                  </span>
                  {((applyModalJob.type || '').toUpperCase().includes('STAJ') || (applyModalJob.title || '').toLocaleLowerCase('tr-TR').includes('staj') || applyModalJob.isLaw3308Guaranteed) && (
                    <span className="bg-blue-100 text-blue-900 text-[9px] font-black px-2 py-0.5 rounded-md border border-blue-200">
                      ⚖️ 3308 Güvenceli
                    </span>
                  )}
                </div>
              </div>

              {/* Student Identity Overview */}
              <div className="p-3.5 bg-slate-50 border border-slate-200/80 rounded-2xl space-y-2">
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Başvuran Bilgileri</p>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div>
                    <span className="text-slate-500 font-medium">Ad Soyad:</span>
                    <p className="font-bold text-slate-900">{branchName}</p>
                  </div>
                  <div>
                    <span className="text-slate-500 font-medium">Bölüm:</span>
                    <p className="font-bold text-slate-900">{branchDept}</p>
                  </div>
                </div>
              </div>

              {/* Contact details */}
              <div>
                <label className="block text-xs font-black text-slate-800 mb-1">Başvuru e-postası *</label>
                <input
                  type="email"
                  required
                  value={appForm.email}
                  onChange={e => setAppForm({ ...appForm, email: e.target.value })}
                  placeholder="ad.soyad@ornek.com"
                  className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-800 focus:outline-none focus:border-purple-600"
                />
              </div>
              <div>
                <label className="block text-xs font-black text-slate-800 mb-1">İletişim Telefon Numarası *</label>
                <input 
                  type="text" 
                  required
                  value={appForm.phone}
                  onChange={e => setAppForm({ ...appForm, phone: e.target.value })}
                  placeholder="05xx xxx xx xx"
                  className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-800 focus:outline-none focus:border-purple-600"
                />
              </div>

              {/* CV selection */}
              <div>
                <label className="block text-xs font-black text-slate-800 mb-1">İşverenle paylaşılacak kariyer bilgisi *</label>
                <select 
                  value={appForm.cvType}
                  onChange={e => setAppForm({ ...appForm, cvType: e.target.value })}
                  className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-800 focus:outline-none focus:border-purple-600"
                >
                  <option value="profile">Kariyer profilimin özeti</option>
                  {effectiveCurrentUser?.cvUrl && <option value="uploaded_cv">Profilime yüklediğim CV dosyası</option>}
                </select>
                <p className="mt-1 text-[11px] text-slate-500">
                  {appForm.cvType === 'uploaded_cv'
                    ? effectiveCurrentUser?.cvFileName || 'Yüklediğiniz CV dosyası başvurunuza eklenir.'
                    : 'Eğitim, yetkinlik ve deneyim alanlarınız başvuru kaydına eklenir.'}
                </p>
              </div>

              {/* Field 3: Cover Letter */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-xs font-black text-slate-800">Ön Yazı / Firmaya Mesajınız *</label>
                  <button
                    type="button"
                    onClick={() => {
                      const dept = effectiveCurrentUser?.department || 'İstanbul Esenyurt Üniversitesi';
                      const draft = `Sayın ${applyModalJob?.company || 'İnsan Kaynakları'} Yetkilisi,\n\nİstanbul Esenyurt Üniversitesi ${dept} bünyesinde edindiğim akademik ve uygulamalı yetkinliklerle "${applyModalJob?.title || 'ilgili'}" pozisyonunuzda katkı sağlamak istiyorum. Özgeçmişimi değerlendirmenize sunar, görüşme fırsatı için teşekkür ederim.\n\nSaygılarımla,\n${effectiveCurrentUser?.name || ''}`;
                      setAppForm(prev => ({ ...prev, coverLetter: draft }));
                      window.toast?.success?.('Hazır ön yazı taslağı forma eklendi.');
                    }}
                    className="text-[11px] font-black text-[#990000] hover:text-red-900 flex items-center gap-1.5 bg-red-50 hover:bg-red-100 px-2.5 py-1 rounded-lg transition border border-red-200 cursor-pointer shadow-xs"
                    title="Hazır kurumsal ön yazı taslağı ekle"
                  >
                    <FileText size={13} className="text-[#990000]" /> Hazır Taslak Ekle
                  </button>
                </div>
                <textarea 
                  rows={4}
                  required
                  value={appForm.coverLetter}
                  onChange={e => setAppForm({ ...appForm, coverLetter: e.target.value })}
                  placeholder="Bu pozisyon ile neden ilgileniyorsunuz? Firmaya ve KGM'ye iletmek istediğiniz detayları belirtiniz..."
                  className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-800 placeholder-slate-400 focus:outline-none focus:border-purple-600"
                ></textarea>
              </div>

              <div className="flex items-start gap-3 p-3 bg-slate-50 border border-slate-200 rounded-xl text-[11px] text-slate-700">
                <input
                  id="application-data-consent"
                  type="checkbox"
                  required
                  checked={appForm.kvkkConsentAccepted}
                  onChange={e => setAppForm({ ...appForm, kvkkConsentAccepted: e.target.checked })}
                  className="mt-0.5 h-4 w-4 shrink-0 accent-[#990000]"
                />
                <div>
                  <label htmlFor="application-data-consent" className="cursor-pointer">Başvurumun değerlendirilmesi için bu formdaki iletişim bilgilerimin ve seçtiğim kariyer özeti/CV dosyasının ilan sahibi firma ile paylaşılmasını kabul ediyorum.</label>
                  <button type="button" onClick={() => setFooterModal('privacy')} className="ml-1 font-bold text-[#990000] underline">Gizlilik ve KVKK bilgisi</button>
                </div>
              </div>

              {/* Save destination */}
              <div className="p-3 bg-amber-50 border border-amber-200/70 rounded-xl flex items-start gap-2 text-[11px] text-amber-900 font-medium">
                <CheckCircle2 size={16} className="text-amber-700 shrink-0 mt-0.5" />
                <span>Başvuru kaydı KGM yönetim ekranına ve <b>{applyModalJob.company}</b> başvuru havuzuna gönderilir.</span>
              </div>

              {/* Submit Action */}
              <div className="pt-2">
                <button 
                  type="submit"
                  className={`w-full py-3.5 rounded-xl text-xs font-black uppercase tracking-wider transition shadow-lg cursor-pointer ${theme.applyBtn}`}
                >
                  Başvuruyu Tamamla & İlet
                </button>
              </div>

            </form>

          </div>
        </div>
      )}

      {/* STUDENT DOCUMENT SUBMIT MODAL */}
      <StudentDocumentSubmitModal
        isOpen={showDocSubmitModal}
        onClose={() => setShowDocSubmitModal(false)}
        currentUser={currentUser}
      />

      {footerModal&&<FooterModals activeModal={footerModal} onClose={()=>setFooterModal(null)}/>}

      {/* FLOATING BOTTOM DOCK - HER KOVANA ÖZGÜ BAĞLAMSAL DOCK (Misafire sahte mezun dock'u gösterilmez) */}
      {effectiveRole === 'admin' ? (
        <AdminOmniDock 
          currentUser={effectiveCurrentUser} 
          setView={setView} 
          activeTab="jobs" 
          theme="amber" 
          homeView="admin" 
        />
      ) : effectiveRole === 'staff' ? (
        <AdminOmniDock 
          currentUser={effectiveCurrentUser} 
          setView={setView} 
          activeTab="jobs" 
          theme="indigo" 
          homeView="staff" 
        />
      ) : effectiveRole !== 'guest' ? (
        <SubPanelFloatingDock 
          currentUser={effectiveCurrentUser} 
          setView={setView} 
          activeTab="jobs" 
          userRole={effectiveRole} 
        />
      ) : null}

      {(effectiveRole === 'student' || effectiveRole === 'alumni') && (
        <div className="fixed bottom-36 right-4 z-[70]">
          <button
            type="button"
            data-testid="jobs-cvbuilder-link"
            onClick={() => setView?.('cvbuilder')}
            className={`text-xs font-black hover:underline px-3 py-2 rounded-xl border bg-white shadow-md cursor-pointer ${
              effectiveRole === 'alumni' ? 'text-emerald-700 border-emerald-200' : 'text-[#990000] border-red-100'
            }`}
          >
            CV Oluşturucu
          </button>
        </div>
      )}

    </div>
  );
}
