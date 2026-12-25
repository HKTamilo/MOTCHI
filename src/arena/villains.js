// Los villanos: archivos corruptos convertidos en monstruos. Cada uno se dibuja una vez por cuadro y se reutiliza.
(() => {
  const VOID = '#0b0712';
  const BONE = ['#fff6df', '#e3d2b0', '#a48d70'];

  // Triángulo relleno: cuernos, púas, garras y colmillos.
  function tri(g, ax, ay, bx, by, cx, cy, color) {
    const side = (px, py, qx, qy, x, y) => (x - qx) * (py - qy) - (px - qx) * (y - qy);
    for (let y = Math.floor(Math.min(ay, by, cy)); y <= Math.max(ay, by, cy); y++) {
      for (let x = Math.floor(Math.min(ax, bx, cx)); x <= Math.max(ax, bx, cx); x++) {
        const [p, q, r] = [side(ax, ay, bx, by, x, y), side(bx, by, cx, cy, x, y), side(cx, cy, ax, ay, x, y)];
        if (!((p < 0 || q < 0 || r < 0) && (p > 0 || q > 0 || r > 0))) g.set(x, y, color);
      }
    }
  }
  // Repite un trazo a ambos lados del eje.
  const both = (cx, fn) => { fn((d) => cx - d); fn((d) => cx + d); };
  // Ojos inclinados hacia el centro: la mirada de enojo.
  function eyes(g, cx, y, gap, size, color, spots) {
    both(cx, (at) => {
      for (let i = 0; i < size; i++) for (let j = 0; j <= Math.floor((size - i) / 2) + 1; j++) g.set(at(gap + size - 1 - i), y + i - j + Math.floor(size / 2) - i + (size - i > size / 2 ? -1 : 0) + Math.floor(i / 2), color);
      spots.push([at(gap + size / 2), y, size]);
    });
  }
  function fangs(g, x0, x1, y, len, down = true, step = 3) {
    for (let x = x0; x <= x1; x += step) {
      const l = len - (Math.abs(Math.round((x - x0) / step)) % 2);
      for (let i = 0; i < l; i++) { g.set(x, y + (down ? i : -i), BONE[0]); if (i < l - 1) g.set(x + 1, y + (down ? i : -i), BONE[1]); }
    }
  }

  const DRAW = {
    bug: { size: [34, 30], goo: '#b3264e', draw(g, f, spots) { // Carroñero
      const c = 16.5;
      both(c, (at) => {
        for (let i = 0; i < 3; i++) { const y = 13 + i * 5; const up = (i + f) % 2 ? 2 : 0; tri(g, at(8), y, at(14), y - 3 - up, at(9), y + 2, '#6d1b3a'); tri(g, at(13), y - 4 - up, at(15), y + 5 - up, at(12), y - 1 - up, '#3d0d24'); }
        tri(g, at(3), 7, at(10), 0, at(7), 9, BONE[1]); tri(g, at(8), 3, at(10), 0, at(5), 1, BONE[0]);
      });
      g.ellipse(c, 16, 10, 10, ['#b3335a', '#6d1b3a', '#33091d']);
      g.rect(16, 7, 2, 6, '#33091d');
      both(c, (at) => { g.set(at(5), 9, '#e0688a'); g.set(at(6), 10, '#e0688a'); });
      eyes(g, c, 14, 2, 5, '#ffcf3d', spots);
      g.ellipse(c, 21, 6, 3 + f, VOID); fangs(g, 12, 21, 19, 3); fangs(g, 13, 20, 24 + f, 2, false);
    } },
    spam: { size: [40, 28], goo: '#d8c9a8', draw(g, f, spots) { // Carta maldita
      const c = 19.5; const lift = f ? 7 : 0;
      both(c, (at) => {
        tri(g, at(8), 9, at(19), 1 + lift, at(9), 18, '#4a2358'); tri(g, at(19), 1 + lift, at(17), 14 + lift, at(10), 14, '#33153f');
        for (let i = 0; i < 3; i++) tri(g, at(10 + i * 3), 14, at(12 + i * 3), 19 + lift - i * 2, at(13 + i * 3), 11 + lift / 2, '#4a2358');
        tri(g, at(18), 0 + lift, at(19), 3 + lift, at(16), 4 + lift, BONE[0]);
      });
      g.rect(10, 7, 20, 14, '#d9c8a2'); g.rect(10, 7, 20, 1, '#fff6df'); g.rect(10, 19, 20, 2, '#a58c66');
      for (let i = 0; i < 10; i++) { g.set(10 + i, 7 + i * 0.55, '#8d744f'); g.set(29 - i, 7 + i * 0.55, '#8d744f'); }
      eyes(g, c, 11, 1, 5, '#ff2f45', spots);
      g.rect(13, 16, 14, 5, VOID); fangs(g, 13, 25, 16, 4); fangs(g, 14, 25, 21, 2, false);
      g.rect(18, 5, 4, 4, '#c21f3a'); g.set(19, 6, '#ff8494');
    } },
    gusano: { size: [32, 30], goo: '#6fae3a', draw(g, f, spots) { // Devorador: una boca con cuerpo
      const c = 15.5;
      both(c, (at) => { for (const [d, y] of [[9, 5], [13, 11], [13, 19]]) tri(g, at(d - 3), y, at(d + 2), y - 4, at(d - 2), y + 5, BONE[1]); });
      g.ellipse(c, 15, 12, 12, ['#8fbf4a', '#4d7a2c', '#223d18']);
      g.ellipse(c, 17, 8 + f, 8 + f, '#7d1530'); g.ellipse(c, 17, 6 + f, 6 + f, VOID);
      for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; const r = 7.5 + f; g.set(c + Math.cos(a) * r, 17 + Math.sin(a) * r, BONE[0]); g.set(c + Math.cos(a) * (r - 1), 17 + Math.sin(a) * (r - 1), BONE[0]); g.set(c + Math.cos(a) * (r - 2), 17 + Math.sin(a) * (r - 2), BONE[1]); }
      eyes(g, c, 6, 2, 4, '#ff5a2e', spots); both(c, (at) => { g.set(at(9), 9, '#ff5a2e'); spots.push([at(9), 9, 2]); });
    } },
    anillo: { size: [24, 22], goo: '', draw(g) { // anillos del cuerpo del Devorador
      both(11.5, (at) => tri(g, at(6), 9, at(11), 5, at(8), 14, BONE[1]));
      g.ellipse(11.5, 11, 8, 8, ['#7ba83f', '#446b28', '#1d3515']); g.rect(8, 11, 8, 1, '#1d3515');
    } },
    popup: { size: [34, 34], goo: '#5a79d8', draw(g, f, spots) { // Vigía: una ventana que te mira
      const c = 16.5;
      both(c, (at) => { tri(g, at(12), 6, at(16), 0, at(9), 4, '#8792ad'); tri(g, at(12), 24, at(16), 31, at(9), 27, '#59637e'); });
      g.rect(4, 4, 26, 23, '#59637e'); g.rect(4, 4, 26, 5, '#2c3f87'); g.rect(4, 4, 26, 1, '#7d97ea'); g.rect(25, 5, 3, 3, '#ff3349'); g.set(26, 6, '#fff'); g.rect(6, 6, 7, 1, '#7d97ea');
      g.rect(6, 10, 22, 13, VOID);
      g.ellipse(c, 16, 9, 5.6, ['#fff3e0', '#f0c9b4', '#b0625e']); g.ellipse(c, 16, 4.4, 5, ['#ff7a3d', '#e0222f', '#7d0a1e']); g.rect(16, 12, 2, 9, VOID); g.set(15, 13, '#fff');
      for (let i = 0; i < 9; i++) { g.set(8 + i, 11 + i * 0.35, '#2a3148'); g.set(25 - i, 11 + i * 0.35, '#2a3148'); }
      fangs(g, 7, 26, 26, 5 + f); spots.push([c, 16, 6]);
      for (const [x, l] of [[9, 3], [19, 5], [24, 2]]) g.rect(x, 30 + f, 1, l - 1, '#c21f3a');
    } },
    virus: { size: [36, 36], goo: '#c8e03a', draw(g, f, spots) { // Peste: calavera con púas
      const c = 17.5;
      for (let i = 0; i < 10; i++) {
        const a = ((i + f * 0.5) / 10) * Math.PI * 2; const [x, y] = [Math.cos(a), Math.sin(a)];
        tri(g, c + x * 9 - y * 3, c + y * 9 + x * 3, c + x * 17, c + y * 17, c + x * 9 + y * 3, c + y * 9 - x * 3, i % 2 ? '#7e9a1e' : '#a9c22c');
        g.set(c + x * 16, c + y * 16, '#f2ff9a');
      }
      g.ellipse(c, c, 11, 11, ['#d7ea4c', '#8ea824', '#465a12']);
      both(c, (at) => { g.ellipse(at(5), 16, 3.6, 4, VOID); g.rect(Math.round(at(5)) - 1, 16, 2, 2, '#ff3b30'); spots.push([at(5), 17, 4]); for (let i = 0; i < 6; i++) g.set(at(8 - i), 11 + i * 0.6, '#2c3a0a'); });
      tri(g, 16, 22, 19, 22, 17.5, 19, VOID); g.rect(12, 24, 12, 3 + f, VOID); fangs(g, 12, 22, 24, 2, true, 2);
      g.set(11, 11, '#f7ffc0'); g.set(12, 10, '#f7ffc0');
    } },
    troyano: { size: [38, 42], goo: '#ff7a2e', draw(g, f, spots) { // Troyano: cráneo de caballo con yelmo
      const c = 18.5;
      for (let i = 0; i < 7; i++) { const h = 8 + ((i + f) % 3) * 3; tri(g, 9 + i * 3, 11, 11 + i * 3 - 1, 11 - h, 13 + i * 3, 11, i % 2 ? '#ff5a1f' : '#ffb52e'); }
      both(c, (at) => { tri(g, at(8), 12, at(18), 2, at(11), 18, '#5e6474'); tri(g, at(15), 5, at(18), 2, at(14), 4, '#cfd5e2'); });
      g.ellipse(c, 17, 11, 9, ['#8d94a8', '#4c5265', '#262a39']); g.ellipse(c, 29, 7, 10, BONE); g.rect(13, 16, 12, 10, BONE[1]);
      g.rect(17, 8, 4, 15, '#c9973a'); g.rect(17, 8, 1, 15, '#ffe08a');
      both(c, (at) => { tri(g, at(3), 20, at(10), 15, at(9), 21, VOID); spots.push([at(7), 18, 4]); g.set(at(6), 18, '#ff3b30'); g.set(at(7), 18, '#ff3b30'); g.set(at(7), 17, '#ffd0a0'); g.ellipse(at(3), 33, 1.6, 2, VOID); g.rect(Math.round(at(9)) - 1, 21, 2, 6, '#5e6474'); });
      g.rect(13, 37, 12, 2 + f, VOID); fangs(g, 13, 23, 37, 2, true, 2);
    } },
    peon: { size: [26, 30], goo: '#8a3a5c', draw(g, f, spots) { // Peón negro: casco y lanza
      const c = 11.5;
      g.rect(21, 3, 2, 24, '#6b4a34'); tri(g, 20, 5, 24, 5, 22, 0, BONE[0]);
      tri(g, c, 9, 3, 25, 20, 25, '#4a1836'); tri(g, c, 9, 3, 25, 9, 25, '#7a3054'); g.rect(3, 24, 17, 4, '#5e2446'); g.rect(3, 24, 17, 1, '#a0567c'); g.rect(6 - f, 27, 4, 3, '#240a1c'); g.rect(13 + f, 27, 4, 3, '#240a1c');
      g.ellipse(c, 9, 7, 7, ['#8a3a5c', '#4a1836', '#240a1c']); g.rect(5, 9, 14, 4, VOID); eyes(g, c, 10, 1, 4, '#ff3b52', spots); g.rect(8, 4, 3, 1, '#d889ac');
    } },
    zip: { size: [36, 32], goo: '#e0b04a', draw(g, f, spots) { // Comprimido: una carpeta a punto de reventar
      const c = 17.5; const b = f;
      g.ellipse(c, 18, 14 + b, 11 + b, ['#ffd98a', '#c98a2e', '#6e431a']); g.rect(5, 5 - b, 12, 5, '#a8702a'); g.rect(5, 5 - b, 12, 1, '#ffd98a');
      for (let y = 7; y < 30; y += 3) { g.rect(16, y, 2, 2, y % 2 ? '#f4f7ff' : '#9aa6c0'); g.rect(18, y + 1, 2, 2, '#59637e'); }
      eyes(g, c, 14, 4, 5, '#ff4a2e', spots); g.rect(8, 21, 20, 4 + b, VOID); fangs(g, 8, 26, 21, 3); fangs(g, 9, 26, 24 + b, 2, false);
      both(c, (at) => { g.line?.(at(10), 10, at(13), 15, '#6e431a'); });
      g.box?.(15, 1, 5, 5, ['#ffffff', '#b4c0d8', '#59637e']);
    } },
    fantasma: { size: [36, 38], goo: '#9fd8ff', draw(g, f, spots) { // Proceso fantasma: sudario con código
      const c = 17.5;
      for (let y = 3; y < 32; y++) { const w = y < 15 ? Math.sqrt(Math.max(0, 144 - (15 - y) ** 2)) : 12 + (y - 15) * 0.12; for (let x = -w; x <= w; x++) g.set(c + x, y, x < -w * 0.5 ? '#d8f0ff' : x > w * 0.55 ? '#3f6fa8' : '#7fb8e8'); }
      for (let i = 0; i < 5; i++) tri(g, 4 + i * 6, 31, 10 + i * 6, 31, 6 + i * 6 + ((i + f) % 2) * 2, 37, i % 2 ? '#3f6fa8' : '#7fb8e8');
      both(c, (at) => { tri(g, at(11), 18, at(17), 14 + f * 3, at(11), 24, '#7fb8e8'); tri(g, at(16), 14 + f * 3, at(17), 20 + f * 3, at(14), 18 + f * 2, '#d8f0ff'); g.ellipse(at(5), 14, 3.6, 4.4, VOID); });
      eyes(g, c, 14, 3, 4, '#ff4a6e', spots); g.ellipse(c, 24, 4, 4 + f, VOID); fangs(g, 14, 21, 21, 2, true, 2);
      for (let i = 0; i < 6; i++) g.rect(8 + ((i * 11) % 18), 27 + (i % 3) * 2, 3, 1, '#eaf8ff');
    } },
    respaldo: { size: [36, 36], goo: '#5fd68a', draw(g, f, spots) { // Respaldo maldito: un disquete que sangra verde
      const c = 17.5;
      both(c, (at) => { tri(g, at(13), 12, at(17), 4 + f * 2, at(12), 20, '#2f8a5a'); tri(g, at(13), 22, at(17), 29 - f * 2, at(11), 27, '#1b5a3a'); });
      g.rect(5, 4, 26, 27, '#1f5f48'); g.rect(5, 4, 26, 1, '#7ff0b0'); g.rect(5, 4, 1, 27, '#4fc08a'); g.rect(29, 5, 2, 26, '#123a2c'); tri(g, 27, 4, 31, 4, 31, 8, null);
      g.rect(10, 4, 15, 7, '#b4c0d8'); g.rect(20, 5, 3, 5, '#33395c'); g.rect(8, 22, 20, 9, '#e8f4e4'); for (const y of [25, 28]) g.rect(10, y, 16, 1, '#8fb89c');
      eyes(g, c, 14, 2, 5, '#c9ff5a', spots); g.rect(12, 18, 12, 3 + f, VOID); fangs(g, 12, 22, 18, 2, true, 2);
      for (const [x, l] of [[8, 3], [16, 5], [26, 2]]) g.rect(x, 31, 1, l - f, '#5fd68a'); g.rect(16, 23, 4, 7, '#3fbf74'); g.rect(14, 25, 8, 3, '#3fbf74');
    } },
    jinete: { size: [42, 42], goo: '#8a3a5c', draw(g, f, spots) { // Caballo negro: la pieza, viva y con crin de fuego
      for (let i = 0; i < 6; i++) { const y = 5 + i * 4; const l = 7 + ((i + f) % 2) * 4; tri(g, 25 + i, y, 30 + i + l * 0.6, y - 3, 27 + i, y + 6, i % 2 ? '#ff5a1f' : '#ffb52e'); }
      tri(g, 18, 5, 33, 18, 32, 33, '#4a1836'); tri(g, 18, 5, 12, 33, 32, 33, '#4a1836'); tri(g, 20, 4, 3, 19, 21, 21, '#5e2446'); g.rect(3, 17, 13, 8, '#5e2446'); g.rect(3, 17, 10, 1, '#a0567c'); tri(g, 20, 4, 5, 17, 12, 17, '#8a3a5c');
      tri(g, 17, 0, 15, 8, 22, 8, '#8a3a5c'); tri(g, 24, 1, 20, 9, 27, 9, '#4a1836'); g.rect(4, 23, 12, 3 + f, VOID); fangs(g, 4, 14, 23, 3, true, 2); g.rect(4, 19, 2, 2, VOID);
      tri(g, 9, 13, 17, 11, 16, 16, VOID); g.rect(13, 12, 3, 3, '#ffcf3d'); g.set(14, 13, '#ffffff'); spots.push([14, 13, 5]);
      g.rect(9, 32, 26, 4, '#7a3054'); g.rect(9, 32, 26, 1, '#d889ac'); g.rect(7, 36, 30, 5, '#4a1836'); g.rect(7, 36, 30, 1, '#a0567c'); for (let i = 0; i < 5; i++) g.rect(11 + i * 5, 38, 2, 2, '#d9a94e');
    } },
    rey: { size: [88, 90], goo: '#d9a94e', draw(g, f, spots) { // Jefe: el Rey Negro
      const c = 43.5; const GOLD = ['#fff0b0', '#e0a83a', '#8f5a1e'];
      both(c, (at) => { tri(g, at(20), 40, at(42), 52 - f * 3, at(18), 82, '#3a0f28'); for (let i = 0; i < 4; i++) tri(g, at(24 + i * 5), 64, at(28 + i * 5), 80 + ((i + f) % 2) * 5, at(30 + i * 4), 62, '#5e1838'); });
      for (let y = 34; y < 78; y++) { const w = 15 + (y - 34) * 0.3; for (let x = -w; x <= w; x++) { const k = x / w; g.set(c + x, y, k < -0.6 ? '#7a3054' : k > 0.6 ? '#240a1c' : '#431430'); } }
      for (let y = 0; y < 5; y++) for (let x = 0; x < 4; x++) g.rect(36 + x * 4, 50 + y * 4, 4, 4, (x + y) % 2 ? '#f3e3bf' : '#1a0814'); // pechera de tablero
      g.rect(17, 76, 54, 6, GOLD[1]); g.rect(17, 76, 54, 1, GOLD[0]); g.rect(13, 82, 62, 7, '#5e2446'); g.rect(13, 82, 62, 1, '#a0567c');
      g.ellipse(c, 32, 19, 14, ['#7a3054', '#431430', '#1d0716']); g.ellipse(c, 34, 15, 10, '#0c0309');
      eyes(g, c, 30, 3, 10, '#ff3b52', spots); const o = f * 2; g.rect(32, 40, 24, 3 + o, '#5e0f20'); fangs(g, 32, 54, 40, 4, true, 3); fangs(g, 33, 54, 44 + o, 3, false, 3);
      g.rect(25, 17, 38, 6, GOLD[1]); g.rect(25, 17, 38, 1, GOLD[0]); g.rect(25, 22, 38, 1, GOLD[2]); for (const [x, h] of [[25, 9], [34, 7], [50, 7], [59, 9]]) { tri(g, x, 17, x + 4, 17, x + 2, 17 - h, GOLD[1]); g.ellipse(x + 2, 17 - h, 1.8, 1.8, ['#ff9aa8', '#e0304a', '#8f1a33']); }
      g.rect(42, 0, 4, 18, GOLD[1]); g.rect(37, 4, 14, 4, GOLD[1]); g.rect(42, 0, 1, 18, GOLD[0]); g.rect(37, 4, 14, 1, GOLD[0]); g.ellipse(43.5, 20, 2.4, 2.4, ['#ff9aa8', '#e0304a', '#8f1a33']);
      g.rect(76, 34 - f * 2, 3, 46, GOLD[2]); g.rect(76, 34 - f * 2, 1, 46, GOLD[0]); g.ellipse(77, 30 - f * 2, 5, 5, ['#ffb0ba', '#e0304a', '#6e1428']); spots.push([77, 30 - f * 2, 6]); for (let i = 0; i < 3; i++) g.rect(73, 50 + i * 3 - f * 2, 7, 2, BONE[1]);
    } },
    ventana: { size: [84, 72], goo: '#8a4de0', draw(g, f, spots) { // Jefe 1: la ventana que nunca se cierra
      const c = 41.5;
      both(c, (at) => {
        tri(g, at(24), 12, at(38), 0, at(33), 18, '#767f9c'); tri(g, at(34), 4, at(38), 0, at(32), 6, '#dfe5f5');
        tri(g, at(31), 40, at(41), 48 - f * 3, at(31), 52, '#4d3a78'); for (let i = 0; i < 3; i++) tri(g, at(35 + i * 2), 49 - f * 3, at(40 - i * 2), 62 - f * 3, at(38 + i), 49 - f * 3, BONE[0]);
      });
      g.rect(8, 8, 68, 54, '#565f7c'); g.rect(8, 8, 68, 2, '#a4aecb'); g.rect(8, 58, 68, 4, '#333a50'); g.rect(8, 10, 2, 50, '#7d87a6');
      g.rect(11, 11, 62, 7, '#3a2a86'); g.rect(11, 11, 62, 1, '#8a78ea'); g.rect(14, 14, 18, 2, '#8a78ea'); for (const [x, k] of [[53, '#767f9c'], [60, '#767f9c'], [67, '#ff3349']]) g.rect(x, 12, 5, 5, k);
      g.rect(11, 19, 62, 38, VOID); for (let i = 0; i < 16; i++) g.rect(12 + ((i * 23) % 58), 20 + ((i * 11) % 34), 3, 1, '#2a1450');
      eyes(g, c, 28, 6, 13, '#b56bff', spots);
      const open = f * 3; g.rect(18, 40 - open, 48, 15 + open, '#3d0d3a'); g.rect(20, 42 - open, 44, 12 + open, '#1a0418');
      fangs(g, 19, 64, 40 - open, 7, true, 4); fangs(g, 21, 63, 55, 6, false, 4);
      for (const [x, y, dx] of [[60, 19, 1], [22, 19, -1]]) for (let i = 0; i < 9; i++) g.set(x + dx * (i % 3) + i * dx * 0.5, y + i, '#cfd8ff'); // vidrio roto
    } },
    kernel: { size: [84, 78], goo: '#ff4a2a', draw(g, f, spots) { // Jefe 2: el núcleo del sistema, hecho demonio
      const c = 41.5;
      both(c, (at) => {
        for (let i = 0; i < 14; i++) g.ellipse(at(17 + i * 1.5 - Math.max(0, i - 8) * 1.6), 22 - i * 1.6, 5 - i * 0.32, 4 - i * 0.2, i > 9 ? BONE[0] : i > 4 ? BONE[1] : BONE[2]);
        for (let i = 0; i < 4; i++) tri(g, at(24), 30 + i * 9, at(37 + ((i + f) % 2) * 3), 27 + i * 11, at(23), 38 + i * 8, '#5a0d18');
      });
      g.ellipse(c, 43, 29, 28, ['#d8302f', '#8a1220', '#3d0510']); g.ellipse(c, 31, 20, 9, '#a51a26');
      for (const [x, y, n, dx] of [[24, 56, 9, 0.7], [58, 57, 9, -0.7], [41, 17, 8, 0.3], [16, 42, 7, 0.9], [67, 43, 7, -0.9]]) for (let i = 0; i < n; i++) { g.set(x + i * dx + (i % 2), y - i, '#ffb03a'); g.set(x + i * dx + (i % 2) + 1, y - i, '#ff6a22'); }
      eyes(g, c, 36, 5, 13, '#ffd23d', spots);
      const o = f * 2; g.ellipse(c, 54, 19, 9 + o, '#2a0208'); g.rect(22, 44, 40, 6, '#8a1220'); g.ellipse(c, 57, 12, 5 + o, '#ff6a22'); g.ellipse(c, 58, 8, 3 + o, '#ffd23d');
      fangs(g, 25, 58, 50, 7, true, 4); fangs(g, 30, 53, 62 + o, 5, false, 4);
    } },
    gallina: { size: [30, 30], goo: '#ffe27a', draw(g, f) { // la dorada: premio con patas
      g.tri(3, 8, 3, 20, 12, 18, '#d59a1c'); g.tri(6, 6, 6, 16, 14, 17, '#ffd83a');
      g.ellipse(14, 17, 9, 7, ['#fff6a0', '#ffd83a', '#d59a1c']); g.ellipse(21, 10, 5, 6, ['#fff6a0', '#ffd83a', '#d59a1c']);
      g.ellipse(13, 17, 5, 3.6 - f, ['#ffe873', '#f0bd2c', '#b97a14']); for (const x of [18, 21, 24]) g.ellipse(x, 4, 1.6, 2, '#e23b3f');
      g.tri(25, 10, 30, 12, 25, 13, '#ff8a2e'); g.ellipse(25, 15, 1.2, 1.8, '#e23b3f'); g.rect(22, 8, 2, 3, VOID); g.set(22, 8, '#fff');
      g.line(11, 23, f ? 8 : 12, 28, '#ff8a2e'); g.line(17, 23, f ? 19 : 15, 28, '#ff8a2e'); g.rect(f ? 7 : 11, 28, 4, 1, '#ff8a2e'); g.rect(f ? 18 : 14, 28, 4, 1, '#ff8a2e');
    } },
    pantallazo: { size: [92, 92], goo: '#3f8cff', draw(g, f, spots) { // Jefe 3: la parca azul
      const c = 41.5;
      for (let i = 0; i < 74; i++) g.rect(78 - Math.floor(i / 24), 12 + i, 2, 1, i % 9 ? '#8a94b3' : '#dfe6fa'); // guadaña
      for (let i = 0; i < 34; i++) { const y = 14 - Math.sin((i / 34) * Math.PI * 0.55) * 11 + i * 0.35; g.rect(80 - i, y, 1, 6 - i * 0.14, i % 5 ? '#c5d0ee' : '#ffffff'); g.set(80 - i, y + 6 - i * 0.14, '#5f6b92'); }
      for (let y = 8; y < 78; y++) { const w = y < 30 ? 9 + Math.sqrt(Math.max(0, (y - 8) * 14)) : 26 + (y - 30) * 0.24; for (let x = -w; x <= w; x++) { const k = x / w; g.set(c + x, y, k < -0.62 ? '#5fa3ff' : k > 0.55 ? '#0f2f86' : (Math.round(x) + Math.floor(y / 9)) % 9 === 0 ? '#1a48b8' : '#2460d8'); } }
      for (let i = 0; i < 9; i++) tri(g, 5 + i * 8, 77, 9 + i * 8, 84 + ((i + f) % 3) * 3, 13 + i * 8, 77, i % 2 ? '#1a48b8' : '#2460d8');
      tri(g, 33, 12, 41, 0, 50, 12, '#5fa3ff');
      g.ellipse(c, 31, 17, 17, '#0f2f86'); g.ellipse(c, 32, 14, 15, '#050817');
      both(c, (at) => { g.rect(Math.round(at(6)) - 2, 25, 4, 6, '#dff0ff'); spots.push([at(6), 28, 9]); for (let i = 0; i < 8; i++) g.rect(at(10 - i), 21 + i * 0.7, 1, 2, '#050817'); });
      for (let x = -8; x <= 8; x++) g.rect(c + x, 38 + Math.round((x * x) / 18) , 1, 2, '#dff0ff'); // :(
      fangs(g, 35, 48, 41, 3, true, 3);
      for (let i = 0; i < 4; i++) { g.rect(68 + i * 3, 48 + (i % 2), 2, 9, BONE[0]); g.rect(10 + i * 4, 56 + (i % 2) * 2 + f, 2, 9, BONE[0]); }
      g.rect(62, 45, 12, 6, '#1a48b8'); g.rect(8, 50 + f, 16, 7, '#1a48b8');
      for (let i = 0; i < 12; i++) g.rect(18 + ((i * 17) % 44), 54 + ((i * 7) % 20), 4, 1, i % 3 ? '#7db4ff' : '#dff0ff'); // texto de error en la capa
    } },
  };

  const cache = {};
  function get(id, frame = 0) {
    const key = id + (frame % 2);
    if (cache[key]) return cache[key];
    const { size: [w, h], draw, goo } = DRAW[id];
    const g = new Art.Grid(w, h);
    const spots = [];
    draw(g, frame % 2, spots);
    g.outline(VOID);
    const paint = (flash) => {
      const cv = Object.assign(document.createElement('canvas'), { width: w, height: h });
      const ctx = cv.getContext('2d', { willReadFrequently: true });
      g.blit(ctx, 0, 0);
      if (flash) { ctx.globalCompositeOperation = 'source-in'; ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, w, h); }
      return cv;
    };
    return (cache[key] = { img: paint(false), flash: paint(true), spots, goo, w, h });
  }

  // Resplandor de los ojos, ya difuminado.
  const glow = Object.assign(document.createElement('canvas'), { width: 32, height: 32 });
  {
    const c = glow.getContext('2d', { willReadFrequently: true });
    const r = c.createRadialGradient(16, 16, 1, 16, 16, 16);
    r.addColorStop(0, 'rgba(255,120,70,.75)'); r.addColorStop(0.4, 'rgba(255,50,60,.28)'); r.addColorStop(1, 'rgba(255,30,60,0)');
    c.fillStyle = r; c.fillRect(0, 0, 32, 32);
  }

  globalThis.Villains = { get, glow, tri };
})();
