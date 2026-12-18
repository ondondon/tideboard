'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { tmpdir } = require('node:os');
const { join } = require('node:path');
const { once } = require('node:events');
const { createBridge, accessToken } = require('./server.js');
const { validate } = require('./validate.js');
const { run, args } = require('./cli.js');
const analyst = require('../app/src/main/assets/analyst.js');

function sample(locale = 'en') {
  return analyst.prompt({
    event: { slug: 'demo-1', title: 'Demo' }, market: {
      question: 'Which?', label: 'A', description: 'Rules. $(false) & ;',
      outcomes: [{ token: '123', price: 0.64, name: 'Yes' }]
    },
    side: 0, book: { bids: [{ price: 0.6, size: 20 }], asks: [] }, locale,
    points: [{ t: 123456789, p: 0.5 }], interval: '1d', asOf: 123000, bookAsOf: 124000
  });
}

function state(t) {
  const dir = fs.mkdtempSync(join(tmpdir(), 'tide-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  accessToken(dir, true);
  return dir;
}

async function fixture(t, runner, timeout) {
  const dir = state(t);
  const server = createBridge(dir, runner, timeout);
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => server.shutdown());
  const base = 'http://127.0.0.1:' + server.address().port;
  return (data = { prompt: sample(), engine: 'claude' }, headers = {}, path = '/v1/analyze') =>
    fetch(base + path, {
      method: 'POST', body: JSON.stringify(data),
      headers: { 'content-type': 'application/json; charset=utf-8',
        authorization: 'Bearer ' + accessToken(dir), ...headers }
    });
}

test('private state token, exclusive creation and unsafe mode rejection', t => {
  const dir = state(t);
  assert.equal(accessToken(dir).length, 43);
  assert.throws(() => accessToken(dir, true));
  fs.chmodSync(join(dir, 'token'), 0o644);
  assert.throws(() => accessToken(dir));
});

test('accepts only the five complete localized app templates and public shape', () => {
  for (const locale of ['zh-HK', 'ja', 'es', 'de', 'en']) {
    const prompt = sample(locale);
    const request = { prompt, engine: 'codex' };
    assert.deepEqual(validate(request), request);
    for (const bad of ['other', 'a'.repeat(12001), prompt + '\nextra', prompt.replace('https:', 'http:'),
      prompt.replace('/event/', '/event/../'), prompt.replace('polymarket.com', 'polymarket.com.invalid'),
      prompt.replace('"token":"123"', '"token":"1234"'), prompt.replace('"rules":', '"x":1,"rules":'),
      prompt.replace('"priceCents":64', '"priceCents":-1')])
      assert.throws(() => validate({ ...request, prompt: bad }));
    assert.throws(() => validate({ ...request, engine: 'bash' }));
    assert.throws(() => validate({ ...request, command: 'ignored' }));
  }
});

test('only authenticated bounded JSON is accepted at the exact route', async t => {
  let count = 0;
  const post = await fixture(t, async () => { count++; return 'unexpected'; });
  assert.equal((await post(undefined, { authorization: 'Bearer invalid' })).status, 401);
  assert.equal((await post(undefined, { origin: 'https://invalid.example' })).status, 415);
  assert.equal((await post(undefined, { 'content-type': 'text/html' })).status, 415);
  assert.equal((await post(undefined, {}, '/v1/analyze?x=1')).status, 404);
  assert.equal((await post({ prompt: 'x'.repeat(83000) })).status, 413);
  assert.equal((await post({ engine: 'codex', prompt: 'other' })).status, 400);
  assert.equal(count, 0);
});

test('loopback HTTP through both fake CLI processes uses stdin and minimal environment', async t => {
  const binary = join(state(t), 'fixture');
  fs.writeFileSync(binary, '#!' + process.execPath + '\n' + String.raw`
    const fs = require('node:fs');
    const input = fs.readFileSync(0, 'utf8');
    const args = process.argv.slice(2);
    const claude = args.includes('-p');
    if (!input.includes('$(false)') || args.some(x => x.includes('$(false)')) ||
        fs.readdirSync('.').length || process.env.SHOULD_NOT_LEAK ||
        !process.env.HOME.startsWith(require('node:os').tmpdir().split('/tideboard-')[0]) ||
        Boolean(process.env.ANTHROPIC_API_KEY) !== claude ||
        Boolean(process.env.CODEX_API_KEY) === claude ||
        !(claude ? args.includes('--strict-mcp-config') : args.includes('--ephemeral'))) process.exit(2);
    process.stderr.write('discard');
    process.stdout.write((claude ? 'claude' : 'codex') + ' ' + process.cwd());
  `, { mode: 0o700 });
  const post = await fixture(t, (e, p, dir, signal) => run(e, p, dir, signal,
    { SHOULD_NOT_LEAK: 'private', ANTHROPIC_API_KEY: 'fixture', CODEX_API_KEY: 'fixture' }, binary));
  for (const engine of ['claude', 'codex']) {
    const response = await post({ engine, prompt: sample() });
    assert.equal(response.status, 200);
    const { text } = await response.json();
    assert(text.startsWith(engine + ' '));
    assert.equal(fs.existsSync(text.slice(engine.length + 1)), false);
  }
});

test('global concurrency limit and hard timeout reap a blocked child', async t => {
  const binary = join(state(t), 'fixture');
  fs.writeFileSync(binary, '#!' + process.execPath + '\nsetInterval(() => {}, 1000)', { mode: 0o700 });
  let started;
  const launch = new Promise(resolve => { started = resolve; });
  const post = await fixture(t, (e, p, dir, signal) => {
    started();
    return run(e, p, dir, signal, { ANTHROPIC_API_KEY: 'fixture' }, binary);
  }, 350);
  const request = post();
  await launch;
  assert.equal((await post()).status, 429);
  assert.equal((await request).status, 504);
});

test('bounded stdout and errors do not reach clients', async t => {
  const binary = join(state(t), 'fixture');
  fs.writeFileSync(binary, '#!' + process.execPath +
    '\nprocess.stderr.write("discard");process.stdout.write("x".repeat(70000))', { mode: 0o700 });
  const post = await fixture(t, (e, p, dir, signal) =>
    run(e, p, dir, signal, { ANTHROPIC_API_KEY: 'fixture' }, binary));
  const response = await post();
  assert.equal(response.status, 502);
  assert.deepEqual(await response.json(), { error: 'Analysis unavailable' });
  assert.throws(() => args('unknown'));
});

test('analysis budget is shared by both engines', async t => {
  const post = await fixture(t, async () => 'ok');
  for (let n = 0; n < 6; n++) assert.equal((await post()).status, 200);
  assert.equal((await post({ engine: 'codex', prompt: sample() })).status, 429);
});

const { prepare, loginHome, agyResult } = require('./profiles.js');

test('personal CLI homes are opt-in, dedicated, exclusive and customization-free', t => {
  const dir = state(t);
  for (const engine of ['agy', 'copilot']) {
    const enable = { ['ODDSBEAM_' + engine.toUpperCase() + '_LOGIN']: '1' };
    assert.throws(() => loginHome(engine, dir, enable));
    prepare(engine, dir);
    assert.throws(() => prepare(engine, dir));
    assert.throws(() => loginHome(engine, dir, {}));
    const home = loginHome(engine, dir, enable);
    assert.equal(home, join(dir, engine));
    const path = join(home, engine === 'agy' ? '.gemini/config/hooks.json' : '.copilot/mcp-config.json');
    fs.writeFileSync(path, '{}');
    assert.throws(() => loginHome(engine, dir, enable));
    fs.unlinkSync(path);
    const agent = engine === 'agy' ? '.gemini/config/agents/oddsbeam.md' : '.copilot/agents/oddsbeam.agent.md';
    assert.match(fs.readFileSync(join(home, agent), 'utf8'), /tools: \[\]/);
    fs.appendFileSync(join(home, agent), 'changed');
    assert.throws(() => loginHome(engine, dir, enable));
  }
});

test('Antigravity accepts only one successful tool-free turn', () => {
  const init = { event: 'init', init: { agent: 'oddsbeam', tools: [] } };
  const step = { event: 'step_update', step_update: { step_type: 'agent_response', text_delta: 'ignored' } };
  const result = { event: 'result', result: { response: 'ok', status: 'SUCCESS', num_turns: 1 } };
  const lines = (...rows) => rows.map(row => JSON.stringify(row)).join('\n');
  assert.equal(agyResult(lines(init, step, result)), 'ok');
  for (const bad of [
    lines(init, result, result), lines(init, step), lines({ ...init, init: { tools: [] } }, result),
    lines({ ...init, init: { agent: 'oddsbeam', tools: ['run_command'] } }, result),
    lines(init, { event: 'step_update', step_update: { step_type: 'tool' } }, result),
    lines(init, { ...result, result: { ...result.result, num_turns: 2 } }),
    lines(init, { ...result, result: { ...result.result, status: 'ERROR' } })
  ]) assert.throws(() => agyResult(bad));
});

test('Antigravity and Copilot send only the app prompt on stdin to isolated fake clients', async t => {
  const binary = join(state(t), 'fixture');
  fs.writeFileSync(binary, '#!' + process.execPath + '\n' + String.raw`
    const fs = require('node:fs');
    const args = process.argv.slice(2);
    const input = fs.readFileSync(0, 'utf8');
    if (fs.readdirSync('.').length || args.some(x => x.includes('$(false)')) ||
        process.env.GH_TOKEN || process.env.GOOGLE_API_KEY || process.env.CODEX_API_KEY ||
        process.env.ANTHROPIC_API_KEY || process.env.COPILOT_GITHUB_TOKEN) process.exit(1);
    if (process.env.HOME.endsWith('/agy')) {
      const settings = JSON.parse(args[args.indexOf('--settings') + 1]);
      const x = JSON.parse(input);
      if (x.event !== 'user' || !x.message.content.includes('$(false)') ||
          args.includes('-p') || !args.includes('--disable-slash-commands') ||
          !settings.permissions.deny.includes('command(*)') ||
          !settings.permissions.deny.includes('mcp(*)') || settings.toolPermission !== 'strict') process.exit(2);
      console.log(JSON.stringify({event:'init', init:{agent:'oddsbeam', tools:[]}}));
      console.log(JSON.stringify({event:'result',result:{response:'ok',status:'SUCCESS',num_turns:1}}));
    } else {
      if (!process.env.COPILOT_HOME.endsWith('/copilot/.copilot') || !input.includes('$(false)') ||
          args.includes('-p') || !args.includes('--agent=oddsbeam') || !args.includes('--no-ask-user') ||
          !args.includes('--disable-builtin-mcps') || !args.includes('--disable-mcp-server=computer-use') ||
          !args.includes('--deny-tool=read,write,shell,url,memory')) process.exit(3);
      console.log('ok');
    }
  `, { mode: 0o700 });
  const post = await fixture(t, (e, p, dir, signal) => {
    prepare(e, dir);
    return run(e, p, dir, signal, {
      ODDSBEAM_AGY_LOGIN: '1', ODDSBEAM_COPILOT_LOGIN: '1', GH_TOKEN: 'fixture',
      GOOGLE_API_KEY: 'fixture', CODEX_API_KEY: 'fixture', ANTHROPIC_API_KEY: 'fixture',
      COPILOT_GITHUB_TOKEN: 'fixture'
    }, binary);
  });
  for (const engine of ['agy', 'copilot']) {
    const res = await post({ engine, prompt: sample('zh-HK') });
    assert.equal(res.status, 200);
    assert.deepEqual(await res.json(), { text: 'ok' });
  }
});
