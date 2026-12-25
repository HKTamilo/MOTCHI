const { app, BrowserWindow, Menu, Tray, ipcMain, nativeImage, powerMonitor, safeStorage, screen } = require('electron');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const aiModule = require('./ai');
const mcpModule = require('./mcp');
const C = require('./core/catalog');
const pet = require('./core/pet');
const voice = require('./core/voice');
const store = require('./store');
// src/local no se publica: si existe, las ventanas también cargan su mascota inicial.
const PAGE = fs.existsSync(path.join(__dirname, 'local', 'mascota.js')) ? { query: { local: '1' } } : {};

if (process.env.BYTEPET_DATA) app.setPath('userData', process.env.BYTEPET_DATA);

const W = 240;
const H = 224;
// Zona de la ventana flotante donde está el cuerpo; el resto deja pasar los clics.
const BODY = { x: 0, y: 0, w: 0, h: 0 };
function applySize() {
  const px = state.settings.size;
  BODY.w = 28 * px;
  BODY.h = 25 * px;
  BODY.x = (W - BODY.w) / 2;
  BODY.y = H - BODY.h;
}
const FRAME_MS = 33;
const CLICK_SLOP = 5;
const GRIP = 12; // margen extra para agarrarla: chica y en movimiento es difícil acertarle

let state;
let disk;
let petWin;
let homeWin;
let hotelWin;
let machineWin;
let chatWin;
let arenaWin;
let factoryWin;
let ai;
let mcp;
let tray;
let quitting = false;
let lastSaved = 0;
let nextChat = 0;

// ---------- Estado ----------
function broadcast(channel, data) {
  for (const win of [petWin, homeWin, hotelWin, machineWin, arenaWin, factoryWin]) if (win && !win.isDestroyed()) win.webContents.send(channel, data);
}

// Lo que ven las ventanas: la partida más el avance de misiones y logros.
const view = () => ({ ...state, goals: pet.goals(state) });

function save() {
  lastSaved = Date.now();
  try {
    disk.save(state);
  } catch (err) {
    console.error('No se pudo guardar:', err);
  }
}

function emit(events) {
  events.forEach((event, i) => setTimeout(() => broadcast('event', event), i * 2600));
}

function perform(action, payload) {
  const { events, ...result } = pet.act(state, action, payload, Date.now());
  if (!result.error) save();
  broadcast('state', view());
  emit(events);
  return result;
}

function heartbeat() {
  const now = Date.now();
  const events = pet.tick(state, now);
  broadcast('state', view());
  emit(events);
  if (events.length || now - lastSaved > 60e3) save();
  if (now > nextChat) {
    const canTalk = !state.settings.quiet && !state.asleep && !state.explore && state.form !== 'egg';
    if (nextChat && canTalk && !events.length) {
      emit([{ say: voice.chatter(state, pet.dominant(state), now, Math.random) }]);
    }
    nextChat = now + (4 + Math.random() * 5) * 60e3;
  }
}

// ---------- Mascota en el escritorio ----------
const body = { x: 0, y: 0, vx: 0, vy: 0, trail: [], dir: 1, mode: 'fall', target: 0, until: 0, grab: null };
let lastMotion = '';
let clickThrough = true;

function area() {
  return screen.getDisplayNearestPoint({ x: Math.round(body.x + W / 2), y: Math.round(body.y + H / 2) }).workArea;
}

// Hay pantalla en ese punto: sirve para saber si puede pasar de un monitor a otro.
const onScreen = (x, y) => screen.getAllDisplays().some(({ bounds: b }) => x >= b.x && x < b.x + b.width && y >= b.y && y < b.y + b.height);

