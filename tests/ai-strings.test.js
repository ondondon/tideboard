'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
require('../app/src/main/assets/ai-strings.js');

const locales = ['en', 'zh-HK', 'ja', 'es', 'de'];
const required = [
  'settings', 'service', 'compatible', 'endpoint', 'model', 'apiHint', 'customHint',
  'continue', 'disconnect', 'confirm', 'cancel', 'setup', 'configured', 'cleared', 'invalidConfig',
  'unavailable', 'run', 'again', 'loading', 'preview', 'consent', 'overview', 'auth', 'busy',
  'timeout', 'network', 'invalid', 'rate', 'error', 'mismatch', 'advice', 'snapshot', 'stale',
  'refresh', 'incomplete', 'replace', 'hfHint', 'web', 'localConsent', 'device', 'pocketOpen','reader','keyEntry'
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

test('mobile setup offers local inference and preconfigured keys', () => {
  const { localHint, endpoint, overview, keyEntry } = globalThis.AILabels;
  locales.forEach((locale, index) => {
    assert.match(localHint[index], /PocketPal/, locale);
    assert.match(endpoint[index], /HTTPS/, locale);
    assert.match(overview[index], /PocketPal/, locale);
    assert.match(keyEntry[index], /API/, locale);
  });
});
