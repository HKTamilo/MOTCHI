// La Fábrica: ventana, controles y paneles. Las reglas viven en core/factory.js y el dibujo en draw.js.
const F = Factory;
const $ = (id) => document.getElementById(id);
const world = $('world');
let pet;
let w = null; // el mundo en curso
let tool = null; // lo que se está construyendo
let dir = 0;
let zoom = Math.max(1, Math.round(2 * devicePixelRatio));
let paused = true;
let last = 0;
let owed = 0;
const cam = { x: 0, y: 0 };
const held = new Set();
const mouse = { x: 0, y: 0, left: false, right: false, inside: false };
let trail = null; // última casilla del arrastre
let sheet = null; // { id, refresh }
let shown = 0;

function el(tag, props = {}, ...kids) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) { if (k.startsWith('aria-') || k.startsWith('data-')) node.setAttribute(k, v); else node[k] = v; }
  node.append(...kids.filter((k) => k !== null && k !== undefined && k !== false));
  return node;
}
function pic(id) { // copia del icono, para poder ponerlo en la página
  const src = Sprites.icon(id);
  const cv = el('canvas', { width: src.width, height: src.height, className: 'px' });
  cv.getContext('2d').drawImage(src, 0, 0);
  return cv;
}
const meter = (n, low) => { const i = el('i'); i.style.width = `${Math.max(0, Math.min(1, n)) * 100}%`; return el('span', { className: `meter${low ? ' low' : ''}` }, i); };
const short = (n) => (n >= 10000 ? `${Math.floor(n / 1000)}k` : String(n));

function toast(text, kind = '') {
  const same = [...$('toasts').children].find((n) => n.textContent === text);
  same?.remove();
  const node = el('span', { textContent: text, className: kind });
  $('toasts').append(node);
  while ($('toasts').children.length > 3) $('toasts').firstChild.remove();
  setTimeout(() => node.remove(), kind === 'good' ? 4500 : 2600);
}

// ---------- Ayuda al pasar por encima ----------
const tips = new WeakMap();
function tip(node, build) { tips.set(node, build); return node; }
function itemTip(id) {
  const it = F.ITEMS[id];
  const b = F.BUILDS[id];
  const out = [el('strong', { textContent: it.name })];
  if (b) out.push(el('p', { textContent: b.text }));
  if (it.from) out.push(el('p', { textContent: `Sale de fundir ${F.ITEMS[it.from].name.toLowerCase()} en un horno.` }));
  if (it.ore) out.push(el('p', { textContent: 'Mineral: se saca a mano o con un taladro.' }));
  if (it.machine) out.push(el('p', { textContent: 'Solo la hace una ensambladora.' }));
  if (it.make) {
    out.push(el('ul', {}, ...Object.entries(it.make).map(([part, n]) => { const have = w.bag[part] || 0; return el('li', { className: have < n ? 'lack' : '' }, pic(part), `${n} ${F.ITEMS[part].name.toLowerCase()} (tienes ${short(have)})`); })));
    out.push(el('p', { textContent: `Da ${it.n || 1} en ${String(it.time).replace('.', ',')} s` }));
  }
  return out;
}
function showTip(target) {
  let node = target;
  while (node && !(node instanceof Document) && !tips.has(node)) node = node.parentNode;
  const box = $('tip');
  if (!node || node instanceof Document) { box.hidden = true; return; }
  box.replaceChildren(...[tips.get(node)()].flat());
  box.hidden = false;
  const r = node.getBoundingClientRect();
  const [bw, bh] = [box.offsetWidth, box.offsetHeight];
  box.style.left = `${Math.max(8, Math.min(innerWidth - bw - 8, r.left + r.width / 2 - bw / 2))}px`;
  box.style.top = `${r.top - bh - 8 > 4 ? r.top - bh - 8 : Math.min(innerHeight - bh - 4, r.bottom + 8)}px`;
}
document.addEventListener('pointerover', (e) => showTip(e.target));
document.addEventListener('focusin', (e) => { if (e.target.matches(':focus-visible')) showTip(e.target); });
document.addEventListener('focusout', () => { $('tip').hidden = true; });

// ---------- Casilleros ----------
// Actualiza una fila de casilleros sin rehacer los botones, para no perder clics ni foco.
function fill(box, list, build) {
  const key = list.map((o) => o.id).join();
  if (box.dataset.key !== key) {
    box.dataset.key = key;
    box.replaceChildren(...list.map((o) => {
      const node = el('button', { type: 'button', className: 'slot' }, pic(o.id), el('b'));
      build?.(node, o);
      return tip(node, () => itemTip(o.id));
    }));
  }
  list.forEach((o, i) => {
    const node = box.children[i];
    const text = o.n === undefined ? '' : short(o.n);
    const b = node.querySelector('b');
    if (b.textContent !== text) b.textContent = text;
    node.classList.toggle('none', !!o.none);
    node.classList.toggle('no', !!o.no);
    node.classList.toggle('hint', !!o.hint);
    node.setAttribute('aria-pressed', !!o.on);
    node.setAttribute('aria-label', `${F.ITEMS[o.id].name}${o.n === undefined ? '' : `: ${o.n}`}`);
  });
}
const inOrder = (bag) => Object.keys(F.ITEMS).filter((id) => bag[id]).map((id) => ({ id, n: bag[id] }));

