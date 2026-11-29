import React from 'react';
import { render, screen } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import AICVBuilder from '../components/AICVBuilder';
import UserProfile from '../components/UserProfile';
import useAppStore from '../store/useAppStore';

describe('Role-Based CV Builder & Staff-Native Profile', () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
  });

  it('renders Student CV Studio with Staj & GANO structure for student role', () => {
    render(
      <AICVBuilder
        currentUser={{ id: 'stu-1', name: 'Ali Veli', role: 'student', department: 'Bilgisayar Mühendisliği' }}
        userRole="student"
        setView={vi.fn()}
      />
    );
    expect(screen.getByText('Öğrenci Özgeçmiş & Staj CV Stüdyosu')).toBeTruthy();
    expect(screen.getByText('Staj & Deneyim')).toBeTruthy();
    expect(screen.getByText('Eğitim & GANO')).toBeTruthy();
    expect(screen.queryByText(/Özet \(AI\)/i)).toBeNull();
  });

  it('renders Alumni CV Studio with professional experience structure for alumni role', () => {
    render(
      <AICVBuilder
        currentUser={{ id: 'alm-1', name: 'Ayşe Yılmaz', role: 'alumni', department: 'İşletme', graduationYear: '2022' }}
        userRole="alumni"
        setView={vi.fn()}
      />
    );
    expect(screen.getByText('Mezun Profesyonel Özgeçmiş (CV) Stüdyosu')).toBeTruthy();
    expect(screen.getByText('İş Deneyimi')).toBeTruthy();
    expect(screen.getByText('Mezuniyet & Eğitim')).toBeTruthy();
  });

  it('renders Staff Institutional Service CV (Hizmet & Görev Özgeçmişi) for staff role without EuroPass student bloat', () => {
    render(
      <AICVBuilder
        currentUser={{ id: 'stf-1', name: 'Selin Kaya', role: 'staff', staffTitle: 'Staj Uzmanı', department: 'Kariyer Geliştirme Merkezi' }}
        userRole="staff"
        setView={vi.fn()}
      />
    );
    expect(screen.getByText('Kurumsal Personel Hizmet & Görev Özgeçmişi')).toBeTruthy();
    expect(screen.getByText('Personel Kimliği')).toBeTruthy();
    expect(screen.getByText('İdari Görevler')).toBeTruthy();
    expect(screen.queryByText('EuroPass')).toBeNull();
  });

  it('shows employer candidate CV pool redirect instead of personal CV editor for company role', () => {
    render(
      <AICVBuilder
        currentUser={{ id: 'cmp-1', name: 'Aselsan A.Ş.', role: 'company' }}
        userRole="company"
        setView={vi.fn()}
      />
    );
    expect(screen.getByText('ATS Aday Özgeçmiş Havuzunu Aç')).toBeTruthy();
    expect(screen.queryByText('PDF İndir')).toBeNull();
  });

  it('renders Staff-Native Indigo UserProfile without Super Admin CMS links when opened from Staff Portal', () => {
    useAppStore.setState({
      activePortalBranch: 'staff',
      userRole: 'admin',
      currentUser: { id: 'admin_1513', name: 'Kariyer Geliştirme Koordinatörlüğü', role: 'admin', email: 'kariyer@iesu.edu.tr' }
    });
    render(
      <UserProfile
        userId="admin_1513"
        viewerHive="staff"
        previousView="staff"
        currentUser={{ id: 'admin_1513', name: 'Kariyer Geliştirme Koordinatörlüğü', role: 'admin', email: 'kariyer@iesu.edu.tr' }}
        setView={vi.fn()}
        setSelectedUserId={vi.fn()}
      />
    );
    expect(screen.getByText('KURUMSAL PERSONEL HESABI')).toBeTruthy();
    expect(screen.getByText('Hizmet & Görev Özgeçmişi')).toBeTruthy();
    expect(screen.getByText('Personel Çalışma Masaları (Hızlı Geçiş)')).toBeTruthy();
    expect(screen.queryByText('Hızlı Yönetim Komutları')).toBeNull();
  });
});
