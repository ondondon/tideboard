'use strict';
const analyst = require('../app/src/main/assets/analyst.js');

function check(valid) {
  if (!valid) throw new Error('Invalid request');
}

function fields(obj, keys) {
  check(obj && typeof obj === 'object' && !Array.isArray(obj));
  check(Object.keys(obj).length === keys.length && keys.every(key => Object.hasOwn(obj, key)));
}

const timestamp = t => t === null ||
  (typeof t === 'string' && Number.isFinite(Date.parse(t)) && new Date(t).toISOString() === t);
const price = x => Number.isFinite(x) && x >= 0 && x <= 100;

function snapshot(data) {
  fields(data, ['asOf', 'eventTitle', 'eventEnd', 'question', 'marketLabel', 'outcome', 'token',
    'acceptingOrders', 'priceCents', 'book', 'history', 'rules']);
  check(typeof data.token === 'string' && /^[0-9]{1,78}$/.test(data.token));
  check(timestamp(data.asOf) && timestamp(data.eventEnd));
  check(data.priceCents === null || price(data.priceCents));
  check(typeof data.acceptingOrders === 'boolean');
  for (const [key, max] of Object.entries({
    eventTitle: 381, question: 581, marketLabel: 261, outcome: 201, rules: 11000
  })) {
    const value = data[key];
    check(typeof value === 'string' && value.length <= max &&
      !/[\u0000-\u001f\u007f-\u009f\u2028-\u202e\u2066-\u2069]/u.test(value));
  }
  check(data.eventTitle && data.outcome && data.question);
  if (data.book !== null) {
    fields(data.book, ['asOf', 'bids', 'asks']);
    check(timestamp(data.book.asOf));
    for (const side of [data.book.bids, data.book.asks]) {
      if (side === null) continue;
      check(Array.isArray(side) && side.length <= 5);
      for (const row of side) {
        fields(row, ['priceCents', 'shares']);
        check(price(row.priceCents) && Number.isFinite(row.shares) && row.shares > 0);
      }
    }
  }
  if (data.history !== null) {
    const h = data.history;
    fields(h, ['interval', 'samples', 'from', 'to', 'firstCents', 'lastCents', 'lowCents', 'highCents']);
    check(['1d', '1w', '1m', 'max', null].includes(h.interval));
    check(Number.isSafeInteger(h.samples) && h.samples > 0 && timestamp(h.from) && timestamp(h.to));
    check([h.firstCents, h.lastCents, h.lowCents, h.highCents].every(price));
  }
}

function validate(request) {
  fields(request, ['engine', 'prompt']);
  const { engine, prompt } = request;
  check(['claude', 'codex', 'agy', 'copilot'].includes(engine));
  check(typeof prompt === 'string' && prompt.length <= 12000);
  const lines = prompt.split('\n');
  const match = /^https:\/\/polymarket\.com\/event\/([a-zA-Z0-9_-]{1,512})$/.exec(lines.at(-3));
  check(match);
  const last = lines.pop();
  const data = JSON.parse(last);
  snapshot(data);
  check(JSON.stringify(data) === last);
  // Require the exact app instructions, example tokens, and official URL.
  // Only the untrusted public snapshot may vary.
  const header = lines.join('\n');
  check(['en', 'zh-HK', 'ja', 'de', 'es'].some(locale => {
    const reference = analyst.prompt({
      locale, event: { slug: match[1] },
      market: { outcomes: [{ token: data.token }] }, side: 0
    });
    return reference.slice(0, reference.lastIndexOf('\n')) === header;
  }));
  return { engine, prompt };
}

module.exports = { validate };
