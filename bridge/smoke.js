// Optional integration check with the installed native CLIs and synthetic responses.
// Only runs the clients inside a fresh network and mount namespace.
'use strict';
const assert = require('node:assert/strict');
const { spawn, spawnSync } = require('node:child_process');
const { once } = require('node:events');
const http = require('node:http');
const fs = require('node:fs');
const { join } = require('node:path');
const { args } = require('./cli.js');

function isolate() {
  const [claude, codex] = process.argv.slice(2).map(file => fs.realpathSync(file));
  assert(claude && codex, 'Supply both native CLI executables');
  const argv = [
    '--unshare-all', '--die-with-parent', '--clearenv', '--proc', '/proc', '--dev', '/dev',
    '--tmpfs', '/tmp', '--ro-bind', '/usr/lib', '/usr/lib', '--ro-bind', '/lib', '/lib',
    '--ro-bind-try', '/lib64', '/lib64',
    '--ro-bind', process.execPath, '/bin/node',
    '--ro-bind', claude, '/bin/claude', '--ro-bind', codex, '/bin/codex',
    '--ro-bind-try', join(codex, '..', 'codex-code-mode-host'), '/bin/codex-code-mode-host',
    '--ro-bind', join(__dirname, 'cli.js'), '/test/cli.js',
    '--ro-bind', join(__dirname, 'profiles.js'), '/test/profiles.js',
    '--ro-bind', __filename, '/test/smoke.js',
    '--', '/bin/node', '/test/smoke.js'
  ];
  const run = spawnSync('/usr/bin/bwrap', argv, { env: {}, cwd: '/', stdio: 'inherit', timeout: 60000 });
  assert.equal(run.status, 0, 'Isolated smoke check failed');
}

function fixture(engine) {
  const text = 'LOCAL_FIXTURE_OK';
  if (engine === 'claude') return [
    { type: 'message_start', message: { id: 'msg_test', type: 'message', role: 'assistant',
      model: 'claude-test', content: [], usage: { input_tokens: 1, output_tokens: 1 } } },
    { type: 'content_block_start', index: 0, content_block: { type: 'text', text: '' } },
    { type: 'content_block_delta', index: 0, delta: { type: 'text_delta', text } },
    { type: 'content_block_stop', index: 0 },
    { type: 'message_delta', delta: { stop_reason: 'end_turn' }, usage: { output_tokens: 2 } },
    { type: 'message_stop' }
  ];
  const item = { id: 'msg_test', type: 'message', role: 'assistant', status: 'completed',
    content: [{ type: 'output_text', text, annotations: [] }] };
  return [
    { type: 'response.created', response: { id: 'resp_test', status: 'in_progress' } },
    { type: 'response.output_item.added', output_index: 0, item: { ...item, content: [] } },
    { type: 'response.output_text.delta', output_index: 0, content_index: 0, delta: text },
    { type: 'response.output_item.done', output_index: 0, item },
    { type: 'response.completed', response: { id: 'resp_test', status: 'completed', output: [item] } }
  ];
}

async function smoke(engine) {
  const prompt = 'LOCAL_FIXTURE_PROMPT';
  const server = http.createServer(async (req, res) => {
    const chunks = [];
    for await (const chunk of req) chunks.push(chunk);
    const obj = JSON.parse(Buffer.concat(chunks));
    const path = engine === 'claude' ? '/v1/messages' : '/v1/responses';
    assert.equal(req.url.split('?')[0], path);
    assert.deepEqual(obj.tools ?? [], []);
    assert(JSON.stringify(obj.messages || obj.input).includes(prompt));
    res.writeHead(200, { 'content-type': 'text/event-stream' });
    for (const event of fixture(engine))
      res.write('event: ' + event.type + '\ndata: ' + JSON.stringify(event) + '\n\n');
    res.end();
  });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  try {
    const base = 'http://127.0.0.1:' + server.address().port;
    const cwd = fs.mkdtempSync('/tmp/test-');
    const env = { PATH: '/bin', HOME: cwd, ANTHROPIC_BASE_URL: base, ANTHROPIC_API_KEY: 'stub',
      CODEX_API_KEY: 'stub', DISABLE_AUTOUPDATER: '1', CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC: '1' };
    const binary = '/bin/' + engine;
    const version = spawnSync(binary, ['--version'], { env, cwd, encoding: 'utf8' });
    assert.equal(version.status, 0);
    const argv = args(engine);
    if (engine === 'codex') argv.splice(1, 0, '-c', 'model_provider="mock"', '-c',
      'model_providers.mock={name="Mock",base_url="' + base + '/v1",wire_api="responses",env_key="CODEX_API_KEY"}');
    const child = spawn(binary, argv, { cwd, env, timeout: 20000, stdio: ['pipe', 'pipe', 'ignore'] });
    let result = '';
    child.stdout.on('data', chunk => { result += chunk; });
    child.stdin.end(prompt);
    const [code] = await once(child, 'close');
    assert.equal(code, 0);
    assert.equal(result.trim(), 'LOCAL_FIXTURE_OK');
    console.log(version.stdout.trim(), 'passed local inference with no advertised tools');
  } finally {
    server.close();
    server.closeAllConnections();
  }
}

if (__filename === '/test/smoke.js') {
  (async () => { await smoke('codex'); await smoke('claude'); })();
} else isolate();
