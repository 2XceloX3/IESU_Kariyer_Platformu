/** @vitest-environment jsdom */
import { describe, it, expect, afterEach, vi } from 'vitest';
import React from 'react';
import { render, screen, fireEvent, cleanup, act } from '@testing-library/react';
import fs from 'node:fs';
import path from 'node:path';
import { ToastContainer, toast } from '../components/shared/Toast';
import GlobalSearchOverlay from '../components/GlobalSearchOverlay';

describe('Emil Kowalski Design Engineering Foundation Audit', () => {
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
  });

  it('defines custom cubic-bezier motion curves, tactile press response, touch hover gating, and reduced-motion rules in src/index.css', () => {
    const css = fs.readFileSync(path.resolve(process.cwd(), 'src/index.css'), 'utf8');
    expect(css).toContain('--ease-out: cubic-bezier(0.23, 1, 0.32, 1)');
    expect(css).toContain('--ease-drawer: cubic-bezier(0.32, 0.72, 0, 1)');
    expect(css).toContain('.ui-press:active:not(:disabled)');
    expect(css).toContain('transform: scale(0.97)');
    expect(css).toContain('@media (hover: hover) and (pointer: fine)');
    expect(css).toContain('@media (prefers-reduced-motion: reduce)');
    expect(css).toContain('font-variant-numeric: tabular-nums');
    expect(css).toContain('scale(0.96)');
  });

  it('ToastContainer uses Sonner interruptible transitions and pauses auto-dismiss on hover', () => {
    vi.useFakeTimers();
    const { container } = render(<ToastContainer />);

    act(() => {
      toast.success('Profil güncellendi');
    });

    expect(screen.getByText('Profil güncellendi')).toBeTruthy();

    const region = container.querySelector('[role="region"]');
    expect(region?.getAttribute('data-paused')).toBe('false');

    fireEvent.mouseEnter(region);
    expect(region?.getAttribute('data-paused')).toBe('true');

    // Even after 5 seconds while hovered, toast stays visible (paused)
    act(() => {
      vi.advanceTimersByTime(5000);
    });
    expect(screen.getByText('Profil güncellendi')).toBeTruthy();

    // Resuming hover lets it auto-dismiss cleanly
    fireEvent.mouseLeave(region);
    expect(region?.getAttribute('data-paused')).toBe('false');
  });

  it('GlobalSearchOverlay responds instantly to Escape and Arrow/Enter keyboard navigation without sluggish open animations', () => {
    const onClose = vi.fn();
    const setView = vi.fn();
    render(<GlobalSearchOverlay isOpen={true} onClose={onClose} setView={setView} />);

    expect(screen.getByPlaceholderText(/Portallarda ara/i)).toBeTruthy();

    fireEvent.keyDown(window, { key: 'ArrowDown' });
    fireEvent.keyDown(window, { key: 'Enter' });
    expect(setView).toHaveBeenCalledWith('staj');
    expect(onClose).toHaveBeenCalledTimes(1);

    fireEvent.keyDown(window, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(2);
  });

  it('site-wide: no dead tailwindcss-animate classes, scale(0) entrances, or undefined durations remain in any component', () => {
    const offenders = [];
    const deadPattern = /animate-in\s|zoom-in-\d|slide-in-from-|animate-scale-up|animate-scale-in|animate-slide-up|animate-\[scale-up|duration-250|opacity-0 scale-0['"`\s]/;
    const walk = (dir) => {
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) {
          if (entry.name === '__tests__') continue;
          walk(full);
        } else if (entry.name.endsWith('.jsx')) {
          const lines = fs.readFileSync(full, 'utf8').split(/\r?\n/);
          lines.forEach((line, i) => {
            if (deadPattern.test(line)) offenders.push(`${path.relative(process.cwd(), full)}:${i + 1}`);
          });
        }
      }
    };
    walk(path.resolve(process.cwd(), 'src'));
    expect(offenders).toEqual([]);
  });

  it('persistent floating docks do not replay entrance animations on every view change', () => {
    const docks = ['SubPanelFloatingDock.jsx', 'AdminOmniDock.jsx', 'StaffBottomDock.jsx'];
    docks.forEach((file) => {
      const src = fs.readFileSync(path.resolve(process.cwd(), 'src/components', file), 'utf8');
      expect(src).not.toContain('animate-fade-in-up');
      expect(src).toContain('ui-press');
    });
  });

  it('polyfills Tailwind v4 hairline shadows (shadow-xs / shadow-2xs) for Tailwind v3 so cards are not rendered flat', () => {
    const css = fs.readFileSync(path.resolve(process.cwd(), 'src/index.css'), 'utf8');
    expect(css).toMatch(/\.shadow-xs\s*\{/);
    expect(css).toMatch(/\.shadow-2xs\s*\{/);
  });

  it('prevents centered fixed floating docks from shifting right via transform-overriding animations', () => {
    const tailwindCfg = fs.readFileSync(path.resolve(process.cwd(), 'tailwind.config.js'), 'utf8');
    expect(tailwindCfg).not.toMatch(/'fade-in-up':.*both/);
    expect(tailwindCfg).not.toMatch(/'fade-in-up':.*forwards/);

    const offenders = [];
    const walk = (dir) => {
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) {
          if (entry.name === '__tests__') continue;
          walk(full);
        } else if (entry.name.endsWith('.jsx')) {
          const lines = fs.readFileSync(full, 'utf8').split(/\r?\n/);
          lines.forEach((line, i) => {
            if (/left-1\/2\s+-translate-x-1\/2.*animate-(?:fade-in-up|bounce)/.test(line)) {
              offenders.push(`${path.relative(process.cwd(), full)}:${i + 1}`);
            }
          });
        }
      }
    };
    walk(path.resolve(process.cwd(), 'src/components'));
    expect(offenders).toEqual([]);
  });
});
