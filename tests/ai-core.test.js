'use strict';
const {test} = require('node:test');
const assert = require('node:assert/strict');
require('../app/src/main/assets/analyst.js');
const ai = require('../app/src/main/assets/ai-core.js');

test('API presets resolve only to their own endpoints and restore from Android metadata', () => {
  const hosts = {hf:'router.huggingface.co',openrouter:'openrouter.ai',openai:'api.openai.com',anthropic:'api.anthropic.com',
    gemini:'generativelanguage.googleapis.com',deepseek:'api.deepseek.com',groq:'api.groq.com',mistral:'api.mistral.ai'};
  for (const [kind,host] of Object.entries(hosts)) {
    const profile = ai.settings(kind,'https://example.org','vendor/name:free');
    assert.equal(new URL(profile.endpoint).hostname,host);
    assert.throws(()=>ai.restore({...profile,endpoint:'https://other.example'}));
    const android = {...profile,kind:ai.providers[kind].preset?'compatible':kind};
    assert.deepEqual(ai.restore(android),profile);
    assert.throws(()=>ai.settings(kind,null,'bad\nmodel'));
  }
  assert.equal(ai.restore({}),null);
  assert.throws(()=>ai.settings('__proto__','https://example.org','model'));
});

test('custom destinations require HTTPS, an exact path and no query, userinfo or fragment', () => {
  assert.equal(ai.settings('codex','https://host.example:8843','').endpoint,'https://host.example:8843/v1/analyze');
  assert.equal(ai.settings('claude','https://host.example/group/v1/analyze/','').model,'');
  assert.equal(ai.settings('compatible','https://host.example','test').endpoint,'https://host.example/v1/chat/completions');
  for (const value of ['https://host.example:0','http://host.example','https://user@host.example',
    'https://host.example/#frag','https://host.example?x=1','https://host.example/v1/../v1/analyze',
    'https://host.example%2f','https://host.example/chat/completions','https://host.example//v1/analyze']) {
    assert.throws(()=>ai.settings('codex',value,''));
  }
});

test('reply parser binds the final suggestion to the selected outcome', () => {
  const token = '9'.repeat(77);
  const idea = {token,action:'BUY_LIMIT',priceCents:28};
  const last = JSON.stringify(idea);
  const fence = String.fromCharCode(96).repeat(3);
  const notes = 'Analysis\nUncertainty';
  for (const suffix of [last, fence+'\n'+last+'\n'+fence, fence+'json\n'+JSON.stringify(idea,null,2)+'\n'+fence]) {
    assert.deepEqual(ai.reply(notes+'\n'+suffix,token),{notes,suggestion:idea});
  }
  for (const bad of ['Bad',last+'\n'+last, last+'\nExtra',last.replace(token,'4'),
    last.replace('BUY_LIMIT','SELL'), 'x'.repeat(65536)+'\n'+last]) assert.throws(()=>ai.reply(bad,token));
});

test('buy limits are hidden if the market is stale, inactive, unquoted or mismatched', () => {
  const idea = {token:'1',action:'BUY_LIMIT',priceCents:25};
  const fresh = {token:'1',asOf:1000,acceptingOrders:true,price:0.25,hasAsk:true};
  assert.equal(ai.canShow(idea,fresh,1000),true);
  assert.equal(ai.canShow(idea,fresh,301001),false);
  for(const change of [{token:'2'},{price:null},{hasAsk:false},{acceptingOrders:false},{asOf:1001}]) {
    assert.equal(ai.canShow(idea,{...fresh,...change},1000),false);
  }
});

test('CLI profiles restore with no model or cloud credentials in the web UI', () => {
  for (const kind of ['claude','codex','agy','copilot']) {
    const saved = ai.settings(kind,'https://host.example','ignored');
    assert.ok(ai.cli(kind));
    assert.deepEqual(saved,{kind,endpoint:'https://host.example/v1/analyze',model:''});
    assert.deepEqual(ai.restore(saved),saved);
    assert.throws(()=>ai.settings(kind,'https://host.example/chat/completions',''));
  }
  assert.equal(ai.cli('hf'),false);
});
