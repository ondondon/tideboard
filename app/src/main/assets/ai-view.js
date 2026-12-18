'use strict';

// The only AI destination is PocketPal on this phone.
const aiText = key => AILabels[key][['en','zh-HK','ja','es','de'].indexOf(locale())];
let detailScroll=0, snapshot=null, inflight=null, expiryTimer=null;
let configPending=false, searchJob=null, evidence=[];

function pocketStatus(){
  try {return JSON.parse(window.Native.pocketStatus());}
  catch {return {};}
}
function modelState() { return pocketStatus().model?'ready':'idle'; }
function requestId() {
  return Array.from(crypto.getRandomValues(new Uint8Array(12)), x=>x.toString(16).padStart(2,'0')).join('');
}
function aiSettings(expand=false) {
  const cfg=pocketStatus();
  const forgetPairing=`<div id="remove"><button class="neg" data-ai="forget">${aiText('disconnect')}</button></div>`;
  if(typeof cfg.installed!=='boolean') return `<section class="panel connection" id="connection">
    <p>${cfg.pairingError?aiText('pairingError'):aiText('localError')}</p>
    <button class="secondary" data-ai="retry">${aiText('retry')}</button>
    <div id="pocketResult" role="status"></div>
    ${cfg.pairingError?forgetPairing:''}
    </section>`;
  const port=cfg.port||8080;
  const name=cfg.model?'PocketPal · '+cfg.model.split('/').pop():aiText('deviceSetup');
  return `<section class="panel connection" id="connection">
    <details ${expand||!cfg.model?'open':''}>
      <summary>${esc(name)}</summary>
      <div class="settingsBody modelBox">
        <p class="deviceHelp">${aiText('localHint')}</p>
        <button class="row account" data-ai="pocketOpen">${icon('external')}${aiText(cfg.installed?'pocketOpen':'pocketGet')}</button>
        <div class="endpoint">127.0.0.1:${port} · ${aiText(cfg.locked?'protected':'phoneOnly')}</div>
        ${!cfg.locked?`<small>${aiText('localNote')}</small>`:''}
        ${cfg.installed?`<button class="primary" data-ai="probe">${aiText('probe')}</button>`:''}
        <div id="pocketResult" role="status">${cfg.model?'✓ '+esc(cfg.model):''}</div>
        <details><summary>${aiText('advanced')}</summary>
          <label>${aiText('port')}<input id="port" type="number" inputmode="numeric" min="1024" max="65535" value="${port}" ${cfg.locked?'disabled':''}></label>
          ${cfg.locked?`<small>${aiText('pairNote')}</small>`:''}
          ${cfg.locked?forgetPairing:''}
        </details>
        ${cfg.legacy?`<div id="deleteModel"><button class="neg" data-ai="delete">${aiText('oldModels')}</button></div>`:''}
      </div>
    </details>
  </section>`;
}

function probePocket(action) {
  const port=action==='clear'?8080:Number($('#port')?.value);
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
  if(!$('#connection')) return;
  $('#connection').inert=false;
  const attempted=$('#port')?.value;
  updateConnection(true);
  if(status!=='ready'&&status!=='cleared'&&attempted&&$('#port')&&$('#port').value!==attempted) {
    $('#port').value=attempted;
    $('#port').closest('details').open=true;
  }
  if(status==='cleared') toast(aiText('cleared'));
  else if(status!=='ready'&&status!=='cancelled'&&$('#pocketResult')) $('#pocketResult').textContent=pocketError(status);
};

function searchPanel() {
  const q=Research.keywords(detail.title);
  return `<section class="panel sources" id="sources">
    <h2 class="row">${icon('search')}${aiText('web')}</h2>
    <p>${aiText('searchHint')}</p>
    <div class="search"><input id="topic" type="search" maxlength="160" aria-label="${aiText('web')}" value="${esc(q)}" autocomplete="off" spellcheck="false">
    <button data-ai="search">${aiText('searchNow')}</button></div>
    <div id="findings" aria-live="polite"></div></section>`;
}

function sourceCredits(rows) {
  const credits=[];
  if(rows.some(row=>row.credit==='gdelt')) credits.push(
    `<p>${aiText('newsCredit')} · The GDELT Project</p>
     <button class="row account" data-ai="gdeltCredit">www.gdeltproject.org · ${aiText('outside')} ${icon('external')}</button>`);
  if(rows.some(row=>row.credit==='wikipedia')) credits.push(
    `<p>${aiText('wikiCredit')}</p>
     <button class="row account" data-ai="wikiCredit">CC BY-SA 4.0 · ${aiText('outside')} ${icon('external')}</button>`);
  return credits.length?`<div class="credits">${credits.join('')}</div>`:'';
}

