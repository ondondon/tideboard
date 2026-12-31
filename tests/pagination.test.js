'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');

const rows = (start, count) => Array.from({ length: count }, (_, i) => ({
  slug: 'event-' + (start + i), title: 'Event ' + (start + i),
  markets: [{ active: true, outcomes: ['Yes', 'No'], outcomePrices: [0.2, 0.8] }]
}));

// Run the actual WebView scripts against a small document and a scripted native proxy.
async function viewer(language = 'en') {
  const nodes = { '#results': {}, '#page': {} };
  const calls = [], replies = [[]]; // initial home page
  const ctx = vm.createContext({
    URL, URLSearchParams, navigator: { language }, scrollTo() {},
    document: {
      querySelector: name => nodes[name], querySelectorAll: () => [],
      documentElement: {}, body: {}, addEventListener() {}
    },
    async fetch(path) {
      const proxy = new URL(path, 'https://appassets.androidplatform.net');
      calls.push(new URL(proxy.searchParams.get('url')).searchParams);
      const response = await replies.shift();
      return typeof response === 'number' ? { ok: false, status: response }
        : { ok: true, json: async () => response };
    }
  });
  ctx.window = ctx;
  const run = script => vm.runInContext(script, ctx);
  for (const file of ['translations', 'data', 'app']) {
    run(fs.readFileSync(__dirname + '/../app/src/main/assets/' + file + '.js', 'utf8'));
  }
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(calls.shift().get('limit'), '10');
  return { calls, replies, run, html: () => nodes['#results'].innerHTML };
}

test('sports starts small, retries the same position and counts filtered slots', async () => {
  const { calls, replies, run, html } = await viewer();
  const first = rows(0, 4);
  first[1].closed = true;
  replies.push(first, 413, rows(4, 2), rows(6, 1));
  await run("category='sports'; load(false,true)");
  await run('load(true)');
  await run('load(true)');
  assert.deepEqual(calls.map(p => [p.get('limit'), p.get('offset')]),
    [['4','0'], ['4','4'], ['2','4'], ['2','6']]);
  assert.ok(calls.every(p => p.get('tag_slug') === 'sports'));
  assert.equal(run("feed.join(',')"), 'event-0,event-2,event-3,event-4,event-5,event-6');
  assert.doesNotMatch(html(), /data-act="more"|Refresh incomplete/);
  replies.push([]);
  await run("category='weather'; load(false,true)");
  assert.equal(calls.at(-1).get('limit'), '10');
});

test('search re-pages at the same row, preserves the query and respects hasMore', async () => {
  const { calls, replies, run, html } = await viewer();
  const page = (start, count, hasMore) => ({ events: rows(start,count), pagination: { hasMore } });
  replies.push(page(0,10,true), 413, page(10,5,true), 413, page(15,1,false));
  await run("query='Hong Kong & rain'; category='weather'; load(false,true)");
  await run('load(true)');
  await run('load(true)');
  assert.deepEqual(calls.map(p => [p.get('limit_per_type'), p.get('page')]),
    [['10','1'], ['10','2'], ['5','3'], ['5','4'], ['1','16']]);
  assert.ok(calls.every(p => p.get('events_tag') === 'weather' && p.get('q') === 'Hong Kong & rain'));
  assert.equal(run("feed.join(',')"), rows(0,16).map(e => e.slug).join(','));
  assert.doesNotMatch(html(), /data-act="more"/);
});

test('a single oversized event stops with a localized warning and keeps existing cards', async () => {
  for (const [lang, message] of Object.entries({ en:'Event too large', zh:'事件資料太大',
    ja:'大きすぎます', es:'demasiado grande', de:'zu groß' })) {
    const { calls, replies, run, html } = await viewer(lang);
    replies.push(rows(0,4), 413, 413, 413);
    await run("category='sports'; load(false,true)");
    await run('load(true)');
    assert.deepEqual(calls.map(p => p.get('limit')), ['4','4','2','1']);
    assert.ok(html().includes(message));
    assert.match(html(), /Event 3/);
    assert.equal(run('offset'), 4);
  }
});

test('rate limits and gateway errors are never retried automatically', async () => {
  const { calls, replies, run, html } = await viewer();
  for (const code of [429,502]) {
    replies.push(code);
    await run('load()');
    assert.match(html(), /Refresh incomplete/);
  }
  assert.equal(calls.length, 2);
});

test('an obsolete size error cannot issue a retry after a category switch', async () => {
  const { calls, replies, run, html } = await viewer();
  let finish;
  replies.push(new Promise(resolve => { finish=resolve; }), rows(20,1));
  const old = run("category='sports'; load(false,true)");
  await run("category='tech'; load(false,true)");
  finish(413);
  await old;
  assert.equal(calls.length, 2);
  assert.match(html(), /Event 20/);
  assert.doesNotMatch(html(), /too large|Refresh incomplete/);
});