const BAR = ['cinta', 'brazo', 'taladro', 'horno', 'poste', 'generador', 'cofre', 'ensambladora', 'laboratorio', 'torreta', 'muro', 'laser', 'hornoelectrico', 'repartidor', 'tunel', 'brazolargo', 'cintarapida', 'panel', 'plataforma'];
const known = () => BAR.filter((k) => F.unlocked(w, k));
function drawBar() {
  fill($('bar'), known().map((id) => ({ id, n: w.bag[id] || 0, none: !w.bag[id], on: tool === id, hint: F.lesson(w)?.slot === id && tool !== id })), (node, o) => {
    const i = known().indexOf(o.id);
    if (i < 10) node.append(el('kbd', { textContent: (i + 1) % 10 }));
    node.onclick = () => { pick(tool === o.id ? null : o.id); node.blur(); };
  });
}
function pick(k) {
  tool = k;
  if (k && !w.bag[k]) make(k, 1);
  if (k && sheet) closeSheet();
  drawBar();
}
function make(id, times) {
  const r = F.craft(w, id, times);
  if (r.error) toast(r.error, 'bad');
  else toast(`Fabricando ${F.ITEMS[id].name.toLowerCase()}`);
  drawQueue();
  return r;
}
function drawQueue() {
  const box = $('queue');
  const key = w.queue.map((q) => q.id + q.n).join();
  if (box.dataset.key !== key) {
    box.dataset.key = key;
    box.replaceChildren(...w.queue.map((q) => tip(el('button', { type: 'button', className: 'slot', 'aria-label': `Cancelar ${F.ITEMS[q.id].name}`, onclick: () => { F.cancel(w, w.queue.indexOf(q)); drawQueue(); } }, pic(q.id), el('b', { textContent: q.n }), el('i')), () => [el('strong', { textContent: F.ITEMS[q.id].name }), el('p', { textContent: 'Clic para cancelar y recuperar los materiales.' })])));
  }
  if (w.queue.length) box.firstChild.querySelector('i').style.width = `${(w.queue[0].p / w.queue[0].time) * 100}%`;
}

// ---------- Avisos fijos ----------
const live = {}; // nodos que se actualizan sin rehacerse
function drawHud() {
  drawBar();
  drawQueue();
  const l = F.lesson(w);
  const g = l || F.goal(w);
  const box = $('goal');
  const id = l ? `l${w.lesson}` : g?.id || 'fin';
  if (box.dataset.id !== id) {
    box.dataset.id = id;
    const bar = meter(0);
    live.goal = { bar: bar.firstChild, n: el('span') };
    const skip = (textContent, className) => el('button', { type: 'button', textContent, className, onclick: () => { w.lesson = F.LESSONS.length; drawHud(); } });
    box.replaceChildren(l ? el('div', { className: 'step' }, el('span', { textContent: `Tutorial, paso ${w.lesson + 1} de ${F.LESSONS.length}` }), !l.ok && skip('Saltar', 'skip')) : '', el('h2', { textContent: g ? g.text : 'Tu fábrica no tiene límite' }), el('p', { textContent: g ? g.tip : 'Sigue creciendo: investiga Optimizar y lanza más cohetes.' }), g?.of ? el('div', { className: 'row' }, bar, live.goal.n) : '', l?.ok ? skip('Entendido', 'solid') : '');
  }
  if (g?.of) { const [n, of] = g.of(w); live.goal.bar.style.width = `${Math.min(1, n / of) * 100}%`; live.goal.n.textContent = `${Math.min(n, of)} de ${of}`; }

  const { nets } = F.view(w);
  const rows = [];
  if (nets.some((n) => n.supply || n.users.length)) {
    const [need, have] = nets.reduce((a, n) => [a[0] + n.demand, a[1] + n.supply], [0, 0]);
    rows.push(['Electricidad', `${Math.round(need)} de ${Math.round(have)} kW`, have ? need / have : 0, need > have + 1]);
  }
  if (w.study) { const cost = F.techCost(w, w.study); rows.push([F.TECHS[w.study].name, `${w.got[w.study] || 0} de ${cost}`, (w.got[w.study] || 0) / cost, false]); }
  if (w.hero.hp < 99) rows.push(['Vida', String(Math.ceil(w.hero.hp)), w.hero.hp / 100, w.hero.hp < 40]);
  if (w.hostile && w.heat > 15 && w.waveIn < 60) rows.push(['Vienen virus', `${Math.ceil(w.waveIn)} s`, null, true]);
  $('status').replaceChildren(...rows.map(([name, text, n, low]) => el('div', { className: low ? 'alarm' : '' }, el('b', { textContent: name }), el('span', { textContent: text }), n !== null && meter(n, low))));
}
function drawMenu() {
  $('menu').replaceChildren(...[['Fabricar', 'E', craftSheet, 'craft'], ['Investigar', 'T', techSheet, 'tech'], ['Mapa', 'M', mapSheet, 'map'], ['Menú', 'Esc', menuPage, '']].map(([name, key, open, id]) => el('button', { type: 'button', className: 'key', 'data-id': id, onclick: (e) => { e.currentTarget.blur(); open(); } }, name, el('u', { textContent: key }))));
}

