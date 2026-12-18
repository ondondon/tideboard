'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
require('../app/src/main/assets/ai-strings.js');

const read = path => readFileSync(join(__dirname, '..', path), 'utf8');
const main = path => read('app/src/main/' + path);
const brand = 'OddsBeam AI';
const ui = main('assets/app.js');

test('Android launcher shows the new brand', () => {
  const manifest = main('AndroidManifest.xml');
  const resources = main('res/values/resources.xml');
  assert.match(manifest, /<application\b[^>]*android:label="@string\/app_name"/);
  const name = resources.match(/<string\b[^>]*\bname="app_name"[^>]*>([^<]*)<\/string>/);
  assert.equal(name?.[1].trim(), brand);
});

test('existing installs retain their application ID', () => {
  const id = read('app/build.gradle').match(/^\s*applicationId\s*(?:=\s*)?['"]([^'"]+)['"]/m);
  assert.equal(id?.[1], 'io.github.ondondon.tideboard');
});

test('document title, home header, About, and README all show the same name', () => {
  const title = main('assets/index.html').match(/<title>([^<]+)<\/title>/i)?.[1];
  const header = ui.match(/<header\b[^>]*>([\s\S]*?)<\/header>/)?.[1];
  const about = ui.match(/function about\(\)\s*\{([\s\S]*?)^\}/m)?.[1];
  for (const [name, text] of Object.entries({ title, header, about, README: read('README.md') })) {
    assert.ok(text?.includes(brand), 'Brand missing in ' + name);
  }
});

test('English and Traditional Chinese product subtitles are available', () => {
  for (const subtitle of ['AI-Powered Prediction Market Tools', 'AI 預測市場分析助手']) {
    assert.ok(ui.includes(subtitle), 'Missing subtitle ' + subtitle);
  }
});

test('all five AI setup hints refer to the renamed bridge', () => {
  const languages = ['en', 'zh-HK', 'ja', 'es', 'de'];
  const hints = globalThis.AILabels.cliHint;
  assert.equal(hints.length, languages.length);
  languages.forEach((locale, i) => {
    assert.ok(hints[i].includes(brand + ' Bridge'), 'Missing bridge name in ' + locale);
  });
});