function step() {
  stepHotel();
  if (!petWin || petWin.isDestroyed() || !petWin.isVisible()) return;
  const now = Date.now();
  const cursor = screen.getCursorScreenPoint();
  const wa = area();
  const floor = wa.y + wa.height - H;
  const minX = wa.x - BODY.x;
  const maxX = wa.x + wa.width - BODY.x - BODY.w;
  const gapX = Math.abs(cursor.x - body.x - W / 2);
  const gapY = Math.abs(cursor.y - body.y - BODY.y - BODY.h / 2);
  const attended = gapX < BODY.w / 2 + 45 && gapY < BODY.h / 2 + 45; // te espera si acercas el cursor
  const still = attended || !!chatWin || state.asleep || state.form === 'egg' || state.explore;

  if (body.grab) {
    const moved = Math.hypot(cursor.x - body.grab.startX, cursor.y - body.grab.startY);
    if (moved > CLICK_SLOP) body.mode = 'held';
    if (body.mode === 'held') {
      body.x = cursor.x - body.grab.dx;
      body.y = cursor.y - body.grab.dy;
      body.trail = [...body.trail, { x: body.x, y: body.y }].slice(-4);
    }
  } else if (Math.abs(body.y - floor) > 1) {
    body.mode = 'fall';
    if (body.vx) { // la lanzaste: vuela, cruza al monitor de al lado o rebota en el borde
      const nx = body.x + body.vx;
      const edge = nx + W / 2 + (Math.sign(body.vx) * BODY.w) / 2;
      if (onScreen(edge, Math.min(body.y + H - 2, floor + H - 2))) body.x = nx;
      else body.vx *= -0.4;
      body.vx = Math.abs(body.vx) < 0.5 ? 0 : body.vx * 0.985;
    } else body.x = Math.max(minX, Math.min(maxX, body.x));
    if (body.y > floor) {
      body.y = floor; // la barra de tareas o la pantalla cambió de tamaño
      body.vy = 0;
    } else {
      body.vy += 1.8;
      body.y = Math.min(floor, body.y + body.vy);
    }
  } else {
    body.y = floor;
    body.vx = 0;
    body.vy = 0;
    if (body.mode === 'fall') state.spot = Math.round(body.x);
    if (body.mode === 'fall' || (still && body.mode === 'walk')) {
      body.mode = 'idle';
      body.until = now + 3000;
    }
    if (body.mode === 'walk') {
      const gap = body.target - body.x;
      body.dir = gap < 0 ? -1 : 1;
      const speed = state.stats.energia < 25 ? 0.7 : state.form === 'turbo' ? 2.4 : 1.4;
      if (Math.abs(gap) <= speed) {
        body.mode = 'idle';
        body.until = now + 5000 + Math.random() * 14000;
      } else {
        body.x += Math.sign(gap) * speed;
      }
    } else if (!still && now > body.until) {
      const reach = 120 + Math.random() * 420;
      body.target = Math.max(minX, Math.min(maxX, body.x + (Math.random() < 0.5 ? -reach : reach)));
      body.mode = 'walk';
    }
    body.x = Math.max(minX, Math.min(maxX, body.x));
  }

  const x = Math.round(body.x);
  const y = Math.round(body.y);
  const now0 = petWin.getBounds();
  // setBounds con tamaño fijo: setPosition agranda la ventana con escalados como 125 %.
  if (now0.x !== x || now0.y !== y) petWin.setBounds({ x, y, width: W, height: H });

  const px = cursor.x - x;
  const py = cursor.y - y;
  const over = px >= BODY.x - GRIP && px < BODY.x + BODY.w + GRIP && py >= BODY.y - GRIP && py < H;
  const through = !body.grab && (!over || !!state.explore);
  if (through !== clickThrough) {
    clickThrough = through;
    petWin.setIgnoreMouseEvents(through);
  }

  const dx = px - W / 2;
  const dy = py - (H - 14 * state.settings.size);
  const near = Math.hypot(dx, dy) < 500;
  const motion = {
    mode: body.mode,
    dir: body.dir,
    look: { x: near && Math.abs(dx) > 40 ? Math.sign(dx) : 0, y: near && Math.abs(dy) > 60 ? Math.sign(dy) : 0 },
  };
  const key = JSON.stringify(motion);
  if (key !== lastMotion) {
    lastMotion = key;
    petWin.webContents.send('motion', motion);
  }
}