// ---------- Paneles ----------
function openSheet(id, wide, title, icon, build) {
  if (sheet?.id === id) return closeSheet();
  tool = null;
  const refresh = build();
  const head = el('header', {}, icon && pic(icon), el('h2', { textContent: title }), el('button', { type: 'button', className: 'close', textContent: '×', 'aria-label': 'Cerrar', onclick: closeSheet }));
  $('sheet').className = wide ? 'wide' : '';
  $('sheet').replaceChildren(head, ...refresh.nodes);
  $('sheet').hidden = false;
  $('hud').classList.toggle('busy', wide);
  $('hud').classList.toggle('beside', !wide);
  $('sheet').scrollTop = 0;
  sheet = { id, refresh: refresh.update };
  refresh.update?.();
  for (const b of $('menu').children) b.setAttribute('aria-pressed', b.dataset.id === id);
}
function closeSheet() {
  sheet = null;
  $('sheet').hidden = true;
  $('hud').classList.remove('busy', 'beside');
  $('tip').hidden = true;
  for (const b of $('menu').children) b.setAttribute('aria-pressed', false);
}

function craftSheet() {
  openSheet('craft', true, 'Fabricar a mano', null, () => {
    const bag = el('div', { className: 'slots', 'data-empty': 'Está vacía. Mantén el clic sobre un mineral para juntar.' });
    const can = Object.keys(F.ITEMS).filter((id) => F.ITEMS[id].make && !F.ITEMS[id].machine && F.unlocked(w, id));
    const groups = [['Materiales', can.filter((id) => !F.BUILDS[id] && !F.PACKS.includes(id))], ['Datos para investigar', can.filter((id) => F.PACKS.includes(id))], ['Construcciones', BAR.filter((id) => can.includes(id))]].map(([name, ids]) => ({ name, ids, box: el('div', { className: 'slots' }) }));
    return {
      nodes: [el('div', { className: 'cols' },
        el('div', {}, el('h3', { textContent: 'Mochila' }), bag),
        el('div', {}, ...groups.flatMap((g) => [el('h3', { textContent: g.name }), g.box]))),
      el('p', { className: 'work', textContent: 'Clic: fabrica 1. Con Mayús: fabrica 5. Las piezas que falten se hacen solas si tienes con qué.' })],
      update() {
        fill(bag, inOrder(w.bag), (node, o) => { node.onclick = () => { if (F.BUILDS[o.id]) pick(o.id); }; });
        for (const g of groups) fill(g.box, g.ids.map((id) => ({ id, no: !F.plan(w, id).ok })), (node, o) => { node.onclick = (e) => { make(o.id, e.shiftKey ? 5 : 1); sheet?.refresh(); }; });
      },
    };
  });
}

function techSheet() {
  openSheet('tech', true, 'Investigación', null, () => {
    const depth = (id) => Math.max(0, ...(F.TECHS[id].needs || []).map((n) => depth(n) + 1));
    const cols = [];
    const cards = {};
    for (const [id, t] of Object.entries(F.TECHS)) {
      const bar = meter(0);
      const state = el('span');
      const cost = el('span', { className: 'cost' });
      const card = el('button', { type: 'button', className: 'tech', onclick: () => { if (F.setStudy(w, id)) { toast(`Investigando: ${t.name}`); drawHud(); } sheet?.refresh(); } }, el('strong', { textContent: t.name }), el('span', { className: 'what', textContent: t.text }), cost, bar, state);
      cards[id] = { card, bar, state, cost };
      (cols[depth(id)] ||= el('div')).append(card);
    }
    return {
      nodes: [el('p', { textContent: 'Elige qué aprender. Los laboratorios gastan los datos que les pongas, y puedes tener varios. En verde, lo que ya sabes.' }), el('div', { className: 'techs' }, ...cols)],
      update() {
        for (const [id, c] of Object.entries(cards)) {
          const t = F.TECHS[id];
          const done = F.has(w, id);
          const can = F.canStudy(w, id);
          const [got, need] = [w.got[id] || 0, F.techCost(w, id)];
          c.card.disabled = !can;
          c.card.classList.toggle('done', done);
          c.card.classList.toggle('lock', !done && !can);
          c.card.setAttribute('aria-pressed', w.study === id);
          c.bar.hidden = done || !got;
          c.bar.firstChild.style.width = `${(got / need) * 100}%`;
          if (c.need !== need) { c.need = need; c.cost.replaceChildren(...F.PACKS.slice(0, t.packs).map(pic), ` × ${need}`); }
          c.cost.hidden = done;
          const text = done ? '' : w.study === id ? `En curso: ${got} de ${need}` : can ? (t.endless && w.optimized ? `Nivel ${w.optimized}` : '') : `Antes: ${t.needs.filter((n) => !F.has(w, n)).map((n) => F.TECHS[n].name).join(' y ')}`;
          if (c.state.textContent !== text) c.state.textContent = text;
          c.state.hidden = !text;
        }
      },
    };
  });
}

