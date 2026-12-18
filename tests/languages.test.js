'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
require('../app/src/main/assets/translations.js');

const source = readFileSync(join(__dirname, '../app/src/main/assets/app.js'), 'utf8');
const languages = ['ja', 'es', 'de'];

function checkEntry(en, tc) {
  assert.ok(en.trim() && tc.trim(), 'English and Traditional Chinese must be nonempty');
  const values = globalThis.translations[en];
  assert.ok(Array.isArray(values), 'Missing translation for ' + en);
  assert.equal(values.length, languages.length, en);
  languages.forEach((language, index) => {
    const text = values[index];
    assert.ok(typeof text === 'string' && text.trim(), language + ' missing for ' + en);
    if (en.endsWith(' ')) assert.ok(text.endsWith(' '), language + ' needs trailing space for ' + en);
  });
}

test('every literal t() label includes all interface languages', () => {
  const calls = [...source.matchAll(/\bt\s*\(/g)];
  const labels = [...source.matchAll(/\bt\s*\(\s*(['"])(.*?)\1\s*,\s*(['"])(.*?)\3\s*\)/g)];
  const cities = [...source.matchAll(/\bt\s*\(\s*city\s*,\s*tc\s*\)/g)];
  assert.ok(labels.length > 0);
  assert.equal(labels.length + cities.length, calls.length, 'Unhandled translation call');
  for (const [, , en, , tc] of labels) checkEntry(en, tc);
});

test('all weather search cities have translations', () => {
  const match = source.match(/(\[\[\s*'[^\n]*?\]\])\.map\(\(\[city,\s*tc\]/);
  assert.ok(match, 'Expected the city lookup in filters()');
  const cities = JSON.parse(match[1].replaceAll("'", '"'));
  assert.ok(cities.length);
  for (const [city, tc] of cities) checkEntry(city, tc);
});
