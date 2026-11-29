/** @vitest-environment jsdom */
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import React from 'react';
import { render, cleanup } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import JobsAndInternships from '../components/JobsAndInternships';
import StajPanel from '../components/StajPanel';
import ApplicationsPanel from '../components/ApplicationsPanel';
import useAppStore from '../store/useAppStore';

const SUPER_ADMIN_USER = {
  id: 'admin_1513',
  uid: 'admin_1513',
  name: 'Kariyer Geliştirme Koordinatörlüğü',
  role: 'admin',
  email: 'kariyer@iesu.edu.tr',
  department: 'Kariyer Geliştirme Merkezi'
};

const STUDENT_USER = {
  id: 'stu_1001',
  uid: 'stu_1001',
  name: 'Ayşe Demir',
  role: 'student',
  email: 'ayse.demir@esenyurt.edu.tr',
  department: 'Bilgisayar Mühendisliği'
};

const COMPANY_USER = {
  id: 'comp_1001',
  uid: 'comp_1001',
  name: 'Baykar Teknoloji',
  role: 'company',
  email: 'ik@baykartech.com'
};

const SAMPLE_JOBS = [
  {
    id: 'job_active_1',
    title: 'Yazılım Geliştirme Stajyeri',
    company: 'Baykar Teknoloji',
    companyId: 'comp_1001',
    location: 'İstanbul',
    type: 'STAJ',
    deadline: '30.12.2026',
    status: 'Aktif'
  },
  {
    id: 'job_active_2',
    title: 'Kıdemli Sistem Mühendisi',
    company: 'Aselsan A.Ş.',
    companyId: 'comp_2002',
    location: 'Ankara',
    type: 'TAM ZAMANLI',
    deadline: '30.12.2026',
    status: 'Aktif'
  },
  {
    id: 'job_pending_1',
    title: 'Bekleyen Kurumsal İlan',
    company: 'Trendyol',
    companyId: 'comp_3003',
    location: 'İstanbul',
    type: 'STAJ',
    deadline: '30.12.2026',
    status: 'Onay Bekliyor'
  }
];