function mapSheet() {
  openSheet('map', true, 'Mapa', null, () => {
    const cv = el('canvas', { width: 512, height: 250, className: 'atlas' });
    let next = 0;
    return {
      nodes: [cv, el('div', { className: 'legend' }, ...[['Tu mascota', '#7dff9a'], ['Silicio', '#a0b8e2'], ['Cobre', '#ec8c54'], ['Carbón', '#1c1e2a'], ['Cuarzo', '#ce9cfa'], ['Oro', '#ffd03c'], ['Tesoro', '#fff3a0'], ['Tu fábrica', '#ffffff'], ...(w.hostile ? [['Nido de virus', '#ff4a4a']] : [])].map(([name, color]) => { const i = el('i'); i.style.background = color; return el('span', {}, i, name); }))],
      update() { if (w.t >= next) { next = w.t + 1; Draw.atlas(cv, w, 200); } },
    };
  });
}

// ---------- Panel de una máquina ----------
const WHY = { energia: 'No le llega electricidad. Acerca un poste conectado a un generador con carbón.', carbon: 'Le falta carbón.', mineral: 'Se acabó el mineral que tenía debajo.', bala: 'Le falta munición.', receta: 'Elige qué va a fabricar.' };
function machineSheet(e) {
  if (sheet?.id === `m${e.id}`) return;
  if (sheet) closeSheet();
  const b = F.BUILDS[e.k];
  openSheet(`m${e.id}`, false, F.ITEMS[e.k].name, e.k, () => {
    const state = el('p');
    const bar = meter(0);
    bar.classList.add('work');
    const inside = el('div', { className: 'slots', 'data-empty': 'Vacío' });
    const bag = el('div', { className: 'slots', 'data-empty': 'No llevas nada que le sirva.' });
    const recipes = el('div', { className: 'slots' });
    const special = el('div');
    const nodes = [state, ['horno', 'hornoelectrico', 'ensambladora', 'laboratorio', 'generador'].includes(e.k) && bar, special];
    if (e.k === 'ensambladora') nodes.push(el('h3', { textContent: 'Qué fabrica' }), recipes);
    if (e.inv && !['taladro', 'laser'].includes(e.k)) nodes.push(el('h3', { textContent: 'Adentro. Clic para sacar' }), inside, el('h3', { textContent: 'Tu mochila. Clic para poner' }), bag);
    if (e.k === 'laboratorio') special.append(el('button', { type: 'button', className: 'plain work', textContent: 'Elegir investigación', onclick: () => { closeSheet(); techSheet(); } }));
    const needs = {};
    let go = null;
    if (e.k === 'plataforma') {
      for (const id of Object.keys(F.ROCKET)) { const m = meter(0); const n = el('span'); needs[id] = { m, n }; special.append(el('div', { className: 'need' }, pic(id), el('span', { textContent: F.ITEMS[id].name }), n, m)); }
      go = el('button', { type: 'button', className: 'solid', textContent: 'Lanzar el cohete', onclick: () => { if (F.launch(w, e)) { closeSheet(); Draw.launch(e); setTimeout(rocketPage, 4300); save(); } } });
      special.append(go);
    }
    return {
      nodes: nodes.filter(Boolean),
      update() {
        if (!w.ents.includes(e)) return closeSheet();
        const net = F.view(w).netOf.get(e);
        const why = F.trouble(w, e, net?.level || 0);
        let text = why ? WHY[why] : e.on ? 'Trabajando.' : b.text;
        if (e.k === 'ensambladora' && !why && !e.busy) { const lack = Object.entries(F.ITEMS[e.make].make).filter(([id, n]) => (e.inv[id] || 0) < n).map(([id]) => F.ITEMS[id].name.toLowerCase()); text = lack.length ? `Espera: ${lack.join(', ')}.` : 'Está llena: saca lo que fabricó.'; }
        if (e.k === 'laboratorio' && !why && !e.busy) text = w.study ? `Para ${F.TECHS[w.study].name} necesita: ${F.PACKS.slice(0, F.TECHS[w.study].packs).map((p) => F.ITEMS[p].name.toLowerCase()).join(', ')}.` : 'Elige qué investigar.';
        if (e.k === 'generador' && net) text += ` Su red usa ${Math.round(net.demand)} de ${Math.round(net.supply)} kW.`;
        if (e.k === 'generador' && !net) text = 'No tiene un poste cerca.';
        if (net && net.level < 0.98 && net.level > 0.05 && b.use) text += ' Va lenta: falta electricidad.';
        if (state.textContent !== text) state.textContent = text;
        state.className = why ? 'alarm' : '';
        bar.firstChild.style.width = `${(e.k === 'generador' ? (e.fuel || 0) / F.COAL : e.busy ? Math.min(1, e.p) : 0) * 100}%`;
        if (e.k === 'ensambladora') fill(recipes, Object.keys(F.ITEMS).filter((id) => F.ITEMS[id].make && F.unlocked(w, id)).map((id) => ({ id, on: e.make === id })), (node, o) => { node.onclick = () => { F.setMake(w, e, e.make === o.id ? null : o.id); sheet?.refresh(); }; });
        for (const [id, o] of Object.entries(needs)) { const n = e.inv[id] || 0; o.n.textContent = `${n} de ${F.ROCKET[id]}`; o.m.firstChild.style.width = `${(n / F.ROCKET[id]) * 100}%`; }
        if (go) go.disabled = Object.entries(F.ROCKET).some(([id, n]) => (e.inv[id] || 0) < n);
        if (!e.inv) return;
        fill(inside, inOrder(e.inv), (node, o) => { node.onclick = (ev) => { F.grab(w, e, o.id, ev.shiftKey ? 1 : Infinity); sheet?.refresh(); }; });
        fill(bag, inOrder(w.bag).filter((o) => F.room(w, e, o.id) > 0 || e.inv[o.id] && e.k !== 'cofre' && F.accepted(e, o.id)), (node, o) => { node.onclick = (ev) => { if (!F.give(w, e, o.id, ev.shiftKey ? 1 : Infinity)) toast('No le cabe más.'); sheet?.refresh(); }; });
      },
    };
  });
}

