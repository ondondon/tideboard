'use strict';

// Only non-secret configuration is visible to the page. Key entry is a native dialog.
const aiText = key => AILabels[key][['en','zh-HK','ja','es','de'].indexOf(locale())];
const providerName = id => TideAI.providers[id].name || aiText('compatible');
let detailScroll=0, snapshot=null, inflight=null, expiryTimer=null;
let configPending=false;

function aiStatus() {
  try {
    const cfg=JSON.parse(window.Native.aiStatus());
    return TideAI.restore(cfg);
  } catch { /* Browser previews have no native credential storage. */ }
  return null;
}

function fields(kind, savedConfig) {
  const isCli=TideAI.cli(kind);
  const fixed=TideAI.providers[kind].fixed;
  const old=savedConfig?.kind===kind?savedConfig:null;
  const address=isCli?'https://host.example/v1/analyze':'https://host.example/v1/chat/completions';
  const router=kind==='openrouter';
  const choices=['openrouter/free','openrouter/auto','anthropic/claude-sonnet-5.5','openai/gpt-6.2-sol','google/gemini-4-neon','deepseek/deepseek-v4.1-flash-1214'];
  const hint=router?'loginHint':isCli?'cliHint':kind==='hf'?'hfHint':fixed?'apiHint':'customHint';
  const help={agy:'agyHint',copilot:'copilotHint',codex:'codexHint',claude:'claudeHint'}[kind];
  return `${help?`<p class="providerHelp">${aiText(help)}</p>`:''}<p class="dim">${aiText(hint)}</p>
    ${isCli?`<button class="row account" data-ai="guide">${icon('external')}${aiText('bridgeGuide')}</button>`:''}
    ${fixed?`<div class="endpoint">${fixed}</div>`:
      `<label>${aiText('endpoint')}<input id="address" type="url" dir="ltr" maxlength="512" autocomplete="off" spellcheck="false" autocapitalize="off" placeholder="${address}" value="${esc(old?.endpoint)}"></label>`}
    ${fixed && (!router || old)?`<button class="row account" data-ai="account">${icon('external')}${aiText('account')}</button>`:''}
    ${isCli?'':`<label>${aiText('model')}<input id="model" type="text" dir="ltr" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="128" placeholder="${aiText('model')}" value="${esc(old?.model||(router?'openrouter/free':''))}"></label>`}
    ${router?`<div class="models">${choices.map(model=>`<button type="button" data-ai="model" data-model="${model}">${model}</button>`).join('')}</div>`:''}`;
}

function actionLabel(kind,cfg) {
  return aiText(kind!=='openrouter'?'continue':cfg?.kind==='openrouter'?'saveModel':'signin');
}

function serviceOptions(kind) {
  const groups={browserLogin:[],personalCLI:[],accessKey:[]};
  for(const k of Object.keys(TideAI.providers)) {
    const group=k==='openrouter'?'browserLogin':TideAI.cli(k)?'personalCLI':'accessKey';
    groups[group].push(`<option value="${k}" ${kind===k?'selected':''}>${providerName(k)}</option>`);
  }
  return Object.entries(groups).map(([k,options])=>
    `<optgroup label="${aiText(k)}">${options.join('')}</optgroup>`).join('');
}

function aiSettings(expand=false) {
  const cfg=aiStatus();
  const kind=cfg?.kind || 'openrouter';
  return `<section class="panel connection" id="connection">
    ${cfg?`<div class="row"><span class="aiLogo">${icon('spark')}</span>
      <div class="grow"><b>${providerName(kind)}</b> <span class="meta">${esc(cfg.model)}</span>
      <div class="endpoint" dir="ltr">${esc(cfg.endpoint)}</div></div></div>`:''}
    <details ${expand||!cfg?'open':''}><summary>${aiText(cfg?'settings':'setup')}</summary><div class="settingsBody">
      <label>${aiText('service')}<select id="service">${serviceOptions(kind)}</select></label>
      <div id="fields">${fields(kind,cfg)}</div>
      ${cfg?`<small>${aiText('replace')}</small>`:''}
      <button class="ai center" data-ai="setup"><span>${actionLabel(kind,cfg)}</span>${icon('arrow')}</button>
      ${cfg?`<div id="remove"><button class="neg" data-ai="remove">${aiText('disconnect')}</button></div>`:''}
      ${cfg?.kind==='openrouter'?`<small>${aiText('revoke')}</small>`:''}
      <div id="authNotice"></div>
      <p id="setupError" class="neg" role="alert"></p>
    </div></details>
  </section>`;
}

