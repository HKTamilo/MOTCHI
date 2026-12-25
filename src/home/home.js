const $ = (id) => document.getElementById(id);
const C = Catalog;
const actor = new Actor();
const roomCtx = $('room').getContext('2d');
roomCtx.scale(4, 4);
const FOOT_Y = 52; // esquina superior de la mascota dentro de la habitación

const STATS = { hambre: 'Comida', energia: 'Energía', animo: 'Ánimo', higiene: 'Higiene' };
const TABS = { mascota: 'Mascota', comer: 'Comer', jugar: 'Jugar', misiones: 'Misiones', coleccion: 'Tesoros', decorar: 'Decorar', diario: 'Diario', ajustes: 'Ajustes' };

let state = null;
let autostart = false;
let ai = null;
let aiVersion = 0; // al cambiar, Ajustes se redibuja
let tab = 'mascota';
let panelKey = '';
let preview = null; // lo que se está probando en Decorar
let seen = null; // tesoro que se está mirando
let stopGame = null;
let bubbleTimer;
let toastTimer;
const walker = { x: 48, target: 48, dir: 1, until: 0 };

// el('p', { className }, hijos...) — el texto siempre entra como texto, nunca como HTML.
function el(tag, props = {}, ...kids) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) k.startsWith('aria-') || k === 'role' ? node.setAttribute(k, v) : (node[k] = v);
  node.append(...kids.filter((k) => k || k === 0));
  return node;
}

function toast(text) {
  $('toast').textContent = text;
  $('toast').hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { $('toast').hidden = true; }, 2600);
}

function say(text) {
  if (!text) return;
  $('bubble').textContent = text;
  $('bubble').hidden = false;
  clearTimeout(bubbleTimer);
  bubbleTimer = setTimeout(() => { $('bubble').hidden = true; }, 2600 + text.length * 55);
}

async function act(action, payload) {
  const result = await byte.act(action, payload);
  if (result.error) toast(result.error);
  return result;
}

// ---------- Dispositivo ----------
const statEls = Object.fromEntries(Object.entries(STATS).map(([key, label]) => {
  const num = el('span', { className: 'num' });
  const fill = el('i');
  const bar = el('div', { className: 'bar', role: 'meter', 'aria-label': label, 'aria-valuemin': 0, 'aria-valuemax': 100 }, fill);
  const box = el('div', { className: 'stat' }, el('b', {}, label, num), bar);
  $('stats').append(box);
  return [key, { num, fill, bar, box }];
}));

function progress() {
  const stage = C.FORMS[state.form].stage;
  if (stage >= C.STAGE_XP.length) return 'forma adulta';
  const from = stage ? C.STAGE_XP[stage - 1] : 0;
  return `${Math.floor(((state.xp - from) / (C.STAGE_XP[stage] - from)) * 100)} % para evolucionar`;
}

function render() {
  document.documentElement.style.setProperty('--shell', C.DECOR[state.room.carcasa].color);
  $('name').textContent = state.name || 'Byte Pet';
  $('form').textContent = `${C.FORMS[state.form].name}, ${progress()}`;
  $('chips').textContent = state.chips;
  for (const [key, e] of Object.entries(statEls)) {
    const v = Math.round(state.stats[key]);
    e.num.textContent = v;
    e.fill.style.width = `${v}%`;
    e.bar.setAttribute('aria-valuenow', v);
    e.box.classList.toggle('low', v < 25);
  }
  const isEgg = state.form === 'egg';
  const away = !!state.explore;
  for (const b of $('actions').children) {
    const a = b.dataset.act;
    b.disabled = away || !!stopGame || (isEgg && a !== 'pet') || (state.asleep && (a === 'clean' || a === 'explore'));
    if (a === 'sleep') b.textContent = state.asleep ? 'Despertar' : 'Dormir';
    if (a === 'pet') b.textContent = isEgg ? 'Dar calor' : 'Mimar';
  }
  const { ready } = state.goals;
  $('tab-misiones').classList.toggle('news', ready > 0);
  $('tab-misiones').setAttribute('aria-label', ready ? `Misiones: ${ready} por cobrar` : 'Misiones');
  renderPanel();
}