// ---------- Páginas ----------
function page(title, kids, buttons) {
  paused = true;
  held.clear();
  mouse.left = mouse.right = false;
  if (sheet) closeSheet();
  $('cover').replaceChildren(el('div', { className: 'page' }, typeof title === 'string' ? el('h1', { textContent: title }) : title, ...kids, el('div', { className: 'buttons' }, ...buttons)));
  $('cover').hidden = false;
  $('cover').querySelector('.solid')?.focus({ focusVisible: false });
}
function resume() { $('cover').hidden = true; $('hud').hidden = false; paused = false; last = performance.now(); document.activeElement?.blur(); }
const button = (textContent, onclick, className = 'plain') => el('button', { type: 'button', textContent, onclick, className });
const parade = (...ids) => el('div', { className: 'parade' }, ...ids.map((k) => { const src = k === 'cohete' ? Sprites.rocket() : k === 'torreta' ? Sprites.armed() : Sprites.machine(k, 1, true).img; const cv = el('canvas', { width: src.width, height: src.height, className: 'px' }); cv.style.width = `${src.width * 1.5}px`; cv.getContext('2d').drawImage(src, 0, 0); return cv; }));
const keys = () => el('dl', { className: 'keys' }, ...[['Moverte', 'WASD o flechas'], ['Picar, construir o abrir', 'Clic'], ['Quitar una construcción', 'Clic derecho'], ['Girar', 'R'], ['Copiar lo que señalas', 'Q'], ['Soltar la herramienta', 'Q o Esc'], ['Vaciar una máquina', 'Mayús + clic'], ['Acercar o alejar', 'Rueda']].map(([a, b]) => el('div', {}, el('dt', { textContent: a }), el('dd', { textContent: b }))));

