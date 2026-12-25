// El duelo: un tablero sobre la pelea congelada. Se mueve con clic, arrastrando, o con flechas y Enter.
(() => {
  const NAMES = { p: 'peón', r: 'torre', n: 'caballo', b: 'alfil', q: 'dama', k: 'rey' };
  const { el } = Cards;
  const spoken = (p, i) => `${Chess.nameOf(i)}${p ? `, ${NAMES[p.toLowerCase()]} ${p.toLowerCase() === 'q' || p.toLowerCase() === 'r' ? (Chess.isWhite(p) ? 'blanca' : 'negra') : Chess.isWhite(p) ? 'blanco' : 'negro'}` : ''}`;

  // on.move(from, to) devuelve lo mismo que Arena.chessMove.
  function create(duel, on) {
    let board = duel.board;
    const legal = Chess.moves(board, true);
    let from = -1;
    let down = -1;
    let over = false;
    const title = el('h1', { textContent: '¡Duelo!' });
    const note = el('p', { textContent: 'Juegas con las blancas. Da jaque mate en una jugada.', role: 'status' });
    const fill = el('i');
    const clock = el('b');
    const squares = board.map((_, i) => el('button', { className: `sq${(i + (i >> 3)) % 2 ? ' dark' : ''}`, tabIndex: -1, 'data-i': i }));
    const grid = el('div', { className: 'board', tabIndex: 0, 'aria-label': 'Tablero' }, ...squares);
    const node = el('div', { className: 'duel' },
      el('header', {}, el('div', {}, title, note), clock),
      el('div', { className: 'fuse' }, fill), grid,
      el('p', { className: 'stakes', textContent: `Si ganas: limpias la pantalla, monedas y +${Cards.num(Arena.MATE_MULT)} multi para siempre. Si pierdes: menos vida y ocho peones. Cada error quita ${Arena.SLIP} segundos.` }));

    function paint(marks = {}) {
      const to = legal.filter((m) => m.from === from).map((m) => m.to);
      squares.forEach((sq, i) => {
        const p = board[i];
        sq.className = `sq${(i + (i >> 3)) % 2 ? ' dark' : ''}${i === from ? ' from' : ''}${to.includes(i) ? (p ? ' take' : ' to') : ''}${marks[i] ? ` ${marks[i]}` : ''}`;
        sq.setAttribute('aria-label', spoken(p, i));
        const old = sq.firstChild;
        if ((old?.dataset.p || '') === p) return;
        sq.replaceChildren();
        if (!p) return;
        const src = Pieces.get(p);
        const cv = el('canvas', { width: src.width, height: src.height, className: 'px', 'data-p': p });
        cv.getContext('2d', { willReadFrequently: true }).drawImage(src, 0, 0);
        sq.append(cv);
      });
    }
    function attempt(to) {
      const move = { from, to };
      from = -1;
      const r = on.move(move.from, move.to);
      if (r.mate) return finish(move, true);
      if (r.wrong) {
        note.textContent = `Eso no es mate. Pierdes ${Arena.SLIP} segundos.`;
        node.classList.remove('slip'); void node.offsetWidth; node.classList.add('slip');
      }
      paint();
    }
    function tap(i) {
      if (over) return;
      if (board[i] && Chess.isWhite(board[i])) { from = from === i ? -1 : i; return paint(); }
      if (from < 0) return;
      if (legal.some((m) => m.from === from && m.to === i)) return attempt(i);
      from = -1;
      paint();
    }
    // Muestra la jugada que daba mate, la hayas encontrado o no.
    function finish(move, won) {
      over = true;
      from = -1;
      board = Chess.play(board, move);
      title.textContent = won ? '¡Jaque mate!' : 'Se acabó el tiempo';
      note.textContent = won ? 'La onda del mate barre con todo.' : `El mate era de ${Chess.nameOf(move.from)} a ${Chess.nameOf(move.to)}.`;
      node.classList.add(won ? 'won' : 'lost');
      paint({ [move.from]: 'was', [move.to]: 'was', [board.indexOf('k')]: 'fallen' });
    }
    function tick(time) {
      fill.style.transform = `scaleX(${Math.max(0, Math.min(1, time / duel.limit))})`;
      const left = String(Math.max(0, Math.ceil(time)));
      if (clock.textContent !== left) clock.textContent = left;
      node.classList.toggle('late', time < 5);
    }

    const squareAt = (e) => { const sq = document.elementFromPoint(e.clientX, e.clientY)?.closest('.sq'); return sq ? Number(sq.dataset.i) : -1; };
    grid.addEventListener('pointerdown', (e) => { if (e.button === 0) { down = squareAt(e); if (down >= 0) tap(down); } });
    grid.addEventListener('pointerup', (e) => { const i = squareAt(e); if (!over && from >= 0 && from === down && i >= 0 && i !== down) tap(i); });
    grid.addEventListener('click', (e) => { const sq = e.target.closest('.sq'); if (sq && e.detail === 0) tap(Number(sq.dataset.i)); }); // Enter o espacio
    grid.addEventListener('keydown', (e) => {
      const d = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -8, ArrowDown: 8 }[e.key];
      if (!d) return;
      e.preventDefault();
      const at = squares.indexOf(document.activeElement);
      const to = at < 0 ? 60 : at + d;
      if (to < 0 || to > 63 || (Math.abs(d) === 1 && at >= 0 && to >> 3 !== at >> 3)) return;
      squares[to].focus();
    });
    paint();
    tick(duel.time);
    return { node, tick, finish, focus: () => grid.focus({ preventScroll: true }) };
  }
  globalThis.Duel = { create };
})();
