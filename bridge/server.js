'use strict';
const { randomBytes, timingSafeEqual } = require('node:crypto');
const fs = require('node:fs');
const http = require('node:http');
const { homedir } = require('node:os');
const { join } = require('node:path');
const { run } = require('./cli.js');
const { validate } = require('./validate.js');
const { prepare } = require('./profiles.js');

const LOOPBACK = '127.0.0.1';
const MAX_BYTES = 80 * 1024;

function accessToken(state, init = false) {
  if (init) fs.mkdirSync(state, { mode: 0o700, recursive: true });
  const dir = fs.lstatSync(state);
  if (!dir.isDirectory() || dir.uid !== process.getuid() || (dir.mode & 0o077))
    throw new Error('Unsafe state directory');
  const path = join(state, 'token');
  if (init) {
    fs.writeFileSync(path, randomBytes(32).toString('base64url') + '\n', { mode: 0o600, flag: 'wx' });
    return;
  }
  const file = fs.lstatSync(path);
  if (!file.isFile() || file.uid !== process.getuid() || file.nlink !== 1 ||
      file.size !== 44 || (file.mode & 0o777) !== 0o600)
    throw new Error('Unsafe token file');
  const token = fs.readFileSync(path, 'utf8').trim();
  if (!/^[A-Za-z0-9_-]{43}$/.test(token)) throw new Error('Invalid token file');
  return token;
}

function limit(count, windowMs) {
  const hits = [];
  return () => {
    const now = performance.now();
    while (hits.length && hits[0] <= now - windowMs) hits.shift();
    if (hits.length >= count) return false;
    hits.push(now);
    return true;
  };
}

function reply(res, status, text) {
  if (res.destroyed || res.writableEnded) return;
  res.writeHead(status, {
    'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store',
    'x-content-type-options': 'nosniff', connection: 'close'
  });
  res.end(JSON.stringify(status === 200 ? { text } : { error: 'Analysis unavailable' }));
}

async function body(req) {
  const chunks = [];
  let bytes = 0;
  for await (const chunk of req.iterator({ destroyOnReturn: false })) {
    bytes += chunk.length;
    if (bytes > MAX_BYTES) return null;
    chunks.push(chunk);
  }
  return validate(JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(Buffer.concat(chunks))));
}

function createBridge(state, runner = run, timeoutMs = 140000) {
  const expected = Buffer.from('Bearer ' + accessToken(state));
  const attempts = limit(90, 60000);
  const calls = limit(6, 60000);
  const hourly = limit(60, 3600000);
  let active = null;
  async function handle(req, res) {
    if (!attempts()) return reply(res, 429);
    if (req.url !== '/v1/analyze' || req.method !== 'POST') return reply(res, 404);
    const authorization = Buffer.from(req.headers.authorization || '');
    if (req.headersDistinct.authorization?.length !== 1 ||
        expected.length !== authorization.length || !timingSafeEqual(expected, authorization))
      return reply(res, 401);
    if (req.headers.origin || req.headers['content-encoding'] ||
        !/^application\/json(?:\s*;\s*charset=utf-8)?$/i.test(req.headers['content-type'] || ''))
      return reply(res, 415);
    if (+req.headers['content-length'] > MAX_BYTES) return reply(res, 413);
    let task;
    try { task = await body(req); } catch { return reply(res, 400); }
    if (!task) return reply(res, 413);
    if (res.destroyed) return;
    if (active || !calls() || !hourly()) return reply(res, 429);
    const controller = new AbortController();
    active = controller;
    const cancel = () => controller.abort();
    const timer = setTimeout(cancel, timeoutMs);
    res.once('close', cancel);
    try {
      const answer = await runner(task.engine, task.prompt, state, controller.signal);
      if (controller.signal.aborted) return reply(res, 504);
      return reply(res, 200, answer);
    } catch {
      return reply(res, controller.signal.aborted ? 504 : 502);
    } finally {
      clearTimeout(timer);
      res.off('close', cancel);
      active = null;
    }
  }

  const server = http.createServer({
    requestTimeout: 12000, headersTimeout: 6000, connectionsCheckingInterval: 1000, maxHeaderSize: 8192
  }, (req, res) => { handle(req, res).catch(() => reply(res, 500)); });
  server.maxConnections = 24;
  server.on('checkContinue', (_req, res) => reply(res, 417));
  server.shutdown = () => {
    active?.abort();
    server.close();
    server.closeAllConnections();
  };
  return server;
}

if (require.main === module) {
  try {
    if (process.platform !== 'linux' || process.getuid() === 0 || +process.versions.node.split('.')[0] < 22)
      throw new Error('Requires an unprivileged Linux user and Node 22+');
    process.umask(0o077);
    const state = join(homedir(), '.tideboard');
    if (process.argv[2] === 'init') {
      accessToken(state, true);
      console.log('Generated a private access token in ~/.tideboard/token (0600).');
    } else if (['prepare-agy', 'prepare-copilot'].includes(process.argv[2])) {
      prepare(process.argv[2].slice('prepare-'.length), state);
      console.log('Created a private CLI home. Complete the official CLI sign-in separately.');
    } else if (process.argv[2] === 'serve') {
      const server = createBridge(state);
      server.on('error', () => {
        console.error('Could not start the loopback listener.');
        process.exitCode = 1;
      });
      process.once('SIGINT', server.shutdown);
      process.once('SIGTERM', server.shutdown);
      server.listen(8787, LOOPBACK, () => console.log('OddsBeam AI listening on 127.0.0.1:8787'));
    } else throw new Error('Invalid command');
  } catch {
    console.error('Check Node 22+, unprivileged Linux account, init/serve and private token permissions.');
    process.exitCode = 1;
  }
}
module.exports = { accessToken, createBridge };
