import {
  MOCK_IESU_KARIYER_DATA,
  parseIesuRssXml,
  parseIesuHtmlPayload,
  parseIesuDetailHtml,
  deduplicateFeedItems,
  OFFICIAL_IESU_INSTAGRAM_POSTS,
  deduplicateSocialMediaPosts,
  fetchInstagramGraphMedia
} from '../src/services/scraper.js';

const HEADERS = {
  'User-Agent': 'Mozilla/5.0 (compatible; IESU-Kariyer-RSS-Scraper/2.0; +https://www.esenyurt.edu.tr)',
  'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
  'Accept-Language': 'tr-TR,tr;q=0.9,en;q=0.5'
};

async function fetchTextWithTimeout(url, timeoutMs = 5500) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const safeUrl = encodeURI(decodeURI(url));
    const response = await fetch(safeUrl, { signal: controller.signal, headers: HEADERS });
    if (!response.ok) return '';
    return await response.text();
  } catch {
    return '';
  } finally {
    clearTimeout(timer);
  }
}

async function enrichItemsWithDetailPages(items = [], maxEnrich = 8) {
  const list = Array.isArray(items) ? items : [];
  const head = list.slice(0, maxEnrich);
  const tail = list.slice(maxEnrich);

  const enrichedHead = await Promise.all(
    head.map(async (item) => {
      const targetUrl = String(item?.url || item?.link || '').trim();
      if (!/^https:\/\/(?:www\.)?esenyurt\.edu\.tr\/(?:haber|etkinlik|duyuru)\/\d+/i.test(targetUrl)) {
        return item;
      }
      const html = await fetchTextWithTimeout(targetUrl, 4500);
      if (!html || html.length < 200) return item;
      const detail = parseIesuDetailHtml(html, targetUrl);
      if (!detail || !detail.ok) return item;

      return {
        ...item,
        title: detail.title || item.title,
        summary: detail.summary || item.summary,
        description: detail.summary || item.description,
        content: detail.content || item.content,
        imageUrl: detail.imageUrl || item.imageUrl,
        galleryImages: detail.galleryImages || [],
        location: detail.location || item.location || '',
        date: detail.date || item.date,
        time: detail.time || item.time || '',
        attachments: detail.attachments || [],
        fullContentLoaded: true
      };
    })
  );

  return [...enrichedHead, ...tail];
}

export default async function handler(req, res) {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'public, s-maxage=900, stale-while-revalidate=3600');

  const targets = [
    { url: 'https://www.esenyurt.edu.tr/haberler', kind: 'news' },
    { url: 'https://www.esenyurt.edu.tr/etkinlikler', kind: 'events' },
    { url: 'https://www.esenyurt.edu.tr/duyurular', kind: 'announcements' },
    { url: 'https://www.esenyurt.edu.tr/rss', kind: 'rss' }
  ];

  const liveNews = [];
  const liveEvents = [];
  const liveAnnouncements = [];
  let reachedUpstream = false;

  const [igSettled] = await Promise.allSettled([
    fetchInstagramGraphMedia({
      accessToken: process.env.INSTAGRAM_ACCESS_TOKEN || process.env.VITE_INSTAGRAM_ACCESS_TOKEN || '',
      userId: process.env.INSTAGRAM_USER_ID || process.env.VITE_INSTAGRAM_USER_ID || 'me',
      apiVersion: process.env.INSTAGRAM_GRAPH_API_VERSION || 'v21.0',
      limit: 16,
      timeoutMs: 4000
    }),
    ...targets.map(async (target) => {
      const body = await fetchTextWithTimeout(target.url, 5500);
      if (!body || body.length < 80) return;
      reachedUpstream = true;

      if (/<(?:rss|feed)\b/i.test(body)) {
        const parsedRss = parseIesuRssXml(body);
        liveNews.push(...parsedRss.news);
        liveEvents.push(...parsedRss.events);
        liveAnnouncements.push(...parsedRss.announcements);
      } else {
        const parsedHtml = parseIesuHtmlPayload(body);
        if (target.kind === 'news' && Array.isArray(parsedHtml.news)) {
          liveNews.push(...parsedHtml.news);
        } else if (target.kind === 'events' && Array.isArray(parsedHtml.events)) {
          liveEvents.push(...parsedHtml.events);
        } else if (target.kind === 'announcements' && Array.isArray(parsedHtml.announcements)) {
          liveAnnouncements.push(...parsedHtml.announcements);
        }
      }
    })
  ]);

  const dedupNews = liveNews.length > 0
    ? deduplicateFeedItems([], liveNews, 20)
    : deduplicateFeedItems([], MOCK_IESU_KARIYER_DATA.news, 20);
  const dedupEvents = liveEvents.length > 0
    ? deduplicateFeedItems([], liveEvents, 20)
    : deduplicateFeedItems([], MOCK_IESU_KARIYER_DATA.events, 20);
  const dedupAnnouncements = liveAnnouncements.length > 0
    ? deduplicateFeedItems([], liveAnnouncements, 20)
    : deduplicateFeedItems([], MOCK_IESU_KARIYER_DATA.announcements, 20);

  // Concurrently enrich the top items with full untruncated detail-page content, tables, locations, and posters
  const [enrichedNews, enrichedEvents, enrichedAnnouncements] = await Promise.all([
    enrichItemsWithDetailPages(dedupNews, 6),
    enrichItemsWithDetailPages(dedupEvents, 6),
    enrichItemsWithDetailPages(dedupAnnouncements, 6)
  ]);

  const igPosts = igSettled.status === 'fulfilled' && Array.isArray(igSettled.value?.posts)
    ? igSettled.value.posts
    : OFFICIAL_IESU_INSTAGRAM_POSTS;

  res.status(200).json({
    ok: true,
    source: reachedUpstream ? 'live' : 'fallback',
    upstreamReached: reachedUpstream,
    instagramSource: igSettled.status === 'fulfilled' ? igSettled.value?.source : 'official-fallback',
    feedFormat: 'full-detail-html+rss+instagram-graph',
    fetchedAt: new Date().toISOString(),
    officeInfo: MOCK_IESU_KARIYER_DATA.officeInfo,
    news: enrichedNews,
    events: enrichedEvents,
    announcements: enrichedAnnouncements,
    socialMedia: deduplicateSocialMediaPosts([], igPosts, 20)
  });
}
