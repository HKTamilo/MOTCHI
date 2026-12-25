// Cada juego recibe { play, hud, pet, end } y devuelve una función que lo detiene.
(() => {
  const FOODS = Object.keys(Catalog.FOODS);

  // Fondo de la lluvia: una ciudad de noche, dibujada una sola vez.
  function city(W, H) {
    const g = new Art.Grid(W, H);
    ['#141a44', '#1c2459', '#27306d', '#363f82', '#4b5298', '#6b64a8', '#9474ae'].forEach((c, i) => g.rect(0, i * 11, W, 12, c));
    for (let i = 0; i < 40; i++) g.set((i * 47) % W, (i * 19) % 44, i % 5 ? '#8f98d4' : '#ffffff');
    g.ellipse(108, 14, 7, 7, ['#ffffff', '#fff3c9', '#e6cf9a']); g.ellipse(106, 13, 1.5, 1.5, '#e6cf9a'); g.ellipse(111, 17, 1, 1, '#e6cf9a');
    [[0, 16, 26, '#343a78'], [18, 12, 34, '#343a78'], [34, 18, 22, '#343a78'], [56, 11, 38, '#343a78'], [72, 20, 24, '#343a78'], [96, 13, 33, '#343a78'], [112, 16, 21, '#343a78'], [6, 14, 15, '#232858'], [26, 16, 19, '#232858'], [48, 14, 14, '#232858'], [66, 14, 20, '#232858'], [86, 18, 13, '#232858'], [106, 12, 18, '#232858']].forEach(([x, w, h, c], n) => {
      g.rect(x, H - 7 - h, w, h, c);
      for (let y = 3; y < h - 2; y += 4) for (let k = 2; k < w - 2; k += 4) if ((x + y * 3 + k * 5 + n) % 4 === 0) g.rect(x + k, H - 7 - h + y, 2, 2, n % 2 ? '#ffd98a' : '#c9a6e8');
    });
    g.rect(0, H - 7, W, 7, '#7c2340'); g.rect(0, H - 7, W, 1, '#ffe3a3'); g.rect(0, H - 6, W, 1, '#d9a94e');
    for (let x = 0; x < W; x += 8) g.rect(x, H - 5, 4, 5, '#97304f');
    return g.canvas();
  }

  function lluvia({ play, hud, pet, end }) {
    const W = 128;
    const H = 84;
    const cv = Object.assign(document.createElement('canvas'), { width: W * 4, height: H * 4 });
    play.append(cv);
    const ctx = cv.getContext('2d');
    ctx.scale(4, 4);
    ctx.imageSmoothingEnabled = false;
    const back = city(W, H);
    const pops = [];
    const keys = new Set();
    let x = W / 2;
    let things = [];
    let score = 0;
    let lives = 3;
    let clock = 0;
    let nextDrop = 0.4;
    let last = performance.now();
    let raf;

    const move = (e) => {
      const r = cv.getBoundingClientRect();
      const scale = Math.min(r.width / W, r.height / H); // object-fit: contain deja márgenes
      x = (e.clientX - r.left - (r.width - W * scale) / 2) / scale;
    };
    const down = (e) => keys.add(e.key);
    const up = (e) => keys.delete(e.key);
    cv.addEventListener('pointermove', move);
    addEventListener('keydown', down);
    addEventListener('keyup', up);

    function stop() {
      cancelAnimationFrame(raf);
      removeEventListener('keydown', down);
      removeEventListener('keyup', up);
    }

    function loop(now) {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      clock += dt;
      const dir = (keys.has('ArrowRight') ? 1 : 0) - (keys.has('ArrowLeft') ? 1 : 0);
      x = Math.max(12, Math.min(W - 12, x + dir * 110 * dt));

      nextDrop -= dt;
      if (nextDrop <= 0) {
        const bad = Math.random() < 0.22 + Math.min(0.2, clock / 200);
        things.push({ icon: bad ? 'malo' : FOODS[Math.floor(Math.random() * FOODS.length)], bad, x: 4 + Math.random() * (W - 18), y: -10, v: 26 + clock * 0.9 + Math.random() * 14 });
        nextDrop = Math.max(0.28, 0.85 - clock * 0.012);
      }
      things = things.filter((t) => {
        t.y += t.v * dt;
        const caught = t.y > H - 37 && t.y < H - 11 && Math.abs(t.x + 5 - x) < 13;
        if (caught) { t.bad ? lives-- : score++; pops.push({ x: t.x + 2, y: t.y, born: now, icon: t.bad ? 'malo' : 'brillo', bad: t.bad }); }
        return !caught && t.y < H;
      });
      hud(`${score} puntos`, `Vidas: ${Math.max(0, lives)}`, `${Math.max(0, Math.ceil(45 - clock))} s`);

      ctx.drawImage(back, 0, 0);
      for (const t of things) {
        const lean = Math.sin((t.y + t.x) / 9) * 0.22;
        ctx.save(); ctx.translate(t.x + 6, t.y + 6); ctx.rotate(lean); Art.drawIcon(ctx, t.icon, -6, -6, 1.2); ctx.restore();
      }
      Art.drawPet(ctx, x - 16, H - 37, { ...pet(), mood: lives < 2 ? 'sad' : 'calm', walking: true, frame: Math.floor(now / 160), dir: 1 });
      for (const p of pops.splice(0)) { // lo atrapado salta
        const age = (now - p.born) / 420;
        if (age > 1) continue;
        pops.push(p);
        ctx.fillStyle = p.bad ? '#ff5a6e' : '#fff0a0';
        for (let i = 0; i < 7; i++) ctx.fillRect(Math.round(p.x + 4 + Math.cos(i * 0.9) * age * 13), Math.round(p.y + 6 + Math.sin(i * 0.9) * age * 13), 1.5, 1.5);
      }
      if (lives <= 0 || clock >= 45) {
        stop();
        end(score);
      } else {
        raf = requestAnimationFrame(loop);
      }
    }
    raf = requestAnimationFrame(loop);
    return stop;
  }

  const shuffle = (a) => {
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };

  function memoria({ play, hud, end }) {
    const icons = shuffle(Object.keys(Catalog.ITEMS)).slice(0, 8);
    const deck = shuffle([...icons, ...icons]);
    const grid = document.createElement('div');
    grid.className = 'cards';
    let open = [];
    let tries = 0;
    let found = 0;
    let timer;
    const show = () => hud(`${found} de 8 parejas`, `${tries} intentos`);

    deck.forEach((id, i) => {
      const card = document.createElement('button');
      card.className = 'card';
      const label = `Carta ${i + 1}`;
      const close = () => {
        card.replaceChildren();
        card.classList.remove('open');
        card.setAttribute('aria-label', label);
      };
      close();
      card.onclick = () => {
        if (open.length === 2 || card.classList.contains('open')) return;
        card.classList.add('open');
        card.setAttribute('aria-label', `${label}: ${Catalog.ITEMS[id].name}`);
        card.replaceChildren(iconCanvas(id, 5));
        open.push({ id, card, close });
        if (open.length < 2) return;
        tries++;
        if (open[0].id === open[1].id) {
          open.forEach((o) => o.card.classList.add('done'));
          open = [];
          found++;
          if (found === 8) timer = setTimeout(() => end(Math.max(4, 44 - (tries - 8) * 2)), 600);
        } else {
          timer = setTimeout(() => { open.forEach((o) => o.close()); open = []; }, 750);
        }
        show();
      };
      grid.append(card);
    });
    play.append(grid);
    show();
    return () => clearTimeout(timer);
  }

  function eco({ play, hud, end }) {
    const colors = ['#ff7a66', '#ffd04a', '#6fd47c', '#6db8ff'];
    const notes = [262, 330, 392, 523];
    const audio = new AudioContext();
    const box = document.createElement('div');
    box.className = 'pads';
    const seq = [];
    const timers = [];
    let at = 0;
    let listening = false;
    const later = (fn, ms) => timers.push(setTimeout(fn, ms));

    function flash(i, ms = 320) {
      pads[i].classList.add('lit');
      later(() => pads[i].classList.remove('lit'), ms);
      const osc = audio.createOscillator();
      const vol = audio.createGain();
      osc.type = 'triangle';
      osc.frequency.value = notes[i];
      vol.gain.setValueAtTime(0.12, audio.currentTime);
      vol.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + ms / 1000);
      osc.connect(vol).connect(audio.destination);
      osc.start();
      osc.stop(audio.currentTime + ms / 1000);
    }

    function round() {
      listening = false;
      at = 0;
      seq.push(Math.floor(Math.random() * 4));
      hud(`Ronda ${seq.length}`, 'Mira');
      const gap = Math.max(260, 560 - seq.length * 25);
      seq.forEach((p, i) => later(() => flash(p, gap * 0.65), 500 + i * gap));
      later(() => { listening = true; hud(`Ronda ${seq.length}`, 'Tu turno'); }, 500 + seq.length * gap);
    }

    function press(i) {
      if (!listening) return;
      flash(i, 200);
      if (i !== seq[at]) {
        listening = false;
        hud(`Ronda ${seq.length}`, 'Era otra');
        flash(seq[at], 700);
        later(() => end((seq.length - 1) * 4), 1100);
      } else if (++at === seq.length) {
        listening = false;
        later(round, 500);
      }
    }

    const pads = colors.map((c, i) => {
      const b = document.createElement('button');
      b.className = 'pad';
      b.append(Object.assign(document.createElement('span'), { textContent: i + 1 }));
      b.setAttribute('aria-label', `Color ${i + 1}`);
      b.style.setProperty('--c', c);
      b.onclick = () => press(i);
      box.append(b);
      return b;
    });
    const key = (e) => { if (e.key >= '1' && e.key <= '4' && !e.repeat) press(e.key - 1); };
    addEventListener('keydown', key);
    play.append(box);
    round();
    return () => {
      timers.forEach(clearTimeout);
      removeEventListener('keydown', key);
      audio.close();
    };
  }

  function iconCanvas(id, scale = 4) {
    const cv = Object.assign(document.createElement('canvas'), { width: 20, height: 20 });
    cv.style.width = cv.style.height = `${10 * scale}px`;
    Art.drawIcon(cv.getContext('2d'), id, 0, 0, 2);
    return cv;
  }

  globalThis.Games = { lluvia, memoria, eco };
  globalThis.iconCanvas = iconCanvas;
})();