$('actions').onclick = (e) => { if (e.target.dataset.act) act(e.target.dataset.act); };

$('room').onclick = (e) => {
  const r = $('room').getBoundingClientRect();
  const scale = Math.max(r.width / 128, r.height / 90); // la habitación llena el marco (object-fit: cover)
  const x = (e.clientX - r.left - (r.width - 128 * scale) / 2) / scale;
  const y = (e.clientY - r.top - (r.height - 90 * scale) / 2) / scale;
  if (!state.explore && x > walker.x && x < walker.x + 32 && y > FOOT_Y && y < FOOT_Y + 32) act('pet');
};

function drawFrame() {
  if (!state || stopGame) return;
  const now = Date.now();
  Art.drawRoom(roomCtx, preview ? { ...state.room, ...preview } : state.room, now, Math.floor(now / 250));
  const still = state.asleep || state.form === 'egg';
  if (!still) {
    const gap = walker.target - walker.x;
    if (Math.abs(gap) > 0.5) {
      walker.dir = Math.sign(gap);
      walker.x += walker.dir * 0.8;
      walker.until = now + 3000 + Math.random() * 6000;
    } else if (now > walker.until) {
      walker.target = 32 + Math.random() * 32;
    }
  }
  if (!state.explore) {
    actor.draw(roomCtx, Math.round(walker.x), FOOT_Y, state, now, {
      dir: walker.dir, walking: !still && Math.abs(walker.target - walker.x) > 0.5, look: { x: 0, y: 0 },
    });
  }
  if (state.asleep) {
    roomCtx.globalAlpha = 0.45;
    roomCtx.fillStyle = '#141a38';
    roomCtx.fillRect(0, 0, 128, 90);
    roomCtx.globalAlpha = 1;
  }
  const note = $('note');
  note.hidden = !state.explore && state.form !== 'egg';
  if (state.explore) {
    const left = Math.max(0, Math.ceil((state.explore.until - now) / 1000));
    note.textContent = `Explorando. Vuelve en ${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`;
  } else if (state.form === 'egg') {
    note.textContent = 'Haz clic en el huevo para darle calor';
  }
}

// ---------- Panel ----------
for (const [id, label] of Object.entries(TABS)) {
  $('tabs').append(el('button', {
    role: 'tab', id: `tab-${id}`, textContent: label, 'aria-controls': 'panel',
    onclick: () => { tab = id; preview = null; panelKey = ''; renderPanel(); $('panel').scrollTop = 0; },
  }));
}

const count = (n, one, many) => `${n} ${n === 1 ? one : many}`;
const head = (title, lead) => [el('h2', { textContent: title }), el('p', { className: 'lead', textContent: lead })];

function crop(id) {
  const d = C.DECOR[id];
  if (d.color) {
    const s = el('span', { className: 'swatch' });
    s.style.background = d.color;
    return s;
  }
  if (d.slot === 'gorro') {
    const cv = el('canvas', { width: 32, height: 32, className: 'view' });
    Art.drawPet(cv.getContext('2d'), 0, 0, { form: state.form === 'egg' ? 'bit' : state.form, skin: Skins.of(state), frame: 0, mood: 'calm', hat: id, dir: 1 });
    return cv;
  }
  const full = el('canvas', { width: 128, height: 90 });
  Art.drawRoom(full.getContext('2d'), { pared: 'pared-lisa', piso: 'piso-madera', [d.slot]: id }, new Date(2026, 0, 1, 12).getTime(), 1, true);
  const [x, y, w, h] = { pared: [2, 26, 46, 34], piso: [2, 56, 46, 34], alfombra: [18, 48, 92, 42], cuadro: [68, 2, 46, 34], izquierda: [0, 16, 46, 62], derecha: [84, 14, 44, 62] }[d.slot];
  const cv = el('canvas', { width: w, height: h, className: 'view' });
  cv.getContext('2d').drawImage(full, -x, -y);
  return cv;
}

