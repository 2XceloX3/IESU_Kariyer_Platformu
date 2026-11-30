import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import {
  FileText, Plus, Trash2, Download, Printer, User, Briefcase,
  GraduationCap, Award, Mail, Phone, MapPin, ChevronLeft,
  ShieldCheck, Dna, Sparkles, Building2, ArrowRight,
  Link2, Globe, Eye, Edit3
} from 'lucide-react';
import useAppStore from '../store/useAppStore';
import TopProfileMenu from './TopProfileMenu';
import Logo from './Logo';
import SubPanelFloatingDock from './SubPanelFloatingDock';
import StaffBottomDock from './StaffBottomDock';
import SafeAvatar from './shared/SafeAvatar';
import { toast } from './shared/Toast';
import { exportPDF } from '../lib/pdfExporter';
import EuroPassExportModal from './global/EuroPassExportModal';
import { resolveStaffPermissions } from '../utils/staffAuth';

const ROLE_CV_CONFIGS = {
  student: {
    key: 'student',
    logoColor: 'red',
    pageTitle: 'Öğrenci Özgeçmiş & Staj CV Stüdyosu',
    pageSubtitle: 'İESÜ Öğrenci Portalı • Staj & ATS Uyumlu Özgeçmiş',
    defaultTemplate: 'modern',
    accentText: 'text-[#990000] dark:text-rose-400',
    accentBg: 'bg-[#990000] hover:bg-red-800',
    accentSoft: 'bg-red-50 dark:bg-rose-950/50 text-[#990000] dark:text-rose-300 border-red-200 dark:border-rose-800/60',
    tabLabels: {
      personal: 'Kişisel',
      summary: 'Kariyer Özeti',
      experience: 'Staj & Deneyim',
      education: 'Eğitim & GANO',
      skills: 'Yetkinlikler',
      languages: 'Diller',
      certificates: 'Sertifika & KGB'
    },
    sectionTitles: {
      summary: 'Kariyer Hedefi & Özet',
      experience: 'Staj & Proje Deneyimleri',
      education: 'Akademik Eğitim & GANO',
      skills: 'Teknik & Mesleki Yetkinlikler',
      languages: 'Yabancı Diller',
      certificates: 'Sertifikalar & KGB Belgeleri'
    },
    placeholders: {
      title: 'Örn: Bilgisayar Mühendisliği 3. Sınıf Öğrencisi | Yazılım Stajyeri Adayı',
      summary: 'Bölümünüzü, staj/kariyer hedefinizi, katıldığınız projeleri ve güçlü yönlerinizi 2-3 cümlede özetleyin...',
      expRole: 'Pozisyon (Örn: Zorunlu Stajyer, Proje Asistanı)',
      expCompany: 'Kurum / İşletme / Laboratuvar',
      expDate: 'Tarih (Örn: Temmuz 2026 - Eylül 2026)',
      expDesc: 'Staj veya proje kapsamında üstlendiğiniz görevler ve teknik çıktılar...',
      eduDegree: 'Fakülte - Bölüm (Örn: Mühendislik Fak. - Bilgisayar Müh.)',
      eduDesc: 'Bitirme projesi, ders projeleri veya akademik başarılar...',
      extraLinkLabel: 'GitHub / Portfolyo Web Sitesi',
      extraLinkPlaceholder: 'github.com/kullaniciadi veya dijital portfolyo adresi'
    },
    expTypes: ['Zorunlu Staj', 'Ulusal Staj Programı (USP)', 'Gönüllü Staj', 'Yarı Zamanlı (Part-Time)', 'Proje / Topluluk Görevi'],
    defaultExpType: 'Zorunlu Staj',
    suggestedSkills: ['MS Office & Excel', 'Takım Çalışması', 'Analitik Düşünme', 'Proje Yönetimi', 'Sunum Teknikleri', 'SQL', 'Python', 'React', 'AutoCAD'],
    showEuroPass: true,
    footerSeal: 'Öğrenci Staj & ATS Uyumlu CV Formatı'
  },
  alumni: {
    key: 'alumni',
    logoColor: 'emerald',
    pageTitle: 'Mezun Profesyonel Özgeçmiş (CV) Stüdyosu',
    pageSubtitle: 'İESÜ Mezunlar Portalı • Kurumsal Kariyer Özgeçmişi',
    defaultTemplate: 'executive',
    accentText: 'text-emerald-700 dark:text-emerald-400',
    accentBg: 'bg-emerald-700 hover:bg-emerald-800',
    accentSoft: 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800/60',
    tabLabels: {
      personal: 'Kişisel',
      summary: 'Kariyer Özeti',
      experience: 'İş Deneyimi',
      education: 'Mezuniyet & Eğitim',
      skills: 'Uzmanlıklar',
      languages: 'Diller',
      certificates: 'Sertifika & Lisans'
    },
    sectionTitles: {
      summary: 'Profesyonel Yönetici / Kariyer Özeti',
      experience: 'Profesyonel İş Deneyimi',
      education: 'Mezuniyet & Akademik Eğitim',
      skills: 'Uzmanlık & Liderlik Yetkinlikleri',
      languages: 'Yabancı Diller',
      certificates: 'Sertifikalar & Mesleki Lisanslar'
    },
    placeholders: {
      title: 'Örn: Kıdemli Ürün Yöneticisi | İESÜ Endüstri Mühendisliği Mezunu',
      summary: 'Sektör deneyiminizi, yönettiğiniz projeleri, ölçülebilir iş sonuçlarınızı ve uzmanlık alanınızı özetleyin...',
      expRole: 'Unvan / Pozisyon (Örn: Kıdemli Yazılım Mühendisi, Ekip Lideri)',
      expCompany: 'Şirket / Kurum Adı',
      expDate: 'Tarih (Örn: Mart 2023 - Devam Ediyor)',
      expDesc: 'Sorumlu olduğunuz süreçler, ekip yönetimi ve elde edilen ölçülebilir kazanımlar...',
      eduDegree: 'Lisans / Yüksek Lisans Programı',
      eduDesc: 'Tez konusu, onur derecesi veya mezuniyet projesi...',
      extraLinkLabel: 'Portfolyo / Kurumsal Web / GitHub',
      extraLinkPlaceholder: 'kişisel web siteniz veya proje portfolyo adresiniz'
    },
    expTypes: ['Tam Zamanlı', 'Yönetici / Liderlik', 'Danışmanlık / Freelance', 'Proje Bazlı', 'Staj'],
    defaultExpType: 'Tam Zamanlı',
    suggestedSkills: ['Stratejik Planlama', 'Ekip Yönetimi', 'KPI & Performans Analizi', 'Bütçe Yönetimi', 'Agile & Scrum', 'CRM / ERP', 'Müzakere', 'Paydaş Yönetimi'],
    showEuroPass: true,
    footerSeal: 'İESÜ Mezunlar Portalı • Kurumsal ATS Özgeçmiş'
  },
  academic: {
    key: 'academic',
    logoColor: 'purple',
    pageTitle: 'Akademik Özgeçmiş (YÖKSİS / CV) Stüdyosu',
    pageSubtitle: 'İESÜ Akademik Portal • Yayın, Ders & Ar-Ge Özgeçmişi',
    defaultTemplate: 'ats',
    accentText: 'text-[#4C1D95] dark:text-purple-400',
    accentBg: 'bg-[#4C1D95] hover:bg-purple-900',
    accentSoft: 'bg-purple-50 dark:bg-purple-950/50 text-[#4C1D95] dark:text-purple-300 border-purple-200 dark:border-purple-800/60',
    tabLabels: {
      personal: 'Akademik Kimlik',
      summary: 'Araştırma Özeti',
      experience: 'Akademik Görevler',
      education: 'Eğitim & Tezler',
      skills: 'Araştırma Alanları',
      languages: 'Yabancı Diller',
      certificates: 'Yayın & Projeler'
    },
    sectionTitles: {
      summary: 'Akademik Profil & Araştırma Odağı',
      experience: 'Akademik & İdari Görevler',
      education: 'Akademik Dereceler & Tezler',
      skills: 'Araştırma Alanları & Metodoloji',
      languages: 'Yabancı Dil Yeterlilikleri (YDS/YÖKDİL)',
      certificates: 'Seçilmiş Yayınlar, TÜBİTAK & Ar-Ge Projeleri'
    },
    placeholders: {
      title: 'Örn: Dr. Öğr. Üyesi | Bilgisayar Mühendisliği Anabilim Dalı',
      summary: 'Akademik uzmanlık alanlarınızı, yürüttüğünüz dersleri ve araştırma odak noktalarınızı özetleyin...',
      expRole: 'Akademik / İdari Görev (Örn: Dr. Öğr. Üyesi, Bölüm Başkan Yrd.)',
      expCompany: 'Üniversite / Fakülte / Enstitü',
      expDate: 'Tarih (Örn: 2021 - Devam Ediyor)',
      expDesc: 'Verilen dersler, tez danışmanlıkları ve yürütülen komisyon görevleri...',
      eduDegree: 'Doktora / Yüksek Lisans / Lisans Programı',
      eduDesc: 'Tez başlığı ve tez danışmanı bilgisi...',
      extraLinkLabel: 'ORCID / Google Scholar / YÖKSİS',
      extraLinkPlaceholder: 'orcid.org/0000-0000-0000-0000 veya scholar.google.com/...'
    },
    expTypes: ['Öğretim Üyesi', 'Araştırma Görevlisi', 'İdari / Bölüm Görevi', 'TÜBİTAK / BAP Projesi', 'Komisyon Üyeliği'],
    defaultExpType: 'Öğretim Üyesi',
    suggestedSkills: ['Akademik Yayın & Hakemlik', 'TÜBİTAK Proje Yürütücülüğü', 'YÖKAK Kalite Süreçleri', 'Tez Danışmanlığı', 'İstatistiksel Analiz', 'Müfredat Geliştirme'],
    showEuroPass: true,
    footerSeal: 'Akademik Özgeçmiş • YÖKSİS Standart Formatı'
  },
  staff: {
    key: 'staff',
    logoColor: 'staff',
    pageTitle: 'Kurumsal Personel Hizmet & Görev Özgeçmişi',
    pageSubtitle: 'İESÜ Kariyer Geliştirme Merkezi • Kurumsal Personel Belgesi',
    defaultTemplate: 'staff_official',
    accentText: 'text-indigo-700 dark:text-indigo-400',
    accentBg: 'bg-indigo-700 hover:bg-indigo-800',
    accentSoft: 'bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 border-indigo-200 dark:border-indigo-800/60',
    tabLabels: {
      personal: 'Personel Kimliği',
      summary: 'Görev Özeti',
      experience: 'İdari Görevler',
      education: 'Eğitim Durumu',
      skills: 'İdari Yetkinlikler',
      languages: 'Diller',
      certificates: 'Hizmet İçi Belgeler'
    },
    sectionTitles: {
      summary: 'Kurumsal Görev & Hizmet Özeti',
      experience: 'Kurumsal & İdari Görev Geçmişi',
      education: 'Öğrenim & Mezuniyet Bilgileri',
      skills: 'İdari, Mevzuat & Sistem Yetkinlikleri',
      languages: 'Yabancı Diller',
      certificates: 'Hizmet İçi Eğitimler & Kurumsal Belgeler'
    },
    placeholders: {
      title: 'Örn: Kariyer Geliştirme Uzmanı | Staj ve Kurumsal İş Birliği Birimi',
      summary: 'Üniversite bünyesinde yürüttüğünüz idari sorumlulukları, birim operasyonlarını ve uzmanlık alanlarınızı özetleyin...',
      expRole: 'Görev Unvanı (Örn: Kariyer Merkezi Uzmanı, Protokol Sorumlusu)',
      expCompany: 'Birim / Kurum (Örn: İESÜ Kariyer Geliştirme Koordinatörlüğü)',
      expDate: 'Tarih (Örn: 2023 - Devam Ediyor)',
      expDesc: 'Yürütülen operasyonlar, staj/SGK süreçleri, protokol takibi ve kurumsal koordinasyon görevleri...',
      eduDegree: 'Üniversite - Bölüm / Program',
      eduDesc: 'Lisansüstü uzmanlık veya kurumsal alan çalışması...',
      extraLinkLabel: 'Kurumsal Profil / Dahili Bilgi',
      extraLinkPlaceholder: 'Örn: Dahili 1040 • Rektörlük Binası KGM Ofisi'
    },
    expTypes: ['İdari Görev', 'Koordinatörlük Uzmanı', 'Komisyon / Kurul Üyeliği', 'Proje Koordinasyonu', 'Önceki Kurum Deneyimi'],
    defaultExpType: 'İdari Görev',
    suggestedSkills: ['3308 Staj & SGK Mevzuatı', 'YÖKAK / Kalite Süreçleri', 'Kurumsal Protokol Yönetimi', 'EBYS & Resmî Yazışma', 'Excel & Veri Raporlama', 'KVKK Veri Güvenliği', 'Etkinlik & Fuar Organizasyonu', 'Mezun İlişkileri (MBS)'],
    showEuroPass: false,
    footerSeal: 'İESÜ Kurumsal Personel Hizmet & Görev Özgeçmişi'
  },
  admin: {
    key: 'admin',
    logoColor: 'amber',
    pageTitle: 'Koordinatörlük Kurumsal Özgeçmiş & Hizmet Belgesi',
    pageSubtitle: 'İESÜ Kariyer Geliştirme Koordinatörlüğü • Resmî Hizmet Belgesi',
    defaultTemplate: 'staff_official',
    accentText: 'text-amber-700 dark:text-amber-400',
    accentBg: 'bg-amber-700 hover:bg-amber-800',
    accentSoft: 'bg-amber-50 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300 border-amber-200 dark:border-amber-800/60',
    tabLabels: {
      personal: 'Yönetici Kimliği',
      summary: 'Görev Özeti',
      experience: 'Yönetim Görevleri',
      education: 'Eğitim Durumu',
      skills: 'Yönetim Yetkinlikleri',
      languages: 'Diller',
      certificates: 'Yetki & Belgeler'
    },
    sectionTitles: {
      summary: 'Koordinatörlük & Yönetim Özeti',
      experience: 'İdari & Koordinatörlük Görevleri',
      education: 'Akademik & Mesleki Eğitim',
      skills: 'Kurumsal Yönetim & Akreditasyon Yetkinlikleri',
      languages: 'Yabancı Diller',
      certificates: 'Kurumsal Belgeler & Akreditasyon Eğitimleri'
    },
    placeholders: {
      title: 'Örn: Kariyer Geliştirme Koordinatörlüğü',
      summary: 'Koordinatörlük vizyonu, üniversite-sanayi iş birliği çalışmaları ve kalite yönetimi sorumluluklarınızı özetleyin...',
      expRole: 'Yönetici / Koordinatör Görevi',
      expCompany: 'İstanbul Esenyurt Üniversitesi',
      expDate: 'Tarih (Örn: 2022 - Devam Ediyor)',
      expDesc: 'Yönetilen stratejik süreçler, sanayi protokolleri ve akreditasyon çıktıları...',
      eduDegree: 'Üniversite - Bölüm / Program',
      eduDesc: 'Uzmanlık alanı veya akademik çalışma...',
      extraLinkLabel: 'Kurumsal Ofis / Dahili',
      extraLinkPlaceholder: 'Örn: Rektörlük Binası • Dahili 1040'
    },
    expTypes: ['Koordinatörlük Görevi', 'Üst Yönetim / Kurul', 'Proje Koordinasyonu', 'İdari Görev', 'Önceki Kurum Deneyimi'],
    defaultExpType: 'Koordinatörlük Görevi',
    suggestedSkills: ['Stratejik Yönetim', 'YÖKAK Akreditasyon', 'Üniversite-Sanayi İş Birliği', '3308 Staj Mevzuatı', 'Kurumsal Protokol Yönetimi', 'Bütçe & KPI Raporlama'],
    showEuroPass: false,
    footerSeal: 'İESÜ Kariyer Geliştirme Koordinatörlüğü • Resmî Hizmet Belgesi'
  }
};

