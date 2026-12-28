// Servidor do professor para o site (fora do claude.ai).
// Recebe a conversa do app, chama o Gemini com a chave guardada em segredo e devolve o texto da resposta.
// A chave nunca vai para o navegador: ela fica no segredo GEMINI_API_KEY da Cloudflare.

const MAX_MESSAGES = 60;
const MAX_CHARS = 80000;
// Limite simples por IP para ninguém gastar a cota do dia sozinho. Fica na memória do servidor,
// então é aproximado (zera quando a Cloudflare reinicia a instância).
const WINDOW_MS = 10 * 60 * 1000;
const MAX_PER_WINDOW = 60;
const hits = new Map();

function limited(ip){
  const now = Date.now();
  const list = (hits.get(ip) || []).filter(t => now - t < WINDOW_MS);
  list.push(now);
  hits.set(ip, list);
  if (hits.size > 5000) hits.clear();
  return list.length > MAX_PER_WINDOW;
}

function reply(body, status, cors){
  return new Response(JSON.stringify(body), {status, headers:{...cors, 'content-type':'application/json'}});
}

export default {
  async fetch(request, env){
    const origin = request.headers.get('Origin') || '';
    const allowed = String(env.ALLOWED_ORIGINS || '').split(',').map(s => s.trim()).filter(Boolean);
    const okOrigin = allowed.includes(origin);
    const cors = {
      'Access-Control-Allow-Origin': okOrigin ? origin : (allowed[0] || ''),
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'content-type',
      'Vary': 'Origin'
    };
    if (request.method === 'OPTIONS') return new Response(null, {status:204, headers:cors});
    if (request.method !== 'POST' || !okOrigin) return reply({error:'forbidden'}, 403, cors);
    if (!env.GEMINI_API_KEY) return reply({error:'not_configured'}, 500, cors);

    const ip = request.headers.get('CF-Connecting-IP') || 'unknown';
    if (limited(ip)) return reply({error:'rate_limited'}, 429, cors);

    let body;
    try { body = await request.json(); } catch { return reply({error:'bad_request'}, 400, cors); }
    const msgs = Array.isArray(body && body.messages) ? body.messages : [];
    if (!msgs.length || msgs.length > MAX_MESSAGES || JSON.stringify(msgs).length > MAX_CHARS) return reply({error:'bad_request'}, 400, cors);

    // O app manda turnos {role:'user'|'assistant', content:texto}; o primeiro já traz as instruções do professor.
    const contents = [];
    for (const m of msgs){
      if (!m || typeof m.content !== 'string') return reply({error:'bad_request'}, 400, cors);
      const role = m.role === 'assistant' ? 'model' : 'user';
      const last = contents[contents.length - 1];
      if (last && last.role === role) last.parts[0].text += '\n\n' + m.content;
      else contents.push({role, parts:[{text:m.content}]});
    }

    // Modelos grátis em ordem: se um estiver ocupado (503), sem cota (429) ou lento, tenta o próximo.
    // MODELS no wrangler.toml: "modelo:nível,modelo:nível". Nível de pensamento vazio = padrão do modelo.
    const chain = String(env.MODELS || 'gemini-helium:minimal').split(',').map(x => x.trim()).filter(Boolean).map(x => { const [m, l] = x.split(':'); return {m, l:l || ''}; });
    const wait = Number(env.TIMEOUT_MS) || 20000;
    let text = '', quota = false, lastStatus = 0;
    for (let i = 0; i < chain.length && !text; i++){
      const {m, l} = chain[i], last = i === chain.length - 1;
      let res;
      try {
        res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(m)}:generateContent`, {
          method:'POST',
          headers:{'content-type':'application/json', 'x-goog-api-key':env.GEMINI_API_KEY},
          body:JSON.stringify({contents, generationConfig:Object.assign({responseMimeType:'application/json'}, l ? {thinkingConfig:{thinkingLevel:l}} : {})}),
          signal:last ? AbortSignal.timeout(60000) : AbortSignal.timeout(wait)
        });
      } catch { lastStatus = 504; continue; }
      if (res.status === 429){ quota = true; continue; }
      if (!res.ok){ lastStatus = res.status; continue; }
      const data = await res.json().catch(() => null);
      const parts = data && data.candidates && data.candidates[0] && data.candidates[0].content && data.candidates[0].content.parts;
      text = Array.isArray(parts) ? parts.map(p => p.text || '').join('') : '';
    }
    if (!text && quota) return reply({error:'rate_limited'}, 429, cors);
    if (!text) return reply({error:'upstream', status:lastStatus}, 502, cors);
    return reply({text}, 200, cors);
  }
};