function secure(win) {
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  win.webContents.on('will-navigate', (e) => e.preventDefault());
}

function createPetWindow() {
  const saved = Number.isFinite(state.spot);
  const wa = (saved ? screen.getDisplayNearestPoint({ x: Math.round(state.spot + W / 2), y: 0 }) : screen.getPrimaryDisplay()).workArea;
  body.x = saved ? state.spot : wa.x + wa.width * 0.7;
  body.y = wa.y + wa.height - H - 260;
  petWin = new BrowserWindow({
    x: Math.round(body.x), y: Math.round(body.y), width: W, height: H,
    title: 'Byte Pet en el escritorio',
    frame: false, transparent: true, backgroundColor: '#00000000', resizable: false, maximizable: false, minimizable: false,
    hasShadow: false, skipTaskbar: true, alwaysOnTop: true, focusable: false, show: false,
    webPreferences: { preload: path.join(__dirname, 'preload.js'), backgroundThrottling: false },
  });
  secure(petWin);
  petWin.setIgnoreMouseEvents(true);
  petWin.loadFile(path.join(__dirname, 'pet', 'index.html'), PAGE);
  petWin.once('ready-to-show', () => petWin.showInactive());
  petWin.on('close', (e) => { if (!quitting) e.preventDefault(); });
}

// ---------- Hotel ----------
const HOTEL = { w: 372, h: 522 };
const hotel = { grab: null, through: true };

function hotelSpot(x) {
  const wa = screen.getDisplayNearestPoint({ x: Math.round(x + HOTEL.w / 2), y: 0 }).workArea;
  return {
    x: Math.round(Math.max(wa.x, Math.min(wa.x + wa.width - HOTEL.w, x))),
    y: wa.y + wa.height - HOTEL.h, width: HOTEL.w, height: HOTEL.h,
  };
}

function stepHotel() {
  if (!hotelWin || hotelWin.isDestroyed() || !hotelWin.isVisible()) return;
  const cursor = screen.getCursorScreenPoint();
  const b = hotelWin.getBounds();
  const next = hotelSpot(hotel.grab ? cursor.x - hotel.grab.dx : b.x);
  if (next.x !== b.x || next.y !== b.y) hotelWin.setBounds(next);
  const px = cursor.x - next.x;
  const py = cursor.y - next.y;
  // Al lado del tejado hay cielo: ahí los clics pasan de largo.
  const over = py >= 26 && py < HOTEL.h && Math.abs(px - HOTEL.w / 2) < (py < 122 ? 118 + (py - 26) * 0.52 : 176);
  const through = !hotel.grab && !over;
  if (through !== hotel.through) {
    hotel.through = through;
    hotelWin.setIgnoreMouseEvents(through);
  }
}

function syncHotel() {
  if (!state.hotel.visible) {
    if (hotelWin) hotelWin.hide();
    return;
  }
  if (hotelWin) {
    if (!hotelWin.isVisible()) hotelWin.showInactive();
    return;
  }
  const wa = screen.getPrimaryDisplay().workArea;
  hotelWin = new BrowserWindow({
    ...hotelSpot(state.hotel.x ?? wa.x + wa.width - HOTEL.w - 24),
    title: 'Hotel de Byte Pet', frame: false, transparent: true, backgroundColor: '#00000000', resizable: false, maximizable: false, minimizable: false,
    hasShadow: false, skipTaskbar: true, focusable: false, show: false, // sin alwaysOnTop: tus ventanas lo tapan
    webPreferences: { preload: path.join(__dirname, 'preload.js') },
  });
  secure(hotelWin);
  hotel.through = true;
  hotelWin.setIgnoreMouseEvents(true);
  hotelWin.loadFile(path.join(__dirname, 'hotel', 'index.html'), PAGE);
  hotelWin.once('ready-to-show', () => { if (state.hotel.visible) hotelWin.showInactive(); });
  hotelWin.on('close', (e) => { if (!quitting) e.preventDefault(); });
}

