'use strict';
const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict');
const {test}=require('node:test');
const assets=__dirname+'/../app/src/main/assets/';
test('new installs use no key and forgetting an existing or damaged pairing requires confirmation',()=>{
for(const [i,lang] of ['en','zh-HK','ja','es','de'].entries()) {
 let listeners={},calls=[],nodes={'#port':{value:'8123'},'#connection':{},'#remove':{},'#pocketResult':{}},cfg;
 let ctx=vm.createContext({
  window:{Native:{pocketStatus:()=>JSON.stringify(cfg),pocketConnect:(...args)=>calls.push(args)}},
  document:{addEventListener:(k,f)=>listeners[k]=f},
  $:s=>nodes[s],icon:()=>'',busy:()=>'',locale:()=>lang,esc:String,ai:false,toast:()=>{}
 });
 for(let file of ['ai-strings.js','ai-view.js']) vm.runInContext(fs.readFileSync(assets+file,'utf-8'),ctx);
 const click=ai=>listeners.click({target:{closest:()=>({dataset:{ai}})}});
 cfg={installed:true,port:8123,locked:false,model:''};
 let html=ctx.aiSettings();
 assert.equal((html.match(/<input/g)||[]).length,1);
 assert.match(html,/<input id="port" type="number"/);
 assert.doesNotMatch(html,/disabled|data-ai="key"|password|data-ai="forget"/);
 assert.match(html,/127\.0\.0\.1:8123/);
 click('probe');
 assert.deepEqual(calls.splice(0),[[8123,'probe',lang]]);
 ctx.window.tidePocket('ready');
 for(let locked of [true,false]) {
   cfg=locked?{installed:true,port:8123,locked:true,model:''}:{pairingError:true};
   html=ctx.aiSettings();
   if(locked) assert.match(html,/<input id="port"[^>]* disabled/);
   else {assert.doesNotMatch(html,/data-ai="probe"|<input/);assert.ok(html.includes(ctx.AILabels.pairingError[i]));}
   assert.match(html,/data-ai="forget"/);
   assert.doesNotMatch(html,/forgetConfirmed/);
   click('forget');
   assert.equal(calls.length,0);
   const warning=nodes['#remove'].innerHTML;
   assert.ok(warning.includes(ctx.AILabels.forgetWarning[i]));
   assert.ok(warning.includes(ctx.AILabels.confirm[i]));
   assert.match(warning,/data-ai="cancel"/);
   assert.match(warning,/data-ai="forgetConfirmed"/);
   click('cancel');
   assert.equal(calls.length,0);
   assert.doesNotMatch(nodes['#connection'].outerHTML,/forgetConfirmed/);
   click('forget');
   assert.equal(calls.length,0);
   click('forgetConfirmed');
   assert.deepEqual(calls.splice(0),[[8080,'clear',lang]]);
   ctx.window.tidePocket('cleared');
 }
}
});
