'use strict';

// Native code validates the upstream URL, serves only JSON, and does not forward credentials.
window.tideGet = async url => {
  const res = await fetch('/api?url=' + encodeURIComponent(url), { cache: 'no-store' });
  if (!res.ok) throw Error('HTTP ' + res.status);
  return res.json();
};
const $ = selector => document.querySelector(selector);
const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
})[c]);
const paths = {
  wave:'M2 9c4 0 4-5 8-5s4 5 8 5q2 0 4-2 M2 15c4 0 4-5 8-5s4 5 8 5q2 0 4-2 M2 21c4 0 4-5 8-5s4 5 8 5q2 0 4-2',
  search:'M18 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0z M16 16l6 6',
  star:'M12 2l3.15 6.43 7.12 1.03-5.14 5.01 1.21 7.07L12 18.2l-6.34 3.34 1.21-7.07-5.14-5.01 7.12-1.03z',
  refresh:'M20 10a8 8 0 1 0-.9 6M20 4v6h-6',
  share:'M10 12l6-5m-6 6 6 4M9 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0M21 5a3 3 0 1 1-6 0 3 3 0 1 1 6 0M21 19a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
  back:'M20 12H4m7-7-7 7 7 7',
  arrow:'M9 6l6 6-6 6',
  external:'M14 3h7v7m0-7-11 11M10 4H4v16h16v-6',
  explore:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0 M16.5 7.5l-3 6-6 3 3-6z',
  info:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0 M12 11v5m0-9v.5',
  spark:'M10 3C9 10 8 11 2 12c6 1 7 2 8 9 1-7 2-8 8-9-6-1-7-2-8-9ZM19 2v6m-3-3h6M19 16v5m-2.5-2.5h5',
  trend:'M2 17l7-7 4 4 9-9m-7 0h7v7',
  weather:'M6 19a4 4 0 1 1 1-8 6 6 0 0 1 11 1 3.5 3.5 0 1 1 0 7H6M5 5l1 1m5-4v2m6 1-1 1',
  close:'M6 6l12 12M6 18 18 6'
};
function icon(name) {
  return `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${paths[name]}"/></svg>`;
}
function button(action, symbol, label, extra='') {
  return `<button data-act="${action}" aria-label="${esc(label)}" class="icon ${extra}">${icon(symbol)}</button>`;
}
const read = (k, fallback) => {
  try { return JSON.parse(localStorage.getItem(k)) ?? fallback; } catch { return fallback; }
};
function save(k, v) {
  try { localStorage.setItem(k, JSON.stringify(v)); }
  catch { toast(t('Storage unavailable', '無法儲存設定')); }
}
const languages = {'zh-HK':'繁體中文', en:'English', ja:'日本語', es:'Español', de:'Deutsch'};
const preferred = navigator.language.split('-')[0];
let lang = read('lang',preferred==='zh'?'zh-HK':preferred);
if (!Object.hasOwnProperty.call(languages,lang)) lang='en';
const locale = () => lang;
const t = (en, tc) => lang==='zh-HK'?tc:lang==='en'?en:
  window.translations[en]?.[['ja','es','de'].indexOf(lang)] || en;
