// Dibuja el mundo de La Fábrica en un lienzo chico, que luego se agranda por un número entero de veces.
(() => {
  const F = Factory;
  const S = Sprites;
  const { T } = S;
  const CHUNK = 16;
  const back = document.createElement('canvas');
  const ctx = back.getContext('2d', { alpha: false });
  const ground = new Map();
  const sparks = []; // humo, chispas y textos
  let shots = [];

  const add = (kind, x, y, extra = {}) => { if (sparks.length < 260) sparks.push({ kind, x, y, t: 0, life: 0.7, vx: (Math.random() - 0.5) * 20, vy: -14 - Math.random() * 12, ...extra }); };

  // ---------- Suelo ----------
  const SOIL = [
    [[74, 98, 86], [81, 107, 91], [90, 117, 96], [101, 128, 101]], // pradera
    [[137, 158, 176], [152, 173, 189], [168, 188, 201], [186, 203, 212]], // nieve
    [[145, 121, 88], [158, 133, 96], [170, 145, 105], [184, 159, 117]], // arena
    [[70, 56, 82], [79, 62, 92], [89, 69, 102], [101, 78, 112]], // corrupta
  ];
  function soil(w, cx, cy) {
    const key = `${cx},${cy}`;
    if (ground.has(key)) return ground.get(key);
    if (ground.size > 70) ground.delete(ground.keys().next().value);
    const size = CHUNK * T;
    const cv = Object.assign(document.createElement('canvas'), { width: size, height: size });
    const c = cv.getContext('2d');
    const img = c.createImageData(size, size);
    const px = new Uint32Array(img.data.buffer);
    const tones = SOIL.map((set) => set.map(([r, g, b]) => (255 << 24) | (b << 16) | (g << 8) | r));
    let tone = tones[0];
    for (let y = 0; y < size; y += 2) {
      for (let x = 0; x < size; x += 2) {
        const [wx, wy] = [cx * size + x, cy * size + y];
        if (x % 8 === 0) tone = tones[F.biome(w, Math.floor((wx + (y & 8 ? 4 : 0)) / 8) / 3, Math.floor(wy / 8) / 3)];
        const n = F.noise(w.seed, wx / 190, wy / 190, 40) * 0.62 + F.noise(w.seed, wx / 46, wy / 46, 41) * 0.38;
        const v = tone[Math.max(0, Math.min(3, Math.floor((n - 0.22) * 7 + ((x ^ y) & 2 ? 0.22 : -0.22))))]; // tramado
        const i = y * size + x;
        px[i] = v; px[i + 1] = v; px[i + size] = v; px[i + size + 1] = v;
      }
    }
    c.putImageData(img, 0, 0);
    for (let j = 0; j < CHUNK; j++) {
      for (let i = 0; i < CHUNK; i++) {
        const [tx, ty] = [cx * CHUNK + i, cy * CHUNK + j];
        const [x, y] = [i * T, j * T];
        const t = F.tile(w, tx, ty);
        const h = F.hash(w.seed, tx, ty, 50);
        if (t.lake) {
          c.fillStyle = '#2f8fb0'; c.fillRect(x, y, T, T);
          c.fillStyle = '#4db4cf'; if (h < 0.4) c.fillRect(x + 4 + Math.floor(h * 20), y + 8, 9, 2);
          const lake = (a, b) => F.tile(w, tx + a, ty + b).lake;
          c.fillStyle = '#27384a'; if (!lake(0, -1)) { c.fillRect(x, y, T, 5); c.fillStyle = '#7fdcec'; c.fillRect(x, y + 5, T, 2); }
          c.fillStyle = '#27384a'; if (!lake(-1, 0)) c.fillRect(x, y, 3, T);
          if (!lake(1, 0)) c.fillRect(x + T - 3, y, 3, T);
          if (!lake(0, 1)) c.fillRect(x, y + T - 3, T, 3);
        } else if (!t.ore && h < 0.1) { // matas, piedras y flores
          const [a, b] = [x + 5 + Math.floor(h * 100), y + 8];
          const zone = F.biome(w, tx, ty);
          if (zone && h < 0.08) { // cada clima tiene lo suyo
            if (zone === 1) { c.fillStyle = '#8ba4b8'; c.fillRect(a, b + 4, 8, 2); c.fillStyle = '#eef6fb'; c.fillRect(a, b, 8, 4); c.fillRect(a + 2, b - 2, 4, 2); } else if (zone === 2) { c.fillStyle = '#4f7a4c'; c.fillRect(a, b - 5, 3, 11); c.fillRect(a - 4, b - 2, 3, 4); c.fillRect(a - 2, b, 2, 2); c.fillRect(a + 4, b - 4, 3, 4); c.fillRect(a + 3, b - 1, 2, 2); c.fillStyle = '#86b06e'; c.fillRect(a, b - 5, 1, 11); } else { c.fillStyle = '#3a2747'; c.fillRect(a, b, 7, 6); c.fillStyle = '#c04fd8'; c.fillRect(a + 1, b - 3, 2, 6); c.fillRect(a + 4, b - 1, 2, 4); c.fillStyle = '#f2a8ff'; c.fillRect(a + 1, b - 3, 1, 3); }
          } else if (h < 0.055) { c.fillStyle = '#3f5f4d'; c.fillRect(a, b, 2, 6); c.fillRect(a + 4, b + 1, 2, 5); c.fillRect(a - 4, b + 2, 2, 4); c.fillStyle = '#8fb884'; c.fillRect(a, b - 2, 2, 3); c.fillRect(a + 4, b - 1, 2, 2); } else if (h < 0.08) { c.fillStyle = '#5b6b72'; c.fillRect(a, b, 7, 5); c.fillStyle = '#a7b6b8'; c.fillRect(a + 1, b, 5, 2); } else { c.fillStyle = '#4a6e55'; c.fillRect(a + 1, b + 3, 1, 4); c.fillStyle = h < 0.09 ? '#f4d873' : '#f0a5b8'; c.fillRect(a, b, 3, 3); }
        }
      }
    }
    ground.set(key, cv);
    return cv;
  }

  // ---------- Cintas ----------
  const angle = (d) => (d * Math.PI) / 2;
  function onBelt(e, l, lane, p) { // posición de un objeto, en casillas
    const side = lane ? -0.2 : 0.2; // el carril 0 va a la izquierda
    const [cx, cy, d] = [e.x + 0.5, e.y + 0.5, e.d];
    if (l.curve === null) return [cx + F.DX[d] * (p - 0.5) + F.DY[d] * side, cy + F.DY[d] * (p - 0.5) - F.DX[d] * side];
    const c = l.curve;
    const right = d === (c + 1) % 4;
    const r = 0.5 + (right ? side : -side);
    const a = (p * Math.PI) / 2;
    return [cx - F.DX[c] / 2 + F.DX[d] / 2 - F.DX[d] * Math.cos(a) * r + F.DX[c] * Math.sin(a) * r, cy - F.DY[c] / 2 + F.DY[d] / 2 - F.DY[d] * Math.cos(a) * r + F.DY[c] * Math.sin(a) * r];
  }

  function arm(e, power, front) {
    const long = e.k === 'brazolargo';
    const reach = F.BUILDS[e.k].reach;
    const [cx, cy] = [e.x * T + 12, e.y * T + 13];
    if (!front) {
      ctx.fillStyle = 'rgba(20,26,30,.35)'; ctx.fillRect(cx - 7, cy + 5, 15, 4);
      ctx.fillStyle = S.INK; ctx.fillRect(cx - 7, cy - 5, 14, 13);
      ctx.fillStyle = '#4b556b'; ctx.fillRect(cx - 6, cy - 4, 12, 8);
      ctx.fillStyle = '#8592a6'; ctx.fillRect(cx - 6, cy - 4, 12, 2);
      ctx.fillStyle = power > 0.05 ? '#7dff9a' : '#ff6a55'; ctx.fillRect(cx + 2, cy + 4, 3, 2);
      return;
    }
    const a = angle(e.d) + Math.PI - e.a * Math.PI;
    const len = reach * T * (0.82 + 0.18 * Math.abs(Math.cos(e.a * Math.PI)));
    const [hx, hy] = [cx + Math.cos(a) * len, cy + Math.sin(a) * len - 2];
    const [mx, my] = [(cx + hx) / 2, (cy + hy) / 2 - 7 - Math.sin(e.a * Math.PI) * 4];
    for (const [color, size] of [[S.INK, 5], [long ? '#e0533f' : '#e6b84e', 3]]) {
      ctx.strokeStyle = color; ctx.lineWidth = size; ctx.lineJoin = 'round';
      ctx.beginPath(); ctx.moveTo(cx, cy - 2); ctx.lineTo(mx, my); ctx.lineTo(hx, hy); ctx.stroke();
    }
    ctx.fillStyle = S.INK; ctx.fillRect(Math.round(hx) - 4, Math.round(hy) - 3, 8, 6);
    ctx.fillStyle = '#d5dce6'; ctx.fillRect(Math.round(hx) - 3, Math.round(hy) - 2, 6, 4);
    if (e.hold) ctx.drawImage(S.small(e.hold), Math.round(hx) - 7, Math.round(hy) - 4);
  }

  function machine(w, e, now, level) {
    const b = F.BUILDS[e.k];
    const [x, y] = [e.x * T, e.y * T];
    const size = b.size * T;
    const on = !!e.on;
    const { img, up } = S.machine(e.k, on ? Math.floor(now / 90) + e.id : 0, on);
    ctx.fillStyle = 'rgba(20,26,30,.32)';
    ctx.fillRect(x + 4, y + size - 3, size - 2, 6);
    ctx.drawImage(img, x, y - up);
    if (e.k === 'taladro') {
      const [sx, sy] = F.spout(e);
      const [ox, oy] = [Math.max(x + 1, Math.min(x + size - 9, sx * T + 8)), Math.max(y + 1, Math.min(y + size - 9, sy * T + 8))];
      ctx.fillStyle = S.INK; ctx.fillRect(ox - 1, oy - 1, 10, 10);
      ctx.save(); ctx.translate(ox + 4, oy + 4); ctx.rotate(angle(e.d)); ctx.fillStyle = '#ffe9a8'; ctx.beginPath(); ctx.moveTo(-3, -4); ctx.lineTo(4, 0); ctx.lineTo(-3, 4); ctx.fill(); ctx.restore();
    } else if (e.k === 'ensambladora' && e.make) {
      ctx.fillStyle = 'rgba(16,20,34,.82)'; ctx.fillRect(x + 24, y + 18, 24, 24);
      ctx.drawImage(S.small(e.make), x + 29, y + 23);
    } else if (e.k === 'torreta' || e.k === 'laser') {
      const g = e.k === 'laser' ? S.beamGun() : S.gun();
      ctx.save(); ctx.translate(x + 24, y + 22); ctx.rotate(e.aim ?? -Math.PI / 2); ctx.drawImage(g, -12 - (e.k === 'torreta' && e.p > 0.08 ? 3 : 0), -8); ctx.restore();
    } else if (e.k === 'plataforma') {
      const need = Object.entries(F.ROCKET);
      const full = need.reduce((n, [id, k]) => n + Math.min(1, (e.inv[id] || 0) / k), 0) / need.length;
      if (full > 0) { const r = S.rocket(); const h = Math.ceil(r.height * full); ctx.drawImage(r, 0, r.height - h, r.width, h, x + 40, y - 18 + r.height - h, r.width, h); }
    } else if (e.k === 'cofre') {
      const top = Object.entries(e.inv).sort((a, c) => c[1] - a[1])[0];
      if (top) ctx.drawImage(S.small(top[0]), x + 5, y);
    }
    if (on && Math.random() < 0.02 * (b.heat ? 1.6 : 0) && (e.k === 'horno' || e.k === 'generador')) add('smoke', x + (e.k === 'horno' ? 24 : 36), y + 4, { life: 1.6 });
    if (on && e.k === 'taladro' && Math.random() < 0.03) add('dust', x + 10 + Math.random() * 28, y + 30, { life: 0.5 });
    // Aviso: sin electricidad, sin combustible o sin mineral
    const why = F.trouble(w, e, level);
    if (why && now % 1200 < 800) {
      const [cx, cy] = [Math.round(x + size / 2), Math.round(y + size / 2 - 4)];
      ctx.fillStyle = S.INK; ctx.fillRect(cx - 8, cy - 9, 16, 18);
      ctx.fillStyle = why === 'energia' ? '#ffd447' : '#ff6a55'; ctx.fillRect(cx - 7, cy - 8, 14, 16);
      ctx.fillStyle = S.INK;
      if (why === 'energia') { ctx.fillRect(cx, cy - 6, 3, 5); ctx.fillRect(cx - 3, cy - 2, 6, 3); ctx.fillRect(cx - 3, cy + 1, 3, 5); } else { ctx.fillRect(cx - 1, cy - 5, 3, 7); ctx.fillRect(cx - 1, cy + 3, 3, 3); }
    }
  }
  function health(e, x, y, wide, max) {
    if (e.hp >= max || e.hp <= 0) return;
    ctx.fillStyle = S.INK; ctx.fillRect(x - 1, y - 1, wide + 2, 5);
    ctx.fillStyle = e.hp / max > 0.4 ? '#7ddc6a' : '#ff5a4a'; ctx.fillRect(x, y, Math.max(1, Math.round((wide * e.hp) / max)), 3);
  }

  // o: { cam: {x,y} en casillas, zoom, hero: opciones de la mascota, ghost, hover, now, dt }
  function frame(out, w, o) {
    const { now, dt, zoom } = o;
    const [W, H] = [Math.ceil(out.width / zoom), Math.ceil(out.height / zoom)];
    if (back.width !== W || back.height !== H) { back.width = W; back.height = H; }
    const [ox, oy] = [Math.round(o.cam.x * T - W / 2), Math.round(o.cam.y * T - H / 2)];
    ctx.setTransform(1, 0, 0, 1, -ox, -oy);
    ctx.imageSmoothingEnabled = false;
    F.refresh(w);
    const v = F.view(w);
    const size = CHUNK * T;
    for (let cy = Math.floor(oy / size); cy * size < oy + H; cy++) for (let cx = Math.floor(ox / size); cx * size < ox + W; cx++) ctx.drawImage(soil(w, cx, cy), cx * size, cy * size);
    const [x0, y0, x1, y1] = [Math.floor(ox / T), Math.floor(oy / T), Math.ceil((ox + W) / T), Math.ceil((oy + H) / T)];
    for (let y = y0; y < y1; y++) {
      for (let x = x0; x < x1; x++) {
        const t = F.tile(w, x, y);
        if (t.lake) { if ((x * 7 + y * 3 + Math.floor(now / 700)) % 11 === 0) { ctx.fillStyle = '#a5ecf6'; ctx.fillRect(x * T + 6, y * T + 14, 8, 1); } continue; }
        if (!t.ore) continue;
        const left = F.oreLeft(w, x, y);
        if (left) ctx.drawImage(S.oreTile(t.ore, left < 60 ? 0 : left < 200 ? 1 : 2, (x * 7 + y * 13) & 7), x * T, y * T);
      }
    }

    const seen = w.ents.filter((e) => { const s = F.BUILDS[e.k].size; return e.x + s >= x0 - 1 && e.x <= x1 && e.y + s >= y0 - 1 && e.y <= y1 + 1; });
    const belts = seen.filter(F.isBelt);
    const lanes = [];
    for (const e of belts) {
      const l = v.link.get(e);
      const [x, y] = [e.x * T, e.y * T];
      const f = Math.floor((w.t * F.BUILDS[e.k].belt * T) % 12);
      if (e.k === 'repartidor') continue;
      const shape = l.curve === null ? 0 : e.d === (l.curve + 1) % 4 ? 1 : -1;
      if (shape) { ctx.fillStyle = 'rgba(20,26,30,.25)'; }
      ctx.drawImage(S.belt(e.k === 'cintarapida', shape, e.d, f), x, y);
      for (let n = 0; n < 2; n++) for (const it of e.lanes[n]) if (!l.tunnel || (l.tunnel.out ? it.p > 0.55 : it.p < 0.45 && l.tunnel.mate) || (!l.tunnel.out && !l.tunnel.mate)) lanes.push([it.i, onBelt(e, l, n, l.tunnel && !l.tunnel.out && l.tunnel.mate ? it.p : it.p)]);
    }
    for (const [id, [x, y]] of lanes) ctx.drawImage(S.small(id), Math.round(x * T) - 7, Math.round(y * T) - 7);
    for (const e of belts) {
      if (e.k === 'repartidor') ctx.drawImage(S.machine('repartidor').img, e.x * T, e.y * T);
      else if (e.k === 'tunel') { const out2 = v.link.get(e).tunnel.out; const d = out2 ? (e.d + 2) % 4 : e.d; const [cx, cy] = [e.x * T, e.y * T]; const im = S.turned('tunel', d); // solo tapa la mitad de adentro
        const [hx, hy] = [F.DX[d], F.DY[d]];
        ctx.drawImage(im, hx > 0 ? 10 : 0, hy > 0 ? 10 : 0, hx ? 14 : 24, hy ? 14 : 24, cx + (hx > 0 ? 10 : 0), cy + (hy > 0 ? 10 : 0), hx ? 14 : 24, hy ? 14 : 24); }
    }

    // Lo que tiene altura, de atrás hacia adelante
    const level = (e) => v.netOf.get(e)?.level || 0;
    const list = [];
    for (const e of seen) {
      if (F.isBelt(e)) continue;
      const base = e.y + F.BUILDS[e.k].size;
      list.push([base, () => { if (F.BUILDS[e.k].reach) arm(e, level(e), false); else machine(w, e, now, level(e)); }]);
    }
    for (const n of F.nestsNear(w, o.cam.x, o.cam.y, (W + H) / T)) {
      list.push([n.y + 1, () => {
        ctx.drawImage(S.nest(Math.floor(now / 500)), Math.round(n.x * T) - 38, Math.round(n.y * T) - 42);
        const hp = w.broken[n.id];
        if (hp) health({ hp }, Math.round(n.x * T) - 24, Math.round(n.y * T) - 50, 48, F.nestMax(n));
      }]);
    }
    for (const r of F.relicsNear(w, o.cam.x, o.cam.y, (W + H) / T)) list.push([r.y + 0.4, () => { ctx.fillStyle = 'rgba(20,26,30,.35)'; ctx.fillRect(Math.round(r.x * T) - 9, Math.round(r.y * T) + 9, 20, 4); ctx.drawImage(S.relic(Math.floor(now / 260) % 3), Math.round(r.x * T) - 14, Math.round(r.y * T) - 15); }]);
    for (const f of w.foes) {
      if (f.x < x0 - 2 || f.x > x1 + 2 || f.y < y0 - 2 || f.y > y1 + 2) continue;
      list.push([f.y + 0.4, () => {
        const s = Villains.get(f.id, Math.floor(now / 190) + f.key);
        const [x, y] = [Math.round(f.x * T), Math.round(f.y * T + Math.sin(now / 150 + f.key) * 1.5)];
        ctx.fillStyle = 'rgba(20,20,30,.35)'; ctx.fillRect(x - s.w / 3, Math.round(f.y * T) + s.h / 2 - 4, (s.w * 2) / 3, 4);
        ctx.drawImage(f.hit > 0 && now % 160 < 60 ? s.flash : s.img, x - s.w / 2, y - s.h / 2 - 2);
        health(f, x - 12, y - s.h / 2 - 7, 24, f.max || F.FOES[f.id].hp);
      }]);
    }
    const h = w.hero;
    list.push([h.y + 0.3, () => {
      const [x, y] = [Math.round(h.x * T), Math.round(h.y * T)];
      ctx.fillStyle = 'rgba(20,26,30,.35)'; ctx.fillRect(x - 9, y + 6, 18, 4);
      Art.drawPet(ctx, x - 16, y - 23, o.hero);
      health(h, x - 12, y - 28, 24, 100);
    }]);
    list.sort((a, b) => a[0] - b[0]);
    for (const [, draw] of list) draw();
    for (const e of seen) if (F.BUILDS[e.k].reach) arm(e, level(e), true);
    for (const e of seen) { const b = F.BUILDS[e.k]; health(e, e.x * T + 2, e.y * T - 4, b.size * T - 4, b.hp || 120); }

    // Cables eléctricos
    ctx.lineWidth = 1;
    for (const [a, b] of v.wires) {
      const [ax, ay, bx, by] = [a.x * T + 12, a.y * T - 9, b.x * T + 12, b.y * T - 9];
      if (Math.max(ax, bx) < ox || Math.min(ax, bx) > ox + W || Math.max(ay, by) < oy || Math.min(ay, by) > oy + H) continue;
      for (const [c, k] of [['rgba(26,28,42,.55)', 1], ['#e08a4a', 0]]) { ctx.strokeStyle = c; ctx.beginPath(); ctx.moveTo(ax, ay + k); ctx.quadraticCurveTo((ax + bx) / 2, (ay + by) / 2 + 9 + k, bx, by + k); ctx.stroke(); }
    }

    if (h.digAt) { // picando
      const [x, y] = [h.digAt.x * T, h.digAt.y * T];
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.strokeRect(x + 1, y + 1, T - 2, T - 2);
      ctx.fillStyle = S.INK; ctx.fillRect(x + 2, y - 7, 20, 5); ctx.fillStyle = '#ffd447'; ctx.fillRect(x + 3, y - 6, Math.round(18 * h.digAt.p), 3);
      if (Math.random() < 0.25) add('dust', x + 12, y + 12, { life: 0.4 });
    }
    if (o.ghost) ghost(w, o.ghost, seen);
    else if (o.hover) {
      const e = o.hover;
      const s = F.BUILDS[e.k].size * T;
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.strokeRect(e.x * T - 1, e.y * T - 1, s + 2, s + 2);
      if (e.k === 'poste') cover(e.x, e.y);
      if (e.k === 'torreta') ring(e.x + 1, e.y + 1, F.BUILDS.torreta.range);
    }

    shots = shots.filter((s) => (s.t += dt) < 0.09);
    for (const s of shots) { ctx.strokeStyle = s.t2 === 'spit' ? '#d46bff' : s.laser ? '#5ff2ff' : '#fff3b0'; ctx.lineWidth = s.laser ? 3 : 2; ctx.beginPath(); ctx.moveTo(s.x * T, s.y * T - 4); ctx.lineTo(s.tx * T, s.ty * T); ctx.stroke(); }
    for (let i = sparks.length - 1; i >= 0; i--) {
      const p = sparks[i];
      if ((p.t += dt) > p.life) { sparks.splice(i, 1); continue; }
      const k = p.t / p.life;
      p.x += p.vx * dt; p.y += p.vy * dt;
      ctx.globalAlpha = 1 - k;
      if (p.kind === 'smoke') { ctx.fillStyle = '#d9dcdf'; const r = 3 + k * 7; ctx.fillRect(Math.round(p.x - r / 2), Math.round(p.y - r / 2), Math.round(r), Math.round(r)); }
      else if (p.kind === 'text') { ctx.font = '15px Jersey'; ctx.textAlign = 'center'; ctx.fillStyle = S.INK; ctx.fillText(p.text, Math.round(p.x) + 1, Math.round(p.y) + 1); ctx.fillStyle = p.color || '#fff'; ctx.fillText(p.text, Math.round(p.x), Math.round(p.y)); }
      else if (p.kind === 'rocket') { ctx.globalAlpha = 1; const rise = p.t ** 2 * 38; ctx.drawImage(S.rocket(), p.x - 20, p.y - rise - 75); for (let n = 0; n < 5; n++) { ctx.fillStyle = n % 2 ? '#ffcf5c' : '#ff7a3c'; ctx.fillRect(p.x - 6 + n * 2, p.y - rise + 3, 5, 10 + Math.random() * 26); } }
      else { ctx.fillStyle = p.color || '#cbb893'; ctx.fillRect(Math.round(p.x), Math.round(p.y), 2, 2); }
      ctx.globalAlpha = 1;
    }
    if (o.mark) marker(o.mark, ox, oy, W, H, now, '#ffd447');
    // Flecha roja hacia el ataque que todavía no se ve
    let near = null;
    for (const f of w.foes) if (!f.home) { const d = Math.hypot(f.x - h.x, f.y - h.y); if (!near || d < near.d) near = { x: f.x, y: f.y, d }; }
    if (near && (near.x < x0 || near.x > x1 || near.y < y0 || near.y > y1)) marker(near, ox, oy, W, H, now, '#ff5a4a');
    const c = out.getContext('2d', { alpha: false });
    c.imageSmoothingEnabled = false;
    c.drawImage(back, 0, 0, W * zoom, H * zoom);
  }

  // Señala una casilla; si está fuera de la pantalla, apunta hacia ella desde el borde.
  function marker(p, ox, oy, W, H, now, color) {
    const size = (p.size || 1) * T;
    const [tx, ty] = [p.x * T + size / 2, p.y * T];
    const pad = [40, 80, 40, 60]; // deja libres los paneles
    const out = tx < ox + 8 || tx > ox + W - 8 || ty < oy + 16 || ty > oy + H - 50;
    let [x, y, a] = [tx, ty - 6 + Math.sin(now / 160) * 3, Math.PI / 2];
    if (out) {
      a = Math.atan2(ty - oy - H / 2, tx - ox - W / 2);
      const k = Math.min((W / 2 - pad[0]) / Math.max(0.01, Math.abs(Math.cos(a))), (H / 2 - pad[1]) / Math.max(0.01, Math.abs(Math.sin(a))));
      x = ox + W / 2 + Math.cos(a) * (k + Math.sin(now / 160) * 3); y = oy + H / 2 + Math.sin(a) * (k + Math.sin(now / 160) * 3);
    }
    ctx.save(); ctx.translate(Math.round(x), Math.round(y)); ctx.rotate(a);
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-11, -9); ctx.lineTo(-11, -4); ctx.lineTo(-22, -4); ctx.lineTo(-22, 4); ctx.lineTo(-11, 4); ctx.lineTo(-11, 9); ctx.closePath();
    ctx.strokeStyle = S.INK; ctx.lineWidth = 3; ctx.stroke(); ctx.fillStyle = color; ctx.fill(); ctx.restore();
    if (!out && color === '#ffd447') { ctx.strokeStyle = color; ctx.lineWidth = 2; ctx.strokeRect(p.x * T, p.y * T, size, size); }
  }

  function cover(x, y) { const n = F.BUILDS.poste.cover; ctx.fillStyle = 'rgba(120,200,255,.2)'; ctx.fillRect((x - n) * T, (y - n) * T, (n * 2 + 1) * T, (n * 2 + 1) * T); ctx.strokeStyle = 'rgba(160,220,255,.8)'; ctx.lineWidth = 1; ctx.strokeRect((x - n) * T + 0.5, (y - n) * T + 0.5, (n * 2 + 1) * T - 1, (n * 2 + 1) * T - 1); }
  function ring(x, y, r) { ctx.fillStyle = 'rgba(255,120,90,.12)'; ctx.strokeStyle = 'rgba(255,170,140,.8)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(x * T, y * T, r * T, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); }
  function ghost(w, { k, x, y, d, ok }, seen) {
    const b = F.BUILDS[k];
    if (k === 'laser') ring(x + 1, y + 1, b.range);
    if (b.use || k === 'poste' || k === 'generador' || k === 'panel') for (const e of seen) if (e.k === 'poste') cover(e.x, e.y); // hasta dónde llega la luz
    if (k === 'poste') cover(x, y);
    if (k === 'torreta') ring(x + 1, y + 1, b.range);
    const s = b.size * T;
    ctx.globalAlpha = 0.72;
    if (k === 'cinta' || k === 'cintarapida') ctx.drawImage(S.belt(k === 'cintarapida', 0, d, 0), x * T, y * T);
    else if (k === 'tunel') ctx.drawImage(S.turned(k, d), x * T, y * T);
    else if (b.reach) { const e = { k, x, y, d, a: 1 }; arm(e, 1, false); arm(e, 1, true); }
    else { const { img, up } = S.machine(k, 0, false); ctx.drawImage(img, x * T, y * T - up); }
    ctx.globalAlpha = 1;
    ctx.fillStyle = ok ? 'rgba(125,255,154,.25)' : 'rgba(255,70,60,.45)'; ctx.fillRect(x * T, y * T, s, s);
    ctx.strokeStyle = ok ? '#7dff9a' : '#ff5a4a'; ctx.lineWidth = 2; ctx.strokeRect(x * T, y * T, s, s);
    const mark = (tx, ty, color) => { ctx.strokeStyle = color; ctx.strokeRect(tx * T + 3, ty * T + 3, T - 6, T - 6); };
    if (b.reach) { mark(x - F.DX[d] * b.reach, y - F.DY[d] * b.reach, '#ffcf5c'); mark(x + F.DX[d] * b.reach, y + F.DY[d] * b.reach, '#7dff9a'); }
    if (k === 'taladro') { const [sx, sy] = F.spout({ x, y, d }); mark(sx, sy, '#7dff9a'); ctx.strokeStyle = 'rgba(255,233,168,.7)'; ctx.strokeRect((x - 1) * T, (y - 1) * T, 4 * T, 4 * T); }
  }

  function react(events) {
    for (const e of events) {
      if (e.t === 'shot' || e.t === 'spit') shots.push({ ...e, t2: e.t, t: 0 });
      if (e.t === 'boom') for (let i = 0; i < 26; i++) add(i % 2 ? 'spark' : 'smoke', e.x * T, e.y * T, { vx: (Math.random() - 0.5) * 220, vy: (Math.random() - 0.5) * 200, color: i % 3 ? '#ffb04a' : '#ff6a3c', life: 0.7 });
      if (e.t === 'loot') Object.entries(e.items).forEach(([id, n], i) => add('text', e.x * T, e.y * T - 10 - i * 14, { text: `+${n} ${F.ITEMS[id].name}`, vx: 0, life: 2, color: '#ffe08a' }));
      if (e.t === 'die' || e.t === 'nest' || e.t === 'broken') for (let i = 0; i < (e.t === 'nest' ? 40 : 10); i++) add('spark', e.x * T, e.y * T, { vx: (Math.random() - 0.5) * 130, vy: (Math.random() - 0.7) * 120, color: e.t === 'broken' ? '#aab3c4' : i % 2 ? '#d05a86' : '#ff8a4a', life: 0.6 });
      if (e.t === 'dug') add('text', e.x * T + 12, e.y * T, { text: `+1 ${F.ITEMS[e.id].name}`, vx: 0, life: 0.9 });
    }
  }
  const launch = (e) => { const c = F.mid(e); sparks.push({ kind: 'rocket', x: c.x * T, y: c.y * T + 14, t: 0, life: 4.5, vx: 0, vy: 0 }); for (let i = 0; i < 40; i++) add('smoke', c.x * T, c.y * T + 20, { vx: (Math.random() - 0.5) * 130, vy: (Math.random() - 0.5) * 30, life: 2.5 }); };

  // Mapa grande: minerales, lagos, fábrica y nidos alrededor de la mascota.
  function atlas(cv, w, reach) {
    const c = cv.getContext('2d');
    const img = c.createImageData(cv.width, cv.height);
    const COLOR = { silicio: [160, 184, 226], cobre: [236, 140, 84], carbon: [28, 30, 42], cuarzo: [206, 156, 250], oro: [255, 208, 60] };
    const k = (reach * 2) / cv.width;
    const [x0, y0] = [Math.floor(w.hero.x - reach), Math.floor(w.hero.y - (cv.height * k) / 2)];
    for (let y = 0; y < cv.height; y++) {
      for (let x = 0; x < cv.width; x++) {
        const [tx, ty] = [Math.floor(x0 + x * k), Math.floor(y0 + y * k)];
        const t = F.tile(w, tx, ty);
        const [r, g, b] = t.lake ? [62, 158, 188] : t.ore ? COLOR[t.ore] : SOIL[F.biome(w, tx, ty)][1];
        img.data.set([r, g, b, 255], (y * cv.width + x) * 4);
      }
    }
    c.putImageData(img, 0, 0);
    const dot = (x, y, s, color) => { c.fillStyle = color; c.fillRect(Math.round((x - x0) / k - s / 2), Math.round((y - y0) / k - s / 2), s, s); };
    for (const e of w.ents) dot(e.x + 0.5, e.y + 0.5, Math.max(1, Math.round(F.BUILDS[e.k].size / k)), F.isBelt(e) ? '#ffd447' : '#ffffff');
    for (const n of F.nestsNear(w, w.hero.x, w.hero.y, reach * 1.5)) { dot(n.x, n.y, 8, S.INK); dot(n.x, n.y, 6, '#ff4a4a'); }
    for (const r of F.relicsNear(w, w.hero.x, w.hero.y, reach * 1.5)) { dot(r.x, r.y, 6, S.INK); dot(r.x, r.y, 4, '#fff3a0'); }
    for (const f of w.foes) dot(f.x, f.y, 2, '#ff9a8a');
    dot(w.hero.x, w.hero.y, 9, S.INK); dot(w.hero.x, w.hero.y, 7, '#7dff9a');
  }
  const forget = () => { ground.clear(); sparks.length = 0; shots = []; };

  globalThis.Draw = { frame, react, launch, atlas, forget };
})();
