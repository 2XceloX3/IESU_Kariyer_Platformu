import React, { useState, useEffect } from 'react';
import { OFFICIAL_FALLBACK_IMAGES, normalizeScrapedImageUrl } from '../../services/scraper';

const FALLBACK_LABELS = {
  announcement: 'Resmî Üniversite Duyurusu',
  news: 'İESÜ Resmî Haberi',
  event: 'İESÜ Resmî Etkinliği'
};

/**
 * Resilient image component for university event posters, news, and announcements.
 * - Normalizes &amp; entities and relative esenyurt.edu.tr URLs
 * - Intercepts soft-404 responses (where server returns HTML instead of image) via onError
 * - Never substitutes an unrelated ÖZYES/event photo; renders a crisp institutional İESÜ crest banner when no image exists
 */
export default function SafeEventImage({
  src,
  alt = 'İstanbul Esenyurt Üniversitesi',
  fallbackType = 'event',
  className = '',
  imgClassName = '',
  mode = 'poster'
}) {
  const defaultFallback = OFFICIAL_FALLBACK_IMAGES[fallbackType] || '';
  const normalizedInitial = normalizeScrapedImageUrl(src, fallbackType);
  const [imgSrc, setImgSrc] = useState(normalizedInitial);
  const [hasFailed, setHasFailed] = useState(false);

  useEffect(() => {
    const nextUrl = normalizeScrapedImageUrl(src, fallbackType);
    setImgSrc(nextUrl);
    setHasFailed(false);
  }, [src, fallbackType]);

  const handleError = () => {
    if (!hasFailed && defaultFallback && imgSrc !== defaultFallback) {
      setHasFailed(true);
      setImgSrc(defaultFallback);
    } else {
      setHasFailed(true);
      setImgSrc('');
    }
  };

  const effectiveSrc = hasFailed ? '' : (imgSrc || defaultFallback);

  if (!effectiveSrc) {
    const label = FALLBACK_LABELS[fallbackType] || 'İstanbul Esenyurt Üniversitesi';
    return (
      <div
        className={`relative overflow-hidden select-none bg-gradient-to-br from-slate-950 via-[#6b060f] to-[#990000] flex flex-col items-center justify-center p-6 text-center ${className}`}
        role="img"
        aria-label={alt}
      >
        <div
          className="absolute inset-0 opacity-15 pointer-events-none"
          style={{
            backgroundImage: 'radial-gradient(rgba(255,255,255,0.6) 1px, transparent 1px)',
            backgroundSize: '18px 18px'
          }}
        />
        <img
          src="/iesu-logo.svg"
          alt="İstanbul Esenyurt Üniversitesi"
          className="relative z-10 w-14 h-14 object-contain mb-2.5 drop-shadow-md brightness-0 invert opacity-95"
        />
        <span className="relative z-10 text-[10px] font-black uppercase tracking-[0.18em] text-rose-100/90">
          İstanbul Esenyurt Üniversitesi
        </span>
        <span className="relative z-10 mt-1 text-[11px] font-bold text-white/80">
          {label}
        </span>
      </div>
    );
  }

  const fitClass =
    mode === 'contain'
      ? 'object-contain object-center'
      : mode === 'poster'
      ? 'object-cover object-top'
      : 'object-cover object-center';

  return (
    <div className={`relative overflow-hidden bg-slate-100 select-none ${className}`}>
      {mode === 'contain' && (
        <img
          src={effectiveSrc}
          alt=""
          aria-hidden="true"
          loading="lazy"
          onError={handleError}
          className="absolute inset-0 w-full h-full object-cover object-center opacity-35 blur-xl scale-110 pointer-events-none select-none"
        />
      )}
      <img
        src={effectiveSrc}
        alt={alt}
        loading="lazy"
        onError={handleError}
        className={`relative z-10 w-full h-full ${fitClass} transition-transform duration-200 ease-emil-out group-hover:scale-[1.03] ${imgClassName}`}
      />
    </div>
  );
}