function configure() {
  if(configPending || inflight) return;
  const warning=$('#setupError');
  if(!window.Native?.aiConfigure) { warning.textContent=aiText('unavailable'); return; }
  try {
    const {kind,endpoint,model}=TideAI.settings($('#service').value,$('#address')?.value,$('#model')?.value);
    warning.textContent='';
    configPending=true;
    if(kind==='openrouter' && aiStatus()?.kind==='openrouter') {
      window.Native.aiRouterModel(model);
    } else {
      if(kind==='openrouter') {
        $('#authNotice').innerHTML=`<div class="between"><small>${aiText('waiting')}</small><button class="neg" data-ai="cancelLogin">${aiText('cancel')}</button></div>`;
        $('#service').disabled=true;
      }
      window.Native.aiConfigure(TideAI.providers[kind].preset?'compatible':kind,endpoint,model,locale());
    }
  } catch {
    configPending=false;
    $('#authNotice').textContent='';
    $('#service').disabled=false;
    warning.textContent=aiText('invalidConfig');
  }
}

function updateConnection() {
  if(!$('#connection')) return;
  $('#connection').outerHTML=aiSettings();
  if (ai) {
    $('#analysis').textContent='';
    refreshRunButton();
  }
}

window.tideConfigChanged = status => {
  if(!configPending) return;
  configPending=false;
  const wasLogin=Boolean($('#authNotice button'));
  if($('#authNotice')) $('#authNotice').textContent='';
  if($('#service')) $('#service').disabled=false;
  if(status==='saved') {
    updateConnection();
    toast(aiText('configured'));
  } else if(status!=='cancelled') toast(aiText(wasLogin?'loginError':'invalidConfig'));
};

function resetReview() {
  clearTimeout(expiryTimer);
  inflight=null;
  snapshot=null;
}

function renderAI() {
  detailScroll=window.scrollY;
  ai=true;
  invalidate();
  resetReview();
  $('#page').innerHTML=detailHeader()+`<main class="advisor">
    <h1>${aiText('advice')}</h1>
    <p>${esc(currentMarket().question)}</p>
    <div id="snapshot" aria-live="polite"></div>
    ${aiSettings()}
    <div id="runPanel"></div>
    <div id="analysis" role="status"></div>
    <small>${t('AI may be wrong. Check the latest prices and rules yourself.','AI 可能出錯，請自行查核最新報價及規則。')}</small>
    </main>`+dock();
  window.scrollTo(0,0);
  refreshSnapshot();
}

async function refreshSnapshot() {
  if(inflight) return;
  const key=++view;
  resetReview();
  $('#snapshot').innerHTML=busy();
  $('#analysis').textContent='';
  $('#runPanel').textContent='';
  const token=outcome().token;
  const [eventResult,bookResult,historyResult]=await Promise.allSettled([
    TideData.event(detail.slug).then(event=>({event,time:Date.now()})),
    TideData.book(token).then(data=>({data,time:Date.now()})),
    TideData.history(token,interval)
  ]);
  if(!ai || key!==view) return;
  const event=eventResult.value?.event;
  const market=event?.markets.find(m=>m.outcomes.some(o=>o.token===token));
  if(!market) {
    $('#snapshot').innerHTML=`<div class="notice">${t('Refresh failed','更新失敗')}
      <button class="secondary" data-ai="refresh">${aiText('refresh')}</button></div>`;
    return;
  }
  const chosen=market.outcomes.findIndex(o=>o.token===token);
  const o=market.outcomes[chosen];
  const levels=bookResult.value?.data;
  const history=historyResult.value;
  const asOf=eventResult.value.time;
  const prompt=TideAnalyst.prompt({event,market,side:chosen,book:levels,points:history,
    interval,locale:locale(),asOf,bookAsOf:bookResult.value?.time});
  snapshot={asOf,token,prompt,price:o.price,acceptingOrders:market.acceptingOrders,
    hasAsk:Boolean(levels?.asks.length)};
  const missing=!levels?.bids.length || !levels?.asks.length || !history?.length;
  $('#snapshot').innerHTML=`<div class="panel">
    <div class="between"><small>${aiText('snapshot')} · ${stamp(asOf)}</small>
    <button class="icon reload" data-ai="refresh" aria-label="${aiText('refresh')}">${icon('refresh')}</button></div>
    <div class="between snapshotPrice"><b class="${chosen%2?'neg':'pos'}">${esc(label(o))} · ${cents(o.price)}</b>
      <span>${esc(market.label===market.question?'':market.label)}</span></div>
    <div class="between dim"><span>${t('Bid','買價')} ${cents(levels?.bids[0]?.price)}</span>
      <span>${t('Ask','賣價')} ${cents(levels?.asks[0]?.price)}</span></div>
    ${missing?`<small>${aiText('incomplete')}</small>`:''}
    ${market.acceptingOrders?'':`<small>${t('Orders unavailable','暫不接受落單')}</small>`}
    <details><summary>${aiText('preview')}</summary><pre dir="auto">${esc(prompt)}</pre></details></div>`;
  refreshRunButton();
  expiryTimer=setTimeout(()=>{
    if(!ai || key!==view || inflight) return;
    refreshRunButton();
    if($('#analysis').textContent) $('#analysis').textContent=aiText('stale');
  },300001);
}