async function importFile(file) {
  if (!file) return;
  try {
    const source = await Importer.read(file);
    Importer.open(source, file.name, async (custom) => (await byte.act('addSkin', custom)).error);
  } catch (err) {
    toast(err.message);
  }
}
$('file').onchange = () => { importFile($('file').files[0]); $('file').value = ''; };
addEventListener('dragover', (e) => e.preventDefault());
addEventListener('drop', (e) => {
  e.preventDefault();
  if (state?.name && !$('importer').open) importFile(e.dataTransfer.files[0]);
});

function skinTile(id, name, rarity, unknown = false) {
  const cv = el('canvas', { width: 128, height: 128 });
  cv.style.width = cv.style.height = '64px';
  const ctx = cv.getContext('2d');
  ctx.scale(4, 4);
  Art.drawPet(ctx, 0, 0, { form: 'cursor', skin: Skins.of(state, id), frame: 0, mood: 'calm', dir: 1 });
  const tag = el('small', { textContent: rarity.name || rarity });
  if (rarity.color && !unknown) { tag.className = 'rarity'; tag.style.background = rarity.color; }
  if (unknown) return el('div', { className: 'tile unknown' }, cv, name, tag);
  return el('button', { className: 'tile', 'aria-pressed': state.skin === id, onclick: () => act('skin', { id }) }, cv, name, tag);
}

const copy = (text, done) => navigator.clipboard.writeText(text).then(() => toast(done), () => toast('No se pudo copiar'));

function showAi(view) {
  ai = view;
  aiVersion++;
  renderPanel();
}

const AI_HELP = {
  ninguna: 'Tu mascota usa sus propias frases. Con una IA, un clic sobre ella abre una conversación.',
  claude: 'Crea una clave en platform.claude.com. El uso se cobra a esa cuenta, aparte de tu plan de claude.ai. El modelo inicial, Opus 5.6, guarda los datos 30 días.',
  openai: 'Crea una clave en platform.openai.com. El uso se cobra a esa cuenta, aparte de tu plan de ChatGPT.',
  ollama: 'Gratis y sin conexión. Abre Ollama y carga la lista para elegir un modelo que ya tengas descargado.',
  otra: 'Sirve con cualquier servicio que use el formato de OpenAI, como LM Studio u OpenRouter.',
  mcp: 'Activa el servidor de abajo y conecta tu app. Luego pídele: "usa byte-pet, espera mis mensajes y contéstame como la mascota".',
};

