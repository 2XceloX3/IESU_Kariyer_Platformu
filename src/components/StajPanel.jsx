import React, { useState, useEffect } from 'react';
import { downloadReportPdf } from '../utils/downloadPdf';
import { 
  FileText, CheckCircle, Clock, Download, Briefcase, FileSignature, 
  ArrowRight, ShieldCheck, HelpCircle, LogIn, Search, ChevronLeft, 
  Building2, CheckCircle2, UserCheck, Calendar, Plus, BookOpen, 
  Barcode, Award, FileSpreadsheet, RotateCcw, AlertCircle, ExternalLink 
} from 'lucide-react';
import { OFFICIAL_STAJ_DOCUMENTS, OFFICIAL_KGM_FORMS_PAGE_URL } from '../config/officialStajDocuments';
import useAppStore from '../store/useAppStore';
import Logo from './Logo';
import SubPanelFooter from './SubPanelFooter';
import TopProfileMenu from './TopProfileMenu';
import SubPanelFloatingDock from './SubPanelFloatingDock';
import SEO from './SEO';
import Form1InternshipModal from './internship/Form1InternshipModal';
import DigitalInternshipNotebook from './internship/DigitalInternshipNotebook';
import InternshipCommissionPanel from './internship/InternshipCommissionPanel';
import SGKExportPanel from './internship/SGKExportPanel';
import { 
  SAMPLE_ENTERPRISE_INTERNSHIPS, 
  INTERNSHIP_STATUS, 
  LAW_REFERENCES 
} from '../services/internshipWorkflow';

