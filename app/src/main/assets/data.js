// Public market data only. The host provides tideGet(url) -> Promise<JSON>.
(function (root) {
  'use strict';

  const gamma = 'https://gamma-api.polymarket.com';
  const prices = 'https://data-api.polymarket.com/v2/prices-history';
  const clob = 'https://clob.polymarket.com';
  const categories = ['all', 'weather', 'politics', 'sports', 'crypto', 'tech'];
  const buckets = { '1d': 300, '1w': 1800, '1m': 10800, max: 43200 };

  const text = x => typeof x === 'string' ? x.trim() : '';
  const id = x => Number.isSafeInteger(x) ? String(x) : text(x);
  const slug = x => typeof x === 'string' && /^[A-Za-z0-9_-]{1,512}$/.test(x) ? x : '';
  // Token IDs exceed JS integer precision. Never round-trip through Number.
  const tokenId = x => typeof x === 'string' && /^[0-9]{1,78}$/.test(x) ? x : '';

  function number(x, low = 0, high = Infinity) {
    if (typeof x !== 'number' && !text(x)) return null;
    const n = Number(x);
    return Number.isFinite(n) && n >= low && n <= high ? n : null;
  }

  function array(x) {
    if (typeof x === 'string') {
      try { x = JSON.parse(x); } catch (_) { return []; }
    }
    return Array.isArray(x) ? x : [];
  }

  function imageUrl(value) {
    try {
      const url = new URL(value);
      if (url.origin === 'https://polymarket-upload.s3.us-east-2.amazonaws.com' &&
          !url.username && !url.password) return url.href;
    } catch (_) { /* A missing image is optional. */ }
    return '';
  }

  function market(m, event) {
    if (!m || typeof m !== 'object') return null;
    const prices = array(m.outcomePrices);
    const tokens = array(m.clobTokenIds);
    // Join by index before validating. Dropping one bad label first could
    // associate a different side with the displayed quote and order book.
    const outcomes = array(m.outcomes).map((name, i) => ({
      name: text(name), price: number(prices[i], 0, 1), token: tokenId(tokens[i])
    }));
    if (!outcomes.length || outcomes.some(o => !o.name)) return null;
    const question = text(m.question) || text(event.title);
    const active = event.active !== false && m.active === true;
    const closed = event.closed === true || m.closed === true;
    return {
      id: id(m.id) || slug(m.slug) || outcomes[0].token,
      slug: slug(m.slug), question, label: text(m.groupItemTitle) || question,
      description: text(m.description) || text(event.description),
      active, closed, acceptingOrders: active && !closed && m.acceptingOrders === true,
      outcomes, change24h: number(m.oneDayPriceChange, -1, 1)
    };
  }

  function normalize(e) {
    if (!e || !slug(e.slug) || !text(e.title)) return null;
    const all = array(e.markets).map(m => market(m, e)).filter(Boolean);
    const open = all.filter(m => m.active && !m.closed);
    const markets = open.length ? open : all;
    if (!markets.length) return null;
    const rank = m => m.outcomes[0].price === null ? -1 : m.outcomes[0].price;
    markets.sort((a, b) => rank(b) - rank(a));
    return {
      id: id(e.id) || e.slug, slug: e.slug, title: text(e.title),
      image: imageUrl(e.icon) || imageUrl(e.image), volume24h: number(e.volume24hr),
      liquidity: number(e.liquidity), endDate: text(e.endDate), markets
    };
  }

  async function list({ category = 'all', query = '', offset = 0, limit = 20 } = {}) {
    if (!categories.includes(category)) throw new Error('Invalid category');
    if (!Number.isSafeInteger(limit) || limit < 1 || limit > 100 ||
        !Number.isSafeInteger(offset) || offset < 0) throw new Error('Invalid page');
    const q = text(query);
    const path = q ? '/public-search' : '/events';
    const params = new URLSearchParams(q ? {
      q, events_status: 'active', limit_per_type: limit, page: 1 + Math.floor(offset / limit)
    } : {
      active: true, closed: false, order: 'volume24hr', ascending: false, limit, offset
    });
    if (category !== 'all') params.set(q ? 'events_tag' : 'tag_slug', category);
    const raw = await root.tideGet(gamma + path + '?' + params);
    // Gamma omits "events" for a search with no matches.
    const rows = q && raw && raw.pagination && raw.events == null ? [] : q ? raw && raw.events : raw;
    if (!Array.isArray(rows)) throw new Error('Invalid events response');
    const events = rows.filter(e => e && !e.closed && e.active !== false)
      .map(normalize).filter(e => e && e.markets.some(m => !m.closed));
    const more = q && raw.pagination && typeof raw.pagination.hasMore === 'boolean'
      ? raw.pagination.hasMore : rows.length >= limit;
    return { events, more };
  }

  async function event(key) {
    if (!slug(key)) throw new Error('Invalid event slug');
    const result = normalize(await root.tideGet(gamma + '/events/slug/' + key));
    if (!result || result.slug !== key) throw new Error('Event unavailable');
    return result;
  }

  async function history(token, interval = '1d') {
    if (!tokenId(token)) throw new Error('Invalid token');
    if (!Object.prototype.hasOwnProperty.call(buckets, interval)) throw new Error('Invalid interval');
    const params = new URLSearchParams({ token_id: token, interval, bucket_seconds: buckets[interval] });
    const points = new Map();
    const cursors = new Set();
    while (true) {
      const page = await root.tideGet(prices + '?' + params);
      if (!page || !Array.isArray(page.data)) throw new Error('Invalid history response');
      for (const point of page.data) {
        if (!point) continue;
        const t = number(point.timestamp, 1, 8640000000000);
        const p = number(point.price, 0, 1);
        if (Number.isInteger(t) && p !== null) points.set(t, p);
      }
      const cursor = text(page.pagination && page.pagination.next_cursor);
      if (!cursor) break;
      if (cursors.has(cursor) || cursors.size >= 20) throw new Error('Invalid history pagination');
      cursors.add(cursor);
      params.set('cursor', cursor);
    }
    return Array.from(points, ([t, p]) => ({ t, p })).sort((a, b) => a.t - b.t);
  }

  async function book(token) {
    if (!tokenId(token)) throw new Error('Invalid token');
    const raw = await root.tideGet(clob + '/book?token_id=' + token);
    if (!raw || (raw.asset_id != null && raw.asset_id !== token) ||
        !Array.isArray(raw.bids) || !Array.isArray(raw.asks)) throw new Error('Invalid book response');
    const levels = (items, direction) => items.filter(Boolean)
      .map(item => ({ price: number(item.price, 0, 1), size: number(item.size) }))
      .filter(level => level.price !== null && level.size > 0)
      .sort((a, b) => direction * (a.price - b.price));
    return { bids: levels(raw.bids, -1), asks: levels(raw.asks, 1) };
  }

  root.TideData = Object.freeze({ list, event, history, book });
  if (typeof module !== 'undefined' && module.exports) module.exports = root.TideData;
})(globalThis);
