import React, { useState, useMemo } from 'react';
import {
  Briefcase, FlaskConical, Plus, CheckCircle2, Users,
  Calendar, Building2, Award, Send
} from 'lucide-react';
import useAppStore from '../../store/useAppStore';
import { IESU_FACULTIES, IESU_MYO } from '../../utils/universityData';

const PROGRAM_TYPES = [
  'TÜBİTAK 2209-B Sanayiye Yönelik Lisans Araştırma Projesi',
  'Sanayi Destekli Bitirme Projesi / Tasarım Konusu',
  'Sektörel Vaka Çalışması & Uygulama Yarışması'
];

export default function CompanyIndustryProjectsDesk({ currentUser }) {
  const researchCalls = useAppStore(state => state.researchCalls) || [];
  const addResearchCall = useAppStore(state => state.addResearchCall);
  const researchCallApplications = useAppStore(state => state.researchCallApplications) || [];
  const updateResearchCallApplicationStatus = useAppStore(state => state.updateResearchCallApplicationStatus);
  const researchLabs = useAppStore(state => state.researchLabs) || [];
  const addNotification = useAppStore(state => state.addNotification);

  const companyId = currentUser?.uid || currentUser?.id || 'company_self';
  const companyName = currentUser?.companyName || currentUser?.name || 'Kurumsal İş Ortağı';

  const [form, setForm] = useState({
    programType: PROGRAM_TYPES[0],
    title: '',
    department: 'Mühendislik ve Mimarlık Fakültesi',
    lead: currentUser?.authorizedPerson || companyName,
    positions: '3',
    deadline: '',
    budget: 'TÜBİTAK 2209-B + Firma Mentorluk & Laboratuvar Desteği',
    summary: ''
  });

  const deptOptions = useMemo(() => [
    ...(Array.isArray(IESU_FACULTIES) ? IESU_FACULTIES : []).map(f => f?.name).filter(Boolean),
    ...(Array.isArray(IESU_MYO) ? IESU_MYO : []).map(m => m?.name).filter(Boolean)
  ], []);

  const myCalls = useMemo(() => {
    const lowName = companyName.toLocaleLowerCase('tr-TR');
    return researchCalls.filter(c =>
      c?.companyId === companyId ||
      String(c?.companyName || c?.organization || '').toLocaleLowerCase('tr-TR') === lowName
    );
  }, [researchCalls, companyId, companyName]);

  const myCallIds = useMemo(() => new Set(myCalls.map(c => c.id)), [myCalls]);
  const myApplicants = useMemo(
    () => researchCallApplications.filter(a => myCallIds.has(a.callId)),
    [researchCallApplications, myCallIds]
  );

  const handleCreateCall = (e) => {
    e.preventDefault();
    if (!form.title.trim() || !form.summary.trim()) {
      window.toast?.error?.('Lütfen proje başlığı ve problem/kapsam tanımını doldurun.');
      return;
    }
    const callPayload = {
      id: `IND-PRJ-${Date.now()}`,
      companyId,
      companyName,
      organization: companyName,
      source: 'company_portal',
      programType: form.programType,
      title: form.title.trim(),
      department: form.department,
      lead: `${form.lead.trim() || companyName} (${companyName})`,
      positions: Number(form.positions) || 2,
      deadline: form.deadline || '30.06.2026',
      budget: form.budget.trim() || 'Sanayi Mentorluk Desteği',
      summary: form.summary.trim(),
      status: 'Aktif',
      createdAt: new Date().toISOString()
    };
    if (typeof addResearchCall === 'function') {
      addResearchCall(callPayload);
    } else {
      useAppStore.setState(s => ({ researchCalls: [callPayload, ...(s.researchCalls || [])] }));
    }
    addNotification?.({
      id: `NOTIF-${Date.now()}`,
      type: 'success',
      title: 'Yeni Sanayi Proje Çağrısı Yayınlandı',
      message: `${companyName}: "${callPayload.title}" projesi İESÜ öğrenci ve akademisyen başvurularına açıldı.`
    });
    setForm(prev => ({ ...prev, title: '', summary: '', deadline: '' }));
    window.toast?.success?.('Sanayi destekli proje çağrınız İESÜ öğrencileri ve akademisyenleriyle paylaşıldı.');
  };

  return (
    <div className="space-y-5 animate-fade-in">
      {/* Kompakt Kurumsal Başlık */}
      <div className="bg-white dark:bg-[#131c31] rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 sm:p-5 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <span className="inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider text-[#0A2342] dark:text-sky-300 bg-blue-50 dark:bg-blue-950/60 px-2.5 py-0.5 rounded-full border border-blue-200/70 dark:border-blue-800/50 mb-1">
            <FlaskConical size={11} /> Üniversite–Sanayi Ar-Ge & Bitirme Projeleri
          </span>
          <h2 className="text-base sm:text-lg font-black text-slate-900 dark:text-white tracking-tight">
            TÜBİTAK 2209-B, Bitirme Projesi & Vaka Çalışması Çağrıları
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 font-medium mt-0.5">
            Gerçek saha problemlerinizi İESÜ öğrencileri ve akademik danışmanlarla ortak proje çağrısına dönüştürün.
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0 text-xs font-black">
          <span className="px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200">
            {myCalls.length} Çağrı
          </span>
          <span className="px-3 py-1.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/60">
            {myApplicants.length} Başvuru
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Yeni Sanayi Proje Çağrısı Formu */}
        <form onSubmit={handleCreateCall} className="lg:col-span-7 bg-white dark:bg-[#131c31] rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 shadow-xs space-y-4">
          <div className="border-b border-slate-100 dark:border-slate-800 pb-3">
            <h3 className="text-sm font-black text-slate-900 dark:text-white">Yeni Sanayi Proje / Vaka Çağrısı Aç</h3>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">Yayınlanan çağrılar doğrudan İESÜ öğrencilerine ve ilgili bölüm akademisyenlerine ulaşır.</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">Program Türü</label>
              <select
                value={form.programType}
                onChange={e => setForm({ ...form, programType: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-900 dark:text-white outline-none"
              >
                {PROGRAM_TYPES.map(p => <option key={p} value={p}>{p}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">Hedef Fakülte / MYO</label>
              <select
                value={form.department}
                onChange={e => setForm({ ...form, department: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-900 dark:text-white outline-none"
              >
                {deptOptions.map(d => <option key={d} value={d}>{d}</option>)}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">Proje / Vaka Başlığı *</label>
            <input
              type="text"
              value={form.title}
              onChange={e => setForm({ ...form, title: e.target.value })}
              placeholder="Örn: Üretim Hattı Verimlilik Takibi İçin Gerçek Zamanlı Sensör İzleme Modülü"
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-900 dark:text-white outline-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">Sanayi Danışmanı</label>
              <input
                type="text"
                value={form.lead}
                onChange={e => setForm({ ...form, lead: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-900 dark:text-white outline-none"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">Öğrenci Kontenjanı</label>
              <input
                type="number"
                min="1"
                max="15"
                value={form.positions}
                onChange={e => setForm({ ...form, positions: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-900 dark:text-white outline-none"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">Son Başvuru</label>
              <input
                type="date"
                value={form.deadline}
                onChange={e => setForm({ ...form, deadline: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-900 dark:text-white outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">Destek / Burs / Altyapı Kapsamı</label>
            <input
              type="text"
              value={form.budget}
              onChange={e => setForm({ ...form, budget: e.target.value })}
              className="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-900 dark:text-white outline-none"
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">Problem Tanımı & Beklenen Çıktılar *</label>
            <textarea
              rows={3}
              value={form.summary}
              onChange={e => setForm({ ...form, summary: e.target.value })}
              placeholder="Çözülmesi hedeflenen teknik veya yönetsel problemi, aranan öğrenci yetkinliklerini ve teslim çıktılarını yazın..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-900 dark:text-white outline-none leading-relaxed"
            />
          </div>

          <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex justify-end">
            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl bg-[#0A2342] hover:bg-blue-950 text-white text-xs font-black transition shadow-sm flex items-center gap-2 cursor-pointer"
            >
              <Plus size={14} /> Proje Çağrısını Yayınla
            </button>
          </div>
        </form>

        {/* Sağ Sütun: Aktif Çağrılar, Gelen Başvurular & İESÜ Laboratuvarları */}
        <div className="lg:col-span-5 space-y-4">
          <div className="bg-white dark:bg-[#131c31] rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 shadow-xs space-y-3">
            <h3 className="text-sm font-black text-slate-900 dark:text-white border-b border-slate-100 dark:border-slate-800 pb-3">
              Yayınladığım Çağrılar ({myCalls.length})
            </h3>
            {myCalls.length === 0 ? (
              <p className="text-xs text-slate-400 text-center py-6">
                Henüz sanayi destekli proje çağrınız bulunmuyor.
              </p>
            ) : (
              <div className="space-y-2.5 max-h-[260px] overflow-y-auto no-scrollbar">
                {myCalls.map(c => (
                  <div key={c.id} className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10px] font-black text-[#0A2342] dark:text-sky-300 uppercase">{c.programType || 'Sanayi Projesi'}</span>
                      <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">{c.status || 'Aktif'}</span>
                    </div>
                    <h4 className="text-xs font-black text-slate-900 dark:text-white mt-1">{c.title}</h4>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">{c.department} • {c.positions} Öğrenci • Son: {c.deadline}</p>
                  </div>
                ))}
              </div>
            )}
          </div>

          {myApplicants.length > 0 && (
            <div className="bg-white dark:bg-[#131c31] rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 shadow-xs space-y-3">
              <h3 className="text-sm font-black text-slate-900 dark:text-white border-b border-slate-100 dark:border-slate-800 pb-3">
                Gelen Proje Başvuruları ({myApplicants.length})
              </h3>
              <div className="space-y-2.5 max-h-[220px] overflow-y-auto no-scrollbar">
                {myApplicants.map(app => (
                  <div key={app.id} className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-black text-slate-900 dark:text-white">{app.applicantName || 'Öğrenci Adayı'}</span>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-100 text-blue-900">{app.status || 'İnceleniyor'}</span>
                    </div>
                    <div className="flex items-center gap-1.5 flex-wrap">
                      {['Mülakata Çağrıldı', 'Kabul Edildi', 'Revize İstendi'].map(st => (
                        <button
                          key={st}
                          type="button"
                          onClick={() => updateResearchCallApplicationStatus?.(app.id, st)}
                          className="px-2.5 py-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:border-[#0A2342] text-[10px] font-bold text-slate-700 dark:text-slate-200 cursor-pointer"
                        >
                          {st}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {researchLabs.length > 0 && (
            <div className="bg-white dark:bg-[#131c31] rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 shadow-xs space-y-2.5">
              <h3 className="text-xs font-black uppercase tracking-wider text-slate-500 dark:text-slate-400">
                İESÜ İş Birliği Yapılabilecek Ar-Ge Laboratuvarları
              </h3>
              <div className="space-y-2">
                {researchLabs.slice(0, 3).map((lab, idx) => (
                  <div key={lab.id || idx} className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800">
                    <p className="text-xs font-bold text-slate-900 dark:text-white">{lab.name}</p>
                    <p className="text-[10px] text-slate-500 dark:text-slate-400">{lab.lead || lab.department || 'İESÜ Araştırma Birimi'}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