function languageMenu(){
  return `<select class="lang" id="lang" aria-label="${t('Language','語言')}">
    ${Object.entries(languages).map(([id,name])=>`<option lang="${id}" value="${id}" ${id===lang?'selected':''}>${name}</option>`).join('')}</select>`;
}
// Keep public quotes in memory only. Persist just titles and slugs for the watchlist.
const known = new Map();
const saved = new Map();
for (const v of read('saved', [])) {
  if (v && /^[\w-]{1,512}$/.test(v.slug) && typeof v.title === 'string') saved.set(v.slug,v.title);
}
let tab='explore', category='all', query='', feed=[], offset=0, more=false, updated=0;
let view=0, pending=false, failed=false, scroll=0, detail=null, ai=false;
let marketIndex=0, side=0, interval='1d', points=null, book=null, bookAsOf=null;
let chartCleanup, historyKey=0, toastTimer;
const currentMarket = () => detail.markets[marketIndex];
const outcome = () => currentMarket().outcomes[side];
const link = () => 'https://polymarket.com/event/' + detail.slug;
function toast(msg) {
  clearTimeout(toastTimer);
  $('#toast').textContent=msg;
  toastTimer=setTimeout(()=>$('#toast').textContent='',2400);
}
// A new page invalidates in-flight requests and removes chart listeners.
function invalidate() {
  view++;
  pending=false;
  if (chartCleanup) chartCleanup();
  chartCleanup=null;
  document.documentElement.lang=locale();
  document.body.className=detail?'detail':'';
}
function fmt(n, places=2) {
  return Number.isFinite(n)?Number(n.toFixed(places)).toLocaleString(locale(),{maximumFractionDigits:places}):'—';
}
function cents(p) {
  if (!Number.isFinite(p)) return '—';
  if (p>0 && p<.0001) return '&lt;0.01¢';
  if (p<1 && p>.9999) return '&gt;99.99¢';
  return fmt(p*100)+'¢';
}
function money(n) {
  if (!Number.isFinite(n)) return '—';
  for (const [base,suffix] of [[1e9,'B'],[1e6,'M'],[1e3,'K'],[1,'']]) {
    if (n>=base) return '$'+fmt(n/base,base===1?0:1)+suffix;
  }
  return '$'+fmt(n);
}
const stamp = n => n?new Date(n).toLocaleTimeString(locale(),{hour:'2-digit',minute:'2-digit',hour12:false}):'';
function endDate(d,full=false) {
  if (!d || !Number.isFinite(Date.parse(d))) return '—';
  return new Date(d).toLocaleDateString(locale(),full?
    {month:'short',day:'numeric',year:'numeric',hour:'2-digit',minute:'2-digit'}:{month:'short',day:'numeric'});
}
const label = o => o.name==='Yes'?t('Yes','是'):o.name==='No'?t('No','否'):o.name;
function thumb(e) {
  return `<span class="center thumb" aria-hidden="true">${esc(Array.from(e.title)[0])}${e.image?`<img alt="" loading="lazy" referrerpolicy="no-referrer" src="${esc(e.image)}">`:''}</span>`;
}
document.addEventListener('error',e=>{ if (e.target instanceof HTMLImageElement) e.target.remove(); },true);
function star(e) {
  const on=saved.has(e.slug);
  return `<button class="icon star" data-act="save" data-slug="${esc(e.slug)}" aria-pressed="${on}" aria-label="${t('Watch','自選')} · ${esc(e.title)}">${icon('star')}</button>`;
}
function busy() {
  return `<div class="center notice" role="status"><div class="spinner"></div>${t('Loading…','載入中…')}</div>`;
}
const retry = () => `<button data-act="refresh" class="secondary">${t('Try again','再試')}</button>`;
function card(e) {
  const single=e.markets.length===1;
  const m=e.markets[0];
  let quotes;
  if(single) {
    quotes=`<div class="binary">${m.outcomes.slice(0,2).map(o=>
      `<div class="quote"><span>${esc(label(o))}</span><b>${cents(o.price)}</b></div>`).join('')}</div>`;
  } else {
    quotes=e.markets.slice(0,2).map((market,i)=>{
      const o=market.outcomes[0];
      return `<div class="quote rail ${i?'second':''}"><i style="width:${100*(o.price||0)}%"></i><span>${esc(market.label)}${o.name==='Yes'?'':' · '+esc(label(o))}</span><b class="mint">${cents(o.price)}</b></div>`;
    }).join('');
  }
  const count=single?'':`<span>${e.markets.length} ${t('markets','個市場')}</span>·`;
  return `<article class="card"><button class="cardMain" data-act="detail" data-slug="${esc(e.slug)}">
    <div class="title row">${thumb(e)}<h3>${esc(e.title)}</h3></div>${quotes}
    <div class="foot"><span>${t('24h vol','24h 成交')} ${money(e.volume24h)}</span>${count}
    ${m.closed?t('Closed','已結束'):endDate(e.endDate)} ${icon('arrow')}</div></button>${star(e)}</article>`;
}
function navigation() {
  return `<nav>${[['explore',t('Explore','探索')],['star',t('Watchlist','自選')],['info',t('About','關於')]]
    .map(([id,name])=>`<button data-act="tab" data-id="${id}" ${tab===id?'aria-current="page"':''}>${icon(id)}${name}</button>`).join('')}</nav>`;
}
function filters() {
  const tags={all:t('Trending','熱門'),weather:t('Weather','天氣'),politics:t('Politics','政治'),sports:t('Sports','體育'),crypto:t('Crypto','加密貨幣'),tech:t('Tech','科技')};
  const placeholder=t('Search events','搜尋事件，例如 Hong Kong');
  return `<form class="search" id="search">${icon('search')}<input type="search" maxlength="100" aria-label="${placeholder}" placeholder="${placeholder}" value="${esc(query)}" enterkeyhint="search" autocomplete="off">
    ${query?button('clear','close',t('Clear','清除')):''}<button type="submit">${t('Go','搜尋')}</button></form>
    <div class="filters">${Object.entries(tags).map(([id,text])=>`<button data-act="category" data-id="${id}" class="${id===category?'selected':''}"><span>${id==='all'?icon('trend'):id==='weather'?icon('weather'):''}${text}</span></button>`).join('')}</div>
    ${category==='weather'?`<div class="filters cities">${[['Hong Kong','香港'],['Tokyo','東京'],['London','倫敦'],['Seoul','首爾'],['New York','紐約']].map(([city,tc])=>`<button data-act="city" data-id="${city}" class="${query===city?'selected':''}"><span>${t(city,tc)}</span></button>`).join('')}</div>`:''}`;
}
function about() {
  return `<div class="about"><h1>Tideboard <small>v0.1.0</small></h1>
    <div class="panel"><h2>${t('Independent market viewer','獨立開源睇盤工具')}</h2>
    <p>${t('Unaffiliated with Polymarket. Public quotes in US cents and volume in USD. Times use your device clock. Refresh for a new snapshot. Prices may be delayed and do not guarantee execution.','非 Polymarket 官方產品。報價用美仙，成交及流動性用美元，時間跟手機時區。按重新整理取得新快照。報價可能延遲，唔保證成交。')}</p>
    <p>${t('Read the original rules. Only trade on the official site if eligible and permitted where you are. You can lose your entire stake.','請閱讀結算原文。只可喺符合資格及當地規定時到官網交易，投入金額可能全數損失。')}</p></div>
    <div class="panel"><h2>${t('Privacy & AI','私隱同 AI')}</h2>
    <p>${t('No wallet, account, analytics or trading keys. Favorites and language stay on this device. Search and market requests go to Polymarket APIs. Images come from its image host.','毋須登入，唔收集錢包、交易密鑰或使用統計。語言同自選只存喺手機。搜尋及市場查詢會送到 Polymarket，圖片由佢哋嘅圖庫提供。')}</p>
    <p>${t('AI is optional. Preview a public snapshot before sharing it to an app of your choice. Review that app’s privacy terms and possible charges. AI can be wrong. A pasted idea can never submit an order.','AI 功能自選。可先預覽公開資料，再自行揀 App 分享。請核對對方私隱條款同收費。AI 可能出錯，貼上建議唔會落單。')}</p></div>
    <p>MIT · github.com/ondondon/tideboard</p></div>`;
}
function shell() {
  invalidate();
  $('#page').innerHTML=`<header><div class="brand">${icon('wave')}Tideboard</div>
    ${languageMenu()}</header>
    <main>${tab==='explore'?filters():''}${tab==='info'?about():'<div id="results"></div>'}</main>${navigation()}`;
  document.querySelectorAll('.filters .selected').forEach(el=>{
    el.parentElement.scrollLeft=Math.max(0,el.offsetLeft-el.parentElement.offsetLeft+el.offsetWidth-el.parentElement.clientWidth+16);
  });
  if(tab!=='info') results();
}
function results() {
  const list=tab==='star'?[...saved.keys()]:feed;
  const heading=tab==='star'?t('Watchlist','我的自選'):query?t('Search results','搜尋結果'):t('By 24h volume','按 24h 成交額');
  const cards=list.map(slug=>{
    const entry=known.get(slug);
    if(entry) return card(entry.event);
    const title=saved.get(slug);
    return `<article class="card"><button class="cardMain" data-act="detail" data-slug="${esc(slug)}"><h3 class="title">${esc(title)}</h3><small>${pending?t('Loading…','載入中…'):t('Tap to retry','按此重試')}</small></button>${star({slug,title})}</article>`;
  }).join('');
  const empty=tab==='star'?t('Tap a star to keep an event here.','按星號將事件加到自選。'):t('No events found. Try another topic or search in English.','搵唔到事件。試下其他分類或用英文搜尋。');
  $('#results').innerHTML=`<div class="section between"><h2>${heading}</h2><span class="stamp">${!failed&&updated?t('Fetched ','讀取於 ')+stamp(updated):''}</span>${button('refresh','refresh',t('Refresh','更新'),'reload')}</div>
    ${failed?`<div class="notice">${t('Refresh incomplete. Any previous prices may be stale.','未能完整更新，之前嘅報價可能已過時。')}${retry()}</div>`:''}
    <div class="grid">${cards}</div>
    ${!cards&&!failed&&!pending?`<div class="empty">${icon(tab==='star'?'star':'search')}${empty}</div>`:''}
    ${pending?busy():tab==='explore'&&more?`<button class="secondary more" data-act="more">${t('Load more','載入更多')}</button>`:''}`;
}
function cache(event) {
  known.set(event.slug,{event,time:Date.now()});
}
async function load(append=false,reset=false) {
  if(reset){ feed=[]; offset=0; more=false; updated=0; }
  pending=true; failed=false;
  const key=++view;
  results();
  try {
    if(tab==='star') {
      const queue=[...saved.keys()];
      const worker=async()=>{
        while(queue.length && key===view) {
          try {
            const data=await TideData.event(queue.shift());
            if(key===view) cache(data);
          } catch { if(key===view) failed=true; }
        }
      };
      await Promise.all([worker(),worker()]);
    } else {
      const page=await TideData.list({category,query,offset:append?offset:0,limit:10});
      if(key!==view) return;
      page.events.forEach(cache);
      feed=[...new Set([...(append?feed:[]),...page.events.map(e=>e.slug)])];
      offset=(append?offset:0)+10;
      more=page.more;
    }
    if(key===view && !append) updated=Date.now();
  } catch { if(key===view) failed=true; }
  finally { if(key===view){ pending=false; results(); } }
}
function home(reset=true) {
  updated=0; failed=false;
  detail=null; ai=false;
  shell(); window.scrollTo(0,0);
  if(tab!=='info') load(false,reset && tab==='explore');
}