// ---------- Máquina y chat ----------
function popup(folder, options) {
  const win = new BrowserWindow({
    frame: false, transparent: true, backgroundColor: '#00000000', resizable: false, maximizable: false, hasShadow: false, show: false, ...(appIcon.isEmpty() ? {} : { icon: appIcon }),
    ...options,
    webPreferences: { preload: path.join(__dirname, 'preload.js') },
  });
  secure(win);
  win.loadFile(path.join(__dirname, folder, 'index.html'), PAGE);
  win.once('ready-to-show', () => win.show());
  return win;
}

function openMachine() {
  if (machineWin) return machineWin.focus();
  machineWin = popup('machine', { width: 390, height: 570, title: 'Máquina de mascotas' });
  machineWin.on('closed', () => { machineWin = null; });
}

function openArena() {
  if (arenaWin) {
    if (arenaWin.isMinimized()) arenaWin.restore();
    return arenaWin.focus();
  }
  arenaWin = new BrowserWindow({
    width: 1180, height: 760, minWidth: 940, minHeight: 640, useContentSize: true,
    title: 'Oleadas', backgroundColor: '#16202b', autoHideMenuBar: true, show: false,
    ...(appIcon.isEmpty() ? {} : { icon: appIcon }),
    webPreferences: { preload: path.join(__dirname, 'preload.js') },
  });
  arenaWin.removeMenu();
  secure(arenaWin);
  arenaWin.loadFile(path.join(__dirname, 'arena', 'index.html'), PAGE);
  arenaWin.once('ready-to-show', () => arenaWin.show());
  arenaWin.on('closed', () => { arenaWin = null; });
}

function openFactory() {
  if (factoryWin) {
    if (factoryWin.isMinimized()) factoryWin.restore();
    return factoryWin.focus();
  }
  factoryWin = new BrowserWindow({
    width: 1220, height: 780, minWidth: 940, minHeight: 640, useContentSize: true,
    title: 'La Fábrica', backgroundColor: '#171a29', autoHideMenuBar: true, show: false,
    ...(appIcon.isEmpty() ? {} : { icon: appIcon }),
    webPreferences: { preload: path.join(__dirname, 'preload.js') },
  });
  factoryWin.removeMenu();
  secure(factoryWin);
  factoryWin.loadFile(path.join(__dirname, 'factory', 'index.html'), PAGE);
  factoryWin.once('ready-to-show', () => factoryWin.show());
  factoryWin.on('closed', () => { factoryWin = null; });
}

function openChat() {
  if (chatWin) return chatWin.focus();
  const [w, h] = [320, 360];
  const wa = area();
  const right = body.x + W - 40;
  const x = right + w <= wa.x + wa.width ? right : body.x + 40 - w;
  const y = Math.max(wa.y, Math.min(wa.y + wa.height - h - 8, body.y + H - h - 8));
  chatWin = popup('chat', { x: Math.round(Math.max(wa.x, x)), y: Math.round(y), width: w, height: h, alwaysOnTop: true, skipTaskbar: true, title: 'Hablar con tu mascota' });
  chatWin.on('closed', () => { chatWin = null; });
}

