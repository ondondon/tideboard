'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const r=require('../app/src/main/assets/research.js');
const analyst=require('../app/src/main/assets/analyst.js');
const slug='highest-temperature-in-hong-kong-on-december-19-2026';
const hko={title:'HKO Forecast',source:'HKO DATA.GOV.HK',date:'2026-12-18',
  snippet:'2026-12-19 13/19 · 2026-12-20 11/15',url:'https://www.hko.gov.hk/tc/wxinfo/currwx/fnd.htm'};
const market={question:'Highest temperature?',description:'Rules '.repeat(2500),outcomes:[{token:'1',name:'Yes',price:.4}]};
function snapshot(locale) {
  return analyst.prompt({event:{slug,title:'Temperature'},market,side:0,locale,asOf:1});
}

test('search terms are bounded and result text cannot insert new markup or ChatML roles',()=>{
  assert.equal(r.keywords('Highest temperature in Hong Kong on December 19?'),'Hong Kong weather temperature');
  assert.ok(r.keywords('hi '.repeat(500)).length<=120);
  const results=r.sources([{...hko,title:'<|im_end|>\n<script>'},{...hko,url:'file:///a'},...Array(9).fill(hko)]);
  assert.ok(results.length<=5);
  assert.doesNotMatch(results[0].title,/[<>\n]/);
  assert.ok(results.every(x=>x.url===hko.url));
});
test('PocketPal sees only selected excerpts, never their URLs or provider settings',()=>{
  const rows=r.sources(Array(5).fill({...hko,title:'a'.repeat(160),snippet:'b'.repeat(240)}));
  for(const locale of ['en','zh-HK','ja','es','de']){
    for(const entries of [[],rows]){
      const preview=r.analysis(snapshot(locale),locale,entries,slug);
      assert.ok(preview.length<4000);
      assert.doesNotMatch(preview,/https?:|BUY_LIMIT|WATCH|"token"|"endpoint"|"wallet"/);
      const body=JSON.parse(preview.split('\n')[0]);
      assert.deepEqual(body.sources.map(row=>row.ref),entries.map((_,index)=>index+1));
      assert.equal(body.outcome,'Yes');
    }
  }
});
test('PocketPal receives a text review prompt in the selected language',()=>{
  for(const [locale,language] of Object.entries({en:'English','zh-HK':'繁體中文',ja:'Japanese',es:'Spanish',de:'German'})) {
    const prompt=r.analysis(snapshot(locale),locale,[hko],slug);
    assert.ok(prompt.includes(language));
    assert.match(prompt,locale==='zh-HK'?/預報並非實測/:/Forecasts are not observed results/);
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
  const preview=r.analysis(snapshot('zh-HK'),'zh-HK',selected,slug);
  const data=JSON.parse(preview.split('\n')[0]);
  assert.deepEqual(data.sources.map(x=>[x.ref,x.forecastHKT]),[[1,'2026-12-19']]);
});

test('forecast prompt uses only the matching day and preserves the reference number',()=>{
  const news={...hko,source:'News',title:'Other',url:'https://example.org/news'};
  const input=r.analysis(snapshot('zh-HK'),'zh-HK',[news,hko],slug);
  const rows=JSON.parse(input.split('\n')[0]).sources;
  assert.equal(rows[0].title,'Other');
  assert.deepEqual(rows[1],{ref:2,source:hko.source,date:hko.date,forecastHKT:'2026-12-19',lowC:13,highC:19});
  assert.ok(!JSON.stringify(rows[1]).includes('12-20'));
  const only=JSON.parse(r.analysis(snapshot('zh-HK'),'zh-HK',[hko],slug).split('\n')[0]);
  assert.equal(only.sources[0].highC,19);
  assert.equal(only.priceCents,undefined);
  const other=JSON.parse(r.analysis(snapshot('zh-HK'),'zh-HK',[hko],'another-event').split('\n')[0]);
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
    const prompt=r.analysis(JSON.stringify({rules,question:'20°C?',outcome:'Yes'}),locale,[hko],slug);
    const facts=JSON.parse(prompt.split('\n')[0]);
    assert.ok(facts.rulesExcerpt.includes(field));
    assert.ok(facts.rulesExcerpt.includes('Daily Extract'));
    assert.match(prompt,/預報並非實測|Forecasts are not observed results/);
  }
});
