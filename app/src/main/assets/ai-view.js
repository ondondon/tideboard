'use strict';

// API secrets are entered only in Android's protected dialog.
const aiText = key => AILabels[key][['en','zh-HK','ja','es','de'].indexOf(locale())];
const providerName = id => TideAI.providers[id].name || aiText('compatible');
let detailScroll=0, snapshot=null, inflight=null, expiryTimer=null;
let configPending=false, selectedMode=null, searchJob=null, evidence=[];

function aiStatus() {
  try { return TideAI.restore(JSON.parse(window.Native.aiStatus())); }
  catch { return null; }
}
function pocketStatus(){
  try {return JSON.parse(window.Native.pocketStatus());}
  catch {return {};}
}
function modelState() { return pocketStatus().model?'ready':'idle'; }
function activeMode(cfg) {
  const mode=selectedMode||read('analysis-mode',null);
  if(mode==='local'||mode==='api') return mode;
  return cfg?'api':'local';
}
const localMode=()=>$('#connection')?.dataset.mode==='local';
function requestId() {
  return Array.from(crypto.getRandomValues(new Uint8Array(12)), x=>x.toString(16).padStart(2,'0')).join('');
}
function pocketFields() {
  const cfg=pocketStatus();
  return `<div class="modelBox">
    <p class="providerHelp">${aiText('localHint')}</p>
    <button class="row account" data-ai="pocketOpen">${icon('external')}${aiText(cfg.installed?'pocketOpen':'pocketGet')}</button>
    <div class="endpoint">127.0.0.1:${cfg.port||8080} · ${aiText(cfg.locked?'protected':'phoneOnly')}</div>
    <button class="primary" data-ai="probe">${aiText('probe')}</button>
    <div id="pocketResult" role="status">${cfg.model?'✓ '+esc(cfg.model):''}</div>
    <details><summary>${aiText('advanced')}</summary>
      <label>${aiText('port')}<input id="port" type="number" inputmode="numeric" min="1024" max="65535" value="${cfg.port||8080}"></label>
      <small>${aiText('keyNote')}</small>
      <button class="ai" data-ai="pocketKey">${aiText('pocketKey')}</button>
      ${cfg.locked?`<button class="neg" data-ai="forget">${aiText('disconnect')}</button>`:''}
    </details>
    ${cfg.legacy?`<div id="deleteModel"><button class="neg" data-ai="delete">${aiText('oldModels')}</button></div>`:''}
  </div>`;
}
function probePocket(action) {
  const port=Number($('#port').value);
  if(!Number.isInteger(port)||port<1024||port>65535) {
    $('#pocketResult').textContent=aiText('badPort');return;
  }
  if(!window.Native?.pocketConnect) { toast(aiText('unavailable'));return; }
  configPending=true;
  $('#pocketResult').innerHTML=busy();
  $('#connection').inert=true;
  try {window.Native.pocketConnect(port,action,locale());}
  catch {window.tidePocket('error');}
}
function pocketError(status) {
  const messages={network:'pocketOffline',noModel:'noModel',auth:'pocketAuth',changed:'changed',timeout:'pocketTimeout',busy:'busy',invalid:'badPort'};
  return aiText(messages[status]||'localError');
}
window.tidePocket=status=>{
  configPending=false;
  if(!localMode()) return;
  $('#connection').inert=false;
  const attempted=$('#port')?.value;
  updateConnection(true);
  if(status!=='ready'&&status!=='cleared'&&attempted&&$('#port').value!==attempted) {
    $('#port').value=attempted;
    $('#port').closest('details').open=true;
  }
  if(status==='cleared') toast(aiText('cleared'));
  else if(status!=='ready'&&status!=='cancelled') $('#pocketResult').textContent=pocketError(status);
};

function fields(kind,savedConfig) {
  const fixed=TideAI.providers[kind].fixed;
  const old=savedConfig?.kind===kind?savedConfig:null;
  const router=kind==='openrouter';
  const model=old?.model||Research.defaults[kind]||'';
  const hint=router?'loginHint':kind==='hf'?'hfHint':fixed?'apiHint':'customHint';
  return `<p>${aiText(hint)}</p>
    ${fixed?'':`<label>${aiText('endpoint')}<input id="address" type="url" dir="ltr" maxlength="512" autocomplete="off" spellcheck="false" autocapitalize="off" placeholder="https://host.example/v1/chat/completions" value="${esc(old?.endpoint)}"></label>`}
    <label>${aiText('model')}<input id="model" type="text" dir="ltr" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="128" placeholder="${aiText('model')}" value="${esc(model)}"></label>
    ${fixed && (!router || old)?`<button class="row account" data-ai="account">${icon('external')}${aiText('account')}</button>`:''}`;
}