function detailHeader() {
  return `<header>${button('back','back',t('Back','返回'))}
    <div class="grow">${ai?'AI':t('Event','事件詳情')}</div>
    <div class="row">${ai?'':button('refresh','refresh',t('Refresh','更新'))+button('share','share',t('Share','分享'))+star(detail)}</div></header>`;
}
function dock() {
  return `<div class="dock"><button class="primary" data-act="open">${icon('external')} ${t('Open Polymarket','前往 Polymarket 官網')}</button>
    <small>${t('Event page only. Choose and verify the outcome there.','只開事件頁。請喺官網重新揀選及核對結果。')}</small></div>`;
}
function renderDetail() {
  invalidate();
  const market=currentMarket();
  const e=detail;
  const time=known.get(e.slug).time;
  const select=e.markets.length>1?`<label><small>${t('Market','市場')} · ${e.markets.length}</small>
    <select id="market">${e.markets.map((m,i)=>`<option value="${i}" ${marketIndex===i?'selected':''}>${esc(m.label)} · ${cents(m.outcomes[0].price)}</option>`).join('')}</select></label>`:'';
  const delta=side===0?market.change24h:null;
  book=null; bookAsOf=null; points=null;
  $('#page').innerHTML=detailHeader()+`<main>
    <div class="row">${thumb(e)}<div class="grow"><small>${t('Fetched ','讀取於 ')}${stamp(time)} · ${t('Ends','結束')} ${endDate(e.endDate,true)}</small>
    <div class="${market.acceptingOrders?'mint':'dim'}">${market.acceptingOrders?t('Accepting orders','接受落單'):t('Orders unavailable','暫不接受落單')}</div></div></div>
    <h1>${esc(e.title)}</h1>
    <div class="stats"><div><small>${t('24h vol','24h 成交')}</small><b>${money(e.volume24h)}</b></div>
    <div><small>${t('Liquidity','流動性')}</small><b>${money(e.liquidity)}</b></div></div>
    ${select}${market.question!==e.title?`<p class="dim">${esc(market.question)}</p>`:''}
    <div class="outcomes">${market.outcomes.map((o,i)=>`<button class="${i===side?'selected':''}" aria-pressed="${side===i}" data-act="side" data-id="${i}"><span>${esc(label(o))}</span><b>${cents(o.price)}</b></button>`).join('')}</div>
    <button class="ai center" data-act="ai" ${outcome().token?'':'disabled'}>${icon('spark')} ${t('Analyze with AI','交畀 AI 分析')} ${icon('arrow')}</button>
    <section class="panel"><div class="between"><h2>${t('Price history','價格走勢')} · ${esc(label(outcome()))}</h2>
    ${Number.isFinite(delta)?`<small class="${delta>=0?'pos':'neg'}">24h ${delta>0?'+':''}${fmt(delta*100)}¢</small>`:''}</div>
    <div class="chart" id="chart"></div>
    <div class="times">${[['1d','1D'],['1w','1W'],['1m','1M'],['max',t('All','全部')]].map(([id,text])=>`<button data-act="range" data-id="${id}">${text}</button>`).join('')}</div></section>
    <section class="panel"><div class="between"><h2>${t('Order book','買賣盤')}</h2><small id="bookTime"></small></div><div id="book">${busy()}</div></section>
    <details class="panel"><summary>${t('Resolution rules','結算規則')}</summary><p>${esc(market.description||t('Check official rules','請查閱官方規則'))}</p></details>
    <small>${t('Snapshot in US cents. Check fees, rules and eligibility before trading.','快照以美仙報價。交易前請核對費用、規則同資格。')}</small></main>`+dock();
  loadChart();
  loadBook();
}
async function loadChart() {
  const key=++historyKey;
  const container=$('#chart');
  if(chartCleanup) chartCleanup();
  chartCleanup=null; points=null;
  document.querySelectorAll('[data-act="range"]').forEach(b=>b.classList.toggle('selected',b.dataset.id===interval));
  container.innerHTML=busy();
  try {
    const data=await TideData.history(outcome().token, interval);
    if(key!==historyKey || !container.isConnected) return;
    points=data;
    container.innerHTML='';
    if (points.length) {
      chartCleanup=TideChart.mount(container,points,{locale:locale(),color:side%2?'#ff908d':'#55e1c0'});
      return;
    }
  } catch { if(key!==historyKey || !container.isConnected) return; }
  container.innerHTML=`<div class="empty">${t('History unavailable','未有走勢資料')}</div>`;
}
async function loadBook() {
  const target=$('#book');
  try {
    const data=await TideData.book(outcome().token);
    if(!target.isConnected) return;
    book=data; bookAsOf=Date.now();
    $('#bookTime').textContent=stamp(bookAsOf);
    const bids=book.bids.slice(0,5), asks=book.asks.slice(0,5);
    if(!bids.length&&!asks.length) throw Error('Empty');
    const max=Math.max(...bids.concat(asks).map(x=>x.size));
    const shares=t('Shares','份數');
    const level=(l,ask)=>l?`<div class="level ${ask?'ask':''}"><i style="width:${l.size*100/max}%"></i>
      <b class="${ask?'neg':'pos'}">${cents(l.price)}</b><span>${fmt(l.size)}</span></div>`:'<div></div>';
    const spread=bids.length&&asks.length?fmt((asks[0].price-bids[0].price)*100)+'¢':'—';
    target.innerHTML=`<div class="levels"><small><span>${t('Bid','買價')}</span>${shares}</small><small><span>${t('Ask','賣價')}</span>${shares}</small>
      ${Array.from({length:Math.max(bids.length,asks.length)},(_,i)=>level(bids[i],false)+level(asks[i],true)).join('')}</div>
      <div class="center meta">${t('Spread','差價')} ${spread}</div>`;
  } catch { target.innerHTML=`<p class="notice">${t('No quotes available','暫無報價')}</p>`; }
}
let detailScroll=0, aiPrompt='';
function renderAI() {
  const o=outcome();
  aiPrompt=TideAnalyst.prompt({event:detail,market:currentMarket(),side,book,points,interval,locale:locale(),asOf:known.get(detail.slug).time,bookAsOf});
  detailScroll=window.scrollY; ai=true;
  invalidate();
  $('#page').innerHTML=detailHeader()+`<main>
    <h1>${t('Analyze with AI','交畀 AI 分析')}</h1>
    <p>${esc(currentMarket().question)}</p><h2 class="mint">${esc(label(o))} · ${cents(o.price)}</h2>
    <section class="panel">
      <h2>1 · ${t('Review & share','預覽同分享')}</h2>
      <p>${t('Send public data to an AI app you choose. No wallet information. Check its privacy terms and fees.','只將公開市場資料分享畀你揀嘅 AI App，唔包含錢包資料。請留意對方嘅私隱條款同收費。')}</p>
      <textarea id="prompt" rows="7" readonly aria-label="AI">${esc(aiPrompt)}</textarea>
      <button class="ai center" data-act="analyze">${icon('share')}${t('Choose AI app','選擇 AI App')}</button>
    </section>
    <section class="panel">
      <h2>2 · ${t('Check a suggestion','核對建議')}</h2>
      <p>${t('Paste only the last JSON line of the reply. No orders will be submitted.','只貼上 AI 回覆最後一行 JSON。核對建議唔會落單。')}</p>
      <textarea id="reply" rows="3" maxlength="2048" placeholder="JSON" aria-label="JSON" spellcheck="false" autocomplete="off"></textarea>
      <button class="secondary" data-act="check">${t('Check','核對')}</button>
      <div id="verdict" aria-live="polite"></div>
    </section>
    <small>${t('AI may be wrong. Check the latest prices and rules yourself.','AI 可能出錯，請自行查核最新報價及規則。')}</small></main>`+dock();
  window.scrollTo(0,0);
}
function checkSuggestion() {
  const box=$('#verdict');
  try {
    const idea=TideAnalyst.parse($('#reply').value,outcome().token);
    const msg=idea.action==='WATCH'?t('Watch only','觀望'):
      t('Hypothetical buy limit','假設買入限價')+' · '+label(outcome())+' · '+fmt(idea.priceCents)+'¢';
    box.textContent=msg+' · '+t('Not submitted','未落單');
  } catch {
    box.textContent=t('Invalid JSON or wrong outcome. Check the reply.','格式或結果不符，請核對 AI 回覆。');
  }
}
let eventRequest=0;
async function openEvent(slug,refresh=false) {
  if (!refresh) { scroll=window.scrollY; marketIndex=side=0; interval='1d'; }
  const oldToken=refresh?outcome().token:null;
  if(known.has(slug)&&!refresh && Date.now()-known.get(slug).time<60000) {
    detail=known.get(slug).event;
    renderDetail(); window.scrollTo(0,0);
    return;
  }
  const key=view;
  const request=++eventRequest;
  try {
    const data=await TideData.event(slug);
    if(request!==eventRequest || key!==view) return;
    cache(data);
    if(refresh){
      const idx=data.markets.findIndex(m=>m.outcomes.some(o=>o.token===oldToken && oldToken));
      if(idx<0) { toast(t('Market changed. Reopen the event.','市場已變動，請重新開啟。')); back(); return; }
      marketIndex=idx;
      side=data.markets[idx].outcomes.findIndex(o=>o.token===oldToken);
    }
    detail=data;
    renderDetail(); if(!refresh) window.scrollTo(0,0);
    else toast(t('Updated','已更新'));
  } catch { if(key===view) toast(t('Refresh failed','更新失敗')); }
}
function back() {
  if(ai) { ai=false; aiPrompt=''; renderDetail(); window.scrollTo(0,detailScroll); }
  else if(detail) {
    detail=null;
    shell(); window.scrollTo(0,scroll);
    if(tab==='star' || !feed.length) load();
  } else if(tab!=='explore'||query||category!=='all') {
    tab='explore'; query=''; category='all'; home();
  } else return false;
  return true;
}
window.tideBack=back;
function toggle(slug) {
  const title=known.get(slug)?.event.title||saved.get(slug);
  if(!title) return;
  if(saved.has(slug)) saved.delete(slug);
  else saved.set(slug,title);
  save('saved',[...saved].map(([slug,title])=>({slug,title})));
  if(detail) $('.star').outerHTML=star(detail);
  else results();
  toast(saved.has(slug)?t('Saved','已加入自選'):t('Removed','已移除'));
}
document.addEventListener('submit',e=>{
  e.preventDefault();
  query=$('#search input').value.trim(); home();
});
document.addEventListener('input',e=>{
  if(e.target.id==='reply') $('#verdict').textContent='';
});
document.addEventListener('change',e=>{
  if(e.target.id==='market') { marketIndex=Number(e.target.value); side=0; renderDetail(); }
  if(e.target.id==='lang') { lang=e.target.value; save('lang',lang); shell(); if(tab!=='info') load(); }
});
document.addEventListener('click',e=>{
  const b=e.target.closest('[data-act]');
  if(!b) return;
  e.preventDefault();
  const {act,id,slug}=b.dataset;
  switch(act) {
    case 'clear': query=''; home(); break;
    case 'category': category=id; query=''; home(); break;
    case 'city': query=query===id?'':id; home(); break;
    case 'tab': if(tab!==id){ tab=id; home(false); } break;
    case 'refresh': if(detail) openEvent(detail.slug,true); else if(!pending) load(); break;
    case 'more': if(!pending) load(true); break;
    case 'detail': openEvent(slug); break;
    case 'back': back(); break;
    case 'save': toggle(slug); break;
    case 'range': interval=id; loadChart(); break;
    case 'side': side=Number(id); renderDetail(); break;
    case 'ai': renderAI(); break;
    case 'check': checkSuggestion(); break;
    case 'share': window.Native.share(link()); break;
    case 'open': window.Native.open(link()); break;
    case 'analyze': window.Native.analyze(link(),aiPrompt); break;
  }
});
home();
