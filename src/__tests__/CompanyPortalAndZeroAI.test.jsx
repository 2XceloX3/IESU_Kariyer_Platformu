/** @vitest-environment jsdom */
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import React from 'react';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import CompanyFeed from '../components/CompanyFeed';
import CompanyATSBoard from '../components/CompanyATSBoard';
import ProfileUpdate from '../components/ProfileUpdate';
import useAppStore from '../store/useAppStore';

const FORBIDDEN_AI_REGEX = /yapay zek[aâ]|akıllı cv|akıllı eşleşme|akıllı sertifika|akıllı asistan|anka ai/i;

describe('Company Portal University-Industry Collaboration & Zero-AI Audit', () => {
  const mockCompany = {
    id: 'CMP-TEST-01',
    uid: 'CMP-TEST-01',
    name: 'Esenyurt Savunma ve Teknoloji A.Ş.',
    role: 'company',
    sector: 'Savunma Sanayii & Ar-Ge',
    email: 'ik@esenyurtsavunma.com.tr',
    phone: '0212 555 01 01',
    city: 'İstanbul',
    country: 'Türkiye'
  };

  beforeEach(() => {
    useAppStore.setState({
      currentUser: mockCompany,
      userRole: 'company',
      activePortalBranch: 'company',
      companies: [mockCompany],
      posts: [],
      news: [],
      events: [],
      generalEvents: [],
      announcements: [],
      careerOpportunities: [],
      jobs: [
        {
          id: 'JOB-101',
          companyId: 'CMP-TEST-01',
          company: 'Esenyurt Savunma ve Teknoloji A.Ş.',
          title: 'Gömülü Sistemler 3308 Stajyeri',
          type: 'STAJ',
          location: 'İstanbul',
          status: 'Onay Bekliyor'
        }
      ],
      applications: [
        {
          id: 'app-kvkk-1',
          companyId: 'CMP-TEST-01',
          jobTitle: 'Gömülü Sistemler 3308 Stajyeri',
          applicantName: 'Ahmet Demir',
          applicantDept: 'Bilgisayar Mühendisliği',
          applicantEmail: 'ahmet.demir@esenyurt.edu.tr',
          applicantPhone: '0532 999 88 77',
          status: 'Beklemede',
          kvkkConsentAccepted: false,
          match: null,
          coverLetter: '3308 zorunlu stajım için başvuruyorum.'
        }
      ]
    });
  });

  afterEach(() => {
    cleanup();
    localStorage.clear();
    sessionStorage.clear();
  });

  it('renders all 5 University-Industry Collaboration tabs in CompanyFeed with zero AI/Akıllı copy and live desk switching', () => {
    const { container } = render(
      <MemoryRouter>
        <CompanyFeed
          currentUser={mockCompany}
          userRole="company"
          setView={vi.fn()}
          setSelectedUserId={vi.fn()}
        />
      </MemoryRouter>
    );

    expect(screen.getByText('Kurumsal Akış')).toBeTruthy();
    expect(screen.getByText('Kurumsal Protokol Masası')).toBeTruthy();
    expect(screen.getByText('Kariyer Günü & Etkinlik')).toBeTruthy();
    expect(screen.getByText('2209-B & Sanayi Projeleri')).toBeTruthy();
    expect(screen.getByText('Yetenek Havuzu & Vitrin')).toBeTruthy();

    // Zero AI / Akıllı copy in rendered CompanyFeed
    expect(container.textContent).not.toMatch(FORBIDDEN_AI_REGEX);

    // Switch to Kariyer Günü & Etkinlik desk
    fireEvent.click(screen.getByText('Kariyer Günü & Etkinlik'));
    expect(screen.getByText(/Kurumsal Akışa Dön/i)).toBeTruthy();
    expect(container.textContent).not.toMatch(FORBIDDEN_AI_REGEX);

    // Switch to 2209-B & Sanayi Projeleri desk
    fireEvent.click(screen.getByText('2209-B & Sanayi Projeleri'));
    expect(container.textContent).toMatch(/2209-B/i);
    expect(container.textContent).not.toMatch(FORBIDDEN_AI_REGEX);

    // Switch to Yetenek Havuzu & Vitrin desk
    fireEvent.click(screen.getByText('Yetenek Havuzu & Vitrin'));
    expect(container.textContent).not.toMatch(FORBIDDEN_AI_REGEX);
  });

  it('masks non-KVKK-consented PII in CompanyATSBoard and never renders "%null"', () => {
    const { container } = render(
      <MemoryRouter>
        <CompanyATSBoard
          currentUser={mockCompany}
          setView={vi.fn()}
        />
      </MemoryRouter>
    );

    expect(container.textContent).toContain('Ahmet Demir');
    // Must never leak raw email/phone when kvkkConsentAccepted === false
    expect(container.textContent).not.toContain('0532 999 88 77');
    expect(container.textContent).not.toContain('ahmet.demir@esenyurt.edu.tr');
    // Must never render "%null"
    expect(container.textContent).not.toContain('%null');
    // Zero AI / Akıllı copy
    expect(container.textContent).not.toMatch(FORBIDDEN_AI_REGEX);
  });

  it('does NOT overwrite real company sector with alumni checkupAnswers when saving ProfileUpdate in company branch', () => {
    const setCompaniesSpy = vi.fn();
    useAppStore.setState({
      setCompanies: setCompaniesSpy
    });

    render(
      <MemoryRouter>
        <ProfileUpdate
          currentUser={mockCompany}
          userRole="company"
          setView={vi.fn()}
        />
      </MemoryRouter>
    );

    const saveButtons = screen.getAllByRole('button', { name: /Kaydet/i });
    expect(saveButtons.length).toBeGreaterThan(0);
    fireEvent.click(saveButtons[0]);

    const updatedUser = useAppStore.getState().currentUser;
    expect(updatedUser.sector).toBe('Savunma Sanayii & Ar-Ge');
    expect(updatedUser.sector).not.toBe('Teknoloji & Yazılım');
  });
});
