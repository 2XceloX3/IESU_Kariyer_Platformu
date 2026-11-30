import React from 'react';
import {
  Home, CheckCircle2, GraduationCap, Award, Building2, Megaphone, FileSpreadsheet
} from 'lucide-react';
import SafeAvatar from './shared/SafeAvatar';

/**
 * StaffBottomDock — İESÜ Kurumsal Personel Portalına özel, cam kapsül tasarımlı,
 * birleşik squircle geometrili, aktif göstergeli ve yetki duyarlı yüzen alt menü.
 */
export default function StaffBottomDock({
  activeTab = 'feed',
  activeDesk = 'stream',
  onSelectDesk,
  onOpenProfile,
  isProfilePage = false,
  allowedModules = [],
  pendingCount = 0,
  pendingStajCount = 0,
  pendingBizCount = 0,
  staffAvatar = null,
  staffName = 'Personel'
}) {
  const allowedSet = allowedModules instanceof Set ? allowedModules : new Set(allowedModules || []);

  const coreButtons = [
    {
      id: 'stream',
      label: 'Ana Sayfa',
      title: 'Personel Ana Akışı',
      icon: Home,
      badge: 0
    },
    {
      id: 'approvals',
      label: 'Onaylar',
      title: 'Personel Onay & İşlem Kuyruğu',
      icon: CheckCircle2,
      badge: pendingCount
    }
  ];

  const deskButtons = [];
  if (allowedSet.has('students_staj')) {
    deskButtons.push({
      id: 'students_staj',
      label: 'Öğrenci & Staj',
      title: 'Öğrenci & Staj Masası',
      icon: GraduationCap,
      badge: pendingStajCount
    });
  }
  if (allowedSet.has('alumni')) {
    deskButtons.push({
      id: 'alumni',
      label: 'Mezun & MBS',
      title: 'Mezun & MBS Masası',
      icon: Award,
      badge: 0
    });
  }
  if (allowedSet.has('companies_protocols') || allowedSet.has('jobs_applications')) {
    deskButtons.push({
      id: 'companies_jobs',
      label: 'İlan & Firma',
      title: 'Firma, İlan & Protokol Stüdyosu',
      icon: Building2,
      badge: pendingBizCount
    });
  }
  if (allowedSet.has('content')) {
    deskButtons.push({
      id: 'content',
      label: 'İçerik & Duyuru',
      title: 'İçerik & Duyuru Masası',
      icon: Megaphone,
      badge: 0
    });
  }
  if (allowedSet.has('reports_export')) {
    deskButtons.push({
      id: 'reports_export',
      label: 'Rapor & Excel',
      title: 'Rapor, Excel & PDF Merkezi',
      icon: FileSpreadsheet,
      badge: 0
    });
  }

  const isProfileActive = Boolean(isProfilePage);

  const selectDesk = (deskId) => {
    onSelectDesk?.(deskId);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleProfileClick = () => {
    if (onOpenProfile) onOpenProfile();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const renderDockButton = (btn) => {
    const Icon = btn.icon;
    const isActive = !isProfilePage && activeTab === 'feed' && activeDesk === btn.id;
    return (
      <button
        key={btn.id}
        type="button"
        onClick={() => selectDesk(btn.id)}
        aria-label={btn.label}
        title={btn.title}
        aria-current={isActive ? 'page' : undefined}
        className={`group relative w-10 h-10 sm:w-11 sm:h-11 rounded-2xl flex items-center justify-center ui-press cursor-pointer shrink-0 ${
          isActive
            ? 'bg-gradient-to-tr from-slate-900 via-indigo-700 to-blue-600 text-white shadow-[0_6px_16px_-2px_rgba(67,56,202,0.45)] ring-1 ring-inset ring-white/25'
            : 'text-slate-500 dark:text-slate-400 hover:text-indigo-700 dark:hover:text-indigo-200 hover:bg-indigo-50/90 dark:hover:bg-indigo-950/60 ui-hover-scale'
        }`}
      >
        <Icon size={19} strokeWidth={isActive ? 2.4 : 2.05} />
        {btn.badge > 0 && (
          <span
            aria-hidden="true"
            className="tabular-figures absolute -top-1 -right-1 min-w-[17px] h-[17px] px-1 rounded-full bg-rose-600 text-white text-[9px] font-black flex items-center justify-center leading-none ring-2 ring-white dark:ring-[#0f172a] shadow-sm"
          >
            {btn.badge > 99 ? '99+' : btn.badge}
          </span>
        )}
        {isActive && (
          <span
            aria-hidden="true"
            className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 w-3.5 h-0.5 rounded-full bg-indigo-600 dark:bg-indigo-300"
          />
        )}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -top-10 left-1/2 -translate-x-1/2 px-2.5 py-1 rounded-lg bg-slate-950/95 text-white text-[10px] font-bold tracking-wide whitespace-nowrap opacity-0 scale-95 origin-bottom group-hover:opacity-100 group-hover:scale-100 transition-[opacity,transform] duration-[140ms] ease-emil-out shadow-xl border border-white/10 hidden sm:block"
        >
          {btn.label}
        </span>
      </button>
    );
  };

  return (
    <nav
      aria-label="Personel Alt Menüsü"
      data-testid="staff-bottom-dock"
      className="fixed bottom-4 sm:bottom-6 left-1/2 -translate-x-1/2 z-50 max-w-[94vw]"
    >
      <div className="bg-white/92 dark:bg-[#0f172a]/92 backdrop-blur-2xl border border-indigo-200/80 dark:border-indigo-500/35 ring-1 ring-inset ring-white/80 dark:ring-white/10 shadow-[0_14px_40px_-8px_rgba(30,27,75,0.24),0_2px_8px_-2px_rgba(67,56,202,0.14)] dark:shadow-[0_18px_48px_-8px_rgba(2,6,23,0.75)] px-2.5 sm:px-3.5 py-2 rounded-[26px] flex items-center gap-1 sm:gap-1.5 overflow-x-auto no-scrollbar">
        {/* 1. Ana Akış ve Onay Kuyruğu */}
        <div className="flex items-center gap-1 shrink-0">
          {coreButtons.map(renderDockButton)}
        </div>

        {/* İnce Optik Ayırıcı */}
        {deskButtons.length > 0 && (
          <span aria-hidden="true" className="w-px h-6 bg-slate-200/90 dark:bg-slate-700/70 mx-0.5 sm:mx-1 shrink-0" />
        )}

        {/* 2. Yetkili Operasyon Masaları */}
        {deskButtons.length > 0 && (
          <div className="flex items-center gap-1 shrink-0">
            {deskButtons.map(renderDockButton)}
          </div>
        )}

        {/* İnce Optik Ayırıcı */}
        <span aria-hidden="true" className="w-px h-6 bg-slate-200/90 dark:bg-slate-700/70 mx-0.5 sm:mx-1 shrink-0" />

        {/* 3. Personel Profili (Özgün Tam Sayfa Profil) */}
        <button
          type="button"
          onClick={handleProfileClick}
          aria-label="Profilim"
          title="Profilimi Görüntüle"
          aria-current={isProfileActive ? 'page' : undefined}
          className={`group relative w-10 h-10 sm:w-11 sm:h-11 rounded-full flex items-center justify-center bg-white dark:bg-slate-900 border-2 ui-press ui-hover-scale shrink-0 p-0.5 overflow-visible cursor-pointer ${
            isProfileActive
              ? 'border-indigo-600 dark:border-indigo-400 ring-2 ring-indigo-500/40 ring-offset-2 dark:ring-offset-[#0f172a] shadow-md'
              : 'border-indigo-300 dark:border-indigo-500/60 hover:border-indigo-600 dark:hover:border-indigo-400 shadow-xs'
          }`}
        >
          <div className="w-full h-full rounded-full overflow-hidden flex items-center justify-center">
            <SafeAvatar src={staffAvatar} name={staffName} size="xs" alt="Personel Profilim" />
          </div>
          {isProfileActive && (
            <span
              aria-hidden="true"
              className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 w-3.5 h-0.5 rounded-full bg-indigo-600 dark:bg-indigo-300"
            />
          )}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute -top-10 left-1/2 -translate-x-1/2 px-2.5 py-1 rounded-lg bg-slate-950/95 text-white text-[10px] font-bold tracking-wide whitespace-nowrap opacity-0 scale-95 origin-bottom group-hover:opacity-100 group-hover:scale-100 transition-[opacity,transform] duration-[140ms] ease-emil-out shadow-xl border border-white/10 hidden sm:block"
          >
            Profilim
          </span>
        </button>
      </div>
    </nav>
  );
}