function actionLabel(kind,cfg) {
  return aiText(kind!=='openrouter'?'keyEntry':cfg?.kind==='openrouter'?'saveModel':'signin');
}
function cloudFields(cfg) {
  // Gracefully keep a previously paired bridge usable. New users never need a host.
  const legacy=cfg && TideAI.cli(cfg.kind);
  const kind=cfg&&!legacy?cfg.kind:'openai';
  const services=['openai','anthropic','gemini','deepseek','groq','mistral','hf','routerkey','compatible','openrouter'];
  return `${cfg?`<div class="savedService"><b>${esc(providerName(cfg.kind))}</b> · ${esc(cfg.model)}
      <div class="endpoint" dir="ltr">${esc(cfg.endpoint)}</div>
      <div id="remove"><button class="neg" data-ai="remove">${aiText('disconnect')}</button></div>
      ${cfg.kind==='openrouter'||cfg.kind==='routerkey'?`<small>${aiText('revoke')}</small>`:''}</div>`:''}
    <label>${aiText('service')}<select id="service">${services.map(k=>
      `<option value="${k}" ${kind===k?'selected':''}>${providerName(k)}${k==='openrouter'?' · '+aiText('browserLogin'):k==='routerkey'?' · API':''}</option>`).join('')}</select></label>
    <div id="fields">${fields(kind,cfg)}</div>
    ${cfg?`<small>${aiText('replace')}</small>`:''}
    <button class="ai center" data-ai="setup"><span>${actionLabel(kind,cfg)}</span>${icon('arrow')}</button>
    <div id="authNotice"></div><p id="setupError" class="neg" role="alert"></p>`;
}
function aiSettings(expand=false) {
  const cfg=aiStatus(), state=modelState();
  const local=activeMode(cfg)==='local';
  const configured=local?state==='ready':!!cfg;
  const name=local?'PocketPal · '+pocketStatus().model:cfg?providerName(cfg.kind):'';
  return `<section class="panel connection" id="connection" data-mode="${local?'local':'api'}">
    <div class="modeSwitch">
      <button data-ai="local" aria-pressed="${local}">${aiText('device')}</button>
      <button data-ai="api" aria-pressed="${!local}">${aiText('key')}</button>
    </div>
    <details ${expand||!configured?'open':''}><summary>${configured?esc(name):aiText(local?'deviceSetup':'setup')}</summary>
      <div class="settingsBody">${local?`<div id="modelFields">${pocketFields()}</div>`:cloudFields(cfg)}</div>
    </details></section>`;
}
function chooseMode(mode) {
  selectedMode=mode;
  save('analysis-mode',mode);
  updateConnection(true);
}

function searchPanel() {
  const q=Research.keywords(detail.title);
  return `<section class="panel sources" id="sources">
    <h2 class="row">${icon('search')}${aiText('web')}</h2>
    <p>${aiText('searchHint')}</p>
    <div class="search"><input id="topic" type="search" maxlength="160" aria-label="${aiText('web')}" value="${esc(q)}" autocomplete="off" spellcheck="false">
    <button data-ai="search">${aiText('searchNow')}</button></div>
    <div id="findings" aria-live="polite"></div></section>`;
}

function showSources() {
  $('#findings').innerHTML=`<p>${aiText('useEvidence')}</p>`+evidence.map((r,i)=>
    `<div class="finding"><label><input type="checkbox" data-ref="${i}"${Research.selectByDefault(r,detail.slug)?' checked':''}><span><b class="mint"></b>${esc(r.title)}</span></label>
      ${r.snippet?`<p>${esc(r.snippet)}</p>`:''}
      <button class="row account" data-ai="source" data-index="${i}">${esc(r.source)} ${esc(r.date)} ${icon('external')}</button></div>`).join('');
}
function findEvidence() {
  if(!snapshot||inflight||searchJob||!$('#topic')) return;
  const q=$('#topic').value.trim();
  if(!q) return $('#topic').focus();
  searchJob={id:requestId(),key:view};
  evidence=[];
  $('#findings').innerHTML=busy();
  $('#topic').disabled=true;
  $('[data-ai=search]').disabled=true;
  $('#analysis').textContent='';
  refreshRunButton();
  try { window.Native.searchSources(searchJob.id,q,locale()); }
  catch { window.tideEvidence(searchJob.id,null); }
}
window.tideEvidence=(id,raw)=>{
  if(!ai||searchJob?.id!==id||searchJob.key!==view) return;
  searchJob=null;
  $('#topic').disabled=false;
  $('[data-ai=search]').disabled=false;
  try { evidence=Research.sources(JSON.parse(raw)); } catch { evidence=[]; }
  if(evidence.length) showSources();
  else $('#findings').textContent=aiText('noResults');
  refreshRunButton();
};

