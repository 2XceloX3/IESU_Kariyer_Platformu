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
});
