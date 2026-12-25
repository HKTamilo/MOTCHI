// Cartas y pantallas: inicio, tienda, pausa y final. No cambia las reglas: solo llama a Arena.
(() => {
  const A = Arena;
  const RARITY = { comun: 'Común', raro: 'Raro', epico: 'Épico', legendario: 'Legendario' };
  const el = (tag, props = {}, ...kids) => {
    const node = Object.assign(document.createElement(tag), props);
    for (const [k, v] of Object.entries(props)) if (k.startsWith('aria-') || k.startsWith('data-')) node.setAttribute(k, v);
    node.append(...kids.filter((k) => k !== null && k !== undefined && k !== false));
    return node;
  };
  const num = (n) => String(Math.round(n * 100) / 100);
  const coins = (n) => el('span', { className: 'coins' }, Sprites.icon('moneda', 3), String(n));

  const ROMAN = ['', '', ' II', ' III', ' IV', ' V', ' VI'];
  const tags = (ids, s) => el('span', { className: 'tags' }, ...ids.map((id) => el('span', { className: s?.level[id] ? 'on' : '' }, Sprites.icon(id, 2), A.FAMILIES[id].name)));

  // Familias que ya tienes y dúos formados. Un clic explica el bono.
  function synergyRow(s, ui, on) {
    const list = Object.keys(A.FAMILIES).filter((id) => s.count[id]).sort((a, b) => s.count[b] - s.count[a]);
    return el('section', { className: 'synergies', 'aria-label': 'Sinergias' },
      ...list.map((id) => el('button', { className: `chip${s.level[id] ? ' on' : ''}`, 'aria-pressed': ui.sel?.kind === 'family' && ui.sel.i === id, onclick: () => on.select('family', id) }, Sprites.icon(id, 2), `${A.FAMILIES[id].name} ${s.count[id]}/${s.count[id] < 2 ? 2 : 4}`)),
      ...Object.keys(A.DUOS).filter((id) => s.duos[id]).map((id) => el('button', { className: 'chip duo', 'aria-pressed': ui.sel?.kind === 'duo' && ui.sel.i === id, onclick: () => on.select('duo', id) }, `Dúo: ${A.DUOS[id].name}`)));
  }
  // Qué despertaría esta arma si la compras.
  function wakes(run, s, card) {
    const next = A.synergies([...run.weapons, card]);
    const duo = Object.keys(next.duos).find((id) => next.duos[id] && !s.duos[id]);
    if (duo) return `Dúo: ${A.DUOS[duo].name}`;
    const up = Object.keys(next.level).find((id) => next.level[id] > s.level[id]);
    return up ? `Activa ${A.FAMILIES[up].name} ${next.level[up] === 2 ? 4 : 2}` : '';
  }

  function weaponFace(w, s, full) {
    const base = A.WEAPONS[w.id];
    return [
      el('span', { className: `corner ${w.suit}` }, String(w.rank), Sprites.icon(w.suit, 2)),
      el('span', { className: 'art' }, Sprites.icon(w.id, full ? 4 : 2)),
      el('strong', { textContent: base.name + ROMAN[w.tier] }),
      full && tags(base.tags, s),
      full && el('span', { className: 'text', textContent: base.text }),
      full && el('span', { className: 'meta', textContent: `${Math.round(A.weaponChips(w))} de daño cada ${num(base.cd)} s` }),
    ];
  }

  function jokerFace(id, n, full) {
    const j = A.JOKERS[id];
    return [
      full && el('span', { className: 'rarity', textContent: `Comodín ${RARITY[j.rarity].toLowerCase()}` }),
      el('span', { className: 'art' }, Sprites.icon(id, full ? 3 : 2)),
      el('strong', { textContent: j.name }),
      full && el('span', { className: 'text', textContent: j.text }),
    ];
  }

  const grown = { contador: (n) => Math.floor(n / 6) * 0.01, racha: (n) => Math.min(2, n * 0.02), explorador: (n) => n * 0.12, reciclador: (n) => n * 0.3 };
  const growth = (j) => (grown[j.id] ? `+${num(grown[j.id](j.n))} multi acumulado` : '');

  function offerFace(o, s) {
    if (o.type === 'weapon') return weaponFace(o.card, s, true);
    if (o.type === 'joker') return jokerFace(o.id, 0, true);
    const t = A.TWEAKS[o.id];
    const art = Jokers.has(o.id) ? o.id : `tinta-${o.id}`;
    return [el('span', { className: 'rarity', textContent: 'Retoque' }), el('span', { className: 'art' }, Sprites.icon(art, 3)), el('strong', { textContent: t.name }), el('span', { className: 'text', textContent: t.text })];
  }
  const offerClass = (o) => (o.type === 'joker' ? `card joker ${A.JOKERS[o.id].rarity}` : `card ${o.type}`);

  function handLine(run, s) {
    const lv = run.levels[s.hand] || 0;
    return el('div', { className: 'formula' },
      el('span', { textContent: `${A.HANDS[s.hand].name}${lv ? ` nivel ${lv + 1}` : ''}` }),
      s.chips ? el('span', { className: 'chips', textContent: `+${num(s.chips)} fichas` }) : null,
      el('b', { textContent: `×${num(s.mult)} multi` }));
  }

  // ui: { sel: { kind, i } | null, aim: índice del retoque | null, msg }
  function shop(run, ui, on) {
    const s = A.stats(run);
    const r = run.report;
    const nextBoss = A.isBossWave(run.wave + 1);
    const nextMap = run.wave % 4 === 0 ? A.mapOf(run.wave + 1).name : '';
    const aiming = ui.aim !== null && run.offers[ui.aim];

    const offers = run.offers.map((o, i) => {
      if (!o) return el('div', { className: 'card sold', textContent: 'Comprada' });
      const poor = run.coins < o.price;
      return el('button', { className: `${offerClass(o)}${ui.aim === i ? ' aim' : ''}${poor ? ' poor' : ''}`, onclick: () => on.buy(i) }, ...offerFace(o, s), o.type === 'weapon' && wakes(run, s, o.card) ? el('span', { className: 'wakes', textContent: wakes(run, s, o.card) }) : '', el('span', { className: 'price' }, coins(o.price)));
    });
    const jokers = run.jokers.map((j, i) => el('button', {
      className: `card small joker ${A.JOKERS[j.id].rarity}`, 'aria-pressed': ui.sel?.kind === 'joker' && ui.sel.i === i, title: A.JOKERS[j.id].text, onclick: () => on.select('joker', i),
    }, ...jokerFace(j.id, j.n, false)));
    const weapons = run.weapons.map((w, i) => {
      const bad = aiming && A.tweakError(run, aiming.id, w);
      return el('button', {
        className: `card small weapon${aiming ? (bad ? ' off' : ' target') : ''}`, 'aria-pressed': ui.sel?.kind === 'weapon' && ui.sel.i === i, title: A.WEAPONS[w.id].text,
        onclick: () => (aiming ? on.target(i) : on.select('weapon', i)),
      }, ...weaponFace(w, s, false));
    });
    const empty = (n) => Array.from({ length: Math.max(0, n) }, () => el('div', { className: 'card small slot' }));

    let detail = el('p', { textContent: ui.msg || 'Toca una carta tuya para venderla, moverla o fusionarla.' });
    let actions = [];
    if (aiming) {
      detail = el('p', { textContent: ui.msg || `${A.TWEAKS[aiming.id].name}: elige a qué arma se lo pones.` });
      actions = [el('button', { textContent: 'Cancelar', onclick: () => on.cancel() })];
    } else if (ui.sel?.kind === 'family') {
      const f = A.FAMILIES[ui.sel.i];
      detail = el('p', { textContent: `${f.name}. Con 2: ${f.two.toLowerCase()}. Con 4: ${f.four.toLowerCase()}.` });
    } else if (ui.sel?.kind === 'duo') {
      const d = A.DUOS[ui.sel.i];
      detail = el('p', { textContent: `${d.pair.map((id) => A.WEAPONS[id].name).join(' y ')}: ${d.text.toLowerCase()}.` });
    } else if (ui.sel) {
      const { kind, i } = ui.sel;
      const sell = el('button', { textContent: `Vender por ${A.sellPrice(run, kind, i)}`, onclick: () => on.sell(kind, i) });
      if (kind === 'joker') {
        const j = run.jokers[i];
        detail = el('p', { textContent: ui.msg || [A.JOKERS[j.id].text, growth(j)].filter(Boolean).join('. ') });
        actions = [el('button', { textContent: '◀', 'aria-label': 'Mover a la izquierda', disabled: i === 0, onclick: () => on.move(i, -1) }), el('button', { textContent: '▶', 'aria-label': 'Mover a la derecha', disabled: i === run.jokers.length - 1, onclick: () => on.move(i, 1) }), sell];
      } else {
        const w = run.weapons[i];
        detail = el('p', { textContent: ui.msg || `${A.WEAPONS[w.id].text}. ${Math.round(A.damage(w, s))} de daño por golpe con tu multi.` });
        actions = [A.partner(run, i) >= 0 ? el('button', { textContent: 'Fusionar', onclick: () => on.fuse(i) }) : null, sell];
      }
    }

    const reroll = A.rerollPrice(run);
    return el('div', { className: 'shop' },
      el('header', {},
        el('div', {}, el('h1', { textContent: `Oleada ${run.wave} superada` }),
          el('p', { textContent: `Ganaste ${r.bonus} monedas${r.interest ? ` y ${r.interest} de interés` : ''}.${r.broken ? ' Se rompió tu Cristal.' : ''}` })),
        el('div', { className: 'wallet' }, coins(run.coins)),
        el('button', { textContent: `Cambiar cartas (${reroll})`, disabled: run.coins < reroll, onclick: () => on.reroll() }),
        el('button', { className: 'go', onclick: () => on.next() }, nextBoss ? `Jefe: oleada ${run.wave + 1}` : `Oleada ${run.wave + 1}`, nextMap ? el('small', { textContent: nextMap }) : null)),
      el('section', { className: 'offers', 'aria-label': 'Tienda' }, ...offers),
      synergyRow(s, ui, on),
      el('section', { className: 'mine' },
        el('div', { className: 'group' }, el('h2', { textContent: `Comodines ${run.jokers.length} de ${A.MAX_JOKERS}` }), el('div', { className: 'row' }, ...jokers, ...empty(A.MAX_JOKERS - run.jokers.length))),
        el('div', { className: 'group' }, el('h2', { textContent: `Tu mano ${run.weapons.length} de ${A.SLOTS}` }), el('div', { className: 'row' }, ...weapons, ...empty(A.SLOTS - run.weapons.length)))),
      el('footer', {}, handLine(run, s), detail, ...actions));
  }

  function hands() {
    return el('table', {}, ...Object.values(A.HANDS).map((h) => el('tr', {}, el('td', { textContent: h.name }), el('td', { textContent: `×${num(h.mult)}` }))));
  }

  function pick(run, on) {
    return el('div', { className: 'pick' }, el('h1', { textContent: 'Elige tu primera arma' }),
      el('p', { textContent: 'Dispara sola. Su número y su palo cuentan para tu mano, como en el póker.' }),
      el('div', { className: 'offers' }, ...run.offers.map((o, i) => el('button', { className: offerClass(o), onclick: () => on.buy(i) }, ...offerFace(o, A.stats(run))))));
  }

  const screen = (title, body, ...buttons) => el('div', { className: 'screen' }, el('h1', { textContent: title }), ...body, el('div', { className: 'buttons' }, ...buttons));
  globalThis.Cards = { el, num, coins, shop, pick, hands, screen, growth };
})();