function showSources() {
  $('#findings').innerHTML=`<p>${aiText('useEvidence')}</p>`+evidence.map((r,i)=>
    `<div class="finding"><label><input type="checkbox" data-ref="${i}"${Research.selectByDefault(r,detail.slug)?' checked':''}><span><b class="mint"></b>${esc(r.title)}</span></label>
      ${r.snippet?`<p>${esc(r.snippet)}</p>`:''}
      <button class="row account" data-ai="source" data-index="${i}">${esc(r.source)} ${esc(r.date)} ${icon('external')}</button></div>`).join('')+sourceCredits(evidence);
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
  const data=JSON.parse(snapshot.prompt);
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

function analysisPrompt() {
  return Research.analysis(snapshot.prompt,locale(),chosenSources(),detail.slug);
}

function updateConnection(expand=false) {
  if(!$('#connection')) return;
  $('#connection').outerHTML=aiSettings(expand);
  if (ai) {
    $('#analysis').textContent='';
    refreshRunButton();
  }
}

function resetReview(keepSources=false) {
  clearTimeout(expiryTimer);
  if(inflight) window.Native?.stopLocal?.();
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
  snapshot={asOf,token,prompt};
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
  const run=$('#runPanel');
  run.textContent='';
  if(!snapshot) return;
  const preview=$('#snapshot pre');
  const prompt=analysisPrompt();
  if (preview) preview.textContent=prompt;
  let ref=0;
  document.querySelectorAll("[data-ref]").forEach(el=>{ el.nextElementSibling.firstElementChild.textContent=el.checked?"["+(++ref)+"] ":""; });
  if(searchJob || modelState()!=='ready') return;
  if(TideAnalyst.stale(snapshot)) {
    run.innerHTML=`<button class="secondary more" data-ai="refresh">${aiText('refresh')}</button>`;
    return;
  }
  run.innerHTML=`<small>${aiText('localConsent')}</small>
    <button class="primary" data-ai="run">${icon('spark')} ${aiText(again?'again':'run')} · PocketPal</button>`;
}

function beginAnalysis() {
  if(!ai || inflight || configPending || searchJob || !snapshot || modelState()!=='ready') return;
  if(TideAnalyst.stale(snapshot) || snapshot.token!==outcome().token) { refreshRunButton(); return; }
  const id=requestId(), prompt=analysisPrompt();
  if($('#snapshot pre').textContent!==prompt) { refreshRunButton(); return; }
  inflight={id, key:view, token:snapshot.token};
  $('#connection details').open=false;
  $('#connection').inert=true;
  $('#sources').inert=true;
  $('#snapshot button').disabled=true;
  $('#runPanel').textContent='';
  $('#analysis').innerHTML=`<div class="panel">${busy()}<small>${aiText('localLoading')}</small>
    <button class="neg" data-ai="stop">${aiText('cancel')}</button></div>`;
  try {
    window.Native.runLocal(id,link(),prompt,pocketStatus().model);
  } catch { window.tideAIResult(id,'error',''); }
}

function handleDeviceAction(button) {
  switch(button.dataset.ai) {
    case 'retry': updateConnection(true); break;
    case 'probe': probePocket('probe'); break;
    case 'pocketOpen': window.Native?.openPocket?.(); break;
    case 'forget':
      $('#remove').innerHTML=`<p>${aiText('forgetWarning')}</p><button data-ai="cancel">${aiText('cancel')}</button> · <button class="neg" data-ai="forgetConfirmed">${aiText('confirm')}</button>`;
      break;
    case 'forgetConfirmed': probePocket('clear'); break;
    case 'delete':
      $('#deleteModel').innerHTML=`<button data-ai="cancel">${aiText('cancel')}</button> · <button class="neg" data-ai="deleteConfirmed">${aiText('confirm')}</button>`;
      break;
    case 'deleteConfirmed': if(!window.Native.removeOldModels()) toast(aiText('error')); updateConnection(true); break;
    case 'search': findEvidence(); break;
    case 'gdeltCredit': window.Native?.openSource?.('credit:gdelt',locale()); break;
    case 'wikiCredit': window.Native?.openSource?.('credit:wikipedia',locale()); break;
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
  const {cancelled}=inflight;
  inflight=null;
  $('#sources').inert=false;
  $('#connection').inert=false;
  $('#snapshot button').disabled=false;
  const panel=$('#analysis');
  panel.textContent='';
  if(!cancelled) {
    const received=status==='ok'||status==='partial';
    if(received&&text&& !TideAnalyst.stale(snapshot)) {
      try {panel.innerHTML=localReview(text,status==='partial');}
      catch {panel.textContent=aiText('localError');}
    } else {
      if(modelState()!=='ready') $('#connection').outerHTML=aiSettings(true);
      panel.textContent=received?aiText('stale'):pocketError(status);
    }
  }
  refreshRunButton(true);
  panel.scrollIntoView({block:'nearest'});
};

document.addEventListener('change',e=>{
  if(e.target.hasAttribute('data-ref')) {
    $('#analysis').textContent='';
    refreshRunButton();
  }
});
document.addEventListener('click',e=>{
  const button=e.target.closest('[data-ai]');
  if(button?.dataset.ai==='stop'&&inflight) {
    inflight.cancelled=true; button.disabled=true; window.Native.stopLocal(); return;
  }
  if(!button || inflight || configPending) return;
  switch(button.dataset.ai) {
    default: handleDeviceAction(button); break;
    case 'refresh': refreshSnapshot(); break;
    case 'run': beginAnalysis(); break;
    case 'cancel': updateConnection(true); break;
  }
});

// Refresh the install link after a trip to PocketPal. Never send a prompt on resume.
document.addEventListener('visibilitychange',()=>{
  if(document.hidden||inflight||configPending||!$('#connection')) return;
  if(!$('[data-ai=probe]') && pocketStatus().installed) updateConnection(true);
});