function intro() {
  page('La Fábrica', [
    parade('taladro', 'horno', 'ensambladora', 'laboratorio', 'torreta'),
    el('p', { textContent: `${pet.name || 'Tu mascota'} llegó a un mundo sin fin. Saca minerales, fúndelos y arma máquinas que trabajen solas, hasta lanzar un cohete a la nube.` }),
    el('p', { textContent: 'Cada mundo se inventa en el momento y no tiene bordes. Un tutorial te guía al empezar. Los virus atacan cada vez más fuerte; si prefieres construir en paz, elige el mundo tranquilo.' }),
    keys(),
  ], [button('Con virus', () => start(true), 'solid'), button('Mundo tranquilo', () => start(false)), button('Salir', () => byte.close())]);
}
// Cómo se encadena todo, con los mismos dibujos del juego.
function helpPage() {
  const row = (ids, title, text) => el('div', { className: 'how' }, el('div', {}, ...ids.flatMap((id, i) => [i ? el('i', { textContent: '→' }) : '', pic(id)])), el('div', {}, el('h2', { textContent: title }), el('p', { textContent: text })));
  page('Cómo funciona', [
    row(['silicio', 'horno', 'oblea'], 'Fundir', 'Los minerales se funden en el horno con carbón. Cada mineral da un material distinto.'),
    row(['taladro', 'cinta', 'brazo'], 'Mover', 'El taladro saca, la cinta lleva y el brazo pasa cosas entre cintas y máquinas.'),
    row(['generador', 'poste', 'ensambladora'], 'Dar electricidad', 'El generador quema carbón. Todo lo que quede dentro del cuadro de un poste recibe electricidad.'),
    row(['ensambladora', 'rojo', 'laboratorio'], 'Investigar', 'Las ensambladoras fabrican datos y los laboratorios los convierten en máquinas nuevas.'),
    row(['bala', 'torreta', 'muro'], 'Defenderte', 'Mientras más calor hace tu fábrica, más virus vienen. Sus nidos se acercan con el tiempo: destrúyelos con munición en la mochila.'),
    row(['nucleo', 'fuselaje', 'plataforma'], 'Ganar', 'Busca oro lejos, haz núcleos cuánticos y lanza el cohete a la nube.'),
  ], [button('Volver', menuPage, 'solid'), button('Repetir el tutorial', () => { w.lesson = 0; w.walked = 0; resume(); })]);
}
// ---------- Logros ----------
const claimed = new Set(); // ya pedidos: el estado nuevo tarda un instante en llegar
function checkTrophies() {
  for (const id of Trophies.check('fabrica', w, pet.trophies, [])) {
    if (claimed.has(id)) continue;
    claimed.add(id);
    byte.act('trophy', { id }).then((r) => { if (r.error || !r.coins) return; if (!pet.trophies.includes(id)) pet.trophies.push(id); Prize.award(id, tune); });
  }
}
let audio = null;
function tune(notes) {
  audio ||= new AudioContext();
  notes.forEach((f, i) => {
    const [o, g, at] = [audio.createOscillator(), audio.createGain(), audio.currentTime + i * 0.085];
    o.type = 'square'; o.frequency.value = f;
    g.gain.setValueAtTime(0.035, at); g.gain.exponentialRampToValueAtTime(0.0001, at + 0.22);
    o.connect(g).connect(audio.destination); o.start(at); o.stop(at + 0.23);
  });
}
function trophyPage() {
  const [n, of] = Prize.count('fabrica', pet.trophies);
  page(`Logros: ${n} de ${of}`, [Prize.cabinet('fabrica', pet.trophies, w)], [button('Volver', menuPage, 'solid')]);
}

function menuPage() {
  save();
  page('Pausa', [keys(), el('p', { textContent: `Llevas ${clock(w.t)} y ${w.goals.length} de ${F.GOALS.length} objetivos. Tu fábrica se guarda sola y se pausa al cerrar o minimizar la ventana.` })], [
    button('Seguir', resume, 'solid'),
    button('Cómo funciona', helpPage),
    button(`Logros (${Prize.count('fabrica', pet.trophies).join(' de ')})`, trophyPage),
    button('Empezar de nuevo', () => page('¿Empezar de nuevo?', [el('p', { textContent: 'Tu fábrica actual se borra y no se puede recuperar. Las monedas que ganaste se quedan contigo.' })], [button('Volver', menuPage, 'solid'), button('Borrar y empezar', intro)])),
    button('Guardar y salir', async () => { await save(); byte.close(); }),
  ]);
}
function rocketPage() {
  page('¡Llegó a la nube!', [parade('cohete'), el('p', { textContent: `${pet.name || 'Tu mascota'} mandó ${w.launched === 1 ? 'su primer cohete' : `su cohete número ${w.launched}`} después de ${clock(w.t)}. Tu fábrica sigue en marcha y puedes crecer sin límite.` })], [button('Seguir construyendo', resume, 'solid')]);
}
const clock = (t) => { const m = Math.floor(t / 60); return m < 60 ? `${m} min` : `${Math.floor(m / 60)} h ${m % 60} min`; };

function start(hostile) {
  enter(F.create({ seed: Math.floor(Math.random() * 2 ** 31), hostile }));
  save();
}
function enter(next) {
  w = next;
  Draw.forget();
  for (const id of ['bar', 'queue', 'goal']) { $(id).replaceChildren(); delete $(id).dataset.key; delete $(id).dataset.id; }
  Object.assign(cam, { x: w.hero.x, y: w.hero.y });
  tool = null;
  drawMenu();
  drawHud();
  resume();
}

// ---------- Guardado ----------
let savedAt = 0;
async function save() {
  if (!w) return;
  savedAt = performance.now();
  if (!(await byte.factorySave(F.save(w)))) toast('No se pudo guardar la fábrica.', 'bad');
}
window.addEventListener('pagehide', () => { if (w) byte.factorySaveNow(F.save(w)); });