function aiSection() {
  if (!ai) return [];
  const pick = el('select', { 'aria-label': 'IA que le da voz' }, ...ai.providers.map((p) => el('option', { value: p.id, textContent: p.name, selected: p.id === ai.provider })));
  const fields = el('div');
  const draw = () => {
    const p = ai.providers.find((x) => x.id === pick.value);
    const url = el('input', { value: ai.url, placeholder: 'https://servidor/v1', autocomplete: 'off' });
    const key = el('input', { type: 'password', autocomplete: 'off', placeholder: p.hasKey ? 'Guardada. Escribe otra para cambiarla' : 'Pégala aquí' });
    const listId = 'ai-model-list';
    const list = el('datalist', { id: listId });
    const model = el('input', { value: p.model, autocomplete: 'off', placeholder: 'Carga la lista o escríbelo' });
    model.setAttribute('list', listId);
    const talks = !['ninguna', 'mcp'].includes(p.id);
    const store = async () => {
      const r = await byte.aiSet({ provider: p.id, key: key.value, ...(talks ? { model: model.value } : {}), ...(p.custom ? { url: url.value } : {}) });
      if (r.error) toast(r.error);
      return r;
    };
    const load = el('button', { type: 'button', className: 'solid', textContent: 'Cargar modelos', onclick: async () => {
      const saved = await store();
      if (saved.error) return;
      load.disabled = true;
      const r = await byte.aiModels(p.id);
      load.disabled = false;
      if (r.error) return toast(r.error);
      list.replaceChildren(...r.models.map((m) => el('option', { value: m })));
      if (!model.value && r.models.length === 1) model.value = r.models[0];
      toast(r.models.length ? `${count(r.models.length, 'modelo', 'modelos')}. Haz clic en el campo para elegir` : 'No hay modelos todavía');
    } });
    const saveBtn = el('button', { type: 'button', className: 'solid', textContent: talks ? 'Guardar y probar' : 'Guardar', onclick: async () => {
      const r = await store();
      if (r.error) return;
      if (talks && r.view.ready) {
        saveBtn.disabled = true;
        const answer = await byte.chat('¡Hola! Salúdame en una frase corta.');
        toast(answer.error || 'Conectada. Haz clic en tu mascota para hablar');
      } else toast(talks && !r.view.ready ? 'Guardado. Falta la clave o el modelo' : 'Guardado');
      showAi(r.view);
    } });
    fields.replaceChildren(...[
      el('p', { className: 'lead', textContent: AI_HELP[p.id] }),
      p.custom && el('label', { className: 'field' }, 'Dirección', url),
      p.needsKey && el('label', { className: 'field' }, 'Clave de API', key),
      talks && el('label', { className: 'field' }, 'Modelo', model, list),
      p.needsKey && el('p', { className: 'lead', textContent: 'La clave se cifra en este equipo. Lo que escribas y el estado de tu mascota se envían a ese servicio.' }),
      el('p', { className: 'row buttons' }, saveBtn, talks && load,
        p.hasKey && el('button', { type: 'button', className: 'solid', textContent: 'Olvidar clave', onclick: async () => showAi(await byte.aiForget(p.id)) })),
    ].filter(Boolean));
  };
  pick.onchange = draw;
  draw();

  const { on, url, token } = ai.mcp;
  const auth = `Bearer ${token}`;
  const toggle = el('input', { type: 'checkbox', checked: on, onchange: async () => {
    const r = await byte.mcpSet(toggle.checked);
    if (r.error) toast(r.error);
    showAi(r.view);
  } });
  return [
    el('h3', { textContent: 'Conectar una IA' }), pick, fields,
    el('h3', { textContent: 'Servidor MCP' }),
    el('p', { className: 'lead', textContent: 'Permite que Claude Code, Cursor u otra app con MCP por HTTP vea, cuide y le dé voz a tu mascota. Solo funciona dentro de este equipo.' }),
    el('label', { className: 'check' }, toggle, 'Activar el servidor MCP'),
    on && el('p', { className: 'row buttons' },
      el('button', { type: 'button', className: 'solid', textContent: 'Copiar para Claude Code', onclick: () => copy(`claude mcp add --transport http byte-pet ${url} --header "Authorization: ${auth}"`, 'Comando copiado. Pégalo en tu terminal') }),
      el('button', { type: 'button', className: 'solid', textContent: 'Copiar como JSON', onclick: () => copy(JSON.stringify({ mcpServers: { 'byte-pet': { type: 'http', url, headers: { Authorization: auth } } } }, null, 2), 'Configuración copiada') })),
  ].filter(Boolean);
}

