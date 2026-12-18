'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
require('../app/src/main/assets/ai-strings.js');

const locales = ['en', 'zh-HK', 'ja', 'es', 'de'];
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const required = [
  'disconnect','confirm','cancel','cleared','unavailable','run','again','overview','busy','error',
  'advice','snapshot','stale','refresh','web','localConsent','localLoading','reader','deviceSetup',
  'pocketOpen','pocketGet','protected','phoneOnly','localNote','pairNote','forgetWarning',
  'badPort','pocketOffline','noModel','pocketAuth','changed','pocketTimeout','localError'
];
for(const file of ['ai-view.js','app.js']) {
  const ui=readFileSync(join(__dirname,'../app/src/main/assets',file),'utf8');
  for(const match of ui.matchAll(/aiText\('([^']+)'\)/g)) required.push(match[1]);
}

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

test('all five setups use only PocketPal and have no provider credentials entry', () => {
  const { localHint, overview, localConsent } = globalThis.AILabels;
  locales.forEach((locale,index) => {
    for (const pack of [localHint,overview,localConsent]) assert.match(pack[index], /PocketPal/, locale);
  });
  assert.doesNotMatch(JSON.stringify(globalThis.AILabels),/API key|API 金鑰|API キー|clave API|API-Schlüssel|OpenRouter|Claude Code/i);
});