// ---------- Ratón ----------
const scale = () => (Sprites.T * zoom) / devicePixelRatio; // píxeles de pantalla por casilla
const spot = () => ({ x: cam.x + (mouse.x - innerWidth / 2) / scale(), y: cam.y + (mouse.y - innerHeight / 2) / scale() });
const cell = () => { const p = spot(); return { x: Math.floor(p.x), y: Math.floor(p.y) }; };
function corner(k) { const p = spot(); const half = (F.BUILDS[k].size - 1) / 2; return { x: Math.floor(p.x - half), y: Math.floor(p.y - half) }; }

function build(first) {
  const { x, y } = corner(tool);
  if (trail && trail.x === x && trail.y === y) return;
  if ((tool === 'cinta' || tool === 'cintarapida') && trail) { // sigue el camino del mouse, casilla por casilla
    while (trail.x !== x || trail.y !== y) {
      const [dx, dy] = [x - trail.x, y - trail.y];
      dir = Math.abs(dx) >= Math.abs(dy) ? (dx > 0 ? 0 : 2) : dy > 0 ? 1 : 3;
      const from = F.at(w, trail.x, trail.y);
      if (from?.k === tool && trail.mine) F.place(w, tool, trail.x, trail.y, dir);
      trail = { x: trail.x + F.DX[dir], y: trail.y + F.DY[dir] };
      const r = F.place(w, tool, trail.x, trail.y, dir);
      trail.mine = !r.error;
      if (r.error && !w.bag[tool]) { toast(r.error, 'bad'); mouse.left = false; break; }
    }
  } else {
    if (!w.bag[tool] && first) { make(tool, 1); return; }
    const r = F.place(w, tool, x, y, dir);
    if (r.error && first) toast(r.error, 'bad');
    trail = { x, y, mine: !r.error };
  }
  drawBar();
}
function quick(e) { // Mayús + clic: saca lo hecho y repone lo que falte
  let n = 0;
  if (e.k === 'cofre') for (const id of Object.keys(e.inv)) n += F.grab(w, e, id);
  else {
    for (const id of F.outputs(e)) n += F.grab(w, e, id);
    if (e.inv) for (const id of Object.keys(w.bag)) F.give(w, e, id);
  }
  toast(n ? `Sacaste ${n}` : 'No había nada listo para sacar.');
}
world.addEventListener('pointerdown', (e) => {
  if (paused || !w) return;
  document.activeElement?.blur();
  world.setPointerCapture(e.pointerId);
  Object.assign(mouse, { x: e.clientX, y: e.clientY, inside: true });
  if (e.button === 2) { mouse.right = true; erase(); return; }
  if (e.button !== 0) return;
  trail = null;
  if (tool) { mouse.left = true; build(true); return; }
  const at = F.at(w, cell().x, cell().y);
  if (!at) { mouse.left = true; if (sheet) closeSheet(); return; }
  if (e.shiftKey && at.inv) quick(at);
  else if (at.inv || F.BUILDS[at.k].use || F.BUILDS[at.k].power) machineSheet(at);
  else if (sheet) closeSheet();
});
function erase() { const { x, y } = cell(); const e = F.remove(w, x, y); if (e) drawBar(); }
world.addEventListener('pointermove', (e) => {
  Object.assign(mouse, { x: e.clientX, y: e.clientY, inside: true });
  if (paused || !w) return;
  if (mouse.right) erase();
  else if (mouse.left && tool) build(false);
});
const letGo = () => { mouse.left = mouse.right = false; trail = null; };
world.addEventListener('pointerup', letGo);
world.addEventListener('pointercancel', letGo);
world.addEventListener('pointerleave', () => { mouse.inside = false; });
world.addEventListener('contextmenu', (e) => e.preventDefault());
world.addEventListener('wheel', (e) => { if (!paused) zoom = Math.max(1, Math.min(Math.round(4 * devicePixelRatio), zoom - Math.sign(e.deltaY))); }, { passive: true });

// ---------- Teclado ----------
addEventListener('keydown', (e) => {
  if (!w || e.ctrlKey || e.metaKey || e.altKey) return;
  if (paused) { if (e.key === 'Escape' && !$('hud').hidden && $('cover').querySelector('h1')?.textContent === 'Pausa') resume(); return; }
  if (e.target.closest?.('button') && (e.key === 'Enter' || e.key === ' ')) return;
  held.add(e.code);
  if (e.repeat) return;
  const { x, y } = cell();
  if (e.code === 'KeyR') { if (tool) dir = (dir + (e.shiftKey ? 3 : 1)) % 4; else F.rotate(w, x, y); }
  else if (e.code === 'KeyQ') { const at = !tool && F.at(w, x, y); if (at) dir = at.d; pick(at ? at.k : null); }
  else if (e.code === 'KeyE') craftSheet();
  else if (e.code === 'KeyT') techSheet();
  else if (e.code === 'KeyM') mapSheet();
  else if (e.key === 'Escape') { if (tool) pick(null); else if (sheet) closeSheet(); else menuPage(); }
  else if (/^Digit\d$/.test(e.code)) { const k = known()[(Number(e.code[5]) + 9) % 10]; if (k) pick(tool === k ? null : k); }
});
addEventListener('keyup', (e) => held.delete(e.code));
addEventListener('blur', () => { held.clear(); letGo(); });