const PANELS = {
  mascota: {
    key: () => [state.skin, state.pets, state.customs.map((c) => [c.id, !!Skins.of(state, c.id)])],
    build: () => {
      const mine = state.customs.find((c) => c.id === state.skin);
      const owns = (id) => id === C.START || state.pets[id];
      const missing = Object.keys(C.SPECIES).filter((id) => !owns(id));
      let sure = false;
      const remove = mine && el('button', {
        className: 'solid', textContent: `Borrar a ${mine.name}`,
        onclick: () => {
          if (sure) return act('removeSkin', { id: mine.id });
          sure = true;
          remove.textContent = 'Clic otra vez para borrar';
        },
      });
      return [
        ...head('Elige quién te acompaña', 'Las demás te esperan en el hotel. Cambiar no borra la personalidad ni los recuerdos.'),
        el('div', { className: 'grid' },
          ...state.customs.map((c) => skinTile(c.id, c.name, 'Tuya')),
          ...Object.keys(C.SPECIES).filter(owns).map((id) => skinTile(id, C.SPECIES[id].name, C.RARITIES[C.SPECIES[id].rarity]))),
        remove && el('p', { className: 'row' }, remove),
        el('h3', { textContent: `Por descubrir: ${missing.length}` }),
        el('p', { className: 'row' }, el('button', { className: 'solid', textContent: 'Ir a la máquina', onclick: () => byte.open('machine') })),
        el('div', { className: 'grid' }, ...missing.map((id) => skinTile(id, '???', C.RARITIES[C.SPECIES[id].rarity], true))),
        el('h3', { textContent: 'Trae la tuya' }),
        el('p', { className: 'lead', textContent: 'Carga una imagen, o arrástrala a esta ventana, y la app la anima. Con pixel art de cuerpo entero queda mejor.' }),
        el('p', { className: 'row' }, el('button', { className: 'solid', textContent: 'Cargar imagen', onclick: () => $('file').click() })),
        el('h3', { textContent: '¿No sabes dibujar?' }),
        el('p', { className: 'lead', textContent: 'Copia estas instrucciones y dáselas a un amigo o a una IA que haga imágenes. Solo agrega qué personaje quieres.' }),
        el('p', { className: 'row' }, el('button', {
          className: 'solid', textContent: 'Copiar instrucciones',
          onclick: () => copy(Importer.PROMPT, 'Instrucciones copiadas'),
        })),
      ].filter(Boolean);
    },
  },
  comer: {
    key: () => [state.chips, state.form === 'egg', state.asleep, !!state.explore, state.memory.knowsLike, state.memory.knowsDislike],
    build: () => {
      const blocked = state.form === 'egg' || state.asleep || !!state.explore;
      const m = state.memory;
      return [
        ...head('Menú', m.knowsLike ? 'Ya sabes qué le encanta.' : 'Hay una comida que le encanta y otra que no soporta. Descúbrelas.'),
        el('div', { className: 'grid' }, ...Object.entries(C.FOODS).map(([food, f]) => {
          const taste = m.knowsLike && food === state.tastes.like ? 'Le encanta' : m.knowsDislike && food === state.tastes.dislike ? 'No le gusta' : null;
          return el('button', { className: 'tile', disabled: blocked || state.chips < f.price, onclick: () => act('feed', { food }) },
            iconCanvas(food, 4), f.name,
            el('small', { textContent: f.price ? `${f.price} monedas` : 'Gratis' }),
            taste && el('small', { textContent: taste }));
        })),
      ];
    },
  },
  jugar: {
    key: () => [state.memory.games, state.factory, state.form === 'egg', state.asleep, !!state.explore, state.stats.energia < 15, !!stopGame],
    build: () => {
      const blocked = state.form === 'egg' || state.asleep || !!state.explore || state.stats.energia < 15 || !!stopGame;
      return [
        ...head('Minijuegos', 'Jugar da monedas para comida, decoración y la máquina, y gasta energía.'),
        ...Object.entries(C.GAMES).map(([id, g]) => el('div', { className: 'game' },
          el('div', {}, el('h3', { textContent: g.name }), el('p', { textContent: g.desc }),
            el('p', { textContent: id === 'fabrica' ? `Objetivos cumplidos: ${state.factory.length}` : state.memory.games[id] ? `Récord: ${state.memory.games[id].best}` : 'Sin récord todavía' })),
          el('button', { className: 'solid', textContent: 'Jugar', 'aria-label': `Jugar a ${g.name}`, disabled: blocked, onclick: () => (g.window ? byte.open(id) : startGame(id)) }))),
      ];
    },
  },
  misiones: {
    key: () => [state.goals, state.daily.day],
    build: () => {
      const { missions, medals, bonus } = state.goals;
      const row = ({ icon, name, n, goal, pay, ready, done, claim }) => {
        const fill = el('i');
        fill.style.width = `${Math.min(1, n / goal) * 100}%`;
        return el('div', { className: `goal${ready ? ' ready' : ''}${done ? ' done' : ''}` },
          el('span', { className: 'case' }, iconCanvas(icon, 4)),
          el('div', {}, el('strong', { textContent: name }), el('div', { className: 'track' }, fill), el('small', { textContent: done || `${Math.min(n, goal)} de ${goal}` })),
          done ? el('b', { textContent: 'Listo' }) : ready
            ? el('button', { className: 'solid', textContent: `Cobrar ${pay}`, onclick: () => act('claim', claim) })
            : el('span', { className: 'pay', textContent: `+${pay}` }));
      };
      return [
        ...head('Misiones de hoy', 'Mañana hay tres nuevas. Los premios son monedas.'),
        ...missions.map((m) => row({ ...C.MISSIONS[m.id], name: C.MISSIONS[m.id].text, ...m, done: m.paid && 'Cobrada', claim: { kind: 'mission', id: m.id } })),
        row({ icon: 'medalla3', name: 'Las tres de hoy', n: missions.filter((m) => m.paid).length, goal: missions.length, pay: C.ALL_DONE, ready: bonus, done: state.daily.bonus && 'Premio cobrado', claim: { kind: 'bonus' } }),
        el('h3', { textContent: `Logros: ${medals.reduce((t, m) => t + m.got, 0)} de ${medals.length * 3}` }),
        ...medals.map((m) => {
          const d = C.MEDALS[m.id];
          return row({ ...m, icon: `medalla${m.got}`, name: d.name, done: m.got === d.steps.length && `${m.n} ${d.text}`, claim: { kind: 'medal', id: m.id } });
        }),
      ];
    },
  },
  coleccion: {
    key: () => [state.items],
    build: () => {
      const ids = Object.keys(C.ITEMS);
      const have = ids.filter((id) => state.items[id]).length;
      return [
        ...head(`Tesoros: ${have} de ${ids.length}`, seen && state.items[seen] ? `${C.ITEMS[seen].name}: ${C.ITEMS[seen].text}` : 'Los encuentra explorando o paseando. Toca uno para saber más.'),
        el('div', { className: 'grid' }, ...ids.map((id) => {
          const n = state.items[id];
          const it = C.ITEMS[id];
          return el('button', { className: `tile gem ${{ común: 'comun', raro: 'raro', legendario: 'legendario' }[it.rarity]}${n ? '' : ' unknown'}`, disabled: !n, 'aria-pressed': seen === id, onclick: () => { seen = seen === id ? null : id; panelKey = ''; renderPanel(); } },
            el('span', { className: 'case' }, iconCanvas(id, 6)), n ? it.name : '???',
            el('small', { textContent: n > 1 ? `${it.rarity}, ×${n}` : it.rarity }));
        })),
      ];
    },
  },
  decorar: {
    key: () => [state.room, state.owned, state.chips, state.form, state.skin, !!Skins.of(state)],
    build: () => [
      ...head('Decorar', 'Pasa el cursor para probarlo en la habitación. Un clic lo compra y lo pone; otro lo guarda.'),
      ...Object.entries(C.SLOTS).flatMap(([slot, label]) => [
        el('h3', { textContent: label }),
        el('div', { className: 'grid' }, ...Object.entries(C.DECOR).filter(([, d]) => d.slot === slot).map(([id, d]) => {
          const owned = state.owned.includes(id);
          const on = state.room[slot] === id;
          return el('button', { className: `tile deco${!owned && state.chips < d.price ? ' poor' : ''}`, 'aria-pressed': on, onclick: () => { preview = null; act('buy', { id }); }, onpointerenter: () => { preview = { [slot]: id }; }, onpointerleave: () => { preview = null; } },
            crop(id), d.name, el('small', { textContent: on ? 'Puesto' : owned ? 'Tuyo' : `${d.price} monedas` }));
        })),
      ]),
    ],
  },
  diario: {
    key: () => [state.traits, state.memory, state.name],
    build: () => {
      const m = state.memory;
      const total = Object.values(state.traits).reduce((a, b) => a + b, 0);
      const best = Object.entries(state.traits).sort((a, b) => b[1] - a[1])[0];
      const fed = Object.values(m.foods).reduce((a, b) => a + b, 0);
      const plays = Object.values(m.games).reduce((a, g) => a + g.plays, 0);
      const facts = [
        `${count(m.streak, 'día', 'días')} de racha`,
        `${count(m.pets, 'mimo', 'mimos')}, ${count(fed, 'comida', 'comidas')}, ${count(plays, 'partida', 'partidas')}`,
        count(m.explores, 'exploración', 'exploraciones'),
        m.knowsLike ? `Le encanta: ${C.FOODS[state.tastes.like].name}` : null,
        m.knowsDislike ? `No le gusta: ${C.FOODS[state.tastes.dislike].name}` : null,
      ].filter(Boolean);
      const when = new Intl.DateTimeFormat('es', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });
      return [
        ...head('Personalidad', total ? `Por cómo lo tratas, es sobre todo ${C.TRAITS[best[0]].adj}. De eso depende su forma adulta.` : 'Todavía se está formando. Depende de lo que hagan juntos.'),
        ...Object.entries(C.TRAITS).map(([id, t]) => {
          const fill = el('i');
          fill.style.width = `${total ? (state.traits[id] / total) * 100 : 0}%`;
          return el('div', { className: 'trait' }, t.name, el('div', { className: 'track' }, fill));
        }),
        el('h3', { textContent: 'Lo que recuerda' }),
        el('ul', { className: 'facts' }, ...facts.map((f) => el('li', { textContent: f }))),
        el('h3', { textContent: 'Momentos' }),
        el('ul', { className: 'log' }, ...m.diary.map((d) => el('li', {}, el('time', { textContent: when.format(d.t) }), d.text))),
      ];
    },
  },
  ajustes: {
    key: () => [aiVersion, state.hotel.visible, state.settings.size], // no se redibuja mientras escribes
    build: () => {
      const name = el('input', { value: state.name, maxLength: 16, required: true });
      const user = el('input', { value: state.settings.userName, maxLength: 20 });
      const quiet = el('input', { type: 'checkbox', checked: state.settings.quiet, onchange: () => act('settings', { quiet: quiet.checked }) });
      const size = el('div', { className: 'sizes', role: 'group', 'aria-label': 'Tamaño de la mascota' }, ...Object.entries(C.SIZES).map(([px, label]) => el('button', {
        type: 'button', className: 'tile', textContent: label, 'aria-pressed': Number(px) === state.settings.size, onclick: () => act('settings', { size: px }),
      })));
      const hotel = el('input', { type: 'checkbox', checked: state.hotel.visible, onchange: () => act('settings', { hotel: hotel.checked }) });
      const auto = el('input', { type: 'checkbox', checked: autostart, onchange: async () => { auto.checked = autostart = await byte.autostart(auto.checked); } });
      const form = el('form', {
        onsubmit: async (e) => {
          e.preventDefault();
          const r = await act('setup', { name: name.value, userName: user.value });
          if (!r.error) toast('Nombres guardados');
        },
      },
      el('label', { className: 'field' }, 'Nombre de tu mascota', name),
      el('label', { className: 'field' }, 'Cómo te llama', user),
      el('button', { className: 'solid', textContent: 'Guardar nombres' }));
      return [
        ...head('Ajustes', 'Todo se guarda solo en este equipo.'),
        form,
        ...aiSection(),
        el('h3', { textContent: 'Escritorio' }),
        el('p', { className: 'field' }, 'Tamaño de la mascota', size),
        el('label', { className: 'check' }, hotel, 'Mostrar el hotel en el escritorio'),
        el('label', { className: 'check' }, quiet, 'Modo silencioso: no habla por iniciativa propia'),
        el('label', { className: 'check' }, auto, 'Abrir Byte Pet al iniciar Windows'),
        el('p', { className: 'lead', textContent: 'Al cerrar esta ventana, tu mascota sigue en el escritorio. Para salir, usa su menú con clic derecho.' }),
      ];
    },
  },
};

