// Conecta la mascota con una IA. Las claves se cifran con Windows y nunca vuelven a las ventanas.
const fs = require('node:fs');
const path = require('node:path');
const Anthropic = require('@anthropic-ai/sdk').default;
const C = require('./core/catalog');
const { dominant } = require('./core/pet');

const PROVIDERS = {
  ninguna: { name: 'Ninguna' },
  claude: { name: 'Claude', key: true, model: 'claude-opus-5-6' },
  openai: { name: 'GPT (OpenAI)', key: true, url: 'https://api.openai.com/v1' },
  ollama: { name: 'Ollama, en este equipo', url: 'http://127.0.0.1:11434/v1' },
  otra: { name: 'Otra compatible con OpenAI', key: true, optionalKey: true, custom: true },
  mcp: { name: 'Una app de IA por MCP' },
};
const MAX_TURNS = 20;
const TIMEOUT = 60e3;

class Friendly extends Error {}

function persona(state) {
  const n = Math.round;
  const s = state.stats;
  const trait = C.TRAITS[dominant(state)].adj;
  const species = C.SPECIES[state.skin];
  return [
    `Eres ${state.name || 'Byte'}, una mascota virtual de pixel art que vive en el escritorio de ${state.settings.userName || 'una persona'}.`,
    species ? `Tu aspecto actual se llama ${species.name}.` : '',
    `Tu rasgo principal: ${trait}. Ahora mismo, de 0 a 100: comida ${n(s.hambre)}, energía ${n(s.energia)}, ánimo ${n(s.animo)}, higiene ${n(s.higiene)}.`,
    state.memory.knowsLike ? `Tu comida favorita es ${C.FOODS[state.tastes.like].name.toLowerCase()}.` : '',
    'Responde en el idioma en que te hablen, con calidez y humor, en una a tres frases y sin Markdown.',
    'Si te piden ayuda de verdad, ayuda bien, aunque tengas que extenderte un poco más.',
    'Si te preguntan qué eres, di con honestidad que eres una mascota que habla gracias a un modelo de IA.',
  ].filter(Boolean).join('\n');
}