function chosenSources() {
  return Array.from(document.querySelectorAll('[data-ref]:checked'), el=>evidence[Number(el.dataset.ref)]);
}

function localReview(text,partial) {
  const rows=chosenSources(), prediction=Research.forecast(rows,detail.slug);
  const data=JSON.parse(snapshot.prompt.split('\n').pop());
  const bid=data.book?.bids[0]?.priceCents,ask=data.book?.asks[0]?.priceCents;
  const meta=[];
  if(Number.isFinite(bid)&&Number.isFinite(ask)&&ask>=bid)
    meta.push(aiText('spread')+' · '+fmt(ask-bid)+'¢');
  if(data.history) meta.push(interval+' · '+fmt(data.history.lowCents)+'¢ – '+fmt(data.history.highCents)+'¢');
  const record=prediction&&Research.hkoRecord(data.rules,detail.slug);
  const forecast=prediction?`<div class="forecast">
    <b>${aiText('hkoForecast')} · ${esc(prediction.day)} · ${esc(prediction.low)}°C – ${esc(prediction.high)}°C</b>
    <p>${aiText('hkoCheck')}</p>
    ${record?`<p>${aiText('ruleField')} · Daily Extract · ${esc(record)}</p>`:''}
  </div>`:'';


  return `${forecast}<section class="panel advice"><h2>PocketPal · ${esc(pocketStatus().model.split('/').pop())}</h2>
    ${partial?'<strong class="neg">'+aiText('partial')+'</strong>':''}
    <p>${esc(text)}</p>${meta.map(line=>`<p class="fact">${esc(line)}</p>`).join('')}
    <small>${aiText('caution')}</small></section>`;
}

