// Transport-independent validation and reply handling. Never accept a model-supplied URL or command.
(function (root) {
  'use strict';
  const providers = Object.freeze({
    openrouter: {name:'OpenRouter', fixed:'https://openrouter.ai/api/v1/chat/completions'},
    routerkey: {name:'OpenRouter', fixed:'https://openrouter.ai/api/v1/chat/completions',preset:true},
    agy: {name:'Google Antigravity CLI', suffix:'/v1/analyze'},
    copilot: {name:'GitHub Copilot CLI', suffix:'/v1/analyze'},
    claude: {name:'Claude Code CLI', suffix:'/v1/analyze'},
    codex: {name:'Codex CLI', suffix:'/v1/analyze'},
    openai: {name:'OpenAI API', fixed:'https://api.openai.com/v1/responses'},
    anthropic: {name:'Anthropic API', fixed:'https://api.anthropic.com/v1/messages'},
    hf: {name:'Hugging Face Inference', fixed:'https://router.huggingface.co/v1/chat/completions', preset:true},
    gemini: {name:'Google Gemini API', fixed:'https://generativelanguage.googleapis.com/v1beta/openai/chat/completions', preset:true},
    deepseek: {name:'DeepSeek API', fixed:'https://api.deepseek.com/chat/completions', preset:true},
    groq: {name:'Groq API', fixed:'https://api.groq.com/openai/v1/chat/completions', preset:true},
    mistral: {name:'Mistral API', fixed:'https://api.mistral.ai/openai/v1/chat/completions', preset:true},
    compatible: {suffix:'/chat/completions'}
  });
  const cli = kind => ['claude','codex','agy','copilot'].includes(kind);
  const has = kind => Object.prototype.hasOwnProperty.call(providers,kind);

  function restore(config) {
    if (!config || !has(config.kind)) return null;
    const {kind,endpoint,model}=config;
    const preset=kind==='compatible' && Object.keys(providers).find(k=>
      providers[k].preset && providers[k].fixed===endpoint);
    if(providers[kind].fixed && endpoint!==providers[kind].fixed) throw Error('Wrong destination');
    return settings(preset||kind,endpoint,model);
  }

  // Repeat validation in the Android layer, the only component allowed to send credentials.
  function settings(kind, address, name) {
    if (!has(kind)) throw Error('Unknown service');
    const {fixed,suffix} = providers[kind];
    const model = cli(kind) ? '' : name.trim();
    if (!cli(kind) && (!model || model.length > 128 || !/^[a-zA-Z0-9][a-zA-Z0-9_.:/-]*$/.test(model))) {
      throw Error('Invalid model');
    }
    let endpoint = fixed || address.trim();
    if (!fixed) {
      if (!/^https:\/\/[A-Za-z0-9.-]+(?::\d+)?(?:\/[A-Za-z0-9._~-]+)*\/?$/.test(endpoint)
          || endpoint.split('/').some(segment => segment === '.' || segment === '..')) {
        throw Error('Invalid URL');
      }
      const parsed = new URL(endpoint);
      if (parsed.port === '0' || !parsed.hostname) throw Error('Invalid host');
      endpoint = endpoint.replace(/\/$/, '');
      if (parsed.pathname === '/') endpoint += cli(kind) ? suffix : '/v1' + suffix;
      if (!endpoint.endsWith(suffix)) throw Error('Invalid path');
    }
    return { kind, endpoint, model };
  }

  function reply(raw, token) {
    if (typeof raw !== 'string' || raw.length > 65536) throw Error('Invalid reply');
    const text = raw.trim();
    const fence = /(?:^|\n)\x60{3}(?:json)?[ \t]*\r?\n(\{[^{}]*\})\s*\x60{3}$/i.exec(text);
    const split = fence ? fence.index : text.lastIndexOf('\n');
    const tail = fence ? fence[1] : text.slice(split + 1);
    const notes = split < 0 ? '' : text.slice(0,split).trim();
    if (/(?:^|\n)\s*\{[^\n]*"(?:token|action)"\s*:/m.test(notes)) throw Error('Ambiguous suggestion');
    const suggestion = root.TideAnalyst.parse(tail, token);
    return {suggestion, notes};
  }

  function stale(snapshot, now=Date.now()) {
    return !snapshot || !Number.isFinite(snapshot.asOf) || now < snapshot.asOf ||
      now - snapshot.asOf > 5 * 60 * 1000;
  }
  function canShow(suggestion,snapshot,now=Date.now()) {
    if (!snapshot || !suggestion || snapshot.token !== suggestion.token) return false;
    if (suggestion.action === 'WATCH') return true;
    return suggestion.action === 'BUY_LIMIT' && !stale(snapshot,now) &&
      snapshot.acceptingOrders === true && Number.isFinite(snapshot.price) &&
      snapshot.hasAsk === true;
  }
  root.TideAI = Object.freeze({providers, cli, has, settings, restore, reply, stale, canShow});
  if (typeof module !== 'undefined' && module.exports) module.exports = root.TideAI;
})(globalThis);