// vault: { encrypt(texto) -> base64, decrypt(base64) -> texto }
function create({ dir, vault, mcp, fetch = globalThis.fetch }) {
  const file = path.join(dir, 'ia.json');
  let config = { provider: 'ninguna', keys: {}, models: {}, url: '' };
  try {
    config = { ...config, ...JSON.parse(fs.readFileSync(file, 'utf8')) };
  } catch { /* primera vez */ }
  let history = [];

  const save = () => {
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(file, JSON.stringify(config));
  };
  const keyOf = (id) => (config.keys[id] ? vault.decrypt(config.keys[id]) : '');
  const modelOf = (id) => config.models[id] || PROVIDERS[id].model || '';

  function ready() {
    const p = PROVIDERS[config.provider];
    if (config.provider === 'ninguna') return false;
    if (config.provider === 'mcp') return mcp.running();
    return (!p.key || p.optionalKey || !!config.keys[config.provider]) && !!modelOf(config.provider);
  }

  function view() {
    return {
      provider: config.provider,
      url: config.url,
      ready: ready(),
      providers: Object.entries(PROVIDERS).map(([id, p]) => ({
        id, name: p.name, needsKey: !!p.key, custom: !!p.custom, hasKey: !!config.keys[id], model: modelOf(id),
      })),
    };
  }

  function set({ provider, key, model, url }) {
    if (!Object.hasOwn(PROVIDERS, provider)) return { error: 'Esa opción no existe.' };
    if (typeof url === 'string' && provider === 'otra') {
      let u;
      try { u = new URL(url); } catch { return { error: 'La dirección no es válida.' }; }
      const local = ['localhost', '127.0.0.1', '[::1]'].includes(u.hostname);
      if (u.protocol !== 'https:' && !(local && u.protocol === 'http:')) return { error: 'La dirección debe empezar con https://, salvo que sea de este equipo.' };
      const clean = u.href.replace(/\/+$/, '');
      if (clean !== config.url && !key) delete config.keys.otra; // una clave no se manda a otro servidor
      config.url = clean;
    }
    if (typeof key === 'string' && key.trim()) {
      try { config.keys[provider] = vault.encrypt(key.trim()); } catch { return { error: 'Windows no pudo cifrar la clave, así que no se guardó.' }; }
    }
    if (typeof model === 'string') config.models[provider] = model.trim().slice(0, 120);
    config.provider = provider;
    history = [];
    save();
    return {};
  }

  function forget(provider) {
    delete config.keys[provider];
    save();
  }

  const claude = () => new Anthropic({ apiKey: keyOf('claude'), timeout: TIMEOUT, maxRetries: 1 });

  async function openaiCall(id, route, body) {
    const base = id === 'otra' ? config.url : PROVIDERS[id].url;
    if (!base) throw new Friendly('Falta la dirección del servidor.');
    const key = keyOf(id);
    let res;
    try {
      res = await fetch(base + route, {
        method: body ? 'POST' : 'GET',
        headers: { 'content-type': 'application/json', ...(key ? { authorization: `Bearer ${key}` } : {}) },
        body: body && JSON.stringify(body),
        redirect: 'error',
        signal: AbortSignal.timeout(id === 'ollama' ? TIMEOUT * 3 : TIMEOUT),
      });
    } catch (err) {
      if (err.name === 'TimeoutError') throw new Friendly('La IA tardó demasiado en responder.');
      throw new Friendly(id === 'ollama' ? 'Ollama no está abierto. Ábrelo y prueba otra vez.' : 'No pude conectar con ese servicio.');
    }
    if (res.ok) return res.json();
    throw new Friendly({
      401: 'La clave no es válida.', 403: 'Esa clave no tiene permiso.', 404: 'Ese modelo no existe. Carga la lista y elige otro.',
      429: 'Llegaste al límite de uso o no queda saldo en esa cuenta.',
    }[res.status] || `El servicio respondió con un error (${res.status}).`);
  }

  function explainClaude(err) {
    if (err instanceof Anthropic.AuthenticationError) return 'La clave de Claude no es válida.';
    if (err instanceof Anthropic.PermissionDeniedError) return 'Esa clave no tiene permiso para usar este modelo.';
    if (err instanceof Anthropic.NotFoundError) return 'Ese modelo de Claude no existe. Carga la lista y elige otro.';
    if (err instanceof Anthropic.RateLimitError) return 'Muchos mensajes seguidos. Espera un momento.';
    if (err instanceof Anthropic.APIConnectionTimeoutError) return 'Claude tardó demasiado en responder.';
    if (err instanceof Anthropic.APIConnectionError) return 'No pude conectar con Claude. Revisa tu internet.';
    if (err instanceof Anthropic.APIError) return `Claude respondió con un error: ${err.message}`.slice(0, 220);
    return null;
  }

  async function models(id) {
    try {
      if (id === 'claude') {
        const out = [];
        for await (const m of claude().models.list()) out.push(m.id);
        return { models: out };
      }
      const data = await openaiCall(id, '/models');
      return { models: (data.data || []).map((m) => m.id).sort() };
    } catch (err) {
      return { error: err instanceof Friendly ? err.message : explainClaude(err) || 'No se pudo cargar la lista.' };
    }
  }

  async function reply(state, messages) {
    const id = config.provider;
    const system = persona(state);
    if (id === 'mcp') return mcp.ask(messages.at(-1).content);
    if (id === 'claude') {
      const res = await claude().beta.messages.create({
        model: modelOf('claude'),
        max_tokens: 16000,
        system,
        messages,
        // Los modelos actuales aceptan esfuerzo; Haiku 4.5 y anteriores no.
        ...(/-(5|5-\d|4-[678])$/.test(modelOf('claude')) ? { output_config: { effort: 'low' } } : {}),
        // Si el modelo elegido declina, otro responde en la misma llamada.
        ...(/(fable-5-[12]|opus-5(-[56])?|sonnet-5-[56])$/.test(modelOf('claude')) ? { betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default' } : {}),
      });
      if (res.stop_reason === 'refusal') throw new Friendly('Prefiero no hablar de eso. ¿Cambiamos de tema?');
      return res.content.filter((b) => b.type === 'text').map((b) => b.text).join('');
    }
    const data = await openaiCall(id, '/chat/completions', { model: modelOf(id), messages: [{ role: 'system', content: system }, ...messages] });
    return String(data.choices?.[0]?.message?.content || '').replace(/<think>[\s\S]*?<\/think>/g, '');
  }

  async function chat(state, text) {
    const content = String(text || '').trim().slice(0, 1000);
    if (!content) return { error: 'Escribe algo primero.' };
    if (!ready()) return { error: 'Todavía no hay una IA conectada. Elígela en Ajustes.' };
    const messages = [...history, { role: 'user', content }];
    try {
      const answer = (await reply(state, messages)).trim();
      if (!answer) return { error: 'Me quedé sin palabras. Prueba otra vez.' };
      history = [...messages, { role: 'assistant', content: answer }].slice(-MAX_TURNS); // pares completos: empieza en user
      return { reply: answer };
    } catch (err) {
      const known = err instanceof Friendly ? err.message : explainClaude(err) || err.friendly;
      if (!known) console.error('Error de IA:', err);
      return { error: known || 'Algo falló al hablar con la IA.' };
    }
  }

  return { view, set, forget, models, chat, ready };
}

module.exports = { create, persona };