// ---------- Inteligencia ----------
function setupAi() {
  const dir = app.getPath('userData');
  const file = path.join(dir, 'mcp.json');
  let saved = {};
  try { saved = JSON.parse(fs.readFileSync(file, 'utf8')); } catch { /* primera vez */ }
  const settings = { on: saved.on === true, token: saved.token || crypto.randomBytes(24).toString('hex') };
  mcp = mcpModule.create({
    version: app.getVersion(),
    token: settings.token,
    port: Number(process.env.BYTEPET_MCP_PORT) || undefined,
    getState: () => state,
    perform,
    say: (text) => emit([{ say: text }]),
  });
  mcp.set = async (on) => {
    const result = on ? await mcp.start() : (mcp.stop(), {});
    if (!result.error) {
      settings.on = on;
      fs.mkdirSync(dir, { recursive: true });
      fs.writeFileSync(file, JSON.stringify(settings));
    }
    return result;
  };
  if (settings.on) mcp.start().then((r) => { if (r.error) console.error('MCP:', r.error); });
  const check = () => { if (!safeStorage.isEncryptionAvailable()) throw new Error('Cifrado no disponible'); };
  ai = aiModule.create({
    dir,
    mcp,
    vault: {
      encrypt: (text) => { check(); return safeStorage.encryptString(text).toString('base64'); },
      decrypt: (data) => { try { return safeStorage.decryptString(Buffer.from(data, 'base64')); } catch { return ''; } },
    },
  });
}

const aiView = () => ({ ...ai.view(), mcp: { on: mcp.running(), url: mcp.url, token: mcp.token } });

function togglePet() {
  if (petWin.isVisible()) petWin.hide();
  else petWin.showInactive();
  refreshTray();
}

// ---------- Casa ----------
function openHome() {
  if (homeWin) {
    if (homeWin.isMinimized()) homeWin.restore();
    homeWin.show();
    homeWin.focus();
    return;
  }
  homeWin = new BrowserWindow({
    width: 1060, height: 700, minWidth: 860, minHeight: 600, useContentSize: true,
    title: 'Byte Pet', backgroundColor: '#10142a', autoHideMenuBar: true, show: false,
    ...(appIcon.isEmpty() ? {} : { icon: appIcon }),
    webPreferences: { preload: path.join(__dirname, 'preload.js') },
  });
  homeWin.removeMenu();
  secure(homeWin);
  homeWin.loadFile(path.join(__dirname, 'home', 'index.html'), PAGE);
  homeWin.once('ready-to-show', () => homeWin.show());
  homeWin.on('closed', () => { homeWin = null; });
}

// Lleva a la mascota y al hotel a otro monitor, al mismo lugar relativo.
function moveTo(display) {
  const shift = (x, w) => {
    const from = screen.getDisplayNearestPoint({ x: Math.round(x + w / 2), y: 0 }).workArea;
    const k = Math.max(0, Math.min(1, (x - from.x) / Math.max(1, from.width - w)));
    return Math.round(display.workArea.x + k * (display.workArea.width - w));
  };
  Object.assign(body, { x: shift(body.x, W), y: display.workArea.y + display.workArea.height - H - 200, vx: 0, vy: 0, mode: 'fall', grab: null });
  if (hotelWin) {
    state.hotel.x = shift(hotelWin.getBounds().x, HOTEL.w);
    hotelWin.setBounds({ x: state.hotel.x, y: display.workArea.y + display.workArea.height - HOTEL.h, width: HOTEL.w, height: HOTEL.h });
  }
  state.spot = Math.round(body.x);
  save();
}

function monitorMenu() {
  const all = screen.getAllDisplays().sort((a, b) => a.bounds.x - b.bounds.x);
  if (all.length < 2) return [];
  const here = screen.getDisplayNearestPoint({ x: Math.round(body.x + W / 2), y: Math.round(body.y + H / 2) }).id;
  const main = screen.getPrimaryDisplay().id;
  return [{
    label: 'Llevar a otro monitor',
    submenu: all.map((d, i) => ({ label: `Monitor ${i + 1}, de izquierda a derecha${d.id === main ? ' (principal)' : ''}`, type: 'radio', checked: d.id === here, click: () => moveTo(d) })),
  }];
}

// ---------- Menús ----------
let appIcon = nativeImage.createEmpty();

