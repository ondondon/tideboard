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
test('PocketPal receives a text review prompt without cloud commands or trading schema',()=>{
  for(const l of ['en','zh-HK','ja','es','de']) {
    const prompt=r.analysis(snapshot(l),l,[hko],true);
    assert.match(prompt,l==='zh-HK'?/只用繁體中文/:/Review the selected outcome/);
    assert.doesNotMatch(prompt,/BUY_LIMIT|https:|WATCH/);
    assert.match(prompt,l==='zh-HK'?/預報並非實測/:/Forecasts are not observed results/);
  }
});
test('HKO ranges require the chosen exact event date and the official source',()=>{
  assert.deepEqual(r.forecast([hko],slug),{day:'2026-12-19',low:'13',high:'19'});
  assert.equal(r.forecast([hko],slug.replace('19','21')),null);
  assert.equal(r.forecast([{...hko,url:'https://example.com/'}],slug),null);
  assert.equal(r.forecast([hko],slug.replace('hong-kong','london')),null);
  assert.equal(r.forecast([],slug),null);
});

test('only matching Hong Kong forecasts are preselected, including when a search contains unrelated cities',()=>{
  const unrelated={title:'Ely, Nevada',source:'Wikipedia',snippet:'Hong Kong Observatory',url:'https://en.wikipedia.org/wiki/Ely,_Nevada'};
  const rows=r.sources([unrelated,hko,{...hko,url:'https://example.org/hko'}, {...hko,source:'Wikipedia'}]);
  assert.deepEqual(rows.map(row=>r.selectByDefault(row,slug)),[false,true,false,false]);
  for(const other of [slug.replace('19','21'),slug.replace('hong-kong','london'),'unrelated-event']) {
    assert.equal(rows.some(row=>r.selectByDefault(row,other)),false);
  }
  assert.equal(r.selectByDefault({...hko,url:hko.url.replace('/tc/','/en/')},slug.replace('highest','lowest')),true);
  const selected=rows.filter(row=>r.selectByDefault(row,slug));
  for(const local of [true,false]) {
    const preview=r.analysis(snapshot('zh-HK'),'zh-HK',selected,local);
    const data=JSON.parse(local?preview.split('\n')[0]:preview.split('\n').pop());
    assert.deepEqual((data.sources||data.unverifiedSources).map(x=>[x.ref,x.title]),[[1,hko.title]]);
  }
});

test('forecast prompt uses only the matching day and preserves the reference number',()=>{
  for(const local of [true,false]){
    const other={...hko,source:'News',title:'Other',url:'https://example.org/news'};
    const input=r.analysis(snapshot('zh-HK'),'zh-HK',[other,hko],local,slug);
    const data=JSON.parse(local?input.split('\n')[0]:input.split('\n').pop());
    const rows=data.sources||data.unverifiedSources;
    assert.equal(rows[0].title,'Other');
    assert.deepEqual(rows[1],{ref:2,source:hko.source,date:hko.date,forecastHKT:'2026-12-19',lowC:13,highC:19});
    assert.ok(!JSON.stringify(rows[1]).includes('12-20'));
  }
  const only=JSON.parse(r.analysis(snapshot('zh-HK'),'zh-HK',[hko],true,slug).split('\n')[0]);
  assert.equal(only.sources[0].highC,19);
  assert.equal(only.priceCents,undefined);
  const other=JSON.parse(r.analysis(snapshot('zh-HK'),'zh-HK',[hko],true,'another-event').split('\n')[0]);
  assert.equal(other.sources[0].excerpt,hko.snippet);
  assert.equal(other.priceCents,40);
});

test('a forecast never provides the final measurement and only explicit settlement fields are shown',()=>{
  const field='Absolute Daily Max (deg. C)';
  const rules='Hong Kong Observatory. '+'note '.repeat(80)+'Daily Extract '+field;
  assert.equal(r.hkoRecord(rules,slug),field);
  assert.equal(r.hkoRecord(rules,slug.replace('highest','lowest')),null);
  assert.equal(r.hkoRecord(rules.replace('Max','Min'),slug.replace('highest','lowest')),field.replace('Max','Min'));
  assert.equal(r.hkoRecord(rules.replace('Daily Extract','weekly'),slug),null);
  assert.equal(r.hkoRecord(rules,slug.replace('hong-kong','tokyo')),null);
  for(const locale of ['en','zh-HK','ja','es','de']) {
    const prompt=r.analysis(JSON.stringify({rules,question:'20°C?',outcome:'Yes'}),locale,[hko],true,slug);
    const facts=JSON.parse(prompt.split('\n')[0]);
    assert.ok(facts.rulesExcerpt.includes(field));
    assert.ok(facts.rulesExcerpt.includes('Daily Extract'));
    assert.match(prompt,/預報並非實測|Forecasts are not observed results/);
  }
});
