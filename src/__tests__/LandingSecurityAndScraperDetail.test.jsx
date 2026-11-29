/** @vitest-environment jsdom */
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import React from 'react';
import { render, screen, waitFor, cleanup } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import App from '../App';
import LandingPage from '../components/LandingPage';
import useAppStore from '../store/useAppStore';
import { parseIesuDetailHtml, decodeHtmlEntities } from '../services/scraper';

describe('Landing Auth Security Wall & Full-Content Detail Scraper', () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    useAppStore.setState({
      currentUser: null,
      userRole: null,
      activePortalBranch: null
    });
  });

  afterEach(() => {
    cleanup();
    localStorage.clear();
    sessionStorage.clear();
  });

  it('removes the unauthenticated "Öğrenci & Mezun Kariyer Vitrini" section from LandingPage', () => {
    const { container } = render(
      <MemoryRouter>
        <LandingPage setView={vi.fn()} currentUser={null} userRole={null} />
      </MemoryRouter>
    );

    expect(container.textContent).not.toMatch(/İlk Stajından Hayalindeki İşe/i);
    expect(container.textContent).not.toMatch(/Tüm Açık İlanları Gör/i);
    expect(container.textContent).not.toMatch(/Öğrenci & Mezun Kariyer Vitrini/i);
  });

  it('blocks unauthenticated guests from accessing /jobs and renders Login screen instead', async () => {
    render(
      <MemoryRouter initialEntries={['/jobs']}>
        <App />
      </MemoryRouter>
    );

    await waitFor(() => {
      // Must NOT render internal JobsAndInternships board when logged out
      expect(screen.queryByText(/İş, Staj & Ulusal Staj Olanakları/i)).toBeNull();
      // Must show Login authentication gate
      expect(screen.getAllByText(/Giriş/i).length).toBeGreaterThan(0);
    });
  });

  it('decodes Turkish named HTML entities completely without truncation', () => {
    const decoded = decodeHtmlEntities('&Uuml;niversitemiz &Ouml;ğrencileri &Ccedil;ağdaş &ldquo;S&ouml;yleşi&rdquo; &ndash; 2026');
    expect(decoded).toBe('Üniversitemiz Öğrencileri Çağdaş "Söyleşi" – 2026');
  });

  it('parses full esenyurt.edu.tr event, news, and announcement detail HTML including tables, location, date, time, and poster', () => {
    const sampleEventHtml = `
      <html><body>
        <section class="content bg-white">
          <div class="row">
            <div class="col-12 col-lg-3 cover-mobile">
              <img src="https://www.esenyurt.edu.tr/uploads/2026/11/0ztnfhb1ovhgw-sektor-ve-ogrenci-bulusmasi.jpg" />
              <p class="location"><strong>Yer:</strong> 3D12 Derslik</p>
              <p class="time"><strong>Tarih:</strong> 03-12-2026</p>
              <p class="clock"><strong>Saat:</strong> 12:00 - 15:00</p>
            </div>
            <div class="col-12 col-lg-9">
              <h1>Sekt&ouml;r ve &Ouml;ğrenci Buluşması</h1>
              <p>Gıda sekt&ouml;r&uuml;nde kariyer yolculuğuna ışık tutacak buluşma.</p>
              <p>Konuşmacı: <strong>Servet Sayhan</strong> (Ayla Foods)</p>
              <table>
                <tr><th>Ders Adı</th><th>Sınav Saati</th><th>Sınav Yeri</th></tr>
                <tr><td>Eğitime Giriş</td><td>11.00&ndash;11.30</td><td>7D4</td></tr>
              </table>
              <a href="/uploads/2026/11/program.pdf">Program PDF İndir</a>
            </div>
          </div>
        </section>
      </body></html>
    `;

    const parsed = parseIesuDetailHtml(sampleEventHtml, 'https://www.esenyurt.edu.tr/etkinlik/2800-sektor-ve-ogrenci-bulusmasi');
    expect(parsed.ok).toBe(true);
    expect(parsed.title).toBe('Sektör ve Öğrenci Buluşması');
    expect(parsed.location).toBe('3D12 Derslik');
    expect(parsed.date).toBe('03-12-2026');
    expect(parsed.time).toBe('12:00 - 15:00');
    expect(parsed.imageUrl).toContain('0ztnfhb1ovhgw-sektor-ve-ogrenci-bulusmasi.jpg');
    expect(parsed.content).toContain('Gıda sektöründe kariyer yolculuğuna ışık tutacak buluşma.');
    expect(parsed.content).toContain('**Servet Sayhan**');
    expect(parsed.content).toContain('| Ders Adı | Sınav Saati | Sınav Yeri |');
    expect(parsed.content).toContain('| Eğitime Giriş | 11.00–11.30 | 7D4 |');
    expect(parsed.attachments).toEqual([
      { label: 'Program PDF İndir', url: 'https://www.esenyurt.edu.tr/uploads/2026/11/program.pdf' }
    ]);
  });
});
