'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const {readFileSync}=require('node:fs');
const {join}=require('node:path');
const Research=require('../app/src/main/assets/research.js');

test('source credits are local, deduplicated and separate from article URLs and model input',()=>{
  const news={source:'publisher'.repeat(10)+' · GDELT',title:'Story',url:'https://example.org/news'};
  const wiki={source:'Wikipedia · CC BY-SA',title:'Topic',url:'https://zh.wikipedia.org/?curid=1'};
  const rows=Research.sources([news,news,wiki,wiki]);
  const other=Research.sources([{...news,source:'Hacker News · Algolia',credit:'gdelt'}]);
  for(const [index,language] of ['en','zh-HK','ja','es','de'].entries()){
    const calls=[];
    const context=vm.createContext({document:{addEventListener(){}},icon:()=>'',locale:()=>language,
      window:{Native:{openSource:(...args)=>calls.push(args)}}});
    for(const asset of ['ai-strings.js','ai-view.js']){
      vm.runInContext(readFileSync(join(__dirname,'../app/src/main/assets',asset),'utf8'),context);
    }
    assert.equal(context.sourceCredits([]),'');
    assert.equal(context.sourceCredits(other),'');
    const credits=context.sourceCredits(rows);
    assert.equal(credits.match(/The GDELT Project/g)?.length,1);
    assert.equal(credits.match(/CC BY-SA 4\.0/g)?.length,1);
    assert.ok(credits.includes(context.AILabels.wikiCredit[index]));
    assert.ok(credits.includes(context.AILabels.newsCredit[index]));
    assert.ok(credits.includes(context.AILabels.outside[index]));
    assert.doesNotMatch(credits,/example\.org|curid/);
    assert.deepEqual(calls,[]);
    for(const ai of ['gdeltCredit','wikiCredit']) context.handleDeviceAction({dataset:{ai}});
    assert.deepEqual(calls,[['credit:gdelt',language],['credit:wikipedia',language]]);
    const prompt=Research.analysis('{"question":"Test","rules":""}',language,rows,'sample');
    assert.doesNotMatch(prompt,/"credit"|https?:|curid|gdeltproject\.org/);
  }
});
