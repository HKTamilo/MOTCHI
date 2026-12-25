// El ropero: las 50 prendas, cuáles tienes, quién suelta las que faltan y qué llevas puesto.
(() => {
  const { el } = Cards;
  const ORDER = Object.keys(Wear.RARITY);
  const list = Object.values(Wear.ITEMS).sort((a, b) => ORDER.indexOf(a.rarity) - ORDER.indexOf(b.rarity));
  const tinted = (node, rarity) => { node.style.setProperty('--glow', Wear.RARITY[rarity].color); return node; };
  const hidden = (i) => ['secreto', 'mega'].includes(i.rarity);

  // Tu mascota en grande y en movimiento.
  function mirror(options, scale = 7) {
    const cv = el('canvas', { width: 60, height: 74, className: 'px mirror' });
    const c = cv.getContext('2d');
    cv.style.width = `${60 * scale}px`;
    const tick = () => {
      if (cv.isConnected || !cv.dataset.on) { c.clearRect(0, 0, 60, 74); const now = performance.now(); Art.drawPet(c, 14, 36, { ...options(), frame: Math.floor(now / 420), mood: 'happy', blink: now % 4300 < 140, dir: 1 }); }
      if (cv.isConnected) cv.dataset.on = 1;
      if (cv.isConnected || !cv.dataset.on) setTimeout(tick, 210);
    };
    tick();
    return cv;
  }

  // on: { pet(), wear(), put(id), back }
  function create(on) {
    let chosen = null;
    let place = null;
    let msg = '';
    const node = el('div', { className: 'closet' });
    async function put(id) { msg = (await on.put(id)).error || ''; draw(); }
    const view = el('div', { className: 'stage' }, mirror(on.pet));
    function draw() {
      const { owned, on: worn } = on.wear();
      const has = (id) => !!owned[id];
      const ids = Object.values(worn);
      const sets = Wear.full(ids);
      const tiles = list.filter((i) => !place || i.slot === place).map((i) => tinted(el('button', {
        className: `tile${has(i.id) ? ' own' : ''}${ids.includes(i.id) ? ' worn' : ''} ${i.rarity}`, 'aria-pressed': chosen === i.id,
        'aria-label': has(i.id) || !hidden(i) ? i.name : 'Prenda por descubrir', onclick: () => { chosen = i.id; msg = ''; draw(); }, ondblclick: () => { if (has(i.id)) put(i.id); },
      }, Wardrobe.icon(i.id, 1.5, has(i.id) ? false : '#474c70')), i.rarity));
      let about;
      if (chosen) {
        const i = Wear.ITEMS[chosen];
        const own = has(i.id);
        const veil = !own && hidden(i);
        const set = i.set && Wear.SETS[i.set];
        about = tinted(el('div', { className: 'about' }, el('small', { textContent: `${Wear.RARITY[i.rarity].name}, ${Wear.SLOTS[i.slot].toLowerCase()}${owned[i.id] > 1 ? `. Tienes ${owned[i.id]}` : ''}` }),
          el('h2', { textContent: veil ? '???' : i.name }), el('p', { textContent: veil ? 'Nadie sabe qué es hasta que la encuentra.' : `${Wear.read(i.gives)}.` }),
          own ? el('p', { className: 'joke', textContent: i.joke }) : el('p', { className: 'joke', textContent: `La suelta: ${Arena.FOES[i.from].name}` }),
          set && !veil ? el('p', { textContent: `Conjunto ${set.name}, ${set.pieces.filter(has).length} de 3. Completo: ${Wear.read(set.gives).toLowerCase()}.` }) : null,
          own ? el('button', { className: 'go', textContent: ids.includes(i.id) ? 'Quitar' : 'Ponérsela', onclick: () => put(i.id) }) : null), i.rarity);
      } else about = el('p', { textContent: Object.keys(owned).length ? 'Toca una prenda para ver qué hace. Con doble clic se la pones.' : 'Todavía no tienes prendas. Las sueltan los monstruos de Oleadas, y los jefes siempre sueltan una.' });
      const n = Object.keys(owned).length;
      node.replaceChildren(
        el('aside', {}, view, el('div', { className: 'worn-list' }, ...ids.map((id) => el('span', { textContent: Wear.read(Wear.ITEMS[id].gives) })), ...sets.map((id) => el('span', { className: 'bonus', textContent: `Conjunto ${Wear.SETS[id].name}: ${Wear.read(Wear.SETS[id].gives).toLowerCase()}` })))),
        el('section', {}, el('header', {}, el('h1', { textContent: 'Ropero' }), el('b', { textContent: `${n} de ${list.length}` }), el('button', { textContent: 'Volver', onclick: on.back })),
          el('div', { className: 'places' }, ...[[null, 'Todas'], ...Object.entries(Wear.SLOTS)].map(([id, name]) => el('button', { textContent: name, 'aria-pressed': place === id, onclick: () => { place = id; draw(); } }))),
          el('div', { className: 'tiles' }, ...tiles), msg ? el('p', { textContent: msg }) : null, about));
    }
    draw();
    return node;
  }

  // Lo que soltó un jefe: aparece en grande, con tu mascota probándosela.
  function reveal(id, others, on) {
    const i = Wear.ITEMS[id];
    const r = Wear.RARITY[i.rarity];
    const wear = () => ({ ...on.wear().on, [i.slot]: id });
    return tinted(el('div', { className: `reveal ${i.rarity}` }, el('span', { className: 'beams' }), el('small', { textContent: `Prenda ${r.name.toLowerCase()}` }), el('h1', { textContent: i.name }),
      mirror(() => ({ ...on.pet(), wear: wear() }), 4), el('p', { textContent: `${Wear.read(i.gives)}.` }), el('p', { className: 'joke', textContent: i.joke }),
      others ? el('p', { textContent: others === 1 ? 'Y encontraste otra prenda nueva: está en tu ropero.' : `Y encontraste otras ${others} prendas nuevas: están en tu ropero.` }) : null,
      el('div', { className: 'buttons' }, el('button', { className: 'go', textContent: 'Ponérsela', onclick: on.put }), el('button', { textContent: 'Guardarla', onclick: on.keep }))), i.rarity);
  }
  globalThis.Closet = { create, reveal, order: ORDER };
})();
