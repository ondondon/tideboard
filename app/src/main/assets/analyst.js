// Pure, offline helpers. Nothing here reads device state, opens links or submits orders.
(function (root) {
  'use strict';

  const validPrice = n => Number.isFinite(n) && n >= 0 && n <= 1;
  const cents = n => validPrice(n) ? Number((n * 100).toFixed(6)) : null;
  const iso = ms => Number.isSafeInteger(ms) && ms > 0 && ms <= 8640000000000000
    ? new Date(ms).toISOString() : null;

  // Keep all third-party text inside one JSON string per field. Budget escaped
  // characters (including quotes) and avoid splitting a surrogate pair.
  function excerpt(value, budget) {
    if (typeof value !== 'string') return '';
    const clean = value.slice(0, budget + 1)
      .replace(/[\u0000-\u001f\u007f-\u009f\u2028-\u202e\u2066-\u2069]/g, ' ');
    let out = '';
    for (const ch of clean) {
      const cost = JSON.stringify(ch).length - 2;
      if (budget < cost) return out + '…';
      budget -= cost;
      out += ch;
    }
    return out;
  }

  function levels(rows, direction) {
    if (!Array.isArray(rows)) return [];
    return rows.filter(x => x && validPrice(x.price) && Number.isFinite(x.size) && x.size > 0)
      .sort((a, b) => direction * (a.price - b.price)).slice(0, 5)
      .map(x => ({ priceCents: cents(x.price), shares: x.size }));
  }

  function summarize(points, interval) {
    if (!Array.isArray(points)) return null;
    const rows = points.filter(x => x && validPrice(x.p) && Number.isInteger(x.t) && iso(x.t * 1000))
      .sort((a, b) => a.t - b.t);
    if (!rows.length) return null;
    const first = rows[0], last = rows[rows.length - 1];
    let low = first.p, high = first.p;
    for (const x of rows) {
      low = Math.min(low, x.p);
      high = Math.max(high, x.p);
    }
    return {
      interval: ['1d', '1w', '1m', 'max'].includes(interval) ? interval : null,
      samples: rows.length, from: iso(first.t * 1000), to: iso(last.t * 1000),
      firstCents: cents(first.p), lastCents: cents(last.p), lowCents: cents(low), highCents: cents(high)
    };
  }

  function stale(snapshot, now = Date.now()) {
    return !snapshot || !Number.isFinite(snapshot.asOf) || !Number.isFinite(now) ||
      now < snapshot.asOf || now - snapshot.asOf > 5 * 60 * 1000;
  }

  // Only the selected public fields used by the review and its on-screen facts.
  function prompt({ event, market, side, book, points, interval, asOf, bookAsOf }) {
    if (!event || typeof event.slug !== 'string' || !/^[A-Za-z0-9_-]{1,512}$/.test(event.slug))
      throw new Error('Invalid event slug');
    const outcome = market && Array.isArray(market.outcomes) && Number.isInteger(side)
      ? market.outcomes[side] : null;
    if (!outcome || typeof outcome.name !== 'string' || !outcome.name.trim())
      throw new Error('Invalid outcome');
    const snapshot = {
      asOf: iso(asOf),
      question: excerpt(market.question, 580),
      outcome: excerpt(outcome.name, 200),
      priceCents: cents(outcome.price),
      book: book ? {
        asOf: iso(bookAsOf),
        bids: levels(book.bids, -1),
        asks: levels(book.asks, 1)
      } : null,
      history: summarize(points, interval),
      rules: ''
    };
    const budget = 11000 - JSON.stringify(snapshot).length - 1;
    if (budget <= 0) throw new Error('Snapshot too large');
    snapshot.rules = excerpt(market.description, budget);
    return JSON.stringify(snapshot);
  }

  root.TideAnalyst = Object.freeze({ prompt, stale });
  if (typeof module !== 'undefined' && module.exports) module.exports = root.TideAnalyst;
})(globalThis);