// ---------- Marcha ----------
async function react(events) {
  Draw.react(events);
  for (const e of events) {
    if (e.t === 'tech') toast(`Aprendiste ${F.TECHS[e.id].name}`, 'good');
    else if (e.t === 'crafted') toast(`Listo: ${F.ITEMS[e.id].name} ×${e.n}`);
    else if (e.t === 'lesson') { toast('¡Bien!', 'good'); drawHud(); }
    else if (e.t === 'loot') toast(`Tesoro: ${Object.entries(e.items).map(([id, n]) => `${F.ITEMS[id].name} ×${n}`).join(', ')}`, 'good');
    else if (e.t === 'colony') toast('Los virus fundaron un nido más cerca. Míralo en el mapa', 'bad');
    else if (e.t === 'wave' && e.boss) toast(`¡Viene un jefe con ${e.n} virus!`, 'bad');
    else if (e.t === 'wave') toast(e.n > 1 ? `Se acercan ${e.n} virus a tu fábrica` : 'Se acerca un virus a tu fábrica', 'bad');
    else if (e.t === 'broken') toast(`Rompieron: ${F.ITEMS[e.k].name.toLowerCase()}`, 'bad');
    else if (e.t === 'nest') toast('¡Destruiste un nido!', 'good');
    else if (e.t === 'fainted') toast('Te desmayaste y volviste al inicio', 'bad');
    else if (e.t === 'goal') { const r = await byte.act('factoryGoal', { id: e.id }); toast(r?.chips ? `¡Objetivo cumplido! Ganaste ${r.chips} monedas` : '¡Objetivo cumplido!', 'good'); }
  }
}
function input() {
  const on = (...codes) => codes.some((c) => held.has(c));
  const x = (on('KeyD', 'ArrowRight') ? 1 : 0) - (on('KeyA', 'ArrowLeft') ? 1 : 0);
  const y = (on('KeyS', 'ArrowDown') ? 1 : 0) - (on('KeyW', 'ArrowUp') ? 1 : 0);
  return { x, y, dig: mouse.left && !tool ? cell() : null };
}
let marked = { at: 0, spot: null };
function markNow(now) { // lo que señala el tutorial
  if (paused || now - marked.at < 200) return paused ? null : marked.spot;
  const p = F.lesson(w)?.at?.(w);
  marked = { at: now, spot: p ? { x: p.x, y: p.y, size: p.k ? F.BUILDS[p.k].size : 1 } : null };
  return marked.spot;
}
function loop(now) {
  requestAnimationFrame(loop);
  if (!w) return;
  const dt = Math.min(0.12, (now - last) / 1000);
  last = now;
  if (!paused) {
    owed += dt;
    const events = [];
    while (owed >= 1 / 62) { const s = Math.min(owed, 1 / 30); events.push(...F.step(w, input(), s)); owed -= s; }
    if (events.length) react(events);
    const k = 1 - Math.exp(-dt * 9);
    cam.x += (w.hero.x - cam.x) * k; cam.y += (w.hero.y - cam.y) * k;
    if (now - shown > 200) { shown = now; drawHud(); sheet?.refresh?.(); checkTrophies(); }
    if (now - savedAt > 20000) save();
  }
  let ghost = null;
  if (tool && mouse.inside && !paused) { const c = corner(tool); const same = F.at(w, c.x, c.y); ghost = { k: tool, ...c, d: dir, ok: !!w.bag[tool] && (!F.blocked(w, tool, c.x, c.y) || same?.k === tool) }; }
  const h = w.hero;
  const c = cell();
  Draw.frame(world, w, {
    cam, zoom, now, dt: paused ? 0 : dt, ghost,
    mark: markNow(now),
    hover: mouse.inside && !paused && !tool ? F.at(w, c.x, c.y) : null,
    hero: { form: pet.form, skin: Skins.of(pet), frame: Math.floor(now / (h.moving ? 130 : 550)), mood: h.hp < 35 ? 'sad' : 'calm', blink: now % 4300 < 140, dir: h.dir, walking: h.moving, hat: pet.room.gorro, wear: pet.wear.on, crack: pet.xp },
  });
}
function resize() { world.width = Math.round(innerWidth * devicePixelRatio); world.height = Math.round(innerHeight * devicePixelRatio); }
addEventListener('resize', resize);
byte.onState((s) => { pet = s; });

Promise.all([byte.init(), byte.factoryLoad()]).then(async ([{ state }, saved]) => {
  pet = state;
  resize();
  await document.fonts.load('20px Jersey');
  const old = F.load(saved);
  if (old) enter(old); else intro();
  requestAnimationFrame(loop);
});