function refreshRunButton(again=false) {
  if(!ai || !$('#runPanel')) return;
  const run=$('#runPanel');
  run.textContent='';
  if(!aiStatus() || !snapshot || inflight) return;
  if(TideAI.stale(snapshot)) {
    run.innerHTML=`<button class="secondary more" data-ai="refresh">${aiText('refresh')}</button>`;
    return;
  }
  run.innerHTML=`<small>${aiText('consent')}</small>
    <button class="primary" data-ai="run">${icon('spark')} ${aiText(again?'again':'run')}</button>`;
}

function beginAnalysis() {
  if(!ai || inflight || configPending || !snapshot || !aiStatus()) return;
  if(TideAI.stale(snapshot) || snapshot.token!==outcome().token) { refreshRunButton(); return; }
  const id=Array.from(crypto.getRandomValues(new Uint8Array(12)), x=>x.toString(16).padStart(2,'0')).join('');
  inflight={id, key:view, token:snapshot.token};
  $('#connection details').open=false;
  $('#connection').inert=true;
  $('#snapshot button').disabled=true;
  $('#runPanel').textContent='';
  $('#analysis').innerHTML=`<div class="panel">${busy()}<small>${aiText('loading')}</small></div>`;
  try { window.Native.aiRun(id,link(),snapshot.prompt); }
  catch { window.tideAIResult(id,'error',''); }
}

// Replies are inert text. A late response cannot populate a different event or outcome.
window.tideAIResult=(id,status,text)=>{
  if(!ai || !inflight || inflight.id!==id || inflight.key!==view ||
      inflight.token!==outcome().token) return;
  inflight=null;
  $('#connection').inert=false;
  $('#snapshot button').disabled=false;
  const panel=$('#analysis');
  panel.textContent='';
  if(status!=='ok') {
    const safe=['auth','busy','timeout','network','invalid','rate'].includes(status)?status:'error';
    panel.textContent=aiText(safe);
  } else {
    try {
      const {suggestion,notes}=TideAI.reply(text,snapshot.token);
      if(!TideAI.canShow(suggestion,snapshot)) {
        panel.textContent=aiText('stale');
      } else {
        const title=suggestion.action==='WATCH'?t('Watch only','觀望'):
          t('Hypothetical buy limit','假設買入限價')+' · '+label(outcome())+' · '+fmt(suggestion.priceCents)+'¢';
        panel.innerHTML=`<section class="panel advice"><div class="row">${icon('spark')}<h2>${esc(title)}</h2></div>
          <small>${t('Not submitted','未落單')} · ${stamp(snapshot.asOf)}</small><p dir="auto"></p></section>`;
        panel.querySelector('p').textContent=notes;
      }
    } catch { panel.textContent=aiText('mismatch'); }
  }
  refreshRunButton(true);
  panel.scrollIntoView({block:'nearest'});
};

document.addEventListener('change',e=>{
  if(e.target.id==='service') {
    const cfg=aiStatus();
    $('#fields').innerHTML=fields(e.target.value,cfg);
    $('[data-ai=setup] span').textContent=actionLabel(e.target.value,cfg);
    $('#setupError').textContent='';
  }
});
document.addEventListener('click',e=>{
  const button=e.target.closest('[data-ai]');
  if(button?.dataset.ai==='cancelLogin') { window.Native.aiCancelLogin(); return; }
  if(!button || inflight || configPending) return;
  switch(button.dataset.ai) {
    case 'guide': window.Native?.aiAccount?.('bridgeGuide'); break;
    case 'account': window.Native?.aiAccount?.($('#service').value); break;
    case 'model': $('#model').value=button.dataset.model; break;
    case 'setup': configure(); break;
    case 'refresh': refreshSnapshot(); break;
    case 'run': beginAnalysis(); break;
    case 'remove':
      $('#remove').innerHTML=`<div class="between"><button data-ai="cancel">${aiText('cancel')}</button>
        <button class="neg" data-ai="confirm">${aiText('confirm')}</button></div>`;
      break;
    case 'cancel': updateConnection(); break;
    case 'confirm':
      window.Native.aiClear();
      updateConnection();
      toast(aiText(aiStatus()?'error':'cleared'));
      break;
  }
});