export default function StajPanel({ setView, userRole = 'student', currentUser, previousView, setSelectedUserId }) {
  const storeCurrentUser = useAppStore(state => state.currentUser);
  const effectiveCurrentUser = currentUser || storeCurrentUser;
  const storeInternships = useAppStore(state => state.internships) || [];
  const setStoreInternships = useAppStore(state => state.setInternships);

  const [activeTab, setActiveTab] = useState('surec'); // 'surec' | 'belgeler' | 'takip' | 'defter' | 'komisyon' | 'sgk_export'
  const [internshipStatus, setInternshipStatus] = useState(null);
  const [internshipLoading, setInternshipLoading] = useState(true);
  const [isForm1ModalOpen, setIsForm1ModalOpen] = useState(false);

  // İnteraktif Staj & Ulusal Staj (USP) Uygunluk Asistanı
  const [assistDegree, setAssistDegree] = useState(() => {
    const fac = String(effectiveCurrentUser?.faculty || '').toLocaleLowerCase('tr-TR');
    return fac.includes('meslek yüksek') || fac.includes('myo') ? 'onlisans' : 'lisans';
  });
  const [assistYear, setAssistYear] = useState(() => {
    const raw = String(effectiveCurrentUser?.year || effectiveCurrentUser?.classLevel || '2');
    const m = raw.match(/[1-4]/);
    return m ? Number(m[0]) : 2;
  });
  const [assistGpa, setAssistGpa] = useState(() => {
    const g = Number(effectiveCurrentUser?.gpa ?? effectiveCurrentUser?.agno);
    return Number.isFinite(g) && g > 0 && g <= 4 ? g : 2.75;
  });
  const [assistType, setAssistType] = useState('usp'); // 'zorunlu' | 'usp' | 'gonullu'
  const [checkedDocs, setCheckedDocs] = useState({ form1: false, sgk: false, isg: false, kimlik: false });

  const uspEligibility = React.useMemo(() => {
    const gpaNum = Number(assistGpa) || 0;
    if (assistDegree === 'onlisans') {
      if (assistYear === 1) {
        return { eligible: true, title: 'Ulusal Staj Programına (USP) Uygun (1. Sınıf GANO Muaf)', detail: 'Ön lisans 1. sınıf öğrencileri GANO şartı aranmaksızın T.C. Ulusal Staj Programına başvurabilir.' };
      }
      if (assistYear === 2 && gpaNum >= 2.0) {
        return { eligible: true, title: 'Ulusal Staj Programına (USP) Tam Uygun', detail: `GANO (${gpaNum.toFixed(2)}) ≥ 2.00 şartını karşılıyorsunuz. Kariyer Kapısı üzerinden başvurunuzu tamamlayabilirsiniz.` };
      }
      return { eligible: false, title: 'USP İçin GANO ≥ 2.00 Şartı Gerekli', detail: 'Ön lisans 2. sınıfta USP için GANO en az 2.00 olmalıdır. Ancak Zorunlu veya Gönüllü Staj başvurunuzu hemen başlatabilirsiniz.' };
    }
    if (assistYear < 2) {
      return { eligible: false, title: 'USP Lisans 2, 3 ve 4. Sınıflara Açıktır', detail: 'Lisans 1. sınıfta gönüllü staj ve CV hazırlığına başlayabilir, 2. sınıfa geçerken USP başvurusu yapabilirsiniz.' };
    }
    if (gpaNum >= 2.0) {
      return { eligible: true, title: 'Ulusal Staj Programına (USP) Tam Uygun', detail: `Lisans ${assistYear}. sınıf ve GANO ${gpaNum.toFixed(2)} ile hem USP hem de 3308 güvenceli kurum stajlarına uygunsunuz.` };
    }
    return { eligible: false, title: 'USP İçin GANO ≥ 2.00 Şartı Gerekli', detail: 'GANO 2.00 altında iken USP puanlamasına girilemez; ancak bölüm onaylı Zorunlu/Gönüllü stajınızı SGK güvencesiyle yapabilirsiniz.' };
  }, [assistDegree, assistYear, assistGpa]);

  const docChecklistItems = [
    { id: 'form1', label: 'Form-1 Staj Kabul & SGK Taahhüt Formu (İşletme + Öğrenci onaylı)' },
    { id: 'sgk', label: 'e-Devlet Barkodlu SGK Müstehaklık Belgesi (SPAS)' },
    { id: 'isg', label: 'İş Sağlığı ve Güvenliği (İSG) Eğitim / Katılım Belgesi' },
    { id: 'kimlik', label: 'Güncel T.C. Kimlik Kartı Fotokopisi & Öğrenci Belgesi' }
  ];
  const readyDocsCount = Object.values(checkedDocs).filter(Boolean).length;

  // Local state for all internships, fallback to enterprise samples if store is empty
  const [internshipsList, setInternshipsList] = useState(() => {
    if (Array.isArray(storeInternships) && storeInternships.length > 0) {
      return storeInternships;
    }
    return SAMPLE_ENTERPRISE_INTERNSHIPS;
  });

  // Keep synced with store
  useEffect(() => {
    if (Array.isArray(storeInternships) && storeInternships.length > 0) {
      setInternshipsList(storeInternships);
    }
  }, [storeInternships]);

  // Load latest internship for signed-in student from Firestore or in-memory list
  useEffect(() => {
    let cancelled = false;
    try { localStorage.removeItem('iesu_internship_status_v1'); } catch (_) {}
    (async () => {
      const uid = effectiveCurrentUser?.uid || effectiveCurrentUser?.id || null;
      if (!uid) {
        if (!cancelled) { setInternshipStatus(null); setInternshipLoading(false); }
        return;
      }
      try {
        const { fetchInternshipsForStudent, mapInternshipToPanelStatus } = await import('../services/internshipsFs');
        const rows = await fetchInternshipsForStudent(uid);
        if (cancelled) return;
        if (rows.length > 0) {
          const sorted = [...rows].sort((a, b) => String(b.updatedAt || b.createdAt || '').localeCompare(String(a.updatedAt || a.createdAt || '')));
          setInternshipStatus(mapInternshipToPanelStatus(sorted[0]));
        } else {
          // Check local internships list for current user
          const studentMatches = internshipsList.filter(i => i.studentId === uid || i.studentName === effectiveCurrentUser?.name);
          if (studentMatches.length > 0) {
            setInternshipStatus(mapInternshipToPanelStatus(studentMatches[0]));
          } else {
            setInternshipStatus(null);
          }
        }
      } catch (e) {
        console.warn('StajPanel load failed', e?.message);
        if (!cancelled) setInternshipStatus(null);
      } finally {
        if (!cancelled) setInternshipLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [effectiveCurrentUser?.id, effectiveCurrentUser?.uid, internshipsList]);

  useEffect(() => {
    const handleApproved = (e) => {
      const detail = e?.detail;
      if (!detail) return;
      setInternshipStatus(prev => ({
        ...(prev || {}),
        company: detail.company || prev?.company || '',
        status: detail.status || 'Onaylandı',
        advisor: detail.approvedBy || prev?.advisor || '',
        approvedDate: new Date().toLocaleDateString('tr-TR'),
      }));
    };
    window.addEventListener('iesu_internship_approved', handleApproved);
    return () => window.removeEventListener('iesu_internship_approved', handleApproved);
  }, []);

  const handleSaveForm1Internship = (newInternship) => {
    const updatedList = [newInternship, ...internshipsList.filter(i => i.id !== newInternship.id)];
    setInternshipsList(updatedList);
    if (setStoreInternships) {
      setStoreInternships(updatedList);
    }
    try {
      localStorage.setItem('iesu_form1_internships_v1', JSON.stringify(updatedList));
    } catch { /* intentional */ }
    // Update active status for panel
    import('../services/internshipMap').then(({ mapInternshipToPanelStatus }) => {
      setInternshipStatus(mapInternshipToPanelStatus(newInternship));
      setActiveTab('takip');
    });
  };

  const handleUpdateInternship = (updatedItem) => {
    const updatedList = internshipsList.map(i => i.id === updatedItem.id ? updatedItem : i);
    setInternshipsList(updatedList);
    if (setStoreInternships) {
      setStoreInternships(updatedList);
    }
    try {
      localStorage.setItem('iesu_form1_internships_v1', JSON.stringify(updatedList));
    } catch { /* intentional */ }
    if (internshipStatus && internshipStatus.id === updatedItem.id) {
      import('../services/internshipMap').then(({ mapInternshipToPanelStatus }) => {
        setInternshipStatus(mapInternshipToPanelStatus(updatedItem));
      });
    }
  };

  const handleDownloadSGKDeclarationPdf = () => {
    const sName = effectiveCurrentUser?.name || internshipStatus?.studentName || 'Öğrenci Adı Soyadı';
    const sNo = effectiveCurrentUser?.studentNo || internshipStatus?.studentNo || '20220101001';
    const sCompany = internshipStatus?.company || 'Staj Yapılan Kurum';
    const sBarcode = internshipStatus?.sgkBarcode || 'IESU-SGK-5510-8842193';

    downloadReportPdf(
      'sgk-5510-ise-giris-bildirgesi',
      `${sName.replace(/\s+/g, '_')}_SGK_5510_Ise_Giris_Bildirgesi`,
      [
        'T.C. SOSYAL GÜVENLİK KURUMU BAŞKANLIĞI',
        'SİGORTALI İŞE GİRİŞ BİLDİRGESİ',
        '5510 Sayılı Kanun Madde 5/b & 3308 Sayılı Kanun Kapsamında',
        '------------------------------------------------------------',
        `Barkod Referans No: ${sBarcode}`,
        `Tescil Tarihi: ${new Date().toLocaleDateString('tr-TR')}`,
        `İşveren Kurum: İSTANBUL ESENYURT ÜNİVERSİTESİ REKTÖRLÜĞÜ`,
        `İşyeri SGK Sicil No: 2.1234.01.01.0001923.034.01-00`,
        '------------------------------------------------------------',
        `Sigortalı Adı Soyadı: ${sName}`,
        `Öğrenci Numarası: ${sNo}`,
        `Sigorta Kolu Kodu: 07 (Çırak, Stajyer ve Kursiyer)`,
        `Staj Yapılacak İşletme: ${sCompany}`,
        `Prim Ödeme Durumu: Üniversitemiz Bütçesinden Karşılanmaktadır.`,
        'Genel Sağlık Sigortası (GSS): e-Devlet Kapısı Üzerinden Tescillidir.',
        '------------------------------------------------------------',
        'Bu belge e-Devlet ve Sosyal Güvenlik Kurumu sistemi ile uyumlu resmi',
        'sigortalı işe giriş bildirgesi özetidir. e-İmzalıdır.'
      ]
    );
    window.toast?.success?.('📄 Resmî SGK 5510/5-b Sigortalı İşe Giriş Bildirgesi PDF olarak indirildi.');
  };

  const adimlar = [
    {
      icon: <FileText className="text-[#990000]" size={26} />,
      title: "1. Form-1 (Staj Kabul ve SGK Taahhüt Formu) Doldurulması",
      desc: "Öğrenci, staj yapacağı kurumu bulduktan sonra sistem üzerinden Form-1'i doldurur, 5510/5-b SGK sağlık beyanını ve 3308 sayılı kanun işveren kabulünü onaylar."
    },
    {
      icon: <FileSignature className="text-[#990000]" size={26} />,
      title: "2. Bölüm Staj Komisyonu Kararı",
      desc: "İmzalı kabul formu ve SGK beyanı Bölüm Staj Komisyonu'na iletilir; komisyon uygunluk incelemesi yaparak onay, revizyon veya ret kararını sisteme işler."
    },
    {
      icon: <Clock className="text-[#990000]" size={26} />,
      title: "3. Personel Dairesi SGK 5510/5-b Tescil ve Giriş İşlemleri",
      desc: "Staja başlamadan önce SGK iş kazası, meslek hastalığı ve bakmakla yükümlü olunmayanlar için GSS giriş bildirgesi Personel Dairesi tarafından SGK'ya tescil edilir."
    },
    {
      icon: <BookOpen className="text-[#990000]" size={26} />,
      title: "4. Dijital Staj Defteri Doldurma ve Final Notlandırma",
      desc: "Staj süresince günlük çalışmalar dijital deftere kaydedilir; staj bitiminde işyeri değerlendirme notu ve komisyon incelemesiyle OBS'ye işlenecek final notu verilir."
    }
  ];

  const dokumanlar = OFFICIAL_STAJ_DOCUMENTS;

  const activePortalBranch = useAppStore(state => state.activePortalBranch);
  const effectiveRole = (() => {
    if (userRole && ['student', 'alumni', 'company', 'employer', 'staff', 'admin'].includes(userRole)) {
      return userRole === 'employer' ? 'company' : userRole;
    }
    if (activePortalBranch && ['student', 'alumni', 'company', 'staff', 'admin'].includes(activePortalBranch)) {
      return activePortalBranch;
    }
    return effectiveCurrentUser?.role || 'student';
  })();

  const backTarget = (previousView && ['student', 'alumni', 'company', 'staff', 'admin'].includes(previousView)) ? previousView : (
    activePortalBranch === 'student' ? 'student' :
    activePortalBranch === 'alumni' ? 'alumni' :
    activePortalBranch === 'staff' ? 'staff' :
    activePortalBranch === 'company' ? 'company' :
    (effectiveRole === 'admin' ? 'admin' : effectiveRole === 'staff' ? 'staff' : 'student')
  );

  // Sıkı Portal İzolasyonu: Öğrenci/Mezun/Firma dalındayken Yönetici/Personel komisyon & SGK masaları kesinlikle açılmaz
  const isStaffOrAdmin = effectiveRole === 'admin' || effectiveRole === 'staff';
  const isAdminOnly = effectiveRole === 'admin';

  useEffect(() => {
    if (activeTab === 'komisyon' && !isStaffOrAdmin) {
      setActiveTab('surec');
    } else if (activeTab === 'sgk_export' && !isAdminOnly) {
      setActiveTab('surec');
    }
  }, [activeTab, isStaffOrAdmin, isAdminOnly]);

  return (
    <div className="min-h-screen bg-[#f8f9fc] font-sans flex flex-col justify-between">
      <SEO 
        title="Staj & SGK 5510/3308 Süreçleri | İESÜ" 
        description="İstanbul Esenyurt Üniversitesi Form-1 Staj Kabulü, 5510/5-b SGK taahhüt işlemleri, Bölüm Staj Komisyonu ve Dijital Staj Defteri platformu."
      />

      <div>
        {/* Clean Institutional Subpanel Header */}
        <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200 shadow-xs px-4 sm:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3.5 shrink-0">
            <button 
              onClick={() => setView(backTarget)}
              className="w-9 h-9 rounded-xl bg-slate-50 hover:bg-red-50 border border-slate-200 hover:border-red-200 flex items-center justify-center text-slate-700 hover:text-[#990000] transition cursor-pointer shadow-2xs group shrink-0"
              title="Geri Dön"
            >
              <ChevronLeft size={18} className="group-hover:-translate-x-0.5 transition-transform" />
            </button>
            <div className="flex items-center gap-3 cursor-pointer shrink-0" onClick={() => setView(backTarget)}>
              <Logo className="h-8 w-auto text-[#990000]" />
              <div>
                <h1 className="text-xs sm:text-sm font-black text-slate-900 leading-tight">İstanbul Esenyurt Üniversitesi</h1>
                <p className="text-[10px] font-bold text-[#990000] tracking-wider uppercase">Kariyer Geliştirme Koordinatörlüğü • Resmî Staj Portalı</p>
              </div>
            </div>
          </div>

          {/* Right Group */}
          <div className="flex items-center gap-3 md:gap-4 overflow-x-auto py-1 shrink-0">
            <div className="hidden lg:flex items-center gap-4 text-xs font-bold text-slate-600">
              <button onClick={() => setView(backTarget)} className="hover:text-[#990000] transition">Akış</button>
              <button onClick={() => setView('jobs')} className="hover:text-[#990000] transition">İş & Staj</button>
              <button onClick={() => setView('student_kgb')} className="hover:text-[#990000] transition">KGB Karnesi</button>
            </div>

            {effectiveCurrentUser ? (
              <TopProfileMenu currentUser={effectiveCurrentUser} userRole={userRole || 'student'} setView={setView} setSelectedUserId={setSelectedUserId} />
            ) : (
              <button 
                onClick={() => setView('login')}
                className="flex items-center gap-1.5 bg-[#990000] text-white hover:bg-red-800 px-4 py-2 rounded-xl text-xs font-black transition shadow-xs whitespace-nowrap cursor-pointer"
              >
                <LogIn size={15} /> Giriş Yap
              </button>
            )}
          </div>
        </header>

        {/* Compact Sleek Institutional Header Card */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-5">
          <div className="bg-gradient-to-r from-slate-950 via-[#7f0a0a] to-[#990000] text-white rounded-3xl p-5 sm:p-6 shadow-md border border-red-800/40 relative overflow-hidden">
            <div className="absolute -top-16 -right-16 w-56 h-56 bg-white/10 rounded-full blur-3xl pointer-events-none" />
            <div className="relative z-10 flex flex-col gap-4">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 text-[11px] font-bold text-rose-200 mb-1">
                    <button type="button" onClick={() => setView(backTarget)} className="hover:text-white hover:underline transition cursor-pointer">Öğrenci Akışı</button>
                    <span>/</span>
                    <span className="text-white font-black">3308 / 5510 Resmî Staj & SGK</span>
                  </div>
                  <h1 className="text-xl sm:text-2xl font-black tracking-tight text-white leading-tight">
                    Staj ve Resmî SGK İş Akışı
                  </h1>
                  <p className="text-xs sm:text-[13px] text-rose-100/90 font-medium mt-1 max-w-2xl leading-relaxed">
                    3308 ve 5510/5-b kanunları kapsamında Form-1 başvurusu, bölüm komisyon onayı, SGK bildirgesi ve dijital staj defteri.
                  </p>
                </div>

                {/* Tek ve Net Birincil Eylem Çubuğu */}
                <div className="flex items-center gap-2 shrink-0 flex-wrap">
                  <button
                    type="button"
                    onClick={() => setIsForm1ModalOpen(true)}
                    className="px-4 py-2.5 rounded-xl bg-white text-[#990000] hover:bg-red-50 text-xs font-black transition shadow-sm flex items-center gap-1.5 cursor-pointer"
                  >
                    <Plus size={15} />
                    <span>Form-1 Staj Başvurusu</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setView?.('jobs')}
                    className="px-3.5 py-2.5 rounded-xl bg-white/15 hover:bg-white/25 text-white border border-white/20 text-xs font-bold transition flex items-center gap-1.5 cursor-pointer"
                  >
                    <span>Staj İlanları</span>
                    <ArrowRight size={14} />
                  </button>
                  {internshipStatus?.sgkBarcode && (
                    <button
                      type="button"
                      onClick={handleDownloadSGKDeclarationPdf}
                      className="px-3.5 py-2.5 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/40 text-emerald-100 text-xs font-black transition flex items-center gap-1.5 cursor-pointer"
                    >
                      <Barcode size={15} className="text-emerald-300" />
                      <span>SGK Bildirgesi</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Kompakt Sekme Şeridi */}
              <div className="flex items-center gap-1.5 bg-black/25 p-1 rounded-2xl border border-white/15 overflow-x-auto no-scrollbar">
                {[
                  { id: 'surec', label: 'Süreç Adımları' },
                  { id: 'belgeler', label: 'Resmî Belgeler' },
                  { id: 'takip', label: 'Staj & Komisyon Takibi' },
                  { id: 'defter', label: 'Dijital Staj Defteri' },
                  ...(isStaffOrAdmin ? [{ id: 'komisyon', label: 'Staj Komisyonu Masası', highlight: 'text-amber-200' }] : []),
                  ...(isAdminOnly ? [{ id: 'sgk_export', label: 'SGK Bildirge Masası', highlight: 'text-emerald-200' }] : [])
                ].map(tab => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`px-3.5 py-2 rounded-xl font-bold text-xs whitespace-nowrap transition-all cursor-pointer ${
                      activeTab === tab.id
                        ? 'bg-white text-[#990000] shadow-xs font-black'
                        : `${tab.highlight || 'text-white/85'} hover:bg-white/10 hover:text-white`
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Content Container */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6">
          
          {/* TAB: SÜREÇ ADIMLARI */}
          {activeTab === 'surec' && (
            <div className="space-y-6">
              {/* İNTERAKTİF STAJ & ULUSAL STAJ (USP) UYGUNLUK KONTROLÜ */}
              <div className="bg-white dark:bg-[#131c31] rounded-3xl border border-slate-200/80 dark:border-slate-800 shadow-xs overflow-hidden">
                <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <div className="w-9 h-9 rounded-xl bg-red-50 dark:bg-rose-950/60 text-[#990000] dark:text-rose-400 flex items-center justify-center shrink-0">
                      <Award size={18} />
                    </div>
                    <div>
                      <h2 className="text-sm sm:text-base font-black text-slate-900 dark:text-white tracking-tight">Staj, Ulusal Staj (USP) & 3308 SGK Uygunluk Kontrolü</h2>
                      <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">Program, sınıf ve GANO bilgilerinize göre yasal staj uygunluğunuzu anında kontrol edin.</p>
                    </div>
                  </div>
                  <span className="px-2.5 py-1 rounded-full bg-red-50 dark:bg-rose-950/60 text-[#990000] dark:text-rose-300 border border-red-100 dark:border-rose-900/50 text-[10px] font-black uppercase tracking-wider">
                    Hızlı Kontrol
                  </span>
                </div>

                <div className="p-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
                  {/* Left: Controls */}
                  <div className="lg:col-span-5 space-y-4">
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="text-[11px] font-black text-slate-600 uppercase tracking-wider block mb-1.5">Program Düzeyi</label>
                        <div className="grid grid-cols-2 gap-1.5 bg-slate-100 p-1 rounded-xl">
                          <button type="button" onClick={() => setAssistDegree('lisans')} className={`py-2 rounded-lg text-xs font-black transition cursor-pointer ${assistDegree === 'lisans' ? 'bg-[#990000] text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'}`}>Lisans</button>
                          <button type="button" onClick={() => { setAssistDegree('onlisans'); if (assistYear > 2) setAssistYear(2); }} className={`py-2 rounded-lg text-xs font-black transition cursor-pointer ${assistDegree === 'onlisans' ? 'bg-[#990000] text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'}`}>MYO</button>
                        </div>
                      </div>
                      <div>
                        <label className="text-[11px] font-black text-slate-600 uppercase tracking-wider block mb-1.5">Sınıfın</label>
                        <select
                          value={assistYear}
                          onChange={(e) => setAssistYear(Number(e.target.value))}
                          className="w-full py-2.5 px-3 bg-slate-50 border border-slate-200 rounded-xl text-xs font-black text-slate-800 outline-none focus:border-[#990000]"
                        >
                          {(assistDegree === 'onlisans' ? [1, 2] : [1, 2, 3, 4]).map((y) => (
                            <option key={y} value={y}>{y}. Sınıf</option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="text-[11px] font-black text-slate-600 uppercase tracking-wider block mb-1.5">GANO (4.00 üzerinden)</label>
                        <input
                          type="number"
                          min="0"
                          max="4"
                          step="0.05"
                          value={assistGpa}
                          onChange={(e) => setAssistGpa(Math.max(0, Math.min(4, Number(e.target.value) || 0)))}
                          className="w-full py-2.5 px-3 bg-slate-50 border border-slate-200 rounded-xl text-xs font-black text-slate-800 outline-none focus:border-[#990000]"
                        />
                      </div>
                      <div>
                        <label className="text-[11px] font-black text-slate-600 uppercase tracking-wider block mb-1.5">Hedef Staj Türü</label>
                        <select
                          value={assistType}
                          onChange={(e) => setAssistType(e.target.value)}
                          className="w-full py-2.5 px-3 bg-slate-50 border border-slate-200 rounded-xl text-xs font-black text-slate-800 outline-none focus:border-[#990000]"
                        >
                          <option value="usp">Ulusal Staj (USP)</option>
                          <option value="zorunlu">Zorunlu Bölüm Stajı</option>
                          <option value="gonullu">İsteğe Bağlı (Gönüllü)</option>
                        </select>
                      </div>
                    </div>

                    {/* Result Banner */}
                    <div className={`p-4 rounded-2xl border ${uspEligibility.eligible ? 'bg-emerald-50 border-emerald-200 text-emerald-950' : 'bg-amber-50 border-amber-200 text-amber-950'}`}>
                      <div className="flex items-center gap-2 font-black text-xs mb-1">
                        {uspEligibility.eligible ? <CheckCircle2 size={16} className="text-emerald-600 shrink-0" /> : <AlertCircle size={16} className="text-amber-600 shrink-0" />}
                        <span>{uspEligibility.title}</span>
                      </div>
                      <p className="text-[11px] font-medium leading-relaxed opacity-90">{uspEligibility.detail}</p>
                    </div>
                  </div>

                  {/* Right: Rights & Interactive Document Checklist */}
                  <div className="lg:col-span-7 flex flex-col justify-between gap-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="p-3.5 rounded-2xl bg-red-50/70 border border-red-100">
                        <span className="text-[10px] font-black text-[#990000] uppercase tracking-wider block">SGK 5510/5-b Primi</span>
                        <p className="text-sm font-black text-slate-900 mt-0.5">%100 İESÜ Tarafından Ödenir</p>
                        <p className="text-[11px] text-slate-600 mt-0.5">İş kazası ve meslek hastalığı sigortası üniversite güvencesindedir.</p>
                      </div>
                      <div className="p-3.5 rounded-2xl bg-blue-50/70 border border-blue-100">
                        <span className="text-[10px] font-black text-blue-800 uppercase tracking-wider block">3308 Sayılı Kanun Ücreti</span>
                        <p className="text-sm font-black text-slate-900 mt-0.5">Net Asgari Ücretin En Az %30&apos;u</p>
                        <p className="text-[11px] text-slate-600 mt-0.5">{assistType === 'gonullu' ? 'Gönüllü stajda ücret işletme politikasına göre belirlenir.' : '20+ çalışanlı işletmelerde yasal stajyer ücreti zorunludur.'}</p>
                      </div>
                    </div>

                    <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/90">
                      <div className="flex items-center justify-between mb-2.5">
                        <span className="text-xs font-black text-slate-900">Evrak Hazırlık Kontrol Listem</span>
                        <span className="text-[11px] font-black text-[#990000] bg-red-50 px-2.5 py-0.5 rounded-full border border-red-100">
                          {readyDocsCount} / {docChecklistItems.length} Hazır
                        </span>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {docChecklistItems.map((item) => (
                          <label key={item.id} className={`flex items-start gap-2 p-2.5 rounded-xl border text-[11px] font-bold cursor-pointer transition ${checkedDocs[item.id] ? 'bg-emerald-50 border-emerald-200 text-emerald-900' : 'bg-white border-slate-200 text-slate-700 hover:border-slate-300'}`}>
                            <input
                              type="checkbox"
                              checked={Boolean(checkedDocs[item.id])}
                              onChange={() => setCheckedDocs(prev => ({ ...prev, [item.id]: !prev[item.id] }))}
                              className="mt-0.5 accent-[#990000] cursor-pointer"
                            />
                            <span className={checkedDocs[item.id] ? 'line-through opacity-75' : ''}>{item.label}</span>
                          </label>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 md:gap-10">
              <div className="lg:col-span-8 space-y-8">
                <div className="flex items-center gap-3">
                  <div className="w-3 h-8 bg-[#990000] rounded-full"></div>
                  <div>
                    <h2 className="text-2xl font-black text-slate-900 tracking-tight">Yasal Başvuru ve Uygulama Adımları</h2>
                    <p className="text-xs text-slate-500 mt-0.5">3308 Sayılı Mesleki Eğitim Kanunu & 5510 Sayılı Kanunun 5/b Maddesi</p>
                  </div>
                </div>
                
                <div className="space-y-5">
                  {adimlar.map((adim, idx) => (
                    <div key={idx} className="bg-white rounded-2xl p-6 md:p-8 shadow-sm border border-slate-200/80 flex items-start gap-6 hover:shadow-xl hover:border-red-100 transition-all group">
                      <div className="w-14 h-14 rounded-2xl bg-red-50 border border-red-100 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform shadow-inner">
                        {adim.icon}
                      </div>
                      <div>
                        <h3 className="text-lg md:text-xl font-black text-slate-900 mb-2 group-hover:text-[#990000] transition-colors">{adim.title}</h3>
                        <p className="text-slate-600 text-sm font-medium leading-relaxed">{adim.desc}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Sidebar Info Card */}
              <div className="lg:col-span-4">
                <div className="bg-gradient-to-br from-[#990000] via-[#800000] to-[#660000] rounded-3xl p-8 text-white shadow-2xl border border-red-800 sticky top-8 space-y-6">
                  <div className="flex items-center gap-3 border-b border-white/20 pb-4">
                    <ShieldCheck className="text-red-200 shrink-0" size={28} />
                    <div>
                      <h3 className="text-xl font-black tracking-tight text-white">Yasal Mevzuat Notları</h3>
                      <p className="text-[10px] font-extrabold text-red-200 uppercase tracking-widest">3308 & 5510 SK</p>
                    </div>
                  </div>

                  <ul className="space-y-4">
                    <li className="flex items-start gap-3">
                      <CheckCircle className="text-red-200 shrink-0 mt-0.5" size={18} />
                      <span className="text-xs font-semibold text-white/95 leading-relaxed">
                        <b>5510/5-b:</b> Stajyer öğrencilerin iş kazası ve meslek hastalığı sigorta primleri Üniversitemiz Personel Dairesi Başkanlığı tarafından SGK'ya yatırılır.
                      </span>
                    </li>
                    <li className="flex items-start gap-3">
                      <CheckCircle className="text-red-200 shrink-0 mt-0.5" size={18} />
                      <span className="text-xs font-semibold text-white/95 leading-relaxed">
                        <b>GSS Güvencesi:</b> Anne/baba üzerinden sağlık güvencesi bulunmayan öğrencilerin GSS primleri de Üniversitemiz bütçesinden karşılanır.
                      </span>
                    </li>
                    <li className="flex items-start gap-3">
                      <CheckCircle className="text-red-200 shrink-0 mt-0.5" size={18} />
                      <span className="text-xs font-semibold text-white/95 leading-relaxed">
                        <b>3308 Madde 25:</b> İşletmelerde staj yapan öğrencilere net asgari ücretin belirli oranında stajyer ücreti ve İŞKUR İşsizlik Fonu Devlet Katkısı uygulanır.
                      </span>
                    </li>
                  </ul>

                  <div className="pt-6 border-t border-white/20 space-y-2">
                    <p className="text-xs font-extrabold text-red-200 uppercase tracking-wider flex items-center gap-2">
                      <HelpCircle size={14} /> Sorularınız İçin:
                    </p>
                    <a href="mailto:kariyer@esenyurt.edu.tr" className="text-white font-black text-sm hover:underline block truncate">
                      kariyer@esenyurt.edu.tr
                    </a>
                  </div>
                </div>
              </div>
            </div>
            </div>
          )}

          {/* TAB: RESMÎ BELGELER */}
          {activeTab === 'belgeler' && (
            <div className="animate-fade-in max-w-4xl mx-auto space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-2.5 h-8 bg-[#990000] rounded-full shrink-0"></div>
                  <div>
                    <h2 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white tracking-tight">Resmî Formlar ve Belgeler</h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      İstanbul Esenyurt Üniversitesi Kariyer Geliştirme Merkezi resmî sunucusundan doğrudan güncel PDF &amp; DOCX belgeleri
                    </p>
                  </div>
                </div>
                <a
                  href={OFFICIAL_KGM_FORMS_PAGE_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="ui-press inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-red-50 dark:bg-rose-950/60 hover:bg-red-100 dark:hover:bg-rose-900/60 text-[#990000] dark:text-rose-300 border border-red-200/80 dark:border-rose-800/60 text-xs font-black shrink-0"
                >
                  esenyurt.edu.tr Resmî Sayfa <ExternalLink size={13} className="shrink-0" />
                </a>
              </div>

              <div className="bg-white dark:bg-[#131c31] rounded-3xl border border-slate-200/80 dark:border-slate-800 shadow-xs overflow-hidden divide-y divide-slate-100 dark:divide-slate-800">
                {dokumanlar.map((doc) => (
                  <div key={doc.id} className="flex flex-col sm:flex-row items-start sm:items-center justify-between p-5 sm:p-6 hover:bg-red-50/30 dark:hover:bg-slate-800/40 transition-colors gap-4 group">
                    <div className="flex items-center gap-4 min-w-0">
                      <div className="w-11 h-11 rounded-2xl bg-red-50 dark:bg-rose-950/60 border border-red-100 dark:border-rose-900/60 flex items-center justify-center text-[#990000] dark:text-rose-400 shrink-0">
                        <FileText size={20} />
                      </div>
                      <div className="min-w-0">
                        <h4 className="font-extrabold text-sm sm:text-base text-slate-900 dark:text-white mb-0.5 group-hover:text-[#990000] dark:group-hover:text-rose-400 transition-colors">
                          {doc.title}
                        </h4>
                        <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold text-slate-500 dark:text-slate-400">
                          <span className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-black uppercase">
                            {doc.ext}
                          </span>
                          <span className="tabular-figures">{doc.size}</span>
                          <span>•</span>
                          <span>{doc.category}</span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 w-full sm:w-auto flex-wrap shrink-0">
                      {doc.isForm1 && (
                        <button 
                          type="button"
                          onClick={() => setIsForm1ModalOpen(true)}
                          className="ui-press px-3.5 py-2.5 rounded-xl bg-[#990000] text-white font-black text-xs hover:bg-red-800 flex items-center gap-1.5 cursor-pointer shadow-sm"
                        >
                          <Plus size={14} className="shrink-0" /> Dijital Başvuru Yap
                        </button>
                      )}

                      <a
                        href={doc.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        download
                        className="ui-press inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 font-black text-xs shadow-2xs"
                      >
                        <Download size={14} className="shrink-0" /> Resmî {doc.ext} İndir
                      </a>
                    </div>
                  </div>
                ))}
              </div>

              <div className="bg-slate-50 dark:bg-slate-900/70 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                <p className="text-xs text-slate-600 dark:text-slate-300 font-medium leading-relaxed">
                  Tüm belgeler doğrudan <strong>esenyurt.edu.tr</strong> sunucusundan orijinal imzaya hazır resmî şablon olarak açılır. Dijital staj defterinizi doldurmak için defter sekmesine geçebilirsiniz.
                </p>
                <button
                  type="button"
                  onClick={() => setActiveTab('defter')}
                  className="ui-press px-4 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 text-xs font-black flex items-center gap-1.5 shrink-0 cursor-pointer"
                >
                  <BookOpen size={14} className="text-[#990000] dark:text-rose-400 shrink-0" /> Dijital Staj Defteri
                </button>
              </div>
            </div>
          )}

          {/* TAB: STAJ & KOMİSYON TAKİBİ */}
          {activeTab === 'takip' && (
            <div className="space-y-8 animate-fade-in">
              <div className="flex items-center justify-between flex-wrap gap-4 border-b border-slate-200 pb-5">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse"></span>
                    <span className="text-xs font-black uppercase text-emerald-700 tracking-wider">Aktif Staj Dosyası</span>
                  </div>
                  <h2 className="text-2xl font-black text-slate-900 mt-1">Staj & Fakülte Komisyon Takip Kartı</h2>
                </div>
                <div className="flex items-center gap-2">
                  <span className="px-3.5 py-1.5 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl text-xs font-black flex items-center gap-1.5">
                    <CheckCircle2 size={15} className="text-emerald-600" /> {internshipStatus?.status || (internshipLoading ? 'Yükleniyor…' : 'Henüz staj kaydı yok')}
                  </span>
                </div>
              </div>

              {/* 3308 Sayılı Kanun Şeffaf Stajyer Güvencesi Rozetleri & Bilgilendirme */}
              <div className="bg-gradient-to-r from-blue-900/10 via-slate-900/5 to-emerald-900/10 p-5 rounded-2xl border border-blue-200/80 shadow-xs flex flex-col md:flex-row items-start md:items-center justify-between gap-4" data-testid="staj-panel-3308-banner">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-xl bg-blue-900 text-white flex items-center justify-center font-black shrink-0">
                    <ShieldCheck size={22} />
                  </div>
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <h4 className="text-xs font-black text-slate-900">
                        3308 Sayılı Kanun Şeffaf Stajyer Güvencesi
                      </h4>
                      <span className="px-2 py-0.5 bg-blue-100 text-blue-900 rounded-md text-[10px] font-black">
                        Mevzuat Koruma Kalkanı
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-600 font-medium mt-0.5">
                      Öğrencilerimiz bedava ve güvencesiz staj sömürüsünden yasal olarak korunmaktadır.
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 flex-wrap">
                  <span className="px-2.5 py-1 bg-white text-blue-900 border border-blue-200 rounded-lg text-xs font-black shadow-xs flex items-center gap-1">
                    ⚖️ 3308 Ücret Güvenceli
                  </span>
                  <span className="px-2.5 py-1 bg-white text-emerald-900 border border-emerald-200 rounded-lg text-xs font-black shadow-xs flex items-center gap-1">
                    🏛️ Üniversite SGK Onaylı
                  </span>
                  <span className="px-2.5 py-1 bg-white text-amber-900 border border-amber-200 rounded-lg text-xs font-black shadow-xs flex items-center gap-1">
                    🍽️ Yol & Yemek Karşılanıyor
                  </span>
                </div>
              </div>

              {/* Status Bento Grid — Gerçek Staj Kaydı Varsa Detay, Yoksa Dürüst Başlatma Rehberi */}
              {!internshipStatus ? (
                <div className="bg-white dark:bg-[#131c31] rounded-3xl p-8 border border-slate-200 dark:border-slate-800 shadow-sm text-center space-y-4">
                  <div className="w-14 h-14 rounded-2xl bg-red-50 dark:bg-rose-950/50 text-[#990000] dark:text-rose-400 flex items-center justify-center mx-auto">
                    <Briefcase size={28} />
                  </div>
                  <div className="max-w-lg mx-auto">
                    <h3 className="text-lg font-black text-slate-900 dark:text-white">Henüz Aktif Staj Başvurun Bulunmuyor</h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5 leading-relaxed">
                      Zorunlu veya gönüllü stajın için Form-1 başvurunu oluştur; Bölüm Komisyonu onayı ve Rektörlük 5510/5-b SGK tescilini buradan adım adım takip et.
                    </p>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 max-w-2xl mx-auto pt-2 text-left">
                    {[
                      { step: '1', label: 'Form-1 Oluştur' },
                      { step: '2', label: 'Komisyon Onayı' },
                      { step: '3', label: 'SGK 5510 Tescil' },
                      { step: '4', label: 'Dijital Defter' }
                    ].map(s => (
                      <div key={s.step} className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/70 dark:border-slate-700">
                        <span className="text-[10px] font-black text-[#990000] dark:text-rose-400">ADIM {s.step}</span>
                        <p className="text-xs font-bold text-slate-800 dark:text-slate-100 mt-0.5">{s.label}</p>
                      </div>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={() => setIsForm1ModalOpen(true)}
                    className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-[#990000] hover:bg-red-800 text-white text-xs font-black shadow-md transition cursor-pointer"
                  >
                    <Plus size={15} /> Form-1 Staj Başvurusu Başlat
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  <div className="bg-white dark:bg-[#131c31] rounded-2xl p-6 border border-slate-200/90 dark:border-slate-800 shadow-sm space-y-4">
                    <div className="w-12 h-12 rounded-xl bg-red-50 text-[#990000] flex items-center justify-center">
                      <Building2 size={24} />
                    </div>
                    <div>
                      <span className="text-[10px] font-black uppercase text-slate-400 tracking-wider">Kabul Edilen Kurum</span>
                      <h3 className="text-lg font-black text-slate-900 dark:text-white mt-0.5">{internshipStatus.company || '—'}</h3>
                      <p className="text-xs font-bold text-slate-500 mt-1">{internshipStatus.role || '3308 / 5510 Staj'}</p>
                    </div>
                    <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs font-bold text-slate-600 dark:text-slate-300">
                      <span>Staj Süresi:</span>
                      <span className="text-[#990000] font-black">{internshipStatus.duration || '—'}</span>
                    </div>
                  </div>

                  <div className="bg-white dark:bg-[#131c31] rounded-2xl p-6 border border-slate-200/90 dark:border-slate-800 shadow-sm space-y-4">
                    <div className="w-12 h-12 rounded-xl bg-purple-50 text-purple-700 flex items-center justify-center">
                      <UserCheck size={24} />
                    </div>
                    <div>
                      <span className="text-[10px] font-black uppercase text-slate-400 tracking-wider">Staj Komisyonu</span>
                      <h3 className="text-lg font-black text-slate-900 dark:text-white mt-0.5">{internshipStatus.advisor || 'Bölüm Staj Komisyonu'}</h3>
                      <p className="text-xs font-bold text-emerald-600 mt-1">✓ {internshipStatus.status || 'İnceleme Sürecinde'}</p>
                    </div>
                    <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs font-bold text-slate-600 dark:text-slate-300">
                      <span>Başvuru Tarihi:</span>
                      <span className="text-slate-900 dark:text-white font-black">{internshipStatus.approvedDate || '—'}</span>
                    </div>
                  </div>

                  <div className="bg-white dark:bg-[#131c31] rounded-2xl p-6 border border-slate-200/90 dark:border-slate-800 shadow-sm space-y-4">
                    <div className="w-12 h-12 rounded-xl bg-blue-50 text-blue-700 flex items-center justify-center">
                      <ShieldCheck size={24} />
                    </div>
                    <div>
                      <span className="text-[10px] font-black uppercase text-slate-400 tracking-wider">SGK 5510/5-b Güvencesi</span>
                      <h3 className="text-lg font-black text-slate-900 dark:text-white mt-0.5">
                        {internshipStatus.sgkBarcode || 'SGK Tescil Bekliyor'}
                      </h3>
                      <p className="text-xs font-bold text-blue-600 mt-1">✓ Prim İESÜ Rektörlüğü Tarafından Karşılanır</p>
                    </div>
                    <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs font-bold text-slate-600 dark:text-slate-300">
                      <span>SGK Statüsü:</span>
                      <span className="text-emerald-700 font-black">{internshipStatus.sgkStatus || 'Beklemede'}</span>
                    </div>
                  </div>
                </div>
              )}

              {/* Action Banner */}
              <div className="bg-gradient-to-r from-slate-900 via-slate-800 to-slate-950 rounded-2xl p-6 text-white flex flex-col sm:flex-row items-center justify-between gap-4 shadow-xl">
                <div>
                  <h4 className="font-black text-base">Dijital Staj Defterinizi Hazırladınız mı?</h4>
                  <p className="text-xs text-slate-300 mt-1">
                    Stajınız süresince günlük çalışmalarınızı sisteme girin, yetkinliklerinizi belgeleyin ve komisyon onayına sunun.
                  </p>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <button 
                    onClick={() => setActiveTab('defter')}
                    className="px-5 py-2.5 bg-[#990000] hover:bg-red-800 text-white rounded-xl text-xs font-black transition cursor-pointer shadow-md flex items-center gap-2"
                  >
                    <BookOpen size={15} />
                    <span>Dijital Defteri Aç</span>
                  </button>
                  {internshipStatus?.sgkBarcode && (
                    <button 
                      onClick={handleDownloadSGKDeclarationPdf}
                      className="px-4 py-2.5 bg-white text-slate-900 hover:bg-slate-100 rounded-xl text-xs font-black transition cursor-pointer flex items-center gap-1.5"
                    >
                      <Barcode size={15} />
                      <span>SGK Bildirgesi İndir</span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* TAB: DİJİTAL STAJ DEFTERİ */}
          {activeTab === 'defter' && (
            internshipStatus ? (
              <DigitalInternshipNotebook 
                internship={internshipStatus?.raw || internshipStatus}
                onUpdateInternship={handleUpdateInternship}
                currentUser={effectiveCurrentUser}
                isAdvisorOrAdmin={isStaffOrAdmin}
              />
            ) : (
              <div className="bg-white dark:bg-[#131c31] rounded-3xl p-10 border border-slate-200 dark:border-slate-800 shadow-sm text-center space-y-4">
                <BookOpen size={36} className="mx-auto text-[#990000]" />
                <h3 className="text-lg font-black text-slate-900 dark:text-white">Dijital Staj Defteri Kilitli</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto leading-relaxed">
                  Dijital Staj Defteri, Form-1 staj başvurunuz oluşturulduktan sonra aktif hale gelir.
                </p>
                <button
                  type="button"
                  onClick={() => setIsForm1ModalOpen(true)}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#990000] hover:bg-red-800 text-white text-xs font-black cursor-pointer"
                >
                  <Plus size={14} /> Form-1 Başvurusu Oluştur
                </button>
              </div>
            )
          )}

          {/* TAB: BÖLÜM STAJ KOMİSYONU MASASI (Staff/Admin) */}
          {activeTab === 'komisyon' && isStaffOrAdmin && (
            <InternshipCommissionPanel 
              internships={internshipsList}
              onUpdateInternship={handleUpdateInternship}
              currentUser={effectiveCurrentUser}
            />
          )}

          {/* TAB: SGK BİLDİRGE MASASI (Admin) */}
          {activeTab === 'sgk_export' && isAdminOnly && (
            <SGKExportPanel 
              internships={internshipsList}
              onUpdateInternship={handleUpdateInternship}
              currentUser={effectiveCurrentUser}
            />
          )}

        </div>
      </div>

      {/* Form-1 Modal */}
      <Form1InternshipModal 
        isOpen={isForm1ModalOpen}
        onClose={() => setIsForm1ModalOpen(false)}
        currentUser={effectiveCurrentUser}
        onSaveInternship={handleSaveForm1Internship}
      />

      {/* SubPanelFooter */}
      <SubPanelFooter setView={setView} />

      {/* Floating Bottom Dock */}
      {setView && (
        <SubPanelFloatingDock 
          currentUser={effectiveCurrentUser} 
          setView={setView} 
          setSelectedUserId={setSelectedUserId}
          userRole={userRole || 'student'}
          activeTab="jobs"
        />
      )}
    </div>
  );
}