export default function AICVBuilder({
  currentUser,
  userRole,
  setView,
  setSelectedUserId,
  onUpdateProfile,
  previousView,
  embedded = false
}) {
  const activePortalBranch = useAppStore(state => state.activePortalBranch);
  const storeCurrentUser = useAppStore(state => state.currentUser);
  const effectiveUser = currentUser || storeCurrentUser;

  // Rol önceliği: açıkça gelen userRole -> activePortalBranch -> effectiveUser.role -> student
  const effectiveRole = useMemo(() => {
    const normalize = (r) => {
      if (r === 'employer' || r === 'company') return 'company';
      if (['student', 'alumni', 'academic', 'staff', 'admin'].includes(r)) return r;
      return null;
    };
    return (
      normalize(userRole) ||
      normalize(activePortalBranch) ||
      normalize(effectiveUser?.role) ||
      'student'
    );
  }, [userRole, activePortalBranch, effectiveUser?.role]);

  const roleCfg = ROLE_CV_CONFIGS[effectiveRole] || ROLE_CV_CONFIGS.student;

  const backTarget = previousView || (
    activePortalBranch && ['student', 'alumni', 'academic', 'company', 'staff', 'admin'].includes(activePortalBranch)
      ? activePortalBranch
      : effectiveRole
  );

  // Firma kullanıcıları kendi adına bireysel CV doldurmaz -> Aday CV Havuzuna yönlendirme kartı
  if (effectiveRole === 'company') {
    return (
      <div className="w-full bg-slate-50 dark:bg-[#0b1120] min-h-screen flex flex-col font-sans pb-24">
        {!embedded && (
          <header className="h-16 bg-white/95 dark:bg-[#0f172a]/95 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 sticky top-0 z-40 px-4 sm:px-8 flex items-center justify-between shadow-xs">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setView && setView('company')}
                className="w-9 h-9 rounded-xl bg-slate-50 dark:bg-slate-800 hover:bg-blue-50 border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-700 dark:text-slate-200 transition cursor-pointer"
                title="Firma Paneline Dön"
              >
                <ChevronLeft size={18} />
              </button>
              <Logo color="blue" className="h-8 w-auto" />
              <div className="hidden sm:block text-left">
                <h1 className="font-black text-slate-900 dark:text-white text-sm leading-tight">Kurumsal Aday Özgeçmiş Erişimi</h1>
                <p className="text-[10px] font-bold text-[#0A2342] dark:text-blue-400 uppercase tracking-wider">İESÜ İşveren Portalı</p>
              </div>
            </div>
            <TopProfileMenu currentUser={effectiveUser} userRole="company" setView={setView} setSelectedUserId={setSelectedUserId} />
          </header>
        )}
        <main className="flex-1 max-w-2xl mx-auto px-4 py-16 flex items-center justify-center">
          <div className="bg-white dark:bg-[#131c31] rounded-3xl border border-slate-200 dark:border-slate-800 p-8 shadow-lg text-center space-y-5">
            <div className="w-16 h-16 rounded-2xl bg-blue-50 dark:bg-blue-950/60 text-[#0A2342] dark:text-blue-300 border border-blue-200 dark:border-blue-800/50 flex items-center justify-center mx-auto">
              <Building2 size={30} />
            </div>
            <div>
              <span className="inline-block px-3 py-1 rounded-full bg-blue-50 dark:bg-blue-950/60 text-[#0A2342] dark:text-blue-300 text-[11px] font-black uppercase tracking-wider mb-2">
                Kurumsal İşveren Hesabı
              </span>
              <h2 className="text-xl font-black text-slate-900 dark:text-white">
                Bireysel Özgeçmiş Oluşturucu Öğrenci, Mezun ve Personel İçindir
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-400 mt-2 leading-relaxed">
                Kurumsal firma hesabınızla kendi özgeçmişinizi oluşturmak yerine, ilanlarınıza başvuran İESÜ öğrencileri ve mezunlarının ATS uyumlu özgeçmişlerini doğrudan <strong>ATS Aday Takip Panosu</strong> üzerinden inceleyebilir ve PDF olarak indirebilirsiniz.
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => {
                  useAppStore.getState().setActivePortalBranch?.('company');
                  setView && setView('company_ats');
                }}
                className="px-5 py-2.5 rounded-xl bg-[#0A2342] hover:bg-blue-950 text-white text-xs font-black transition shadow-md flex items-center gap-2 cursor-pointer"
              >
                <FileText size={15} /> ATS Aday Özgeçmiş Havuzunu Aç <ArrowRight size={14} />
              </button>
              <button
                type="button"
                onClick={() => {
                  useAppStore.getState().setActivePortalBranch?.('company');
                  setView && setView('company');
                }}
                className="px-5 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold transition cursor-pointer"
              >
                Firma Paneline Dön
              </button>
            </div>
          </div>
        </main>
        {!embedded && setView && (
          <SubPanelFloatingDock currentUser={effectiveUser} setView={setView} setSelectedUserId={setSelectedUserId} userRole="company" />
        )}
      </div>
    );
  }

  const draftStorageKey = `iesu_cv_draft_${effectiveRole}_${effectiveUser?.id || 'guest'}`;

  const [showEuroPassModal, setShowEuroPassModal] = useState(false);
  const [activeTab, setActiveTab] = useState('personal');
  const [mobileViewMode, setMobileViewMode] = useState('editor');
  const [selectedTemplate, setSelectedTemplate] = useState(() => roleCfg.defaultTemplate);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isEvolving, setIsEvolving] = useState(false);

  const [newSkill, setNewSkill] = useState('');
  const [newLang, setNewLang] = useState('');
  const [newLangLevel, setNewLangLevel] = useState('B2 (Orta - İleri)');

  const buildInitialCvData = useCallback((roleKey, userObj) => {
    try {
      const saved = localStorage.getItem(`iesu_cv_draft_${roleKey}_${userObj?.id || 'guest'}`);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && typeof parsed === 'object') return parsed;
      }
      // Eski tek anahtardan yalnızca öğrenci/mezun taslağını taşı
      if (roleKey === 'student' || roleKey === 'alumni') {
        const legacy = localStorage.getItem(`iesu_cv_draft_${userObj?.id || 'guest'}`);
        if (legacy) {
          const parsedLegacy = JSON.parse(legacy);
          if (parsedLegacy && typeof parsedLegacy === 'object') return parsedLegacy;
        }
      }
    } catch (e) {
      console.warn('Failed to load CV draft', e);
    }

    const isStaffOrAdmin = roleKey === 'staff' || roleKey === 'admin';
    const defaultTitle = isStaffOrAdmin
      ? (userObj?.staffTitle || (roleKey === 'staff' ? 'Kariyer Geliştirme Merkezi Uzmanı' : 'Kariyer Geliştirme Koordinatörlüğü'))
      : roleKey === 'academic'
        ? (userObj?.academicTitle || (userObj?.department ? `Öğretim Üyesi • ${userObj.department}` : 'İESÜ Akademisyeni'))
        : roleKey === 'student'
          ? (userObj?.department ? `${userObj.department} Öğrencisi` : 'İESÜ Öğrencisi')
          : (userObj?.position || userObj?.title || (userObj?.department ? `${userObj.department} Mezunu` : 'İESÜ Mezunu'));

    const userExperiences = Array.isArray(userObj?.experiences) && userObj.experiences.length > 0
      ? userObj.experiences.map((exp, i) => ({
          id: exp.id || i + 1,
          company: exp.company || '',
          role: exp.role || exp.title || '',
          type: exp.type || (ROLE_CV_CONFIGS[roleKey]?.defaultExpType || 'Tam Zamanlı'),
          date: exp.date || exp.period || '',
          desc: exp.desc || exp.description || ''
        }))
      : (roleKey === 'staff' || roleKey === 'admin')
        ? [{
            id: 1,
            company: 'İstanbul Esenyurt Üniversitesi — Kariyer Geliştirme Koordinatörlüğü',
            role: userObj?.staffTitle || (roleKey === 'staff' ? 'Kurumsal Personel / Uzman' : 'Koordinatör'),
            type: roleKey === 'staff' ? 'İdari Görev' : 'Koordinatörlük Görevi',
            date: 'Aktif Görev',
            desc: 'Öğrenci staj ve SGK süreçleri, mezun bilgi sistemi (MBS), kurumsal iş birliği protokolleri ve kariyer etkinliklerinin yürütülmesi.'
          }]
        : [];

    const defaultEduDate = roleKey === 'alumni'
      ? (userObj?.graduationYear || userObj?.gradYear ? `${Number(userObj.graduationYear || userObj.gradYear) - 4} - ${userObj.graduationYear || userObj.gradYear}` : 'Mezun')
      : roleKey === 'student'
        ? (userObj?.graduationExpectedYear ? `Devam Ediyor (Tahmini ${userObj.graduationExpectedYear})` : 'Devam Ediyor')
        : (userObj?.graduationYear ? String(userObj.graduationYear) : '');

    return {
      name: userObj?.name || '',
      photo: userObj?.avatar || '',
      title: userObj?.title || defaultTitle,
      email: userObj?.email || '',
      phone: userObj?.phone || '',
      location: userObj?.location || userObj?.city || 'İstanbul, Türkiye',
      linkedin: userObj?.linkedin || '',
      github: userObj?.github || userObj?.orcid || '',
      website: userObj?.website || '',
      summary: userObj?.bio || userObj?.summary || '',
      gpa: userObj?.gpa ?? userObj?.agno ?? '',
      thesis: userObj?.thesis || '',
      experience: userExperiences,
      education: [
        {
          id: 1,
          institution: 'İstanbul Esenyurt Üniversitesi',
          degree: isStaffOrAdmin
            ? (userObj?.department || 'Lisans / Lisansüstü Öğrenim Bilginizi Girin')
            : (userObj?.department
                ? `${userObj?.faculty ? `${userObj.faculty} - ` : ''}${userObj.department}`
                : (userObj?.faculty || 'Bölüm / Program Bilginizi Girin')),
          date: defaultEduDate,
          gpa: (roleKey === 'student' || roleKey === 'alumni') && userObj?.gpa ? `${userObj.gpa} / 4.00` : '',
          desc: userObj?.thesis || ''
        }
      ],
      skills: Array.isArray(userObj?.skills) && userObj.skills.length > 0 ? userObj.skills : [],
      languages: Array.isArray(userObj?.languages) && userObj.languages.length > 0
        ? userObj.languages.map((l, i) => typeof l === 'string' ? { id: i + 1, lang: l, level: 'B2' } : { id: l.id || i + 1, lang: l.lang || l.name || 'Dil', level: l.level || 'B2' })
        : [
            { id: 1, lang: 'Türkçe', level: 'Ana Dil' },
            { id: 2, lang: 'İngilizce', level: 'B1 / B2' }
          ],
      certificates: (userObj?.certificates || []).map((c, i) => ({
        id: c.id || i + 1,
        name: c.name || c.title || 'Sertifika',
        issuer: c.issuer || 'İESÜ Kariyer Geliştirme Merkezi',
        date: c.date || new Date().getFullYear().toString(),
        desc: ''
      }))
    };
  }, []);

  const [cvData, setCvData] = useState(() => buildInitialCvData(effectiveRole, effectiveUser));

  // Portal/Rol değiştiğinde ilgili rolün taslağını ve şablonunu yükle
  useEffect(() => {
    setSelectedTemplate(roleCfg.defaultTemplate);
    setCvData(buildInitialCvData(effectiveRole, effectiveUser));
  }, [effectiveRole, effectiveUser?.id, roleCfg.defaultTemplate, buildInitialCvData]);

  // Role-isolated localStorage sync
  useEffect(() => {
    try {
      localStorage.setItem(draftStorageKey, JSON.stringify(cvData));
    } catch (_) {}
  }, [cvData, draftStorageKey]);

  const isMounted = useRef(true);
  useEffect(() => () => { isMounted.current = false; }, []);

  const cvScore = useMemo(() => {
    let score = 20;
    if (cvData.name && cvData.name.trim().length > 3) score += 10;
    if (cvData.email && cvData.email.includes('@')) score += 10;
    if (cvData.phone && cvData.phone.length > 7) score += 10;
    if (cvData.summary && cvData.summary.trim().length > 40) score += 15;
    if (cvData.education && cvData.education.length > 0) score += 15;
    if (cvData.experience && cvData.experience.length > 0) score += 10;
    if (cvData.skills && cvData.skills.length >= 3) score += 10;
    return Math.min(100, score);
  }, [cvData]);

  // ─── ROLE GÖRE HAZIR ÖZET ŞABLONLARI (SIFIR YAPAY ZEKÂ) ───
  const handleApplySummaryTemplate = useCallback((tone = 'professional') => {
    setIsGenerating(true);
    const titleLabel = cvData.title || effectiveUser?.department || 'İstanbul Esenyurt Üniversitesi';
    const topSkills = (cvData.skills || []).slice(0, 4).join(', ');
    const skillClause = topSkills ? `${topSkills} alanlarındaki yetkinliklerimi ` : 'alan bilgimi ve uygulamalı yetkinliklerimi ';
    const firstExp = cvData.experience?.[0];

    let summaryText = '';
    if (effectiveRole === 'staff' || effectiveRole === 'admin') {
      summaryText = tone === 'impact'
        ? `İstanbul Esenyurt Üniversitesi Kariyer Geliştirme Koordinatörlüğü bünyesinde ${titleLabel} olarak görev yapmaktayım. ${skillClause}staj/SGK denetimleri, kurumsal iş birliği protokolleri ve mezun takibi süreçlerinde ölçülebilir hizmet kalitesi üretmeye odaklanmaktayım.`
        : `İstanbul Esenyurt Üniversitesi bünyesinde ${titleLabel} olarak öğrenci, mezun ve işveren paydaşlarına yönelik kurumsal süreçleri yürütmekteyim. Mevzuata uygunluk, zamanında raporlama ve paydaş koordinasyonu ilkeleriyle kurumsal hizmet standartlarını geliştirmeyi hedefliyorum.`;
    } else if (effectiveRole === 'alumni') {
      const expClause = firstExp?.company ? `${firstExp.company} bünyesindeki ${firstExp.role || 'profesyonel'} deneyimimle birleştirerek ` : 'sektörel deneyimlerimle birleştirerek ';
      summaryText = tone === 'impact'
        ? `İstanbul Esenyurt Üniversitesi mezunu bir profesyonel olarak ${skillClause}${expClause}kurumsal verimlilik, süreç iyileştirme ve ölçülebilir iş sonuçları üretmeye odaklanıyorum.`
        : tone === 'ats'
          ? `${titleLabel} alanında ${skillClause}sürdüren, çok disiplinli ekiplerde sorumluluk alan ve proje teslim standartlarına yüksek uyum gösteren deneyimli İESÜ mezunuyum.`
          : `İstanbul Esenyurt Üniversitesi mezunu olarak ${titleLabel} alanında ${skillClause}${expClause}kurumların sürdürülebilir büyüme hedeflerine katkı sağlamayı amaçlıyorum.`;
    } else if (effectiveRole === 'academic') {
      summaryText = `İstanbul Esenyurt Üniversitesi bünyesinde ${titleLabel} olarak lisans/lisansüstü eğitim, bilimsel araştırma ve sanayi iş birliği projeleri yürütmekteyim. ${skillClause}ulusal ve uluslararası yayın çıktılarıyla akademik ekosisteme katkı sunmayı hedefliyorum.`;
    } else {
      const expClause = firstExp?.company ? `${firstExp.company} bünyesindeki ${firstExp.role || 'staj'} deneyimimle destekleyerek ` : 'staj, ders projeleri ve KGB etkinlikleriyle destekleyerek ';
      summaryText = tone === 'impact'
        ? `${titleLabel} olarak ${skillClause}${expClause}ölçülebilir sonuçlar üretmeye odaklanan bir öğrenciyim. Takım çalışması ve zamanında teslim disipliniyle staj ve junior pozisyonlarda doğrudan katkı sağlamayı hedefliyorum.`
        : tone === 'ats'
          ? `${titleLabel} eğitimim kapsamında ${skillClause}geliştiren, kurumsal iş akışlarına ve analitik raporlama standartlarına hızlı uyum sağlayan adayım. Zorunlu/gönüllü staj ve Ulusal Staj Programı süreçlerinde aktif rol almaya hazırım.`
          : `İstanbul Esenyurt Üniversitesi ${titleLabel} altyapımla ${skillClause}${expClause}profesyonel iş hayatına değer katmayı hedefliyorum. Öğrenmeye açık, sorumluluk sahibi ve çözüm odaklı bir çalışma disiplinine sahibim.`;
    }

    setCvData(prev => ({ ...prev, summary: summaryText }));
    toast.success('Rolünüze uygun hazır özet şablonu uygulandı — dilediğiniz gibi düzenleyebilirsiniz.');
    if (isMounted.current) setIsGenerating(false);
  }, [cvData.title, cvData.skills, cvData.experience, effectiveRole, effectiveUser?.department]);

  const handleApplyRecommendedSkills = useCallback(() => {
    setIsEvolving(true);
    let recommendedSkills = [...roleCfg.suggestedSkills];
    if (effectiveRole === 'student' || effectiveRole === 'alumni') {
      const department = String(cvData.title || effectiveUser?.department || '').toLocaleLowerCase('tr-TR');
      if (department.includes('bilgisayar') || department.includes('yazılım') || department.includes('bilişim')) {
        recommendedSkills = ['Git & Versiyon Kontrolü', 'REST API Geliştirme', 'SQL & Veri Tabanı', 'Agile & Scrum', 'Birim Testi'];
      } else if (department.includes('endüstri') || department.includes('makine') || department.includes('elektrik')) {
        recommendedSkills = ['Yalın Üretim', 'Süreç Optimizasyonu', 'Kalite Yönetimi (ISO)', 'AutoCAD / CAD', 'Veri Analizi'];
      } else if (department.includes('işletme') || department.includes('finans') || department.includes('iktisat') || department.includes('ticaret')) {
        recommendedSkills = ['Finansal Raporlama', 'İleri Excel & Pivot', 'Bütçe Planlama', 'Müşteri İlişkileri (CRM)', 'Sunum Teknikleri'];
      } else if (department.includes('sağlık') || department.includes('hemşire') || department.includes('fizyo') || department.includes('beslenme')) {
        recommendedSkills = ['Hasta İletişimi', 'Klinik Dokümantasyon', 'Hijyen & Kalite Standartları', 'Ekip Koordinasyonu', 'Vaka Takibi'];
      } else if (department.includes('mimar') || department.includes('tasarım') || department.includes('iletişim')) {
        recommendedSkills = ['Görsel Hikâye Anlatımı', 'Portfolyo Sunumu', 'Figma / Adobe Suite', 'Kullanıcı Deneyimi', 'Proje Planlama'];
      }
    }

    setCvData(prev => ({
      ...prev,
      skills: [...new Set([...(prev.skills || []), ...recommendedSkills])]
    }));
    toast.success('Rolünüz ve alanınıza uygun kurumsal yetkinlikler eklendi.');
    if (isMounted.current) setIsEvolving(false);
  }, [cvData.title, effectiveUser?.department, effectiveRole, roleCfg.suggestedSkills]);

  const handleSaveToProfile = useCallback(() => {
    try {
      localStorage.setItem(draftStorageKey, JSON.stringify(cvData));
    } catch (_) {}

    if (onUpdateProfile) {
      onUpdateProfile(cvData);
    } else {
      const store = useAppStore.getState();
      if (effectiveUser?.id && store.setCurrentUser) {
        const updated = {
          ...effectiveUser,
          cv: true,
          bio: cvData.summary || effectiveUser.bio,
          summary: cvData.summary || effectiveUser.summary,
          phone: cvData.phone || effectiveUser.phone,
          location: cvData.location || effectiveUser.location,
          linkedin: cvData.linkedin || effectiveUser.linkedin,
          skills: cvData.skills?.length ? cvData.skills : effectiveUser.skills,
          experiences: cvData.experience?.length ? cvData.experience : effectiveUser.experiences,
          certificates: cvData.certificates?.length ? cvData.certificates : effectiveUser.certificates
        };
        store.setCurrentUser(updated);
        if (store.setStudents && effectiveRole === 'student' && store.students) {
          store.setStudents(store.students.map(s => s.id === effectiveUser.id ? { ...s, ...updated } : s));
        } else if (store.setAlumni && effectiveRole === 'alumni' && store.alumni) {
          store.setAlumni(store.alumni.map(a => a.id === effectiveUser.id ? { ...a, ...updated } : a));
        } else if (store.setAcademicStaff && effectiveRole === 'academic' && store.academicStaff) {
          store.setAcademicStaff(store.academicStaff.map(a => a.id === effectiveUser.id ? { ...a, ...updated } : a));
        }
      }
    }
    toast.success('Özgeçmişiniz başarıyla kaydedildi ve profilinizle eşitlendi!');
  }, [cvData, effectiveUser, effectiveRole, draftStorageKey, onUpdateProfile]);

  const handleAddExperience = () => {
    setCvData(prev => ({
      ...prev,
      experience: [
        ...prev.experience,
        { id: Date.now(), company: '', role: '', type: roleCfg.defaultExpType, date: '2026', desc: '' }
      ]
    }));
    setActiveTab('experience');
  };

  const updateExperience = (id, field, value) => {
    setCvData(prev => ({
      ...prev,
      experience: prev.experience.map(exp => exp.id === id ? { ...exp, [field]: value } : exp)
    }));
  };

  const removeExperience = (id) => {
    setCvData(prev => ({ ...prev, experience: prev.experience.filter(exp => exp.id !== id) }));
    toast.info('Deneyim kaydı silindi.');
  };

  const handleAddEducation = () => {
    setCvData(prev => ({
      ...prev,
      education: [
        ...prev.education,
        { id: Date.now(), institution: 'İstanbul Esenyurt Üniversitesi', degree: '', date: '2022 - 2026', gpa: '', desc: '' }
      ]
    }));
    setActiveTab('education');
  };

  const updateEducation = (id, field, value) => {
    setCvData(prev => ({
      ...prev,
      education: prev.education.map(edu => edu.id === id ? { ...edu, [field]: value } : edu)
    }));
  };

  const removeEducation = (id) => {
    setCvData(prev => ({ ...prev, education: prev.education.filter(edu => edu.id !== id) }));
    toast.info('Eğitim kaydı silindi.');
  };

  const handleAddSkill = () => {
    const trimmed = newSkill.trim();
    if (trimmed && !cvData.skills.includes(trimmed)) {
      setCvData(prev => ({ ...prev, skills: [...prev.skills, trimmed] }));
      setNewSkill('');
      toast.success(`'${trimmed}' yetkinliği eklendi.`);
    }
  };

  const handleRemoveSkill = (skillToRemove) => {
    setCvData(prev => ({ ...prev, skills: prev.skills.filter(s => s !== skillToRemove) }));
  };

  const handleAddLanguage = () => {
    const trimmed = newLang.trim();
    if (trimmed) {
      setCvData(prev => ({
        ...prev,
        languages: [...prev.languages, { id: Date.now(), lang: trimmed, level: newLangLevel }]
      }));
      setNewLang('');
      setNewLangLevel('B2 (Orta - İleri)');
      toast.success(`'${trimmed}' dili eklendi.`);
    }
  };

  const handleRemoveLanguage = (id) => {
    setCvData(prev => ({ ...prev, languages: prev.languages.filter(l => l.id !== id) }));
  };

  const handleAddCertificate = () => {
    setCvData(prev => ({
      ...prev,
      certificates: [
        ...prev.certificates,
        { id: Date.now(), name: '', issuer: '', date: '2026', desc: '' }
      ]
    }));
    setActiveTab('certificates');
  };

  const updateCertificate = (id, field, value) => {
    setCvData(prev => ({
      ...prev,
      certificates: prev.certificates.map(cert => cert.id === id ? { ...cert, [field]: value } : cert)
    }));
  };

  const removeCertificate = (id) => {
    setCvData(prev => ({ ...prev, certificates: prev.certificates.filter(cert => cert.id !== id) }));
    toast.info('Belge kaydı silindi.');
  };

  const templateAccentText =
    selectedTemplate === 'executive' ? 'text-emerald-800' :
    selectedTemplate === 'staff_official' ? 'text-indigo-800' :
    selectedTemplate === 'ats' ? 'text-slate-900' : 'text-[#990000]';

  const templateAccentBorder =
    selectedTemplate === 'executive' ? 'border-emerald-700' :
    selectedTemplate === 'staff_official' ? 'border-indigo-700' :
    selectedTemplate === 'ats' ? 'border-slate-800' : 'border-[#990000]';

  const templateTopBar =
    selectedTemplate === 'executive' ? 'border-t-8 border-t-emerald-800' :
    selectedTemplate === 'staff_official' ? 'border-t-8 border-t-indigo-800' :
    selectedTemplate === 'ats' ? 'border-t-4 border-t-slate-900' : 'border-t-8 border-t-[#990000]';

  const templateNameLabel =
    selectedTemplate === 'modern' ? 'Modern İESÜ' :
    selectedTemplate === 'ats' ? 'ATS Standart' :
    selectedTemplate === 'staff_official' ? 'Kurumsal İdari' : 'Mezun Zümrüt';

  const effectiveStaffPerms = useMemo(() => {
    if (effectiveRole !== 'staff') return [];
    return resolveStaffPermissions(effectiveUser);
  }, [effectiveRole, effectiveUser]);

  return (
    <div className={`w-full ${embedded ? 'bg-transparent' : 'bg-slate-50 dark:bg-[#0b1120] min-h-screen pb-28'} font-sans`}>
      {/* ─── HEADER (Only when standalone) ─── */}
      {!embedded && (
        <header className="h-16 bg-white/95 dark:bg-[#0f172a]/95 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 sticky top-0 z-40 px-4 sm:px-8 flex items-center justify-between shadow-xs hide-on-print">
          <div className="flex items-center gap-3.5 shrink-0">
            <button
              type="button"
              onClick={() => setView && setView(backTarget)}
              className="w-9 h-9 rounded-xl bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-700 dark:text-slate-200 transition cursor-pointer shadow-2xs group shrink-0"
              title="Geri Dön"
            >
              <ChevronLeft size={18} className="group-hover:-translate-x-0.5 transition-transform" />
            </button>
            <div className="flex items-center gap-3 cursor-pointer shrink-0" onClick={() => setView && setView(backTarget)}>
              <Logo color={roleCfg.logoColor} className="h-8 w-auto" />
              <div className="hidden sm:block text-left">
                <h1 className="font-black text-slate-900 dark:text-white text-sm sm:text-base leading-tight">{roleCfg.pageTitle}</h1>
                <p className={`text-[10px] font-bold uppercase tracking-wider ${roleCfg.accentText}`}>{roleCfg.pageSubtitle}</p>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden md:flex items-center gap-2 bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800/60 px-3 py-1.5 rounded-full">
              <span className="text-[10px] font-bold text-emerald-800 dark:text-emerald-300 uppercase tracking-wide">Doluluk</span>
              <div className="w-16 h-2 bg-emerald-200 dark:bg-emerald-900 rounded-full overflow-hidden">
                <div className="h-full bg-emerald-600 rounded-full transition-[transform,box-shadow,opacity] duration-200 ease-emil-out" style={{ width: `${cvScore}%` }} />
              </div>
              <span className="text-xs font-black text-emerald-700 dark:text-emerald-300 font-mono">%{cvScore}</span>
            </div>

            <TopProfileMenu currentUser={effectiveUser} userRole={effectiveRole} setView={setView} setSelectedUserId={setSelectedUserId} />
          </div>
        </header>
      )}

      {/* ─── ACTION TOOLBAR ─── */}
      <div className={`bg-white dark:bg-[#131c31] border-b border-slate-200 dark:border-slate-800 px-4 sm:px-6 py-3 ${embedded ? 'rounded-2xl border mb-5' : 'sticky top-16 z-30 shadow-2xs'} hide-on-print`}>
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 flex-wrap">
            <div className="flex lg:hidden bg-slate-100 dark:bg-slate-800 p-0.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold">
              <button
                type="button"
                onClick={() => setMobileViewMode('editor')}
                className={`px-3 py-1.5 rounded-lg transition cursor-pointer ${mobileViewMode === 'editor' ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs' : 'text-slate-600 dark:text-slate-400'}`}
              >
                <Edit3 size={13} className="inline mr-1" /> Düzenle
              </button>
              <button
                type="button"
                onClick={() => setMobileViewMode('preview')}
                className={`px-3 py-1.5 rounded-lg transition cursor-pointer ${mobileViewMode === 'preview' ? `bg-white dark:bg-slate-900 ${roleCfg.accentText} shadow-xs` : 'text-slate-600 dark:text-slate-400'}`}
              >
                <Eye size={13} className="inline mr-1" /> Önizleme
              </button>
            </div>

            <div className="flex items-center gap-1 bg-slate-50 dark:bg-slate-800/80 p-1 rounded-xl border border-slate-200 dark:border-slate-700 text-xs overflow-x-auto no-scrollbar">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider px-1.5 hidden sm:inline">Şablon:</span>
              {[
                { id: 'modern', label: 'Modern İESÜ', activeClass: 'text-[#990000] dark:text-rose-400' },
                { id: 'ats', label: 'ATS Standart', activeClass: 'text-slate-900 dark:text-white' },
                { id: 'executive', label: 'Mezun Zümrüt', activeClass: 'text-emerald-800 dark:text-emerald-400' },
                { id: 'staff_official', label: 'Kurumsal İdari', activeClass: 'text-indigo-800 dark:text-indigo-300' }
              ].map(tpl => (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() => setSelectedTemplate(tpl.id)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-bold whitespace-nowrap transition cursor-pointer ${
                    selectedTemplate === tpl.id
                      ? `bg-white dark:bg-slate-900 ${tpl.activeClass} shadow-xs`
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {tpl.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {roleCfg.showEuroPass && (
              <button
                type="button"
                onClick={() => setShowEuroPassModal(true)}
                className="px-3 py-2 rounded-xl text-xs font-bold bg-[#003399] hover:bg-[#002266] text-white shadow-xs transition flex items-center gap-1.5 cursor-pointer"
                title="EuroPass JSON-LD & Bologna Diploma Eki"
              >
                <Award size={14} className="text-amber-300" />
                <span className="hidden sm:inline">EuroPass</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => window.print()}
              className="px-3 py-2 rounded-xl text-xs font-bold bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 shadow-xs transition flex items-center gap-1.5 cursor-pointer"
              title="Yazdır"
            >
              <Printer size={14} />
              <span className="hidden sm:inline">Yazdır</span>
            </button>

            <button
              type="button"
              onClick={() => {
                const fileName = `${cvData.name || 'Ozgecmisim'}_${effectiveRole === 'staff' ? 'Hizmet_Ozgecmisi' : 'CV'}.pdf`;
                if (mobileViewMode === 'editor' && typeof window !== 'undefined' && window.innerWidth < 1024) {
                  setMobileViewMode('preview');
                  setTimeout(() => exportPDF('cv-print-area', fileName), 180);
                } else {
                  exportPDF('cv-print-area', fileName);
                }
              }}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold text-white shadow-xs transition flex items-center gap-1.5 cursor-pointer ${roleCfg.accentBg}`}
              title="Yüksek Çözünürlüklü PDF İndir"
            >
              <Download size={14} />
              <span>PDF İndir</span>
            </button>

            <button
              type="button"
              onClick={handleSaveToProfile}
              className="px-3.5 py-2 rounded-xl text-xs font-bold bg-emerald-700 hover:bg-emerald-800 text-white shadow-xs transition flex items-center gap-1.5 cursor-pointer"
              title="Profil ile eşitle ve kaydet"
            >
              <ShieldCheck size={14} />
              <span>Kaydet & Eşitle</span>
            </button>
          </div>
        </div>
      </div>

      {/* ─── MAIN DUAL PANEL WORKSPACE ─── */}
      <main className={`${embedded ? 'p-0' : 'max-w-7xl mx-auto p-4 sm:p-6 lg:p-8'}`}>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">

          {/* ══════════ LEFT COLUMN: INTERACTIVE CV EDITOR ══════════ */}
          <div className={`lg:col-span-5 space-y-5 ${mobileViewMode === 'preview' ? 'hidden lg:block' : 'block'}`}>

            {/* Editor Tab Navigation */}
            <div className="bg-white dark:bg-[#131c31] rounded-2xl border border-slate-200 dark:border-slate-800 p-1.5 shadow-xs flex items-center gap-1 overflow-x-auto no-scrollbar">
              {[
                { id: 'personal', label: roleCfg.tabLabels.personal, icon: <User size={13} /> },
                { id: 'summary', label: roleCfg.tabLabels.summary, icon: <FileText size={13} /> },
                { id: 'experience', label: roleCfg.tabLabels.experience, icon: <Briefcase size={13} /> },
                { id: 'education', label: roleCfg.tabLabels.education, icon: <GraduationCap size={13} /> },
                { id: 'skills', label: roleCfg.tabLabels.skills, icon: <Dna size={13} /> },
                { id: 'languages', label: roleCfg.tabLabels.languages, icon: <Globe size={13} /> },
                { id: 'certificates', label: roleCfg.tabLabels.certificates, icon: <Award size={13} /> }
              ].map(tab => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition cursor-pointer ${
                    activeTab === tab.id
                      ? `${roleCfg.accentSoft} border shadow-2xs`
                      : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {tab.icon} {tab.label}
                </button>
              ))}
            </div>

            {/* TAB 1: Kişisel & İletişim */}
            {activeTab === 'personal' && (
              <div className="bg-white dark:bg-[#131c31] rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-xs space-y-4 animate-fade-in text-left">
                <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
                  <h3 className="font-black text-slate-900 dark:text-white text-sm flex items-center gap-2">
                    <User size={16} className={roleCfg.accentText} /> {roleCfg.tabLabels.personal} & İletişim
                  </h3>
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Adım 1 / 7</span>
                </div>

                <div className="space-y-3">
                  <div>
                    <label className="text-[11px] font-bold text-slate-600 dark:text-slate-400 block mb-1 uppercase tracking-wide">Ad Soyad *</label>
                    <input
                      type="text"
                      value={cvData.name}
                      onChange={e => setCvData({ ...cvData, name: e.target.value })}
                      placeholder="Adınız ve Soyadınız"
                      className="w-full bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl px-3.5 py-2 text-xs font-semibold text-slate-900 dark:text-white focus:bg-white dark:focus:bg-slate-900 outline-none"
                    />
                  </div>

                  <div>
                    <label className="text-[11px] font-bold text-slate-600 dark:text-slate-400 block mb-1 uppercase tracking-wide">
                      {effectiveRole === 'staff' || effectiveRole === 'admin' ? 'Kurumsal Görev Unvanı / Birim *' : 'Profesyonel Unvan / Pozisyon *'}
                    </label>
                    <input
                      type="text"
                      value={cvData.title}
                      onChange={e => setCvData({ ...cvData, title: e.target.value })}
                      placeholder={roleCfg.placeholders.title}
                      className="w-full bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl px-3.5 py-2 text-xs font-semibold text-slate-900 dark:text-white focus:bg-white dark:focus:bg-slate-900 outline-none"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="text-[11px] font-bold text-slate-600 dark:text-slate-400 block mb-1 uppercase tracking-wide">E-posta Adresi *</label>
                      <input
                        type="email"
                        value={cvData.email}
                        onChange={e => setCvData({ ...cvData, email: e.target.value })}
                        placeholder="ad@esenyurt.edu.tr"
                        className="w-full bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl px-3.5 py-2 text-xs font-semibold text-slate-900 dark:text-white focus:bg-white dark:focus:bg-slate-900 outline-none"
                      />
                    </div>
                    <div>
                      <label className="text-[11px] font-bold text-slate-600 dark:text-slate-400 block mb-1 uppercase tracking-wide">Telefon / Dahili *</label>
                      <input
                        type="tel"
                        value={cvData.phone}
                        onChange={e => setCvData({ ...cvData, phone: e.target.value })}
                        placeholder="+90 5xx xxx xx xx"
                        className="w-full bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl px-3.5 py-2 text-xs font-semibold text-slate-900 dark:text-white focus:bg-white dark:focus:bg-slate-900 outline-none"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="text-[11px] font-bold text-slate-600 dark:text-slate-400 block mb-1 uppercase tracking-wide">Şehir / Konum</label>
                      <input
                        type="text"
                        value={cvData.location}
                        onChange={e => setCvData({ ...cvData, location: e.target.value })}
                        placeholder="İstanbul, Türkiye"
                        className="w-full bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl px-3.5 py-2 text-xs font-semibold text-slate-900 dark:text-white focus:bg-white dark:focus:bg-slate-900 outline-none"
                      />
                    </div>
                    <div>
                      <label className="text-[11px] font-bold text-slate-600 dark:text-slate-400 block mb-1 uppercase tracking-wide">LinkedIn Profili</label>
                      <input
                        type="text"
                        value={cvData.linkedin}
                        onChange={e => setCvData({ ...cvData, linkedin: e.target.value })}
                        placeholder="linkedin.com/in/profiliniz"
                        className="w-full bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl px-3.5 py-2 text-xs font-semibold text-slate-900 dark:text-white focus:bg-white dark:focus:bg-slate-900 outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="text-[11px] font-bold text-slate-600 dark:text-slate-400 block mb-1 uppercase tracking-wide">{roleCfg.placeholders.extraLinkLabel}</label>
                    <input
                      type="text"
                      value={cvData.github}
                      onChange={e => setCvData({ ...cvData, github: e.target.value })}
                      placeholder={roleCfg.placeholders.extraLinkPlaceholder}
                      className="w-full bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl px-3.5 py-2 text-xs font-semibold text-slate-900 dark:text-white focus:bg-white dark:focus:bg-slate-900 outline-none"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* TAB 2: Kariyer / Görev Özeti */}
            {activeTab === 'summary' && (
              <div className="bg-white dark:bg-[#131c31] rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-xs space-y-4 animate-fade-in text-left">
                <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
                  <h3 className="font-black text-slate-900 dark:text-white text-sm flex items-center gap-2">
                    <FileText size={16} className={roleCfg.accentText} /> {roleCfg.sectionTitles.summary}
                  </h3>
                  <span className="text-[10px] font-bold text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 px-2.5 py-0.5 rounded-full border border-slate-200 dark:border-slate-700">
                    Hazır Şablonlar
                  </span>
                </div>

                <div className="p-3 bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700 rounded-xl space-y-2">
                  <p className="text-[11px] font-bold text-slate-800 dark:text-slate-200">
                    Rolünüze Özel Hazır Özet Şablonu Uygula:
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => handleApplySummaryTemplate('professional')}
                      disabled={isGenerating}
                      className="px-2.5 py-1.5 rounded-lg text-xs font-bold bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 transition cursor-pointer shadow-2xs flex items-center gap-1"
                    >
                      <Sparkles size={12} /> Profesyonel & Net
                    </button>
                    <button
                      type="button"
                      onClick={() => handleApplySummaryTemplate('impact')}
                      disabled={isGenerating}
                      className="px-2.5 py-1.5 rounded-lg text-xs font-bold bg-white dark:bg-slate-900 text-emerald-800 dark:text-emerald-300 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/60 transition cursor-pointer shadow-2xs flex items-center gap-1"
                    >
                      <Award size={12} /> Sonuç Odaklı
                    </button>
                    {(effectiveRole === 'student' || effectiveRole === 'alumni') && (
                      <button
                        type="button"
                        onClick={() => handleApplySummaryTemplate('ats')}
                        disabled={isGenerating}
                        className="px-2.5 py-1.5 rounded-lg text-xs font-bold bg-white dark:bg-slate-900 text-indigo-800 dark:text-indigo-300 hover:bg-indigo-50 dark:hover:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800/60 transition cursor-pointer shadow-2xs flex items-center gap-1"
                      >
                        <Dna size={12} /> ATS Uyumlu
                      </button>
                    )}
                  </div>
                </div>

                <div>
                  <label className="text-[11px] font-bold text-slate-600 dark:text-slate-400 block mb-1 uppercase tracking-wide">
                    Özet Metniniz:
                  </label>
                  <textarea
                    rows={5}
                    value={cvData.summary}
                    onChange={e => setCvData({ ...cvData, summary: e.target.value })}
                    placeholder={roleCfg.placeholders.summary}
                    className="w-full bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl p-3 text-xs font-semibold text-slate-900 dark:text-white focus:bg-white dark:focus:bg-slate-900 outline-none leading-relaxed"
                  />
                  <p className="text-[11px] text-slate-400 mt-1">İpucu: 2-3 cümlelik somut ve net özetler belge okunabilirliğini önemli ölçüde artırır.</p>
                </div>
              </div>
            )}

            {/* TAB 3: Deneyim / Staj / Görevler */}
            {activeTab === 'experience' && (
              <div className="bg-white dark:bg-[#131c31] rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-xs space-y-4 animate-fade-in text-left">
                <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
                  <h3 className="font-black text-slate-900 dark:text-white text-sm flex items-center gap-2">
                    <Briefcase size={16} className={roleCfg.accentText} /> {roleCfg.sectionTitles.experience}
                  </h3>
                  <button
                    type="button"
                    onClick={handleAddExperience}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer flex items-center gap-1 ${roleCfg.accentSoft}`}
                  >
                    <Plus size={13} /> Yeni Kayıt Ekle
                  </button>
                </div>

                {cvData.experience.length === 0 ? (
                  <div className="text-center py-8 text-slate-400 text-xs">
                    Henüz kayıt eklenmedi. &ldquo;Yeni Kayıt Ekle&rdquo; butonuna tıklayarak deneyim ekleyin.
                  </div>
                ) : (
                  <div className="space-y-4">
                    {cvData.experience.map((exp, index) => (
                      <div key={exp.id} className="p-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/60 dark:bg-slate-800/40 relative space-y-3">
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] font-black uppercase tracking-wider text-slate-400">Kayıt #{index + 1}</span>
                          <button
                            type="button"
                            onClick={() => removeExperience(exp.id)}
                            className="p-1 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-rose-950/50 transition cursor-pointer"
                            title="Sil"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                          <input
                            type="text"
                            value={exp.role}
                            onChange={e => updateExperience(exp.id, 'role', e.target.value)}
                            placeholder={roleCfg.placeholders.expRole}
                            className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-1.5 text-xs font-semibold text-slate-900 dark:text-white outline-none"
                          />
                          <input
                            type="text"
                            value={exp.company}
                            onChange={e => updateExperience(exp.id, 'company', e.target.value)}
                            placeholder={roleCfg.placeholders.expCompany}
                            className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-1.5 text-xs font-semibold text-slate-900 dark:text-white outline-none"
                          />
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                          <input
                            type="text"
                            value={exp.date}
                            onChange={e => updateExperience(exp.id, 'date', e.target.value)}
                            placeholder={roleCfg.placeholders.expDate}
                            className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-1.5 text-xs font-semibold text-slate-900 dark:text-white outline-none"
                          />
                          <select
                            value={exp.type}
                            onChange={e => updateExperience(exp.id, 'type', e.target.value)}
                            className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-1.5 text-xs font-semibold text-slate-900 dark:text-white outline-none"
                          >
                            {roleCfg.expTypes.map(opt => (
                              <option key={opt} value={opt}>{opt}</option>
                            ))}
                          </select>
                        </div>

                        <textarea
                          rows={2}
                          value={exp.desc}
                          onChange={e => updateExperience(exp.id, 'desc', e.target.value)}
                          placeholder={roleCfg.placeholders.expDesc}
                          className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg p-2.5 text-xs font-semibold text-slate-900 dark:text-white outline-none leading-relaxed"
                        />
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* TAB 4: Eğitim */}
            {activeTab === 'education' && (
              <div className="bg-white dark:bg-[#131c31] rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-xs space-y-4 animate-fade-in text-left">
                <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
                  <h3 className="font-black text-slate-900 dark:text-white text-sm flex items-center gap-2">
                    <GraduationCap size={16} className={roleCfg.accentText} /> {roleCfg.sectionTitles.education}
                  </h3>
                  <button
                    type="button"
                    onClick={handleAddEducation}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer flex items-center gap-1 ${roleCfg.accentSoft}`}
                  >
                    <Plus size={13} /> Yeni Eğitim Ekle
                  </button>
                </div>

                <div className="space-y-4">
                  {cvData.education.map((edu, index) => (
                    <div key={edu.id} className="p-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/60 dark:bg-slate-800/40 relative space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-black uppercase tracking-wider text-slate-400">Eğitim #{index + 1}</span>
                        {cvData.education.length > 1 && (
                          <button
                            type="button"
                            onClick={() => removeEducation(edu.id)}
                            className="p-1 rounded-lg text-slate-400 hover:text-red-600 transition cursor-pointer"
                            title="Sil"
                          >
                            <Trash2 size={14} />
                          </button>
                        )}
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        <input
                          type="text"
                          value={edu.institution}
                          onChange={e => updateEducation(edu.id, 'institution', e.target.value)}
                          placeholder="Üniversite / Kurum Adı"
                          className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-1.5 text-xs font-semibold text-slate-900 dark:text-white outline-none"
                        />
                        <input
                          type="text"
                          value={edu.degree}
                          onChange={e => updateEducation(edu.id, 'degree', e.target.value)}
                          placeholder={roleCfg.placeholders.eduDegree}
                          className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-1.5 text-xs font-semibold text-slate-900 dark:text-white outline-none"
                        />
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        <input
                          type="text"
                          value={edu.date}
                          onChange={e => updateEducation(edu.id, 'date', e.target.value)}
                          placeholder="Tarih (Örn: 2022 - 2026)"
                          className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-1.5 text-xs font-semibold text-slate-900 dark:text-white outline-none"
                        />
                        <input
                          type="text"
                          value={edu.gpa || ''}
                          onChange={e => updateEducation(edu.id, 'gpa', e.target.value)}
                          placeholder={effectiveRole === 'staff' || effectiveRole === 'admin' ? 'Derece (Lisans / Y. Lisans)' : 'AGNO / Ortalama (Örn: 3.42 / 4.00)'}
                          className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-1.5 text-xs font-semibold text-slate-900 dark:text-white outline-none"
                        />
                      </div>

                      <input
                        type="text"
                        value={edu.desc || ''}
                        onChange={e => updateEducation(edu.id, 'desc', e.target.value)}
                        placeholder={roleCfg.placeholders.eduDesc}
                        className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-1.5 text-xs font-semibold text-slate-900 dark:text-white outline-none"
                      />
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* TAB 5: Yetkinlikler */}
            {activeTab === 'skills' && (
              <div className="bg-white dark:bg-[#131c31] rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-xs space-y-4 animate-fade-in text-left">
                <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
                  <h3 className="font-black text-slate-900 dark:text-white text-sm flex items-center gap-2">
                    <Dna size={16} className={roleCfg.accentText} /> {roleCfg.sectionTitles.skills}
                  </h3>
                  <button
                    type="button"
                    onClick={handleApplyRecommendedSkills}
                    disabled={isEvolving}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer flex items-center gap-1.5 ${roleCfg.accentSoft}`}
                  >
                    <Sparkles size={13} className={isEvolving ? 'animate-spin' : ''} />
                    Önerilenleri Ekle
                  </button>
                </div>

                <div className="flex gap-2">
                  <input
                    type="text"
                    value={newSkill}
                    onChange={e => setNewSkill(e.target.value)}
                    onKeyDown={e => e.key === 'Enter' && (e.preventDefault(), handleAddSkill())}
                    placeholder="Yetkinlik ekleyin ve Enter'a basın"
                    className="flex-1 bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl px-3.5 py-2 text-xs font-semibold text-slate-900 dark:text-white outline-none"
                  />
                  <button
                    type="button"
                    onClick={handleAddSkill}
                    className={`px-4 py-2 text-white rounded-xl text-xs font-bold transition cursor-pointer ${roleCfg.accentBg}`}
                  >
                    Ekle
                  </button>
                </div>

                <div className="flex flex-wrap gap-2 pt-2">
                  {cvData.skills.map((skill, idx) => (
                    <span
                      key={idx}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-100 border border-slate-200 dark:border-slate-700 transition"
                    >
                      {skill}
                      <button type="button" onClick={() => handleRemoveSkill(skill)} className="text-slate-400 hover:text-red-600 cursor-pointer">×</button>
                    </span>
                  ))}
                </div>

                <div className="pt-3 border-t border-slate-100 dark:border-slate-800">
                  <p className="text-[11px] font-bold text-slate-400 mb-2 uppercase tracking-wider">Rolünüze Uygun Hızlı Yetkinlikler:</p>
                  <div className="flex flex-wrap gap-1.5">
                    {roleCfg.suggestedSkills.filter(s => !cvData.skills.includes(s)).map((sug, i) => (
                      <button
                        key={i}
                        type="button"
                        onClick={() => setCvData(prev => ({ ...prev, skills: [...prev.skills, sug] }))}
                        className="px-2.5 py-1 rounded-lg bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 text-[11px] font-bold transition cursor-pointer"
                      >
                        + {sug}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* TAB 6: Diller */}
            {activeTab === 'languages' && (
              <div className="bg-white dark:bg-[#131c31] rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-xs space-y-4 animate-fade-in text-left">
                <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
                  <h3 className="font-black text-slate-900 dark:text-white text-sm flex items-center gap-2">
                    <Globe size={16} className={roleCfg.accentText} /> {roleCfg.sectionTitles.languages}
                  </h3>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                  <input
                    type="text"
                    value={newLang}
                    onChange={e => setNewLang(e.target.value)}
                    placeholder="Dil adı (Örn: İngilizce, Almanca)"
                    className="sm:col-span-6 bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-xs font-semibold text-slate-900 dark:text-white outline-none"
                  />
                  <select
                    value={newLangLevel}
                    onChange={e => setNewLangLevel(e.target.value)}
                    className="sm:col-span-4 bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-xs font-semibold text-slate-900 dark:text-white outline-none"
                  >
                    <option value="Ana Dil">Ana Dil</option>
                    <option value="C2 (Yetkin / İleri)">C2 (Yetkin / İleri)</option>
                    <option value="C1 (İleri Düzey)">C1 (İleri Düzey)</option>
                    <option value="B2 (Orta - İleri)">B2 (Orta - İleri)</option>
                    <option value="B1 (Orta Düzey)">B1 (Orta Düzey)</option>
                    <option value="A2 (Temel Düzey)">A2 (Temel Düzey)</option>
                  </select>
                  <button
                    type="button"
                    onClick={handleAddLanguage}
                    className="sm:col-span-2 px-3 py-2 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl text-xs font-bold transition cursor-pointer"
                  >
                    Ekle
                  </button>
                </div>

                <div className="space-y-2 pt-2">
                  {cvData.languages.map(lang => (
                    <div key={lang.id} className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
                      <div>
                        <span className="text-xs font-black text-slate-900 dark:text-white">{lang.lang}</span>
                        <span className="text-[11px] text-slate-500 dark:text-slate-400 ml-2">({lang.level})</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleRemoveLanguage(lang.id)}
                        className="p-1 rounded-lg text-slate-400 hover:text-red-600 transition cursor-pointer"
                        title="Sil"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* TAB 7: Sertifikalar / Hizmet İçi Belgeler */}
            {activeTab === 'certificates' && (
              <div className="bg-white dark:bg-[#131c31] rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-xs space-y-4 animate-fade-in text-left">
                <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
                  <h3 className="font-black text-slate-900 dark:text-white text-sm flex items-center gap-2">
                    <Award size={16} className={roleCfg.accentText} /> {roleCfg.sectionTitles.certificates}
                  </h3>
                  <button
                    type="button"
                    onClick={handleAddCertificate}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer flex items-center gap-1 ${roleCfg.accentSoft}`}
                  >
                    <Plus size={13} /> Belge Ekle
                  </button>
                </div>

                {cvData.certificates.length === 0 ? (
                  <div className="text-center py-8 text-slate-400 text-xs">
                    Henüz belge eklenmedi. &ldquo;Belge Ekle&rdquo; butonuna tıklayın.
                  </div>
                ) : (
                  <div className="space-y-3">
                    {cvData.certificates.map(cert => (
                      <div key={cert.id} className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/60 dark:bg-slate-800/40 space-y-2">
                        <div className="flex items-center justify-between">
                          <input
                            type="text"
                            value={cert.name}
                            onChange={e => updateCertificate(cert.id, 'name', e.target.value)}
                            placeholder="Sertifika / Belge Başlığı"
                            className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-1.5 text-xs font-semibold text-slate-900 dark:text-white outline-none"
                          />
                          <button
                            type="button"
                            onClick={() => removeCertificate(cert.id)}
                            className="p-1.5 ml-2 text-slate-400 hover:text-red-600 transition cursor-pointer"
                            title="Sil"
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                          <input
                            type="text"
                            value={cert.issuer}
                            onChange={e => updateCertificate(cert.id, 'issuer', e.target.value)}
                            placeholder="Veren Kurum"
                            className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-1 text-xs font-semibold text-slate-900 dark:text-white outline-none"
                          />
                          <input
                            type="text"
                            value={cert.date}
                            onChange={e => updateCertificate(cert.id, 'date', e.target.value)}
                            placeholder="Tarih (Örn: 2026)"
                            className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-1 text-xs font-semibold text-slate-900 dark:text-white outline-none"
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* ══════════ RIGHT COLUMN: LIVE A4 PREVIEW ══════════ */}
          <div className={`lg:col-span-7 flex flex-col items-center ${mobileViewMode === 'editor' ? 'hidden lg:flex' : 'flex'}`}>
            <div className="w-full flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 font-bold mb-3 px-2">
              <span className="flex items-center gap-1.5">
                <FileText size={14} className={roleCfg.accentText} /> A4 Canlı Önizleme ({templateNameLabel})
              </span>
              <span className="text-[11px] text-slate-400 font-mono">210mm × 297mm</span>
            </div>

            <div className="w-full overflow-x-auto no-scrollbar pb-8 flex justify-start xl:justify-center">
              <div
                id="cv-print-area"
                className={`bg-white w-[210mm] max-w-[210mm] min-h-[297mm] shrink-0 box-border shadow-2xl p-10 sm:p-12 relative text-slate-800 rounded-md border border-slate-200 text-left ${templateTopBar}`}
              >
                <header className="border-b-2 border-slate-800 pb-6 mb-6 flex justify-between items-start gap-4">
                  <div className="flex-1">
                    <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight uppercase leading-tight">
                      {cvData.name || 'Ad Soyad'}
                    </h1>
                    <p className={`text-sm font-bold mt-1 ${templateAccentText}`}>
                      {cvData.title || 'Profesyonel Unvan'}
                    </p>

                    <div className="flex flex-wrap gap-x-4 gap-y-1.5 mt-3 text-xs text-slate-600 font-medium">
                      {cvData.email && <span className="flex items-center gap-1"><Mail size={12} className="text-slate-400" /> {cvData.email}</span>}
                      {cvData.phone && <span className="flex items-center gap-1"><Phone size={12} className="text-slate-400" /> {cvData.phone}</span>}
                      {cvData.location && <span className="flex items-center gap-1"><MapPin size={12} className="text-slate-400" /> {cvData.location}</span>}
                      {cvData.linkedin && <span className="flex items-center gap-1"><Link2 size={12} className="text-blue-600" /> {cvData.linkedin}</span>}
                      {cvData.github && <span className="flex items-center gap-1"><Globe size={12} className="text-slate-500" /> {cvData.github}</span>}
                    </div>
                  </div>

                  <div className="w-24 h-28 bg-white border border-slate-300 rounded-lg overflow-hidden flex items-center justify-center shrink-0 shadow-sm p-0.5">
                    <SafeAvatar src={cvData.photo} name={cvData.name} size={96} className="w-full h-full rounded-md object-cover" />
                  </div>
                </header>

                {cvData.summary && (
                  <section className="mb-6">
                    <h2 className={`text-xs font-black uppercase tracking-widest mb-2 flex items-center gap-2 ${templateAccentText}`}>
                      <span className={`w-5 border-t-2 ${templateAccentBorder}`}></span>
                      {roleCfg.sectionTitles.summary}
                    </h2>
                    <p className="text-xs text-slate-700 leading-relaxed text-justify">{cvData.summary}</p>
                  </section>
                )}

                {cvData.experience?.length > 0 && (
                  <section className="mb-6">
                    <h2 className={`text-xs font-black uppercase tracking-widest mb-3 flex items-center gap-2 ${templateAccentText}`}>
                      <span className={`w-5 border-t-2 ${templateAccentBorder}`}></span>
                      {roleCfg.sectionTitles.experience}
                    </h2>
                    <div className="space-y-3.5">
                      {cvData.experience.map(exp => (
                        <div key={exp.id} className="text-left">
                          <div className="flex justify-between items-baseline mb-0.5">
                            <h3 className="font-black text-slate-900 text-xs sm:text-sm">{exp.role || 'Pozisyon'}</h3>
                            <span className="text-[11px] font-mono text-slate-500 font-bold">{exp.date}</span>
                          </div>
                          <p className="text-xs font-bold text-slate-600 mb-1">
                            {exp.company || 'Kurum'} <span className="text-[10px] text-slate-400 font-normal">({exp.type})</span>
                          </p>
                          {exp.desc && <p className="text-xs text-slate-600 leading-relaxed">{exp.desc}</p>}
                        </div>
                      ))}
                    </div>
                  </section>
                )}

                {cvData.education?.length > 0 && (
                  <section className="mb-6">
                    <h2 className={`text-xs font-black uppercase tracking-widest mb-3 flex items-center gap-2 ${templateAccentText}`}>
                      <span className={`w-5 border-t-2 ${templateAccentBorder}`}></span>
                      {roleCfg.sectionTitles.education}
                    </h2>
                    <div className="space-y-3">
                      {cvData.education.map(edu => (
                        <div key={edu.id} className="text-left">
                          <div className="flex justify-between items-baseline mb-0.5">
                            <h3 className="font-black text-slate-900 text-xs sm:text-sm">{edu.institution || 'Üniversite'}</h3>
                            <span className="text-[11px] font-mono text-slate-500 font-bold">{edu.date}</span>
                          </div>
                          <div className="flex justify-between items-baseline">
                            <p className="text-xs font-bold text-slate-600">{edu.degree}</p>
                            {edu.gpa && <span className="text-[11px] font-mono font-bold text-emerald-800">{effectiveRole === 'staff' || effectiveRole === 'admin' ? edu.gpa : `AGNO: ${edu.gpa}`}</span>}
                          </div>
                          {edu.desc && <p className="text-xs text-slate-500 mt-0.5 italic">{edu.desc}</p>}
                        </div>
                      ))}
                    </div>
                  </section>
                )}

                {(cvData.skills?.length > 0 || cvData.languages?.length > 0) && (
                  <section className="grid grid-cols-1 sm:grid-cols-2 gap-6 mb-6">
                    {cvData.skills?.length > 0 && (
                      <div>
                        <h2 className={`text-xs font-black uppercase tracking-widest mb-2 flex items-center gap-2 ${templateAccentText}`}>
                          <span className={`w-5 border-t-2 ${templateAccentBorder}`}></span>
                          {roleCfg.sectionTitles.skills}
                        </h2>
                        <div className="flex flex-wrap gap-1.5">
                          {cvData.skills.map((skill, i) => (
                            <span key={i} className="text-[11px] font-bold text-slate-800 bg-slate-100 px-2 py-0.5 rounded border border-slate-200">
                              {skill}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}

                    {cvData.languages?.length > 0 && (
                      <div>
                        <h2 className={`text-xs font-black uppercase tracking-widest mb-2 flex items-center gap-2 ${templateAccentText}`}>
                          <span className={`w-5 border-t-2 ${templateAccentBorder}`}></span>
                          {roleCfg.sectionTitles.languages}
                        </h2>
                        <div className="space-y-1 text-xs">
                          {cvData.languages.map(lang => (
                            <div key={lang.id} className="flex justify-between items-center py-0.5 border-b border-slate-100">
                              <span className="font-bold text-slate-800">{lang.lang}</span>
                              <span className="text-[11px] text-slate-500 font-mono">{lang.level}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </section>
                )}

                {cvData.certificates?.length > 0 && (
                  <section className="mb-4">
                    <h2 className={`text-xs font-black uppercase tracking-widest mb-2.5 flex items-center gap-2 ${templateAccentText}`}>
                      <span className={`w-5 border-t-2 ${templateAccentBorder}`}></span>
                      {roleCfg.sectionTitles.certificates}
                    </h2>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                      {cvData.certificates.map(cert => (
                        <div key={cert.id} className="p-2 rounded bg-slate-50 border border-slate-200 text-left">
                          <p className="font-bold text-slate-900">{cert.name}</p>
                          <p className="text-[10px] text-slate-500">{cert.issuer} • {cert.date}</p>
                        </div>
                      ))}
                    </div>
                  </section>
                )}

                <footer className="mt-8 pt-4 border-t border-slate-200 flex items-center justify-between text-[10px] text-slate-400">
                  <span>İstanbul Esenyurt Üniversitesi Kariyer Geliştirme Koordinatörlüğü</span>
                  <span className="font-mono">{roleCfg.footerSeal}</span>
                </footer>
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* ─── FLOATING BOTTOM DOCK (Only when standalone) ─── */}
      {!embedded && setView && (
        <div className="hide-on-print">
          {effectiveRole === 'staff' ? (
            <StaffBottomDock
              activeTab="feed"
              activeDesk="staff_profile"
              allowedModules={effectiveStaffPerms}
              onSelectDesk={(deskId) => {
                try { sessionStorage.setItem('iesu_staff_target_desk', deskId); } catch (_) {}
                useAppStore.getState().setActivePortalBranch?.('staff');
                setView('staff');
              }}
              onOpenProfile={() => {
                useAppStore.getState().setActivePortalBranch?.('staff');
                setView('user_profile');
              }}
              staffAvatar={effectiveUser?.avatar}
              staffName={effectiveUser?.name || 'Kariyer Geliştirme Merkezi'}
            />
          ) : (
            <SubPanelFloatingDock
              currentUser={effectiveUser}
              setView={setView}
              setSelectedUserId={setSelectedUserId}
              userRole={effectiveRole}
            />
          )}
        </div>
      )}

      {/* ─── EUROPASS EXPORT MODAL ─── */}
      {roleCfg.showEuroPass && (
        <EuroPassExportModal
          isOpen={showEuroPassModal}
          onClose={() => setShowEuroPassModal(false)}
          studentProfile={{
            name: cvData.name,
            department: cvData.title?.replace(/ (Öğrencisi|Mezunu)$/, '') || effectiveUser?.department,
            faculty: effectiveUser?.faculty,
            email: cvData.email,
            phone: cvData.phone,
            skills: cvData.skills,
            internships: (cvData.experience || []).map(e => ({
              company: e.company,
              position: e.role,
              date: e.date,
              summary: e.desc
            }))
          }}
        />
      )}
    </div>
  );
}