describe('Strict Portal Isolation — Jobs, StajPanel, and ApplicationsPanel', () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    useAppStore.setState({
      jobs: SAMPLE_JOBS,
      applications: [
        {
          id: 'app_1',
          jobId: 'job_active_2',
          jobTitle: 'Kıdemli Sistem Mühendisi',
          company: 'Aselsan A.Ş.',
          companyId: 'comp_2002',
          applicantId: 'admin_1513',
          applicantName: 'Kariyer Geliştirme Koordinatörlüğü',
          status: 'Beklemede',
          date: '29.11.2026',
          kvkkConsentAccepted: true
        }
      ],
      notifications: [],
      swipedJobs: []
    });
  });

  afterEach(() => {
    cleanup();
    localStorage.clear();
    sessionStorage.clear();
  });

  it('Student Portal JobsAndInternships NEVER renders Company or Admin moderation panels (even when previewed by Super Admin)', () => {
    useAppStore.setState({
      currentUser: SUPER_ADMIN_USER,
      userRole: 'admin',
      activePortalBranch: 'student'
    });

    const { container } = render(
      <MemoryRouter>
        <JobsAndInternships
          userRole="student"
          previousView="student"
          currentUser={SUPER_ADMIN_USER}
          jobs={SAMPLE_JOBS}
          setView={vi.fn()}
        />
      </MemoryRouter>
    );

    const text = container.textContent || '';
    // Student UI MUST be present
    expect(text).toContain('İş, Staj & Ulusal Staj Olanakları');
    expect(text).toContain('Başvurularım');
    expect(text).toContain('Aktif İlanlar');
    expect(text).toContain('Ulusal Staj (USP)');
    expect(text).toContain('İsteğe Bağlı Staj');
    expect(text).toContain('Staj & Evrak Yükle (Havuz)');
    expect(text).toContain('Hemen Başvur');

    // Admin & Company controls MUST NEVER leak into Student Portal
    expect(text).not.toContain('İlan & Staj Denetim Masası');
    expect(text).not.toContain('Yeni İlan Oluştur');
    expect(text).not.toContain('Onay Bekleyenler');
    expect(text).not.toContain('ATS Adayları');
    expect(text).not.toContain('Pasife Al');
    expect(text).not.toContain('Bekleyen Kurumsal İlan');
  });

  it('Student Portal JobsAndInternships cleanly isolates regular Student users as well', () => {
    useAppStore.setState({
      currentUser: STUDENT_USER,
      userRole: 'student',
      activePortalBranch: 'student'
    });

    const { container } = render(
      <MemoryRouter>
        <JobsAndInternships
          userRole="student"
          previousView="student"
          currentUser={STUDENT_USER}
          jobs={SAMPLE_JOBS}
          setView={vi.fn()}
        />
      </MemoryRouter>
    );

    const text = container.textContent || '';
    expect(text).toContain('İş, Staj & Ulusal Staj Olanakları');
    expect(text).not.toContain('İlan & Staj Denetim Masası');
    expect(text).not.toContain('Yeni İlan Oluştur');
    expect(text).not.toContain('Onay Bekleyenler');
  });

  it('Alumni Portal JobsAndInternships hides internships, USP, and Admin/Company panels (even when previewed by Super Admin)', () => {
    useAppStore.setState({
      currentUser: SUPER_ADMIN_USER,
      userRole: 'admin',
      activePortalBranch: 'alumni'
    });

    const { container } = render(
      <MemoryRouter>
        <JobsAndInternships
          userRole="alumni"
          previousView="alumni"
          currentUser={SUPER_ADMIN_USER}
          jobs={SAMPLE_JOBS}
          setView={vi.fn()}
        />
      </MemoryRouter>
    );

    const text = container.textContent || '';
    expect(text).toContain('Mezun İş & Kariyer Fırsatları');
    expect(text).toContain('Aktif Kariyer İlanları');
    expect(text).toContain('Başvurularım');
    expect(text).toContain('Kıdemli Sistem Mühendisi');

    // No internship listings, no student USP, no admin/company controls
    expect(text).not.toContain('Yazılım Geliştirme Stajyeri');
    expect(text).not.toContain('Ulusal Staj (USP)');
    expect(text).not.toContain('İsteğe Bağlı Staj');
    expect(text).not.toContain('Staj & Evrak Yükle (Havuz)');
    expect(text).not.toContain('İlan & Staj Denetim Masası');
    expect(text).not.toContain('Yeni İlan Oluştur');
    expect(text).not.toContain('Onay Bekleyenler');
  });

  it('Company Portal JobsAndInternships renders corporate creation & ATS controls but hides Admin moderation and Student USP tools', () => {
    useAppStore.setState({
      currentUser: COMPANY_USER,
      userRole: 'company',
      activePortalBranch: 'company'
    });

    const { container } = render(
      <MemoryRouter>
        <JobsAndInternships
          userRole="company"
          previousView="company"
          currentUser={COMPANY_USER}
          jobs={SAMPLE_JOBS}
          setView={vi.fn()}
        />
      </MemoryRouter>
    );

    const text = container.textContent || '';
    expect(text).toContain('Kurumsal İlan & Yetenek Havuzu');
    expect(text).toContain('Yeni İlan Oluştur');
    expect(text).toContain('ATS Adayları');

    // Company must NOT see Admin moderation or Student USP
    expect(text).not.toContain('Onay Bekleyenler');
    expect(text).not.toContain('Ulusal Staj (USP)');
    expect(text).not.toContain('Staj & Evrak Yükle (Havuz)');
  });

  it('Admin Portal JobsAndInternships preserves full KGM moderation controls without Student upload tools', () => {
    useAppStore.setState({
      currentUser: SUPER_ADMIN_USER,
      userRole: 'admin',
      activePortalBranch: 'admin'
    });

    const { container } = render(
      <MemoryRouter>
        <JobsAndInternships
          userRole="admin"
          previousView="admin"
          currentUser={SUPER_ADMIN_USER}
          jobs={SAMPLE_JOBS}
          setView={vi.fn()}
        />
      </MemoryRouter>
    );

    const text = container.textContent || '';
    expect(text).toContain('İlan & Staj Denetim Masası');
    expect(text).toContain('Yeni İlan Oluştur');
    expect(text).toContain('Onay Bekleyenler (1)');
    expect(text).not.toContain('Staj & Evrak Yükle (Havuz)');
    expect(text).not.toContain('Ulusal Staj (USP)');
  });

  it('StajPanel inside Student Portal NEVER renders Staj Komisyonu Masası or SGK Bildirge Masası (even for Super Admin)', () => {
    useAppStore.setState({
      currentUser: SUPER_ADMIN_USER,
      userRole: 'admin',
      activePortalBranch: 'student'
    });

    const { container } = render(
      <MemoryRouter>
        <StajPanel
          userRole="student"
          previousView="student"
          currentUser={SUPER_ADMIN_USER}
          setView={vi.fn()}
          setSelectedUserId={vi.fn()}
        />
      </MemoryRouter>
    );

    const text = container.textContent || '';
    expect(text).toContain('Süreç Adımları');
    expect(text).toContain('Dijital Staj Defteri');
    expect(text).not.toContain('Staj Komisyonu Masası');
    expect(text).not.toContain('SGK Bildirge Masası');
  });

  it('ApplicationsPanel inside Alumni Portal renders Başvurularım and NEVER renders Company Gelen Başvurular or ATS buttons', () => {
    useAppStore.setState({
      currentUser: SUPER_ADMIN_USER,
      userRole: 'admin',
      activePortalBranch: 'alumni'
    });

    const { container } = render(
      <MemoryRouter>
        <ApplicationsPanel
          userRole="alumni"
          currentUser={SUPER_ADMIN_USER}
          setView={vi.fn()}
          setSelectedUserId={vi.fn()}
        />
      </MemoryRouter>
    );

    const text = container.textContent || '';
    expect(text).toContain('Başvurularım');
    expect(text).toContain('Kariyer ilanlarına yaptığınız başvuruların durumunu takip edin.');
    expect(text).not.toContain('Gelen Başvurular');
    expect(text).not.toContain('Tüm Üniversite Başvuru');
  });
});
