// Servidor MCP local: deja que Claude, ChatGPT u otra app de IA vea, cuide y le dé voz a la mascota.
// Escucha solo en este equipo y exige un token.
const http = require('node:http');
const crypto = require('node:crypto');
const { McpServer } = require('@modelcontextprotocol/sdk/server/mcp.js');
const { StreamableHTTPServerTransport } = require('@modelcontextprotocol/sdk/server/streamableHttp.js');
const { z } = require('zod');
const C = require('./core/catalog');

const PORT = 47823;
const ANSWER_MS = 90e3;

function create({ version, token, getState, perform, say, port = PORT, answerMs = ANSWER_MS }) {
  let server = null;
  let waiting = []; // apps que esperan un mensaje
  let pending = null; // mensaje de la persona, a la espera de respuesta

  const text = (value) => ({ content: [{ type: 'text', text: typeof value === 'string' ? value : JSON.stringify(value) }] });

  function describe() {
    const s = getState();
    return {
      nombre: s.name, aspecto: C.SPECIES[s.skin]?.name || 'personalizado', etapa: C.FORMS[s.form].name,
      durmiendo: s.asleep, explorando: !!s.explore, monedas: s.chips,
      necesidades: Object.fromEntries(Object.entries(s.stats).map(([k, v]) => [k, Math.round(v)])),
      mascotas: Object.keys(s.pets).map((id) => C.SPECIES[id].name), racha_dias: s.memory.streak,
    };
  }

  function build() {
    const mcp = new McpServer({ name: 'byte-pet', version });
    mcp.registerTool('ver_mascota', { description: 'Estado actual de la mascota virtual del escritorio: necesidades, etapa, monedas y colección.', inputSchema: {} }, async () => text(describe()));
    mcp.registerTool('decir', { description: 'Hace que la mascota diga algo en un globo sobre el escritorio.', inputSchema: { texto: z.string().min(1).max(160) } }, async ({ texto }) => {
      say(texto);
      return text('Dicho.');
    });
    mcp.registerTool('cuidar', {
      description: 'Cuida a la mascota. La comida puede costar monedas del juego.',
      inputSchema: { accion: z.enum(['mimar', 'alimentar', 'bañar', 'dormir_o_despertar', 'explorar']), comida: z.enum(Object.keys(C.FOODS)).optional() },
    }, async ({ accion, comida }) => {
      const action = { mimar: 'pet', alimentar: 'feed', bañar: 'clean', dormir_o_despertar: 'sleep', explorar: 'explore' }[accion];
      const { error } = perform(action, { food: comida || 'manzana' });
      return error ? { ...text(error), isError: true } : text(describe());
    });
    mcp.registerTool('esperar_mensaje', {
      description: 'Espera a que la persona le escriba a la mascota y devuelve su mensaje. Contesta después con "responder" y vuelve a llamar a esta herramienta para seguir la charla.',
      inputSchema: { segundos: z.number().int().min(1).max(50).default(45) },
    }, async ({ segundos }, { signal }) => {
      const message = pending && !pending.taken ? pending.text : await new Promise((resolve) => {
        const entry = { resolve };
        entry.timer = setTimeout(() => { waiting = waiting.filter((w) => w !== entry); resolve(null); }, segundos * 1000);
        waiting.push(entry);
        // Si la app se desconecta, el mensaje no debe perderse en ella.
        signal.addEventListener('abort', () => { clearTimeout(entry.timer); waiting = waiting.filter((w) => w !== entry); resolve(null); });
      });
      if (message === null) return text('Nadie escribió todavía. Puedes volver a esperar.');
      if (pending) pending.taken = true;
      return text({ mensaje: message, mascota: describe() });
    });
    mcp.registerTool('responder', { description: 'Contesta, con la voz de la mascota, el último mensaje recibido con "esperar_mensaje".', inputSchema: { texto: z.string().min(1).max(2000) } }, async ({ texto }) => {
      if (!pending) return { ...text('No hay ningún mensaje por contestar.'), isError: true };
      pending.resolve(texto);
      return text('Entregado.');
    });
    return mcp;
  }

  function allowed(req) {
    const given = Buffer.from(req.headers.authorization || '');
    const want = Buffer.from(`Bearer ${token}`);
    const host = (req.headers.host || '').replace(/:\d+$/, '');
    // Una página web abierta en el navegador manda Origin: se rechaza.
    return !req.headers.origin && ['127.0.0.1', 'localhost'].includes(host) && given.length === want.length && crypto.timingSafeEqual(given, want);
  }

  async function handle(req, res) {
    const fail = (code, message) => {
      res.writeHead(code, { 'content-type': 'application/json' });
      res.end(JSON.stringify({ jsonrpc: '2.0', id: null, error: { code: -32000, message } }));
    };
    if (!allowed(req)) return fail(401, 'Token no válido');
    if (req.url !== '/mcp') return fail(404, 'Ruta desconocida');
    if (req.method !== 'POST') return fail(405, 'Usa POST');
    const mcp = build();
    const transport = new StreamableHTTPServerTransport({ sessionIdGenerator: undefined, enableJsonResponse: true });
    res.on('close', () => { transport.close(); mcp.close(); });
    try {
      await mcp.connect(transport);
      await transport.handleRequest(req, res);
    } catch (err) {
      console.error('Error de MCP:', err);
      if (!res.headersSent) fail(500, 'Error interno');
    }
  }

  function start() {
    if (server) return Promise.resolve({});
    return new Promise((resolve) => {
      const s = http.createServer(handle);
      s.once('error', (err) => resolve({ error: err.code === 'EADDRINUSE' ? `El puerto ${port} está ocupado por otro programa.` : err.message }));
      s.listen(port, '127.0.0.1', () => { server = s; resolve({}); });
    });
  }

  function stop() {
    server?.close();
    server?.closeAllConnections();
    server = null;
  }

  function ask(message) {
    return new Promise((resolve, reject) => {
      const fail = (friendly) => { pending = null; reject(Object.assign(new Error(friendly), { friendly })); };
      if (pending) return reject(Object.assign(new Error('ocupado'), { friendly: 'Todavía estoy pensando en lo anterior.' }));
      const timer = setTimeout(() => fail('Ninguna app de IA contestó. Pídele que use la herramienta "esperar_mensaje".'), answerMs);
      pending = { text: message, taken: false, resolve: (answer) => { clearTimeout(timer); pending = null; resolve(answer); } };
      const next = waiting.shift();
      if (next) { clearTimeout(next.timer); next.resolve(message); }
    });
  }

  return { start, stop, ask, running: () => !!server, url: `http://127.0.0.1:${port}/mcp`, token };
}

module.exports = { create };
