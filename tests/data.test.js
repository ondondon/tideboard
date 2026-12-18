'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const data = require('../app/src/main/assets/data.js');

const token = '9'.repeat(77);
const market = {
  id: 41, slug: 'sample-yes', groupItemTitle: 'A', active: true,
  outcomes: '["Yes","No"]', outcomePrices: '["0.58","0.42"]',
  clobTokenIds: JSON.stringify([token, '10']), acceptingOrders: true
};
const sample = {
  slug: 'sample', title: 'Sample market', volume24hr: '0', liquidity: '',
  markets: [market]
};
test.afterEach(() => { delete global.tideGet; });

test('browse sorts open submarkets and preserves exact outcome tokens', async () => {
  global.tideGet = async url => {
    const { origin, pathname, searchParams } = new URL(url);
    assert.equal(origin + pathname, 'https://gamma-api.polymarket.com/events');
    assert.equal(searchParams.get('active'), 'true');
    assert.equal(searchParams.get('closed'), 'false');
    assert.equal(searchParams.get('order'), 'volume24hr');
    assert.equal(searchParams.get('ascending'), 'false');
    assert.equal(searchParams.get('tag_slug'), 'weather');
    assert.equal(searchParams.get('offset'), '4');
    return [{ ...sample, markets: [
      market,
      { ...market, id: '42', outcomePrices: [0.7, 0.3] },
      { ...market, id: '43', closed: true, outcomePrices: [1, 0] }
    ] }, { ...sample, slug: '../fake' }];
  };
  const { events, more } = await data.list({ category: 'weather', offset: 4, limit: 2 });
  assert.equal(more, true);
  assert.equal(events.length, 1);
  assert.equal(events[0].volume24h, 0);
  assert.equal(events[0].liquidity, null);
  assert.deepEqual(events[0].markets.map(m => m.id), ['42', '41']);
  assert.deepEqual(events[0].markets[1].outcomes[0], { name: 'Yes', price: 0.58, token });
});

test('search encodes text, uses 1-based pages and supports empty results', async () => {
  const query = '香港 & q=a+b#';
  global.tideGet = async url => {
    const { pathname, searchParams } = new URL(url);
    assert.equal(pathname, '/public-search');
    assert.equal(searchParams.get('events_status'), 'active');
    assert.equal(searchParams.get('events_tag'), 'weather');
    assert.equal(searchParams.get('page'), '3');
    assert.equal(searchParams.get('limit_per_type'), '5');
    assert.deepEqual(searchParams.getAll('q'), [query]);
    return { pagination: { hasMore: false } };
  };
  assert.deepEqual(await data.list({ query, category: 'weather', offset: 10, limit: 5 }),
    { events: [], more: false });
});

test('closed events, bad prices and malformed image URLs fail safely', async () => {
  global.tideGet = async url => {
    assert.equal(url, 'https://gamma-api.polymarket.com/events/slug/sample');
    return { ...sample, closed: true, image: 'https://polymarket-upload.s3.us-east-2.amazonaws.com@invalid.example/a',
      markets: [null, { outcomes: 'not json' }, { ...market, outcomePrices: [null, 2], clobTokenIds: 'broken' }] };
  };
  const event = await data.event('sample');
  assert.equal(event.image, '');
  assert.equal(event.markets.length, 1);
  assert.equal(event.markets[0].acceptingOrders, false);
  assert.deepEqual(event.markets[0].outcomes.map(o => o.price), [null, null]);
  assert.equal(event.markets[0].outcomes[0].token, '');
});

test('history follows v2 cursors and keeps terminal ticks, excluding invalid values', async () => {
  global.tideGet = async url => {
    const { origin, pathname, searchParams } = new URL(url);
    assert.equal(origin + pathname, 'https://data-api.polymarket.com/v2/prices-history');
    assert.equal(searchParams.get('interval'), '1m');
    assert.equal(searchParams.get('token_id'), token);
    if (searchParams.get('cursor') === 'page+=') {
      return { data: [{ timestamp: 2, price: 1 }], pagination: { next_cursor: null } };
    }
    return { data: [
      { timestamp: 2, price: 0.7 }, { timestamp: 1, price: '0' },
      { timestamp: 0, price: 0.5 }, { timestamp: 3, price: -1 }
    ], pagination: { next_cursor: 'page+=' } };
  };
  assert.deepEqual(await data.history(token, '1m'), [{ t: 1, p: 0 }, { t: 2, p: 1 }]);
});

test('book returns best prices first, discarding empty and invalid levels', async () => {
  global.tideGet = async url => {
    assert.equal(url, 'https://clob.polymarket.com/book?token_id=' + token);
    return {
      asset_id: token,
      bids: [{ price: '0.4', size: '7' }, { price: 0.5, size: 5 }, { price: 1, size: 0 }],
      asks: [{ price: 0.7, size: 1 }, { price: 0.6, size: 2 }, { price: null, size: 1 }]
    };
  };
  const levels = await data.book(token);
  assert.deepEqual(levels.bids.map(level => level.price), [0.5, 0.4]);
  assert.deepEqual(levels.asks.map(level => level.price), [0.6, 0.7]);
});

test('rejects unsafe identifiers and mismatched responses', async () => {
  global.tideGet = async () => { throw new Error('Unexpected network call'); };
  await assert.rejects(data.event('a?b=c'), /Invalid event/);
  await assert.rejects(data.event('a/../b'), /Invalid event/);
  await assert.rejects(data.history(token, '__proto__'), /Invalid interval/);
  await assert.rejects(data.book('42&token_id=22'), /Invalid token/);
  global.tideGet = async () => sample;
  await assert.rejects(data.event('something-else'), /unavailable/);
  global.tideGet = async () => ({ asset_id: '42', bids: [], asks: [] });
  await assert.rejects(data.book(token), /Invalid book/);
});
