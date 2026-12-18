'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
require('../app/src/main/assets/ai-strings.js');

const locales = ['en', 'zh-HK', 'ja', 'es', 'de'];
const required = [
  'settings', 'service', 'compatible', 'endpoint', 'model', 'cliHint', 'apiHint', 'customHint',
  'continue', 'disconnect', 'confirm', 'cancel', 'setup', 'configured', 'cleared', 'invalidConfig',
  'unavailable', 'run', 'again', 'loading', 'preview', 'consent', 'overview', 'auth', 'busy',
  'timeout', 'network', 'invalid', 'rate', 'error', 'mismatch', 'advice', 'snapshot', 'stale',
  'refresh', 'incomplete', 'replace', 'agyHint', 'copilotHint', 'hfHint', 'codexHint', 'claudeHint'
];

test('AI setup, analysis, and error messages are present in all five languages', () => {
  const labels = globalThis.AILabels;
  for (const key of required) assert.ok(Object.hasOwn(labels, key), 'Missing label ' + key);
  for (const [key, texts] of Object.entries(labels)) {
    assert.ok(Array.isArray(texts), key);
    assert.equal(texts.length, locales.length, key);
    locales.forEach((locale, index) => {
      const value = texts[index];
      assert.ok(typeof value === 'string' && value.trim(), key + ' missing in ' + locale);
    });
  }
});

test('AI setup instructions preserve the service names and endpoint path', () => {
  const { cliHint, endpoint, overview } = globalThis.AILabels;
  locales.forEach((locale, index) => {
    assert.match(cliHint[index], /OddsBeam AI Bridge/, locale);
    assert.match(cliHint[index], /\/v1\/analyze/, locale);
    assert.match(endpoint[index], /HTTPS/, locale);
    assert.match(overview[index], /Claude Code/, locale);
    assert.match(overview[index], /Codex CLI/, locale);
  });
});
