import React, { useState, useMemo } from 'react';
import {
  Calendar, MapPin, Users, Send, CheckCircle2, Clock,
  Building2, MessageSquare, FileText, ArrowRight
} from 'lucide-react';
import useAppStore from '../../store/useAppStore';
import { IESU_FACULTIES, IESU_MYO } from '../../utils/universityData';

const EVENT_TYPES = [
  'Kariyer Fuarı Standı',
  'Kurumsal Seminer & Söyleşi',
  'Teknik Atölye / Uygulamalı Eğitim',
  'Kampüste Toplu Mülakat Günü',
  'Sektörel Vaka Çalışması Günü'
];

const VENUE_TYPES = [
  'Merkez Kampüs Fuaye Stant Alanı',
  'Ana Konferans Salonu',
  'Fakülte / MYO Amfisi',
  'Çevrimiçi (Online Oturum)'
];

export default function CompanyCampusEventsDesk({ currentUser }) {
  const careerFairApplications = useAppStore(state => state.careerFairApplications) || [];
  const setCareerFairApplications = useAppStore(state => state.setCareerFairApplications);
  const adminMessages = useAppStore(state => state.adminMessages) || [];
  const setAdminMessages = useAppStore(state => state.setAdminMessages);
  const addNotification = useAppStore(state => state.addNotification);

  const companyId = currentUser?.uid || currentUser?.id || 'company_self';
  const companyName = currentUser?.companyName || currentUser?.name || 'Kurumsal İş Ortağı';
  const sector = currentUser?.sector || 'Kurumsal Sektör';

  const [subTab, setSubTab] = useState('events'); // 'events' | 'kgm_messages'
  const [form, setForm] = useState({
    eventType: EVENT_TYPES[0],
    venueType: VENUE_TYPES[0],
    targetDepts: 'Tüm Fakülte ve MYO Öğrencileri',
    preferredDate: '',
    repCount: '2',
    contactName: currentUser?.authorizedPerson || currentUser?.name || '',
    notes: ''
  });

  const [msgForm, setMsgForm] = useState({
    subject: '',
    message: ''
  });

  const myFairApps = useMemo(() => {
    const lowName = companyName.toLocaleLowerCase('tr-TR');
    return careerFairApplications.filter(a =>
      a?.companyId === companyId ||
      String(a?.companyName || '').toLocaleLowerCase('tr-TR') === lowName
    );
  }, [careerFairApplications, companyId, companyName]);

  const myAdminMessages = useMemo(() => {
    const lowName = companyName.toLocaleLowerCase('tr-TR');
    return adminMessages.filter(m =>
      m?.senderId === companyId ||
      String(m?.sender || m?.companyName || '').toLocaleLowerCase('tr-TR') === lowName
    );
  }, [adminMessages, companyId, companyName]);

  const deptOptions = useMemo(() => {
    const faculties = (Array.isArray(IESU_FACULTIES) ? IESU_FACULTIES : []).map(f => f?.name).filter(Boolean);
    const myos = (Array.isArray(IESU_MYO) ? IESU_MYO : []).map(m => m?.name).filter(Boolean);
    return ['Tüm Fakülte ve MYO Öğrencileri', ...faculties, ...myos];
  }, []);

  const handleSubmitEventRequest = (e) => {
    e.preventDefault();
    if (!form.notes.trim()) {
      window.toast?.error?.('Lütfen etkinlik kapsamını ve talebinizi kısaca belirtin.');
      return;
    }
    const newApp = {
      id: `FAIR-${Date.now()}`,
      companyId,
      companyName,
      sector,
      contactName: form.contactName.trim() || companyName,
      contactEmail: currentUser?.email || '',
      contactPhone: currentUser?.phone || '',
      date: new Date().toLocaleDateString('tr-TR'),
      status: 'Beklemede',
      tableNumber: '',
      answers: {
        eventType: form.eventType,
        venueType: form.venueType,
        targetDepts: form.targetDepts,
        preferredDate: form.preferredDate || 'Koordinatörlük Takvimine Uygun',
        repCount: form.repCount,
        notes: form.notes.trim()
      }
    };
    setCareerFairApplications?.([newApp, ...careerFairApplications]);
    addNotification?.({
      id: `NOTIF-${Date.now()}`,
      type: 'info',
      title: 'Yeni Kampüs Etkinliği Talebi',
      message: `${companyName} — ${form.eventType} başvurusu Kariyer Geliştirme Koordinatörlüğü onayına iletildi.`
    });
    setForm(prev => ({ ...prev, preferredDate: '', notes: '' }));
    window.toast?.success?.('Kampüs etkinliği / Kariyer Günü talebiniz Kariyer Geliştirme Koordinatörlüğüne iletildi.');
  };

  const handleSubmitKgmMessage = (e) => {
    e.preventDefault();
    if (!msgForm.subject.trim() || !msgForm.message.trim()) {
      window.toast?.error?.('Lütfen konu ve mesaj metnini eksiksiz doldurun.');
      return;
    }
    const newMsg = {
      id: `ADM-MSG-${Date.now()}`,
      senderId: companyId,
      sender: companyName,
      companyName,
      senderRole: 'Firma',
      email: currentUser?.email || '',
      subject: msgForm.subject.trim(),
      message: msgForm.message.trim(),
      date: new Date().toLocaleString('tr-TR', { dateStyle: 'short', timeStyle: 'short' }),
      status: 'Beklemede',
      reply: ''
    };
    setAdminMessages?.([newMsg, ...adminMessages]);
    setMsgForm({ subject: '', message: '' });
    window.toast?.success?.('Kurumsal yazışmanız Kariyer Geliştirme Koordinatörlüğüne iletildi.');
  };

  return (
    <div className="space-y-5 animate-fade-in">
      {/* Kompakt Kurumsal Başlık */}
      <div className="bg-white dark:bg-[#131c31] rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 sm:p-5 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <span className="inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider text-[#0A2342] dark:text-sky-300 bg-blue-50 dark:bg-blue-950/60 px-2.5 py-0.5 rounded-full border border-blue-200/70 dark:border-blue-800/50 mb-1">
            <Calendar size={11} /> Kampüs İş Birliği & Etkinlik Masası
          </span>
          <h2 className="text-base sm:text-lg font-black text-slate-900 dark:text-white tracking-tight">
            Kariyer Günü, Kurumsal Seminer & KGM Yazışma
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 font-medium mt-0.5">
            İESÜ yerleşkesinde stant, seminer, mülakat günü veya teknik atölye planlayın; onay ve stant atamalarını canlı izleyin.
          </p>
        </div>

        <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-xl shrink-0">
          <button
            type="button"
            onClick={() => setSubTab('events')}
            className={`px-3 py-1.5 rounded-lg text-xs font-black transition cursor-pointer ${
              subTab === 'events' ? 'bg-[#0A2342] text-white shadow-xs' : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            Etkinlik & Fuar ({myFairApps.length})
          </button>
          <button
            type="button"
            onClick={() => setSubTab('kgm_messages')}
            className={`px-3 py-1.5 rounded-lg text-xs font-black transition cursor-pointer ${
              subTab === 'kgm_messages' ? 'bg-[#0A2342] text-white shadow-xs' : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            KGM Yazışma ({myAdminMessages.length})
          </button>
        </div>
      </div>

      {subTab === 'events' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Yeni Talep Formu */}
          <form onSubmit={handleSubmitEventRequest} className="lg:col-span-7 bg-white dark:bg-[#131c31] rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 shadow-xs space-y-4">
            <div className="border-b border-slate-100 dark:border-slate-800 pb-3">
              <h3 className="text-sm font-black text-slate-900 dark:text-white">Yeni Kampüs Etkinliği / Stant Talebi</h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">Talebiniz doğrudan KGM Personel ve Koordinatörlük onay ekranına iletilir.</p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">Etkinlik Türü</label>
                <select
                  value={form.eventType}
                  onChange={e => setForm({ ...form, eventType: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-900 dark:text-white outline-none"
                >
                  {EVENT_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">Tercih Edilen Alan</label>
                <select
                  value={form.venueType}
                  onChange={e => setForm({ ...form, venueType: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-900 dark:text-white outline-none"
                >
                  {VENUE_TYPES.map(v => <option key={v} value={v}>{v}</option>)}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-2">
                <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">Hedef Fakülte / MYO</label>
                <select
                  value={form.targetDepts}
                  onChange={e => setForm({ ...form, targetDepts: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-900 dark:text-white outline-none"
                >
                  {deptOptions.map(d => <option key={d} value={d}>{d}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">Katılımcı Temsilci</label>
                <input
                  type="number"
                  min="1"
                  max="20"
                  value={form.repCount}
                  onChange={e => setForm({ ...form, repCount: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-900 dark:text-white outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">Firma Yetkilisi Ad Soyad</label>
                <input
                  type="text"
                  value={form.contactName}
                  onChange={e => setForm({ ...form, contactName: e.target.value })}
                  placeholder="İK veya Teknik Yönetici Adı"
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-900 dark:text-white outline-none"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">Tercih Edilen Tarih</label>
                <input
                  type="date"
                  value={form.preferredDate}
                  onChange={e => setForm({ ...form, preferredDate: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-900 dark:text-white outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">Etkinlik İçeriği & Teknik İhtiyaçlar *</label>
              <textarea
                rows={3}
                value={form.notes}
                onChange={e => setForm({ ...form, notes: e.target.value })}
                placeholder="Örn: Yazılım ve Endüstri Mühendisliği 3. ve 4. sınıf öğrencilerine yönelik staj bilgilendirme semineri ve mülakat oturumu..."
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-900 dark:text-white outline-none leading-relaxed"
              />
            </div>

            <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex justify-end">
              <button
                type="submit"
                className="px-5 py-2.5 rounded-xl bg-[#0A2342] hover:bg-blue-950 text-white text-xs font-black transition shadow-sm flex items-center gap-2 cursor-pointer"
              >
                <Send size={14} /> Koordinatörlük Onayına Gönder
              </button>
            </div>
          </form>

          {/* Canlı Talep & Stant Takibi */}
          <div className="lg:col-span-5 bg-white dark:bg-[#131c31] rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 shadow-xs space-y-3">
            <h3 className="text-sm font-black text-slate-900 dark:text-white border-b border-slate-100 dark:border-slate-800 pb-3">
              Başvurularım & Stant Atamaları ({myFairApps.length})
            </h3>
            {myFairApps.length === 0 ? (
              <div className="py-8 text-center text-xs text-slate-400">
                Henüz kampüs etkinliği veya Kariyer Fuarı talebiniz bulunmuyor.
              </div>
            ) : (
              <div className="space-y-2.5 max-h-[420px] overflow-y-auto no-scrollbar">
                {myFairApps.map(app => (
                  <div key={app.id} className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700 space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-black text-slate-900 dark:text-white truncate">
                        {app.answers?.eventType || 'Kariyer Fuarı / Etkinlik'}
                      </span>
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-black shrink-0 ${
                        app.status === 'Onaylandı'
                          ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300'
                          : app.status === 'Reddedildi'
                            ? 'bg-rose-100 text-rose-800'
                            : 'bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300'
                      }`}>
                        {app.status || 'Beklemede'}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      {app.answers?.venueType || 'Merkez Kampüs'} • {app.answers?.preferredDate || app.date}
                    </p>
                    {app.tableNumber && (
                      <div className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-[11px] font-black text-emerald-800 dark:text-emerald-300">
                        <MapPin size={12} /> Atanan Stant / Salon: {app.tableNumber}
                      </div>
                    )}
                    {app.answers?.notes && (
                      <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-snug pt-1">{app.answers.notes}</p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <form onSubmit={handleSubmitKgmMessage} className="lg:col-span-6 bg-white dark:bg-[#131c31] rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 shadow-xs space-y-4">
            <div className="border-b border-slate-100 dark:border-slate-800 pb-3">
              <h3 className="text-sm font-black text-slate-900 dark:text-white">Kariyer Geliştirme Koordinatörlüğüne Resmî Mesaj</h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">Protokol, stajyer kontenjanı, özel mülakat salonu veya akademik iş birliği taleplerinizi iletin.</p>
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">Konu *</label>
              <input
                type="text"
                value={msgForm.subject}
                onChange={e => setMsgForm({ ...msgForm, subject: e.target.value })}
                placeholder="Örn: 2026 Yaz Dönemi 15 Kişilik Mühendislik Staj Kontenjanı"
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-900 dark:text-white outline-none"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">Mesajınız *</label>
              <textarea
                rows={4}
                value={msgForm.message}
                onChange={e => setMsgForm({ ...msgForm, message: e.target.value })}
                placeholder="Kurumsal talebinizin detaylarını yazın..."
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-900 dark:text-white outline-none leading-relaxed"
              />
            </div>
            <div className="flex justify-end pt-2 border-t border-slate-100 dark:border-slate-800">
              <button
                type="submit"
                className="px-5 py-2.5 rounded-xl bg-[#0A2342] hover:bg-blue-950 text-white text-xs font-black transition shadow-sm flex items-center gap-2 cursor-pointer"
              >
                <Send size={14} /> Mesajı Gönder
              </button>
            </div>
          </form>

          <div className="lg:col-span-6 bg-white dark:bg-[#131c31] rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 shadow-xs space-y-3">
            <h3 className="text-sm font-black text-slate-900 dark:text-white border-b border-slate-100 dark:border-slate-800 pb-3">
              KGM Yazışma & Yanıt Takibi ({myAdminMessages.length})
            </h3>
            {myAdminMessages.length === 0 ? (
              <div className="py-8 text-center text-xs text-slate-400">
                Henüz KGM koordinatörlüğüne gönderilmiş kurumsal mesajınız bulunmuyor.
              </div>
            ) : (
              <div className="space-y-3 max-h-[420px] overflow-y-auto no-scrollbar">
                {myAdminMessages.map(m => (
                  <div key={m.id} className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-black text-slate-900 dark:text-white">{m.subject}</span>
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-black ${
                        m.status === 'Yanıtlandı' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                      }`}>{m.status || 'Beklemede'}</span>
                    </div>
                    <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed">{m.message}</p>
                    {m.reply && (
                      <div className="p-2.5 rounded-lg bg-blue-50 dark:bg-blue-950/40 border border-blue-200/70 dark:border-blue-800/50 text-[11px] text-[#0A2342] dark:text-blue-200">
                        <span className="font-black block mb-0.5">Kariyer Geliştirme Koordinatörlüğü Yanıtı:</span>
                        {m.reply}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
