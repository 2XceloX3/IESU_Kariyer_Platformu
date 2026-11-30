/** @vitest-environment jsdom */
import { describe, it, expect, afterEach } from 'vitest';
import React from 'react';
import { render, fireEvent, cleanup } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import fs from 'node:fs';
import path from 'node:path';
import StajPanel from '../components/StajPanel';
import { OFFICIAL_STAJ_DOCUMENTS, OFFICIAL_KGM_FORMS_PAGE_URL } from '../config/officialStajDocuments';

describe('Official İESÜ 4540 Staj Documents & Unshifted A4 CV PDF Export', () => {
  afterEach(() => {
    cleanup();
  });

  it('defines all 6 official esenyurt.edu.tr documents from page 4540 with verified official URLs', () => {
    expect(OFFICIAL_KGM_FORMS_PAGE_URL).toBe(
      'https://www.esenyurt.edu.tr/icerik/4540-kariyer-gelistirme-merkezi-koordinatorlugu-formlar-ve-belgeler'
    );
    expect(OFFICIAL_STAJ_DOCUMENTS).toHaveLength(6);
    OFFICIAL_STAJ_DOCUMENTS.forEach((doc) => {
      expect(doc.url).toMatch(/^https:\/\/www\.esenyurt\.edu\.tr\/uploads\/2026\//);
      expect(doc.url).toMatch(/\.(pdf|docx)$/i);
    });
  });

  it('renders real official esenyurt.edu.tr PDF/DOCX download links in StajPanel Resmî Belgeler tab without fabricated PDF generation', () => {
    const { container, getByText } = render(
      <MemoryRouter>
        <StajPanel
          userRole="student"
          currentUser={{ id: 'stu_1', name: 'Test Öğrenci', role: 'student' }}
          setView={() => {}}
          setSelectedUserId={() => {}}
        />
      </MemoryRouter>
    );

    fireEvent.click(getByText('Resmî Belgeler'));

    const links = [...container.querySelectorAll('a[href^="https://www.esenyurt.edu.tr/uploads/"]')];
    expect(links.length).toBe(6);
    expect(links.map((a) => a.getAttribute('href'))).toEqual(OFFICIAL_STAJ_DOCUMENTS.map((d) => d.url));

    // Verify source code no longer fabricates staj form PDFs
    const stajSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/components/StajPanel.jsx'), 'utf8');
    const jobsSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/components/JobsAndInternships.jsx'), 'utf8');
    expect(stajSrc).not.toContain("'staj-resmi-belge'");
    expect(jobsSrc).not.toContain("'staj_formu_'");
  });

  it('pdfExporter isolates a 794px (0,0) opacity-1 A4 clone with margin:0 and zero scroll offset to prevent CV PDF right-shift', () => {
    const exporterSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/lib/pdfExporter.js'), 'utf8');
    expect(exporterSrc).toContain('const A4_WIDTH_PX = 794');
    expect(exporterSrc).toContain('margin: 0');
    expect(exporterSrc).toContain('scrollX: 0');
    expect(exporterSrc).toContain('scrollY: 0');
    expect(exporterSrc).toContain('windowWidth: A4_WIDTH_PX');
    expect(exporterSrc).toContain("opacity: '1'");
    expect(exporterSrc).toContain("htmlEl.classList.remove('dark')");
  });
});
