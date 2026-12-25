const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { Client } = require('@modelcontextprotocol/sdk/client/index.js');
const { StreamableHTTPClientTransport } = require('@modelcontextprotocol/sdk/client/streamableHttp.js');
const aiModule = require('../src/ai');
const mcpModule = require('../src/mcp');
const pet = require('../src/core/pet');

const vault = { encrypt: (t) => Buffer.from(`x${t}`).toString('base64'), decrypt: (t) => Buffer.from(t, 'base64').toString().slice(1) };
const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'bytepet-'));
const state = Object.assign(pet.create(Date.now()), { name: 'Pixi', form: 'bit' });
const noMcp = { running: () => false };

test('la clave se guarda cifrada y nunca vuelve a la ventana', () => {
  const dir = tmp();
  const ai = aiModule.create({ dir, vault, mcp: noMcp });
  ai.set({ provider: 'openai', key: 'secreto-123', model: 'm' });
  assert.ok(!fs.readFileSync(path.join(dir, 'ia.json'), 'utf8').includes('secreto-123'));
  assert.ok(!JSON.stringify(ai.view()).includes('secreto-123'));
  assert.equal(aiModule.create({ dir, vault, mcp: noMcp }).ready(), true);
});

test('conversa con un servicio compatible y recuerda la charla', async () => {
  const calls = [];
  const fetch = async (url, opts) => {
    calls.push({ url, body: JSON.parse(opts.body), auth: opts.headers.authorization });
    return { ok: true, json: async () => ({ choices: [{ message: { content: '<think>mmm</think>¡Hola!' } }] }) };
  };
  const ai = aiModule.create({ dir: tmp(), vault, mcp: noMcp, fetch });
  ai.set({ provider: 'openai', key: 'k', model: 'modelo' });
  assert.deepEqual(await ai.chat(state, 'hola'), { reply: '¡Hola!' });
  await ai.chat(state, 'otra');
  assert.equal(calls[0].url, 'https://api.openai.com/v1/chat/completions');
  assert.equal(calls[0].auth, 'Bearer k');
  assert.match(calls[0].body.messages[0].content, /Pixi/);
  assert.deepEqual(calls[1].body.messages.map((m) => m.role), ['system', 'user', 'assistant', 'user']);
});

test('errores claros y direcciones inseguras rechazadas', async () => {
  const ai = aiModule.create({ dir: tmp(), vault, mcp: noMcp, fetch: async () => ({ ok: false, status: 401 }) });
  assert.match((await ai.chat(state, 'hola')).error, /no hay una IA/);
  assert.ok(ai.set({ provider: 'otra', url: 'http://ejemplo.com/v1' }).error);
  assert.equal(ai.set({ provider: 'otra', url: 'http://localhost:1234/v1', key: 'k', model: 'm' }).error, undefined);
  assert.match((await ai.chat(state, 'hola')).error, /clave no es válida/);
  ai.set({ provider: 'otra', url: 'https://otro.example/v1' });
  assert.equal(ai.view().providers.find((p) => p.id === 'otra').hasKey, false);
});

test('MCP: exige token, muestra la mascota y le da voz', async () => {
  const port = 47900 + Math.floor(Math.random() * 90);
  const said = [];
  const mcp = mcpModule.create({
    version: '1', token: 'abc', port, answerMs: 4000, getState: () => state,
    perform: (a, p) => pet.act(state, a, p), say: (t) => said.push(t),
  });
  assert.deepEqual(await mcp.start(), {});
  const url = `http://127.0.0.1:${port}/mcp`;
  assert.equal((await fetch(url, { method: 'POST', body: '{}' })).status, 401);
  assert.equal((await fetch(url, { method: 'POST', body: '{}', headers: { authorization: 'Bearer abc', origin: 'https://malo.example' } })).status, 401);

  const client = new Client({ name: 'prueba', version: '1' });
  await client.connect(new StreamableHTTPClientTransport(new URL(url), { requestInit: { headers: { authorization: 'Bearer abc' } } }));
  assert.equal((await client.listTools()).tools.length, 5);
  assert.match((await client.callTool({ name: 'ver_mascota', arguments: {} })).content[0].text, /Pixi/);
  await client.callTool({ name: 'decir', arguments: { texto: 'hola' } });
  assert.deepEqual(said, ['hola']);
  assert.equal((await client.callTool({ name: 'cuidar', arguments: { accion: 'alimentar' } })).isError, undefined);

  const ai = aiModule.create({ dir: tmp(), vault, mcp });
  ai.set({ provider: 'mcp' });
  const waiting = client.callTool({ name: 'esperar_mensaje', arguments: { segundos: 5 } });
  await new Promise((r) => setTimeout(r, 200));
  const answer = ai.chat(state, '¿cómo estás?');
  assert.match((await waiting).content[0].text, /cómo estás/);
  await client.callTool({ name: 'responder', arguments: { texto: '¡Genial!' } });
  assert.deepEqual(await answer, { reply: '¡Genial!' });
  await client.close();
  mcp.stop();
});
