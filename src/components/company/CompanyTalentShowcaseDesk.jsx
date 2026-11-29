import React, { useState, useMemo } from 'react';
import {
  ShieldCheck, GraduationCap, Users, Building2, Briefcase,
  FileSignature, ArrowRight, CheckCircle2, Award
} from 'lucide-react';
import useAppStore from '../../store/useAppStore';
import { IESU_FACULTIES, IESU_MYO, IESU_ENSTITU } from '../../utils/universityData';
import { calculateProtocolStatus } from '../../services/protocolWorkflow';

export default function CompanyTalentShowcaseDesk({
  currentUser,
  onOpenCreateJob,
  onOpenProtocolModal,
  onOpenProfile
}) {
  const students = useAppStore(state => state.students) || [];
  const alumni = useAppStore(state => state.alumni) || [];
  const jobs = useAppStore(state => state.jobs) || [];
  const corporateProtocols = useAppStore(state => state.corporateProtocols) || [];

  const [unitTab, setUnitTab] = useState('faculties'); // 'faculties' | 'myo'

  const companyId = currentUser?.uid || currentUser?.id || 'company_self';
  const companyName = currentUser?.companyName || currentUser?.name || 'Kurumsal İş Ortağı';

  const myProtocols = useMemo(() => {
    const low = companyName.toLocaleLowerCase('tr-TR');
    return corporateProtocols.filter(p =>
      p?.companyId === companyId ||
      String(p?.companyName || '').toLocaleLowerCase('tr-TR') === low
    );
  }, [corporateProtocols, companyId, companyName]);

  const activeProtocol = useMemo(
    () => myProtocols.find(p => calculateProtocolStatus(p) === 'ACTIVE') || myProtocols[0] || null,
    [myProtocols]
  );

  const myActiveJobsCount = useMemo(() => {
    const low = companyName.toLocaleLowerCase('tr-TR');
    return jobs.filter(j =>
      (j?.companyId === companyId || String(j?.company || j?.companyName || '').toLocaleLowerCase('tr-TR') === low) &&
      j?.status !== 'Reddedildi'
    ).length;
  }, [jobs, companyId, companyName]);

  const profileReady = Boolean(currentUser?.name && (currentUser?.email || currentUser?.sector));
  const protocolReady = Boolean(activeProtocol && calculateProtocolStatus(activeProtocol) === 'ACTIVE');
  const jobsReady = myActiveJobsCount > 0;

  const unitCards = useMemo(() => {
    const source = unitTab === 'myo'
      ? (Array.isArray(IESU_MYO) ? IESU_MYO : [])
      : (Array.isArray(IESU_FACULTIES) ? IESU_FACULTIES : []);
    return source.map((unit) => {
      const unitName = unit?.name || 'Akademik Birim';
      const deptList = Array.isArray(unit?.departments) ? unit.departments : [];
      const deptLower = deptList.map(d => String(d).toLocaleLowerCase('tr-TR'));
      const matchedStudents = students.filter(s => {
        const sd = String(s?.department || '').toLocaleLowerCase('tr-TR');
        const sf = String(s?.faculty || '').toLocaleLowerCase('tr-TR');
        return sf === unitName.toLocaleLowerCase('tr-TR') || deptLower.some(d => sd && (sd.includes(d) || d.includes(sd)));
      });
      const seekingStaj = matchedStudents.filter(s =>
        String(s?.internshipStatus || '').toLocaleLowerCase('tr-TR').includes('arıyor') ||
        String(s?.internshipStatus || '').toLocaleLowerCase('tr-TR').includes('arayış')
      ).length;
      const matchedAlumni = alumni.filter(a => {
        const ad = String(a?.department || '').toLocaleLowerCase('tr-TR');
        return deptLower.some(d => ad && (ad.includes(d) || d.includes(ad)));
      }).length;

      return {
        unitName,
        departments: deptList,
        studentCount: matchedStudents.length,
        seekingStajCount: seekingStaj,
        alumniCount: matchedAlumni
      };
    });
  }, [unitTab, students, alumni]);

  return (
    <div className="space-y-5 animate-fade-in">
      {/* Doğrulanmış Sanayi Ortağı Vitrini */}
      <div className="bg-gradient-to-r from-slate-950 via-[#0A2342] to-blue-950 text-white rounded-2xl p-5 shadow-md border border-blue-800/40">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/15 border border-white/20 text-[10px] font-black uppercase tracking-wider text-sky-200">
                <ShieldCheck size={12} /> {protocolReady ? 'İESÜ Doğrulanmış Sanayi Ortağı' : 'Kurumsal İşveren Vitrini'}
              </span>
              {activeProtocol?.protocolCode && (
                <span className="text-[10px] font-mono font-bold text-emerald-300 bg-emerald-500/20 px-2 py-0.5 rounded-full border border-emerald-400/30">
                  {activeProtocol.protocolCode}
                </span>
              )}
            </div>
            <h2 className="text-lg sm:text-xl font-black tracking-tight">{companyName}</h2>
            <p className="text-xs text-blue-100/80 max-w-2xl">
              KVKK kapsamında anonimleştirilmiş İESÜ fakülte ve MYO yetenek dağılımını inceleyin; ilgili birime doğrudan ilan açın veya 3308 staj kontenjanı tanımlayın.
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0 flex-wrap">
            <button
              type="button"
              onClick={onOpenProfile}
              className="px-4 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-white border border-white/20 text-xs font-bold transition cursor-pointer"
            >
              Vitrin Profilim
            </button>
            <button
              type="button"
              onClick={() => onOpenProtocolModal?.('Tüm Fakülte ve MYO Programları')}
              className="px-4 py-2 rounded-xl bg-white text-[#0A2342] hover:bg-blue-50 text-xs font-black transition shadow-sm cursor-pointer flex items-center gap-1.5"
            >
              <FileSignature size={14} /> 3308 Protokol Talebi
            </button>
          </div>
        </div>

        {/* 3 Aşamalı Kurumsal Doğrulama Şeridi */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 mt-4 pt-4 border-t border-white/10">
          {[
            { ok: profileReady, title: '1. Kurumsal Profil', sub: profileReady ? 'Kurumsal kimlik tanımlı' : 'Firma bilgilerinizi tamamlayın' },
            { ok: protocolReady, title: '2. KGM Sanayi Protokolü', sub: protocolReady ? `Aktif Kontenjan: ${activeProtocol?.committedQuota ?? 0}` : 'Protokol onayı bekleniyor / talep açın' },
            { ok: jobsReady, title: '3. Aktif Staj & İş İlanı', sub: jobsReady ? `${myActiveJobsCount} aktif ilan yayında` : 'İlk yetenek ilanınızı yayınlayın' }
          ].map((step, i) => (
            <div key={i} className="p-3 rounded-xl bg-white/10 border border-white/10 flex items-center gap-2.5">
              <CheckCircle2 size={16} className={step.ok ? 'text-emerald-300 shrink-0' : 'text-slate-400 shrink-0'} />
              <div className="min-w-0">
                <p className="text-xs font-black text-white truncate">{step.title}</p>
                <p className="text-[10px] text-blue-100/80 truncate">{step.sub}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Fakülte / MYO Yetenek Havuzu */}
      <div className="bg-white dark:bg-[#131c31] rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-3">
          <div>
            <h3 className="text-sm font-black text-slate-900 dark:text-white">İESÜ Akademik Birimler & Yetenek Havuzu (KVKK Uyumlu)</h3>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              {(Array.isArray(IESU_FACULTIES) ? IESU_FACULTIES.length : 0)} Fakülte • {(Array.isArray(IESU_MYO) ? IESU_MYO.length : 0)} Meslek Yüksekokulu • {(Array.isArray(IESU_ENSTITU) ? IESU_ENSTITU.length : 0)} Enstitü
            </p>
          </div>
          <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-xl shrink-0">
            <button
              type="button"
              onClick={() => setUnitTab('faculties')}
              className={`px-3 py-1.5 rounded-lg text-xs font-black transition cursor-pointer ${
                unitTab === 'faculties' ? 'bg-[#0A2342] text-white' : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              Fakülteler (Beyaz Yaka)
            </button>
            <button
              type="button"
              onClick={() => setUnitTab('myo')}
              className={`px-3 py-1.5 rounded-lg text-xs font-black transition cursor-pointer ${
                unitTab === 'myo' ? 'bg-[#0A2342] text-white' : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              MYO (Teknik Saha)
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {unitCards.map(u => (
            <div key={u.unitName} className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/80 dark:border-slate-700 flex flex-col justify-between gap-3">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <h4 className="text-xs sm:text-sm font-black text-slate-900 dark:text-white leading-snug">{u.unitName}</h4>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-blue-50 dark:bg-blue-950/60 text-[#0A2342] dark:text-sky-300 border border-blue-200 dark:border-blue-800/50 shrink-0">
                    {u.departments.length} Program
                  </span>
                </div>

                <div className="flex flex-wrap gap-1 mt-2">
                  {u.departments.slice(0, 5).map(d => (
                    <span key={d} className="px-2 py-0.5 rounded-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-[10px] font-semibold text-slate-600 dark:text-slate-300">
                      {d}
                    </span>
                  ))}
                  {u.departments.length > 5 && (
                    <span className="px-2 py-0.5 text-[10px] font-bold text-slate-400">+{u.departments.length - 5} bölüm</span>
                  )}
                </div>

                <div className="grid grid-cols-3 gap-2 mt-3 text-center">
                  <div className="p-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800">
                    <span className="block text-sm font-black text-slate-900 dark:text-white">{u.studentCount}</span>
                    <span className="block text-[9px] font-bold text-slate-400 uppercase">Öğrenci</span>
                  </div>
                  <div className="p-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800">
                    <span className="block text-sm font-black text-emerald-700 dark:text-emerald-400">{u.seekingStajCount}</span>
                    <span className="block text-[9px] font-bold text-slate-400 uppercase">Staj Adayı</span>
                  </div>
                  <div className="p-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800">
                    <span className="block text-sm font-black text-[#0A2342] dark:text-sky-400">{u.alumniCount}</span>
                    <span className="block text-[9px] font-bold text-slate-400 uppercase">Mezun</span>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2 pt-2 border-t border-slate-200/70 dark:border-slate-700">
                <button
                  type="button"
                  onClick={() => onOpenCreateJob?.(u.unitName)}
                  className="flex-1 py-2 px-3 rounded-xl bg-[#0A2342] hover:bg-blue-950 text-white text-[11px] font-black transition cursor-pointer flex items-center justify-center gap-1"
                >
                  <Briefcase size={12} /> Bu Birime İlan Aç
                </button>
                <button
                  type="button"
                  onClick={() => onOpenProtocolModal?.(u.unitName)}
                  className="py-2 px-3 rounded-xl bg-white dark:bg-slate-900 hover:bg-blue-50 dark:hover:bg-slate-800 text-[#0A2342] dark:text-sky-300 border border-slate-200 dark:border-slate-700 text-[11px] font-bold transition cursor-pointer"
                >
                  3308 Kontenjan
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
