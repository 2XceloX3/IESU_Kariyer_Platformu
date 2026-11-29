import React, { useState, useEffect, useRef, useCallback } from 'react';
import { CheckCircle, XCircle, Info, AlertCircle, X } from 'lucide-react';

let addToastHandler = null;
let toastSeq = 0;

export const toast = {
  success: (message) => addToastHandler && addToastHandler({ type: 'success', message }),
  error: (message) => addToastHandler && addToastHandler({ type: 'error', message }),
  info: (message) => addToastHandler && addToastHandler({ type: 'info', message }),
  warning: (message) => addToastHandler && addToastHandler({ type: 'warning', message }),
};

const DEFAULT_DURATION_MS = 4000;
const MAX_VISIBLE_TOASTS = 4;

/**
 * Sonner-inspired interruptible Toast stack:
 * - Interruptible CSS transitions (transform/opacity 400ms ease), never keyframes
 * - Enters/exits smoothly along the same axis using percentage translateY
 * - Pauses auto-dismiss timers while pointer hovers OR while the browser tab is hidden
 */
export function ToastContainer() {
  const [toasts, setToasts] = useState([]);
  const [isPaused, setIsPaused] = useState(false);
  const timersRef = useRef(new Map());
  const remainingRef = useRef(new Map());
  const startedAtRef = useRef(new Map());
  const isPausedRef = useRef(false);

  const finalizeRemove = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
    timersRef.current.delete(id);
    remainingRef.current.delete(id);
    startedAtRef.current.delete(id);
  }, []);

  const dismissToast = useCallback((id) => {
    const existing = timersRef.current.get(id);
    if (existing) {
      clearTimeout(existing);
      timersRef.current.delete(id);
    }
    setToasts((prev) => prev.map((t) => (t.id === id ? { ...t, exiting: true } : t)));
    setTimeout(() => finalizeRemove(id), 240);
  }, [finalizeRemove]);

  const scheduleDismiss = useCallback((id, delayMs) => {
    const prevTimer = timersRef.current.get(id);
    if (prevTimer) clearTimeout(prevTimer);
    remainingRef.current.set(id, delayMs);
    startedAtRef.current.set(id, Date.now());
    const timer = setTimeout(() => dismissToast(id), delayMs);
    timersRef.current.set(id, timer);
  }, [dismissToast]);

  const pauseAllTimers = useCallback(() => {
    if (isPausedRef.current) return;
    isPausedRef.current = true;
    setIsPaused(true);
    const now = Date.now();
    timersRef.current.forEach((timer, id) => {
      clearTimeout(timer);
      const startedAt = startedAtRef.current.get(id) || now;
      const prevRemaining = remainingRef.current.get(id) ?? DEFAULT_DURATION_MS;
      const nextRemaining = Math.max(400, prevRemaining - (now - startedAt));
      remainingRef.current.set(id, nextRemaining);
    });
    timersRef.current.clear();
  }, []);

  const resumeAllTimers = useCallback(() => {
    if (!isPausedRef.current) return;
    isPausedRef.current = false;
    setIsPaused(false);
    remainingRef.current.forEach((rem, id) => {
      scheduleDismiss(id, rem);
    });
  }, [scheduleDismiss]);

  useEffect(() => {
    const handleVisibility = () => {
      if (document.visibilityState === 'hidden') {
        pauseAllTimers();
      } else {
        resumeAllTimers();
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);
    return () => document.removeEventListener('visibilitychange', handleVisibility);
  }, [pauseAllTimers, resumeAllTimers]);

  useEffect(() => {
    addToastHandler = (payload) => {
      const id = `toast-${Date.now()}-${++toastSeq}`;
      setToasts((prev) => {
        const next = [...prev, { ...payload, id, mounted: false, exiting: false }];
        return next.slice(-MAX_VISIBLE_TOASTS);
      });

      requestAnimationFrame(() => {
        setToasts((prev) => prev.map((t) => (t.id === id ? { ...t, mounted: true } : t)));
      });

      if (!isPausedRef.current && (typeof document === 'undefined' || document.visibilityState !== 'hidden')) {
        scheduleDismiss(id, DEFAULT_DURATION_MS);
      } else {
        remainingRef.current.set(id, DEFAULT_DURATION_MS);
      }
    };

    return () => {
      addToastHandler = null;
      timersRef.current.forEach(clearTimeout);
      timersRef.current.clear();
      remainingRef.current.clear();
      startedAtRef.current.clear();
    };
  }, [scheduleDismiss]);

  return (
    <div
      role="region"
      aria-label="Bildirimler"
      aria-live="polite"
      onMouseEnter={pauseAllTimers}
      onMouseLeave={resumeAllTimers}
      className="fixed top-4 right-4 z-[9999] flex flex-col gap-2.5 pointer-events-none"
      data-paused={isPaused ? 'true' : 'false'}
    >
      {toasts.map((t) => {
        const isShown = t.mounted && !t.exiting;
        return (
          <div
            key={t.id}
            style={{
              transition: 'transform 400ms ease, opacity 400ms ease',
              transform: isShown ? 'translateY(0) scale(1)' : 'translateY(-100%) scale(0.96)',
              opacity: isShown ? 1 : 0,
            }}
            className={`pointer-events-auto flex items-center gap-3 min-w-[260px] max-w-sm px-4 py-3 rounded-xl border bg-white/95 dark:bg-[#131c31]/95 backdrop-blur-md shadow-[0_8px_28px_-6px_rgba(15,23,42,0.18)] ${
              t.type === 'success' ? 'border-emerald-200/90 dark:border-emerald-500/40' :
              t.type === 'error' ? 'border-red-200/90 dark:border-rose-500/40' :
              t.type === 'warning' ? 'border-amber-200/90 dark:border-amber-500/40' :
              'border-slate-200/90 dark:border-slate-700'
            }`}
          >
            {t.type === 'success' && <CheckCircle size={18} className="text-emerald-600 dark:text-emerald-400 shrink-0" />}
            {t.type === 'error' && <XCircle size={18} className="text-red-600 dark:text-rose-400 shrink-0" />}
            {t.type === 'warning' && <AlertCircle size={18} className="text-amber-600 dark:text-amber-400 shrink-0" />}
            {t.type === 'info' && <Info size={18} className="text-[#990000] dark:text-rose-400 shrink-0" />}

            <p className="text-[13px] font-bold text-slate-800 dark:text-slate-100 leading-snug flex-1">{t.message}</p>

            <button
              type="button"
              aria-label="Bildirimi kapat"
              onClick={() => dismissToast(t.id)}
              className="ui-press p-1 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 shrink-0 cursor-pointer"
            >
              <X size={15} />
            </button>
          </div>
        );
      })}
    </div>
  );
}