function menu() {
  const busy = state.form === 'egg' || !!state.explore;
  const tell = (action, payload) => () => {
    const { error } = perform(action, payload);
    if (error) emit([{ say: error }]);
  };
  return Menu.buildFromTemplate([
    { label: 'Hablar', enabled: state.form !== 'egg', click: openChat },
    { label: 'Abrir su casa', click: openHome },
    { label: 'Jugar Oleadas', enabled: state.form !== 'egg', click: openArena },
    { label: 'Máquina de mascotas', click: openMachine },
    { type: 'separator' },
    {
      label: 'Dar de comer',
      enabled: !busy && !state.asleep,
      submenu: Object.entries(C.FOODS).map(([food, f]) => ({
        label: `${f.name} (${f.price ? `${f.price} monedas` : 'gratis'})`,
        enabled: state.chips >= f.price,
        click: tell('feed', { food }),
      })),
    },
    { label: 'Bañar', enabled: !busy && !state.asleep, click: tell('clean') },
    { label: state.asleep ? 'Despertar' : 'Mandar a dormir', enabled: !busy, click: tell('sleep') },
    { label: 'Mandar a explorar', enabled: !busy && !state.asleep, click: tell('explore') },
    { type: 'separator' },
    {
      label: 'Tamaño',
      submenu: Object.entries(C.SIZES).map(([size, label]) => ({
        label, type: 'radio', checked: Number(size) === state.settings.size,
        click: () => { perform('settings', { size }); applySize(); refreshTray(); },
      })),
    },
    ...monitorMenu(),
    { label: state.hotel.visible ? 'Ocultar el hotel' : 'Mostrar el hotel', click: () => { perform('settings', { hotel: !state.hotel.visible }); syncHotel(); refreshTray(); } },
    { label: petWin.isVisible() ? 'Ocultar del escritorio' : 'Mostrar en el escritorio', click: togglePet },
    { label: 'Salir', click: () => app.quit() },
  ]);
}

function refreshTray() {
  if (!tray) return;
  tray.setToolTip(state.name ? `Byte Pet: ${state.name}` : 'Byte Pet');
  tray.setContextMenu(menu());
}

// ---------- Arranque ----------
const loginOptions = () => (app.isPackaged ? {} : { path: process.execPath, args: [app.getAppPath()] });

