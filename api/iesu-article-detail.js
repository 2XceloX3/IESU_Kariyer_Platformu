import {
  parseIesuDetailHtml
} from '../src/services/scraper.js';

const ALLOWED_IESU_DETAIL_REGEX = /^https:\/\/(?:www\.)?esenyurt\.edu\.tr\/(?:haber|etkinlik|duyuru|icerik)\/[^\s"'<>]+$/i;

export default async function handler(req, res) {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'public, s-maxage=1800, stale-while-revalidate=7200');

  try {
    const rawUrl = req.query?.url || '';
    const targetUrl = String(rawUrl).trim();

    if (!targetUrl || !ALLOWED_IESU_DETAIL_REGEX.test(targetUrl)) {
      res.status(400).json({
        ok: false,
        error: 'Geçersiz kaynak adresi. Yalnızca resmî esenyurt.edu.tr içerik sayfaları desteklenir.'
      });
      return;
    }

    const safeFetchUrl = encodeURI(decodeURI(targetUrl));
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);

    try {
      const upstream = await fetch(safeFetchUrl, {
        signal: controller.signal,
        headers: {
          'User-Agent': 'Mozilla/5.0 (compatible; IESU-Kariyer-Detail-Fetcher/2.0; +https://www.esenyurt.edu.tr)',
          'Accept': 'text/html,application/xhtml+xml;q=0.9,*/*;q=0.8',
          'Accept-Language': 'tr-TR,tr;q=0.9,en;q=0.5'
        }
      });

      if (!upstream.ok) {
        res.status(502).json({ ok: false, error: `Kaynak sunucu yanıt vermedi (${upstream.status}).` });
        return;
      }

      const html = await upstream.text();
      const parsed = parseIesuDetailHtml(html, targetUrl);
      res.status(200).json({
        ...parsed,
        fetchedAt: new Date().toISOString()
      });
    } finally {
      clearTimeout(timer);
    }
  } catch (err) {
    res.status(500).json({
      ok: false,
      error: err?.message || 'İçerik detayı alınamadı.'
    });
  }
}
