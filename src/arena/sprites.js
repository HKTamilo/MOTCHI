// Dibujos en píxeles de las oleadas: cada letra es un color y cada "/" una fila nueva.
(() => {
  const INK = {
    k: '#1f2433', w: '#ffffff', r: '#e5484d', R: '#9c2b3a', o: '#f08a3c', y: '#ffd04a', Y: '#c98a1e', g: '#5cc46f', G: '#2b7a4b',
    b: '#4a90e2', B: '#274b8f', c: '#8fe3f0', p: '#9a6be0', P: '#5b3a99', m: '#f07ab0', n: '#8a5a3b', s: '#a9b2c0', S: '#5b6475', t: '#f0d3a4',
  };
  const ART = {
    // Palos
    corazon: '.rr.rr./rrrrrrr/rrrrrrr/.rrrrr./..rrr../...r...',
    diamante: '...o.../..ooo../.ooooo./ooooooo/.ooooo./..ooo../...o...',
    trebol: '..ggg../..ggg../ggggggg/gggGggg/gg.G.gg/..GGG..',
    pica: '...b.../..bbb../.bbbbb./bbbbbbb/bb.b.bb/..bbb..',
    sobre: '.kkkkkkkkk./kwwwwwwwwwk/kswwwwwwwsk/kwswwwwwswk/kwwswrwswwk/kwwwsrswwwk/kwwwwwwwwwk/.kkkkkkkkk.',
    // Familias
    fuego: '...o.../..oo.../..ooo.o/.oyoooo/ooyyyoo/ooywyoo/.oywyo.',
    frio: '...c.../.c.c.c./..ccc../cccwccc/..ccc../.c.c.c./...c...',
    voltaje: '...yyy./..yyy../.yyyyyy/...yyy./..yyy../..yy.../.yy....',
    filo: '.....ss/....sww/...sww./b.sww../.bww.../.nbb.../n...b..',
    maquina: '..s.s../.sssss./sssSsss/.sS.Ss./sssSsss/.sssss./..s.s..',
    impacto: 'r..r..r/.r.r.r./..ryr../rrywyrr/..ryr../.r.r.r./r..r..r',
    // Mundo
    moneda: '.YYYY./YyyyyY/YywyyY/YyyyyY/YyyyyY/.YYYY.',
    cofre: '..kkkkkkkkkkkk../.knnnnnnnnnnnnk./knnnnnnnnnnnnnnk/kyyyyyyyyyyyyyyk/kkkkkkkyykkkkkkk/knnnnnkyyknnnnnk/knnnnnkkkknnnnnk/knnnnnnnnnnnnnnk/kyyyyyyyyyyyyyyk/kkkkkkkkkkkkkkkk',
    tecla: 'kkkkk/kwwwk/kwswk/kwwwk/kkkkk',
  };

  // willReadFrequently los guarda en memoria normal: no se pierden si se reinicia la GPU.
  const baked = {};
  function sprite(id) {
    if (baked[id]) return baked[id];
    const rows = ART[id].split('/');
    const cv = Object.assign(document.createElement('canvas'), { width: Math.max(...rows.map((r) => r.length)), height: rows.length });
    const ctx = cv.getContext('2d', { willReadFrequently: true });
    rows.forEach((row, y) => [...row].forEach((c, x) => {
      if (c === '.') return;
      ctx.fillStyle = INK[c] || INK.w;
      ctx.fillRect(x, y, 1, 1);
    }));
    return (baked[id] = cv);
  }
  function icon(id, scale) {
    const src = Arsenal.has(id) ? Arsenal.get(id) : Jokers.has(id) ? Jokers.get(id) : sprite(id);
    const cv = Object.assign(document.createElement('canvas'), { width: src.width, height: src.height, className: 'px' });
    cv.getContext('2d', { willReadFrequently: true }).drawImage(src, 0, 0);
    cv.style.width = `${src.width * scale}px`;
    cv.style.height = `${src.height * scale}px`;
    return cv;
  }

  // ---------- Suelo y bloques ----------
  const LOOK = {
    placa: { ground: '#10302f', dark: '#0c2626', line: '#1c5a4e', edge: '#061513', glow: '#4fe0a4' },
    papelera: { ground: '#33262f', dark: '#291d26', line: '#463440', edge: '#140d13', glow: '#ff9a5c' },
    nube: { ground: '#282a56', dark: '#212248', line: '#383b74', edge: '#0f1029', glow: '#a9b4ff' },
  };
  function ground(id) {
    const c = LOOK[id];
    const cv = Object.assign(document.createElement('canvas'), { width: 160, height: 160 });
    const x = cv.getContext('2d', { willReadFrequently: true });
    const box = (color, ...r) => { x.fillStyle = color; x.fillRect(...r); };
    box(c.ground, 0, 0, 160, 160);
    for (let i = 0; i < 70; i++) box(c.dark, (i * 53) % 158, (i * 89 + i * i) % 158, 1 + (i % 3), 1 + (i % 2));
    if (id === 'placa') {
      for (const [a, b, len] of [[10, 22, 60], [90, 54, 50], [30, 100, 84], [100, 136, 40]]) {
        box(c.line, a, b, len, 1); box(c.line, a + len, b, 1, 18); box(c.line, a, b + 4, len - 4, 1); box(c.line, a + len - 4, b + 4, 1, 14);
        box(c.line, a - 3, b - 1, 4, 3); box(c.glow, a - 2, b, 2, 1); box(c.glow, a + len - 1, b + 17, 2, 2);
      }
    } else if (id === 'papelera') {
      for (const [a, b] of [[18, 30], [92, 14], [120, 88], [44, 116]]) { // papeles arrugados
        box('#1f151c', a + 1, b + 2, 11, 8); box('#8d7d79', a, b, 11, 8); box('#b3a29b', a + 1, b, 7, 3); box('#6b5c5b', a + 3, b + 5, 6, 1); box('#6b5c5b', a + 6, b + 2, 1, 4);
      }
      for (const [a, b] of [[70, 60], [140, 130], [10, 140]]) { box(c.line, a, b, 16, 1); box(c.line, a + 4, b - 3, 1, 8); box(c.line, a + 10, b, 1, 6); }
      box(c.glow, 74, 142, 1, 1); box(c.glow, 30, 78, 1, 1);
    } else {
      for (const [a, b, w] of [[12, 30, 40], [86, 18, 52], [52, 92, 46], [106, 128, 36]]) { box(c.line, a, b, w, 5); box(c.line, a + 6, b - 3, w - 16, 3); box(c.line, a + 12, b + 5, w - 18, 2); box(c.dark, a + 3, b + 8, w - 8, 1); }
      for (const [a, b] of [[74, 60], [20, 76], [140, 76], [30, 140]]) { box(c.glow, a, b, 1, 3); box(c.glow, a - 1, b + 1, 3, 1); }
    }
    return cv;
  }

  function block(ctx, map, b) {
    const box = (color, x, y, w, h) => { ctx.fillStyle = color; ctx.fillRect(b.x + x, b.y + y, w, h); };
    box('rgba(0,0,0,.38)', 2, 5, b.w + 2, b.h + 1);
    if (map === 'placa') {
      for (let i = 5; i < b.w - 4; i += 6) { box('#7d6a3a', i, -3, 3, b.h + 6); box('#d8bb6a', i, -3, 3, 1); }
      box('#05090d', 0, 0, b.w, b.h); box('#222d3b', 1, 1, b.w - 2, b.h - 9); box('#33445a', 1, 1, b.w - 2, 1); box('#131b26', 1, b.h - 8, b.w - 2, 7);
      box('#1a232f', 5, 5, b.w - 10, b.h - 18); box('#4fe0a4', 5, b.h - 5, 3, 1); if (b.look) box('#4fe0a4', 10, b.h - 5, 3, 1);
      if (b.look === 2) { box('#ff4d5e', b.w - 8, b.h - 5, 3, 1); }
    } else if (map === 'papelera') {
      const [top, hi, side, tape] = [['#6d4a35', '#8f6547', '#42291f', '#a58058'], ['#4d5361', '#6c7485', '#2c303b', '#8a93a6'], ['#5e3a3f', '#7f5355', '#371f25', '#a77f72']][b.look];
      box('#0d080b', 0, 0, b.w, b.h); box(top, 1, 1, b.w - 2, b.h - 11); box(hi, 1, 1, b.w - 2, 1); box(side, 1, b.h - 10, b.w - 2, 9); box(tape, b.w / 2 - 3, 1, 6, b.h - 11); box(tape, b.w / 2 - 3, b.h - 10, 6, 3); box('#c9bba6', 4, b.h - 7, 9, 4);
    } else {
      box('#0f1029', 2, 5, b.w - 4, b.h - 4); box('#5a5fae', 0, 5, b.w, b.h - 11); box('#8a8fdd', 3, 2, b.w - 6, b.h - 12); box('#b4b9f7', 5, 1, b.w - 12, 3); box('#8a8fdd', b.w * 0.2, -4, b.w * 0.45, 7); box('#c9cdff', b.w * 0.2 + 2, -4, b.w * 0.3, 2); box('#3c4088', 3, b.h - 9, b.w - 6, 5);
    }
  }

  globalThis.Sprites = { sprite, icon, ground, block, LOOK, rows: (id) => ART[id].split('/') };
})();