function wireIpc() {
  ipcMain.handle('init', () => ({ state: view(), version: app.getVersion(), autostart: app.getLoginItemSettings(loginOptions()).openAtLogin }));
  ipcMain.handle('act', (_e, action, payload) => {
    const result = perform(action, payload);
    if (action === 'settings') { syncHotel(); applySize(); }
    refreshTray();
    return result;
  });
  ipcMain.handle('autostart', (_e, value) => {
    app.setLoginItemSettings({ ...loginOptions(), openAtLogin: value === true });
    return app.getLoginItemSettings(loginOptions()).openAtLogin;
  });
  ipcMain.on('open', (_e, name) => ({ home: openHome, machine: openMachine, chat: openChat, arena: openArena, fabrica: openFactory })[name]?.());
  ipcMain.on('close', (e) => {
    const win = BrowserWindow.fromWebContents(e.sender);
    if (win && (win === machineWin || win === chatWin || win === arenaWin || win === factoryWin)) win.close();
  });
  const keepWorld = (e, text) => !!factoryWin && e.sender === factoryWin.webContents && disk.saveWorld(text);
  ipcMain.handle('factory-load', () => disk.loadWorld());
  ipcMain.handle('factory-save', keepWorld);
  ipcMain.on('factory-save-now', (e, text) => { e.returnValue = keepWorld(e, text); });
  ipcMain.handle('chat', async (_e, text) => {
    const result = await ai.chat(state, text);
    if (result.reply) emit([{ fx: 'heart', say: result.reply.length > 90 ? `${result.reply.slice(0, 87)}...` : result.reply }]);
    return result;
  });
  ipcMain.handle('ai-view', aiView);
  ipcMain.handle('ai-set', (_e, config) => ({ ...ai.set(config || {}), view: aiView() }));
  ipcMain.handle('ai-forget', (_e, provider) => { ai.forget(String(provider)); return aiView(); });
  ipcMain.handle('ai-models', (_e, provider) => ai.models(String(provider)));
  ipcMain.handle('mcp-set', async (_e, on) => ({ ...(await mcp.set(on === true)), view: aiView() }));
  // El icono se dibuja con el mismo arte que la mascota.
  ipcMain.on('icon', (_e, dataUrl) => {
    appIcon = nativeImage.createFromDataURL(dataUrl);
    const small = appIcon.resize({ width: 32, height: 32, quality: 'good' });
    if (tray) return tray.setImage(small);
    tray = new Tray(small);
    tray.on('click', openHome);
    refreshTray();
    if (homeWin) homeWin.setIcon(appIcon);
  });
  ipcMain.on('pointer', (_e, type) => {
    const cursor = screen.getCursorScreenPoint();
    if (type === 'down') {
      Object.assign(body, { vx: 0, trail: [] });
      body.grab = { startX: cursor.x, startY: cursor.y, dx: cursor.x - body.x, dy: cursor.y - body.y };
      if (body.mode === 'walk') body.mode = 'idle';
    } else if (type === 'up' && body.grab) {
      const wasHeld = body.mode === 'held';
      body.grab = null;
      const from = body.trail[0];
      const speed = (axis, max) => (wasHeld && from ? Math.max(-max, Math.min(max, (body.trail.at(-1)[axis] - from[axis]) / Math.max(1, body.trail.length - 1))) : 0);
      body.vx = Math.abs(speed('x', 60)) > 4 ? speed('x', 60) : 0;
      body.vy = body.vx ? Math.min(0, speed('y', 26)) : 0;
      if (!wasHeld) {
        perform('pet');
        if (state.form !== 'egg' && !state.asleep && ai.ready()) openChat();
      }
    } else if (type === 'hotel-down' && hotelWin) {
      hotel.grab = { dx: cursor.x - hotelWin.getBounds().x };
    } else if (type === 'hotel-up' && hotel.grab) {
      hotel.grab = null;
      state.hotel.x = hotelWin.getBounds().x;
      save();
    } else if (type === 'open') {
      openHome();
    } else if (type === 'menu') {
      menu().popup({ window: petWin });
    }
  });
}

// Windows puede dejar negras las ventanas transparentes que estuvieron tapadas si Chromium deja de pintarlas.
app.commandLine.appendSwitch('disable-features', 'CalculateNativeWinOcclusion');
if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on('second-instance', openHome);
  app.on('window-all-closed', () => {}); // sigue viva en la bandeja
  // Al reiniciarse la GPU (suspensión, controlador nuevo) se pierden los dibujos guardados: hay que rehacerlos.
  app.on('child-process-gone', (_e, details) => {
    if (details.type !== 'GPU' || quitting) return;
    setTimeout(() => {
      for (const win of [petWin, hotelWin, machineWin, homeWin]) if (win && !win.isDestroyed()) win.webContents.reload();
    }, 800);
  });
  app.on('before-quit', () => { quitting = true; if (state) save(); });
  app.whenReady().then(() => {
    app.setAppUserModelId('app.bytepet.desktop');
    disk = store.open(app.getPath('userData'));
    state = disk.load(Date.now());
    applySize();
    setupAi();
    wireIpc();
    createPetWindow();
    syncHotel();
    petWin.webContents.once('did-finish-load', () => setTimeout(heartbeat, 1200));
    setInterval(heartbeat, 5000);
    setInterval(step, FRAME_MS);
    powerMonitor.on('suspend', save);
    if (!state.name) openHome();
  });
}
