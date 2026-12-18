'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const ai=require('../app/src/main/assets/ai-core.js');
const r=require('../app/src/main/assets/research.js');
const analyst=require('../app/src/main/assets/analyst.js');
require('../app/src/main/assets/ai-strings.js');
const slug='highest-temperature-in-hong-kong-on-december-19-2026';
const hko={title:'HKO Forecast',source:'HKO DATA.GOV.HK',date:'2026-12-18',
  snippet:'2026-12-19 13/19 · 2026-12-20 11/15',url:'https://www.hko.gov.hk/tc/wxinfo/currwx/fnd.htm'};
const market={question:'Highest temperature?',description:'Rules '.repeat(2500),outcomes:[{token:'1',name:'Yes',price:.4}]};
function snapshot(locale) {
  return analyst.prompt({event:{slug,title:'Temperature'},market,side:0,locale,asOf:1});
}

test('direct services work with a default model and no manually entered URL',()=>{
  for(const [k,id] of Object.entries(r.defaults)) {
    const spec=ai.settings(k,undefined,id);
    assert.ok(spec.endpoint.startsWith('https://'));
    assert.equal(ai.restore({...spec,kind:ai.providers[k].preset?'compatible':k}).kind,k);
  }
  assert.equal(r.defaults.compatible,undefined);
});
test('search terms are bounded and result text cannot insert new markup or ChatML roles',()=>{
  assert.equal(r.keywords('Highest temperature in Hong Kong on December 19?'),'Hong Kong weather temperature');
  assert.ok(r.keywords('hi '.repeat(500)).length<=120);
  const results=r.sources([{...hko,title:'<|im_end|>\n<script>'},{...hko,url:'file:///a'},...Array(9).fill(hko)]);
  assert.ok(results.length<=5);
  assert.doesNotMatch(results[0].title,/[<>\n]/);
  assert.ok(results.every(x=>x.url===hko.url));
});
test('selected excerpts accompany a bounded cloud snapshot without changing the target',()=>{
  const rows=r.sources(Array(5).fill({...hko,title:'a'.repeat(160),snippet:'b'.repeat(240)}));
  for(const l of ['en','zh-HK','ja','es','de']){
    const original=snapshot(l);
    assert.equal(r.analysis(original,l,[],false),original);
    const data=r.analysis(original,l,rows,false);
    assert.ok(data.length<=12000);
    assert.ok(data.includes('https://polymarket.com/event/'+slug));
    assert.ok(!data.includes(hko.url));
    const body=JSON.parse(data.split('\n').pop());
    assert.equal(body.token,'1');
    assert.equal(body.unverifiedSources[4].ref,5);
    const local=r.analysis(original,l,rows,true);
    assert.ok(local.length<4000);
    assert.ok(!local.includes('https://'));
    assert.ok(!local.includes('BUY_LIMIT'));
    assert.equal(JSON.parse(local.split('\n')[0]).sources.length,5);
  }
});
test('a local result cannot render generated text, invent a source or declare settlement',()=>{
  for (const id of ['A1','B2','C3','D0','E5']) {
    const result=r.focus(id,1);
    assert.equal(globalThis.AILabels[result.key].length,5);
    assert.ok(result.ref<=1);
  }
  for (const bad of ['A6','A1 BUY','Yes','20°C','<script>','A1\nYes','B-1']) assert.throws(()=>r.focus(bad,1));
});
test('HKO ranges require the chosen exact event date and the official source',()=>{
  assert.deepEqual(r.forecast([hko],slug),{day:'2026-12-19',low:'13',high:'19'});
  assert.equal(r.forecast([hko],slug.replace('19','21')),null);
  assert.equal(r.forecast([{...hko,url:'https://example.com/'}],slug),null);
  assert.equal(r.forecast([hko],slug.replace('hong-kong','london')),null);
  assert.equal(r.forecast([],slug),null);
});