function analysisPrompt(cfg) {
  const local=localMode();
  if(!local&&cfg&&TideAI.cli(cfg.kind)) return snapshot.prompt;
  const rows=chosenSources();
  return Research.analysis(snapshot.prompt,locale(),rows,local,detail.slug);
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

function updateConnection(expand=false) {
  if(!$('#connection')) return;
  $('#connection').outerHTML=aiSettings(expand);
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

function resetReview(keepSources=false) {
  clearTimeout(expiryTimer);
  if(inflight?.local) window.Native?.stopLocal?.();
  inflight=null;
  searchJob=null;
  if(!keepSources) evidence=[];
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
    <div id="searchBox"></div>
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
  // A price refresh keeps completed searches and the user's exact checkbox choices.
  // An outstanding search belongs to the previous snapshot and must not populate this one.
  const keepSources=!searchJob && !!$('#sources');
  resetReview(keepSources);
  if(!keepSources) $('#searchBox').textContent='';
  $('#searchBox').hidden=true;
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
    <details><summary>${aiText('previewData')}</summary><pre dir="auto">${esc(prompt)}</pre></details></div>`;
  if(!keepSources) $('#searchBox').innerHTML=searchPanel();
  $('#searchBox').hidden=false;
  refreshRunButton();
  expiryTimer=setTimeout(()=>{
    if(!ai || key!==view || inflight) return;
    refreshRunButton();
    if($('#analysis').textContent) $('#analysis').textContent=aiText('stale');
  },300001);
}

function refreshRunButton(again=false) {
  if(!ai||!$('#runPanel')||inflight) return;
  const run=$('#runPanel'),local=localMode(),cfg=aiStatus();
  run.textContent='';
  if(!snapshot) return;
  const bridge=!local&&cfg&&TideAI.cli(cfg.kind);
  $('#sources').hidden=!!bridge;
  const preview=$('#snapshot pre');
  const prompt=analysisPrompt(cfg);
  if (preview) preview.textContent=prompt;
  let ref=0;
  document.querySelectorAll("[data-ref]").forEach(el=>{ el.nextElementSibling.firstElementChild.textContent=el.checked?"["+(++ref)+"] ":""; });
  if(searchJob || (local ? modelState()!=='ready' : !cfg)) return;
  if(TideAI.stale(snapshot)) {
    run.innerHTML=`<button class="secondary more" data-ai="refresh">${aiText('refresh')}</button>`;
    return;
  }
  const target=local?'PocketPal':providerName(cfg.kind);
  run.innerHTML=`<small>${aiText(local?'localConsent':'consent')}</small>
    <button class="primary" data-ai="run">${icon('spark')} ${aiText(again?'again':'run')} · ${esc(target)}</button>`;
}

function beginAnalysis() {
  const local=localMode(), cfg=aiStatus();
  if(!ai || inflight || configPending || searchJob || !snapshot || (local?modelState()!=='ready':!cfg)) return;
  if(TideAI.stale(snapshot) || snapshot.token!==outcome().token) { refreshRunButton(); return; }
  const id=requestId(), prompt=analysisPrompt(cfg);
  if($('#snapshot pre').textContent!==prompt) { refreshRunButton(); return; }
  inflight={id, key:view, token:snapshot.token,local};
  $('#connection details').open=false;
  $('#connection').inert=true;
  $('#sources').inert=true;
  $('#snapshot button').disabled=true;
  $('#runPanel').textContent='';
  $('#analysis').innerHTML=`<div class="panel">${busy()}<small>${aiText(local?'localLoading':'loading')}</small>
    ${local?`<button class="neg" data-ai="stop">${aiText('cancel')}</button>`:''}</div>`;
  try {
    if (local) window.Native.runLocal(id,link(),prompt,pocketStatus().model);
    else window.Native.aiRun(id,link(),prompt);
  } catch { window.tideAIResult(id,'error',''); }
}

function handleDeviceAction(button) {
  switch(button.dataset.ai) {
    case 'local': case 'api': chooseMode(button.dataset.ai); break;
    case 'probe': probePocket('probe'); break;
    case 'pocketKey': probePocket('key'); break;
    case 'pocketOpen': window.Native?.openPocket?.(); break;
    case 'forget': probePocket('clear'); break;
    case 'delete':
      $('#deleteModel').innerHTML=`<button data-ai="cancel">${aiText('cancel')}</button> · <button class="neg" data-ai="deleteConfirmed">${aiText('confirm')}</button>`;
      break;
    case 'deleteConfirmed': if(!window.Native.removeOldModels()) toast(aiText('error')); updateConnection(true); break;
    case 'search': findEvidence(); break;
    case 'source': window.Native?.openSource?.(evidence[Number(button.dataset.index)].url,locale()); break;
  }
}

document.addEventListener('keydown',e=>{
  if(e.target.id==='topic' && e.key==='Enter') { e.preventDefault();findEvidence(); }
});
document.addEventListener('input',e=>{
  if(e.target.id==='topic'&&evidence.length) {
    evidence=[]; $('#findings').textContent=''; $('#analysis').textContent=''; refreshRunButton();
  }
});

// Replies are inert text. A late response cannot populate a different event or outcome.
window.tideAIResult=(id,status,text)=>{
  if(!ai || !inflight || inflight.id!==id || inflight.key!==view ||
      inflight.token!==outcome().token) return;
  const {local,cancelled}=inflight;
  inflight=null;
  $('#sources').inert=false;
  $('#connection').inert=false;
  $('#snapshot button').disabled=false;
  const panel=$('#analysis');
  panel.textContent='';
  if(cancelled) {
    panel.textContent='';
  } else if(local) {
    const received=status==='ok'||status==='partial';
    if(received&&text&& !TideAI.stale(snapshot)) {
      try {panel.innerHTML=localReview(text,status==='partial');}
      catch {panel.textContent=aiText('localError');}
    } else {
      if(modelState()!=='ready') $('#connection').outerHTML=aiSettings(true);
      panel.textContent=received?aiText('stale'):pocketError(status);
    }
  } else if(status!=='ok') {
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
  if(e.target.hasAttribute('data-ref')) {
    $('#analysis').textContent='';
    refreshRunButton();
  }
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
  if(button?.dataset.ai==='stop'&&inflight?.local) {
    inflight.cancelled=true; button.disabled=true; window.Native.stopLocal(); return;
  }
  if(!button || inflight || configPending) return;
  switch(button.dataset.ai) {
    default: handleDeviceAction(button); break;
    case 'account': window.Native?.aiAccount?.($('#service').value==='routerkey'?'openrouter':$('#service').value); break;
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