function renderPanel() {
  const key = tab + JSON.stringify(PANELS[tab].key());
  if (key === panelKey) return;
  // Al redibujar por un clic, el foco del teclado vuelve al mismo botón.
  const focused = [...$('panel').querySelectorAll('button')].indexOf(document.activeElement);
  panelKey = key;
  for (const b of $('tabs').children) b.setAttribute('aria-selected', b.id === `tab-${tab}`);
  $('panel').setAttribute('aria-labelledby', `tab-${tab}`);
  const scroll = $('panel').scrollTop;
  $('panel').replaceChildren(...PANELS[tab].build());
  $('panel').scrollTop = scroll;
  if (focused >= 0) $('panel').querySelectorAll('button')[focused]?.focus({ preventScroll: true });
}

// ---------- Minijuegos ----------
function closeGame() {
  stopGame?.();
  stopGame = null;
  $('stage').hidden = true;
  $('stage').replaceChildren();
  render();
}

function startGame(id) {
  stopGame?.();
  $('bubble').hidden = true;
  const info = el('span');
  const play = el('div', { className: 'play' });
  $('stage').replaceChildren(
    el('div', { className: 'hud' }, info, el('button', { textContent: 'Salir', onclick: closeGame })),
    play,
  );
  $('stage').hidden = false;
  stopGame = () => {};
  const halt = Games[id]({
    play,
    hud: (...parts) => { info.textContent = parts.join('   '); },
    pet: () => ({ form: state.form, skin: Skins.of(state), hat: state.room.gorro, wear: state.wear?.on }),
    end: async (score) => {
      stopGame?.();
      stopGame = () => {};
      const r = await act('game', { id, score });
      const again = el('button', { className: 'solid', textContent: 'Otra vez', disabled: state.stats.energia < 15, onclick: () => startGame(id) });
      play.replaceChildren(el('div', { className: 'result' },
        el('h2', { textContent: `${score} puntos` }),
        el('p', { textContent: r.error || `${r.record ? '¡Nuevo récord! ' : ''}Ganaste ${r.chips} monedas.` }),
        el('div', {}, again, el('button', { className: 'solid', textContent: 'Volver', onclick: closeGame }))));
      again.focus();
    },
  });
  stopGame = halt;
  render();
}

// ---------- Arranque ----------
function welcome() {
  Art.drawPet($('welcome-egg').getContext('2d'), 0, 0, { form: 'egg', skin: Skins.of(state), dir: 1 });
  const dialog = $('welcome');
  dialog.addEventListener('cancel', (e) => e.preventDefault());
  dialog.querySelector('form').onsubmit = async (e) => {
    e.preventDefault();
    const r = await act('setup', { name: $('pet-name').value, userName: $('user-name').value });
    if (!r.error) dialog.close();
  };
  dialog.showModal();
}

byte.onState((next) => { state = next; render(); });
byte.onEvent((event) => { actor.play(event, Date.now()); if (!stopGame) say(event.say); });
Promise.all([byte.init(), byte.aiConfig()]).then(([boot, view]) => {
  ai = view;
  state = boot.state;
  autostart = boot.autostart;
  render();
  if (!state.name) welcome();
});
setInterval(drawFrame, 1000 / 15);
