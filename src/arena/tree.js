// Pantalla de la telaraña de runas: se toca una runa para verla y se desbloquea con puntos.
(() => {
  const { el } = Cards;
  const RADIUS = [14, 25.5, 36, 45.5]; // en % del cuadro, desde el centro
  const SIZE = 340;
  const spot = (n) => { const a = (n.spoke / 8) * Math.PI * 2 - Math.PI / 2; return [50 + Math.cos(a) * RADIUS[n.ring], 50 + Math.sin(a) * RADIUS[n.ring]]; };

  // Hilos en píxeles, combados hacia el centro como los de una araña.
  function threads(ctx, nodes, hot) {
    ctx.clearRect(0, 0, SIZE, SIZE);
    const at = ([x, y]) => [(x / 100) * SIZE, (y / 100) * SIZE];
    const line = (p, q, sag, color, wide) => {
      const [a, b] = [at(p), at(q)];
      const mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2].map((v) => v + (SIZE / 2 - v) * sag);
      const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) * 1.3);
      ctx.fillStyle = color;
      for (let i = 0; i <= n; i++) {
        const t = i / n;
        const [x, y] = [0, 1].map((k) => (1 - t) ** 2 * a[k] + 2 * t * (1 - t) * mid[k] + t * t * b[k]);
        ctx.fillRect(Math.round(x), Math.round(y), wide, wide);
      }
    };
    const all = Object.values(Web.NODES);
    const pairs = all.flatMap((n) => [...(n.ring ? [] : [[null, n]]), ...n.links.filter((id) => id > n.id).map((id) => [n, Web.NODES[id]])]);
    const has = (n) => !n || nodes.includes(n.id);
    const level = ([a, b]) => (has(a) && has(b) ? 2 : has(a) || has(b) ? 1 : 0);
    for (const pair of pairs.sort((p, q) => level(p) - level(q))) {
      const [a, b] = pair;
      const lit = level(pair);
      const sag = a && a.ring === b.ring ? 0.13 : 0;
      const ends = [a ? spot(a) : [50, 50], spot(b)];
      if (lit === 2) { line(...ends, sag, `${Web.THREADS[b.thread].color}55`, 4); line(...ends, sag, Web.THREADS[b.thread].color, 2); } else line(...ends, sag, lit ? '#8f86bd' : '#3b3a66', 1);
    }
    if (hot) { const [x, y] = at(spot(Web.NODES[hot])); ctx.strokeStyle = Web.THREADS[Web.NODES[hot].thread].color; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x, y, 24, 0, 7); ctx.stroke(); }
  }

  // on: { unlock(id), reset(), back() }. unlock y reset devuelven el estado nuevo o un error.
  function create(state, on) {
    let nodes = state.nodes;
    let earned = state.earned;
    let chosen = null;
    let sure = false;
    let msg = '';
    const cv = el('canvas', { width: SIZE, height: SIZE, className: 'px' });
    const buttons = Object.values(Web.NODES).map((n) => {
      const b = el('button', { className: `node ring${n.ring}`, onclick: () => pick(n.id), ondblclick: () => unlock() }, Sprites.icon(n.icon, n.ring === 3 ? 1.5 : 1));
      const [x, y] = spot(n);
      Object.assign(b.style, { left: `${x}%`, top: `${y}%` });
      b.style.setProperty('--c', Web.THREADS[n.thread].color);
      return [n, b];
    });
    const side = el('aside', {});
    const node = el('div', { className: 'webpage' }, el('div', { className: 'web' }, cv, el('span', { className: 'core' }, Sprites.icon('arana', 2)), ...buttons.map((x) => x[1])), side);
    const points = () => earned - Web.spent(nodes);

    function pick(id) { chosen = id; sure = false; msg = ''; draw(); }
    async function apply(work, fresh) {
      const r = await work;
      msg = r.error || '';
      if (!r.error) { nodes = r.nodes; earned = r.earned; }
      sure = false;
      draw(r.error ? null : fresh);
    }
    function unlock() {
      const n = Web.NODES[chosen];
      if (n && Web.reachable(nodes, n.id) && points() >= n.cost) return apply(on.unlock(n.id), n.id);
    }
    function draw(fresh) {
      threads(cv.getContext('2d'), nodes, fresh);
      for (const [n, b] of buttons) {
        const own = nodes.includes(n.id);
        const near = !own && Web.reachable(nodes, n.id);
        b.className = `node ring${n.ring}${own ? ' own' : near ? ' near' : ''}${near && points() >= n.cost ? ' can' : ''}${n.id === fresh ? ' fresh' : ''}`;
        b.setAttribute('aria-pressed', n.id === chosen);
        b.setAttribute('aria-label', `${n.name}: ${n.text}. ${own ? 'Desbloqueada' : near ? `Cuesta ${n.cost}` : 'Fuera de alcance'}`);
      }
      const n = Web.NODES[chosen];
      const parts = [el('h1', { textContent: 'Telaraña de runas' }), el('p', { className: 'points' }, el('b', { textContent: points() }), points() === 1 ? 'punto para gastar' : 'puntos para gastar')];
      if (n) {
        const own = nodes.includes(n.id);
        const near = Web.reachable(nodes, n.id);
        const lack = n.cost - points();
        const card = el('div', { className: 'about' }, el('small', { textContent: `Hilo de ${Web.THREADS[n.thread].name.toLowerCase()}${n.ring === 3 ? ', runa mayor' : ''}` }), el('h2', { textContent: n.name }), el('p', { textContent: n.text }));
        card.style.setProperty('--c', Web.THREADS[n.thread].color);
        card.append(own ? el('p', { className: 'state', textContent: 'Desbloqueada' })
          : !near ? el('p', { className: 'state', textContent: 'Primero desbloquea una runa que la toque.' })
            : el('button', { className: 'go', disabled: lack > 0, textContent: lack > 0 ? `Te ${lack === 1 ? 'falta 1 punto' : `faltan ${lack} puntos`}` : `Desbloquear por ${n.cost}`, onclick: unlock }));
        parts.push(card);
      } else parts.push(el('p', { textContent: 'Toca una runa para ver qué hace. Se desbloquean desde el centro hacia afuera, y también de lado por los anillos.' }));
      parts.push(el('p', { className: 'tip', textContent: msg || `Llevas ${nodes.length} de ${buttons.length}. Ganas puntos en cada partida: mientras más lejos llegues, más puntos. Se aplican desde tu próxima partida.` }),
        el('div', { className: 'buttons' }, el('button', { textContent: 'Volver', onclick: on.back }),
          nodes.length ? el('button', { textContent: sure ? '¿Seguro? Te devuelve todo' : 'Reordenar', onclick: () => { if (sure) return apply(on.reset()); sure = true; draw(); } }) : null));
      side.replaceChildren(...parts);
    }
    draw();
    return node;
  }
  globalThis.Tree = { create };
})();
