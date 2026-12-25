// El Gran Hotel vive sobre la barra de tareas. Medidas en unidades de 2 px.
const U = 2;
const [W, H] = [186, 261];
const ROOM = { w: 73, h: 39 };
const COLS = [17, 96];
const roomAt = (i) => ({ x: COLS[i % 2], y: 73 + Math.floor(i / 2) * 46 });
const LOBBY = { x: 17, y: 211, w: 152, h: 42 };
const canvas = document.getElementById('hotel');
const ctx = canvas.getContext('2d');
const label = document.getElementById('label');
const frames = new Map(); // dibujos de huéspedes ya hechos

let state = null;
let backdrop = null;
let backdropKey = '';
let lastDrawn = '';
let spotsKey = '';
let labelTimer;
let confirming = false;

const BRASS = ['#ffe3a3', '#d9a94e', '#96682a'];
const painter = (c) => (x, y, w, h, color) => { c.fillStyle = color; c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };

// Piezas que se repiten
function win(R, x, y, w, h, sky, frame = '#fff6e4') { // ventana con arco
  for (let i = 0; i < 4; i++) R(x + 4 - i - 1, y + i, w - 8 + i * 2 + 2, 1, frame);
  R(x - 1, y + 4, w + 2, h - 3, frame);
  for (let i = 0; i < 4; i++) R(x + 4 - i, y + 1 + i, w - 8 + i * 2, 1, sky[0]);
  R(x, y + 5, w, (h - 6) / 2, sky[0]); R(x, y + 5 + (h - 6) / 2, w, (h - 5) / 2, sky[1]);
  R(x + w / 2 - 0.5, y + 1, 1, h - 1, frame); R(x, y + h * 0.5, w, 1, frame);
  R(x - 2, y + h, w + 4, 2, frame); R(x - 2, y + h + 1, w + 4, 1, 'rgba(60,40,30,.35)');
}
function drape(R, x, y, w, h, c) {
  for (const [dx, dir] of [[0, 1], [w - 7, -1]]) {
    R(x + dx, y, 7, h, c[1]); R(x + dx + (dir > 0 ? 0 : 6), y, 1, h, c[2]); R(x + dx + 2, y, 1, h, c[0]); R(x + dx + 5, y, 1, h, c[2]);
    R(x + dx, y + h * 0.62, 7, 1, BRASS[1]);
  }
  R(x - 1, y - 2, w + 2, 2, BRASS[1]); R(x - 1, y - 2, w + 2, 1, BRASS[0]);
}
function halo(R, x, y, r, color = '255,214,130') { for (let i = 5; i > 0; i--) { const d = Math.round((r * i) / 5); for (let k = -d; k < d; k++) { const w = Math.round(Math.sqrt(d * d - (k + 0.5) ** 2)); R(x - w, y + k, w * 2, 1, `rgba(${color},.06)`); } } }
function lamp(R, x, floor, h, shade = '#ffe1a0') {
  halo(R, x + 0.5, floor - h, 13);
  R(x, floor - h + 5, 1, h - 5, BRASS[2]); R(x - 2, floor - 1, 5, 1, BRASS[1]);
  for (let i = 0; i < 5; i++) R(x - 2 - i * 0.6, floor - h + i, 5 + i * 1.2, 1, i < 4 ? shade : '#e2a95c');
}
function pot(R, x, floor, leaf = ['#8ed28a', '#4f9a62', '#2d6549']) {
  for (const [dx, dy, w, h, k] of [[0, 8, 3, 5, 2], [7, 7, 3, 6, 2], [2, 3, 3, 9, 1], [5, 1, 3, 10, 1], [3, 5, 1, 5, 0], [6, 3, 1, 5, 0], [1, 9, 1, 2, 0]]) R(x + dx, floor - 19 + dy, w, h, leaf[k]);
  R(x + 1, floor - 7, 8, 2, '#f3ead8'); R(x + 2, floor - 5, 6, 5, '#d9cbb0'); R(x + 6, floor - 5, 2, 5, '#b7a588');
}
function parquet(R, x, y, w, h, a, b, line) { R(x, y, w, h, a); for (let i = 0; i < w; i += 9) R(x + i, y, 5, h, b); R(x, y, w, 1, line); }
function skirting(R, x, y, w, c) { R(x, y, w, 2, c[0]); R(x, y + 1, w, 1, c[1]); }

const THEMES = [
  (R, x, y, sky) => { // Bosque: invernadero
    R(x, y, 73, 32, '#4f7d68'); for (let i = 0; i < 73; i += 8) { R(x + i, y, 1, 32, '#5f8f78'); R(x + i + 4, y + (i % 16 ? 8 : 18), 1, 2, '#83b094'); }
    R(x, y + 20, 73, 12, '#3a6152'); for (let i = 3; i < 73; i += 14) R(x + i, y + 22, 10, 8, '#446f5e'); R(x, y + 20, 73, 1, '#83b094');
    win(R, x + 25, y + 3, 24, 19, sky); parquet(R, x, y + 32, 73, 7, '#9a6a44', '#a97850', '#6b4730');
    pot(R, x + 3, y + 35); pot(R, x + 60, y + 35); R(x + 56, y, 1, 4, BRASS[2]); for (const [dx, h] of [[52, 5], [55, 8], [58, 6]]) R(x + dx, y + 4, 2, h, '#8ed28a'); R(x + 51, y + 3, 10, 3, '#d9cbb0');
  },
  (R, x, y, sky) => { // Salón: biblioteca y sofá
    R(x, y, 73, 32, '#7d2f43'); for (let i = 0; i < 73; i += 6) R(x + i, y, 2, 20, '#8a3a4d'); R(x, y + 20, 73, 12, '#4d1c30'); R(x, y + 20, 73, 1, BRASS[1]);
    win(R, x + 9, y + 3, 18, 18, sky); drape(R, x + 4, y + 3, 28, 26, ['#f2d9a8', '#d9b77a', '#a98348']);
    parquet(R, x, y + 32, 73, 7, '#6b3a2a', '#784534', '#40201a'); R(x + 24, y + 35, 44, 3, '#b78a45'); R(x + 26, y + 36, 40, 1, '#f2d9a8');
    R(x + 38, y + 4, 24, 13, BRASS[1]); R(x + 39, y + 5, 22, 11, '#23365c'); R(x + 39, y + 11, 22, 5, '#3f6a86'); R(x + 45, y + 7, 4, 4, '#ffe3a3');
    R(x + 36, y + 22, 28, 9, '#2f6f78'); R(x + 36, y + 22, 28, 1, '#5fb0b4'); R(x + 34, y + 25, 4, 9, '#255a63'); R(x + 62, y + 25, 4, 9, '#255a63'); R(x + 38, y + 28, 24, 5, '#3f8b92'); R(x + 49, y + 28, 1, 5, '#255a63'); lamp(R, x + 69, y + 34, 22);
  },
  (R, x, y) => { // Playa: suite con vista al mar
    R(x, y, 73, 16, '#ffd9b0'); R(x, y, 73, 6, '#ffc39a'); R(x, y + 14, 73, 2, '#ffeccb'); R(x + 48, y + 6, 9, 9, '#fff3c9'); R(x + 47, y + 8, 11, 6, '#fff3c9');
    R(x, y + 16, 73, 9, '#3aa6b5'); R(x, y + 16, 73, 1, '#a9ecea'); for (const [a, b, w] of [[6, 19, 12], [30, 21, 16], [54, 19, 10], [46, 23, 14]]) R(x + a, y + b, w, 1, '#a9ecea');
    R(x, y + 25, 73, 14, '#f5dfae'); R(x, y + 25, 73, 1, '#fff6dc'); for (let i = 0; i < 12; i++) R(x + (i * 17) % 71, y + 28 + (i * 5) % 9, 2, 1, '#dcbf85');
    R(x + 10, y + 10, 1, 25, '#8b5a3a'); for (let i = 0; i < 6; i++) R(x + 5 - i * 0.7, y + 5 + i, 11 + i * 1.4, 1, i % 2 ? '#fff6e4' : '#e0506a');
    R(x + 60, y + 12, 2, 23, '#8b5a3a'); for (const [a, b, w] of [[52, 9, 9], [61, 8, 11], [55, 6, 8], [61, 5, 8]]) { R(x + a, y + b, w, 2, '#3f8f63'); R(x + a, y + b, w, 1, '#7cc98d'); }
  },
  (R, x, y) => { // Noche: observatorio
    R(x, y, 73, 32, '#1d2150'); R(x, y, 73, 10, '#161940'); for (let i = 0; i < 34; i++) R(x + (i * 29 + 5) % 72, y + (i * i * 3 + i) % 28, 1, 1, i % 4 ? '#6d76c9' : '#ffffff');
    for (let i = -5; i <= 5; i++) { const w = Math.sqrt(30 - i * i); R(x + 52 - w, y + 10 + i, w * 2, 1, '#fdf0c0'); } R(x + 50, y + 8, 2, 2, '#e5cf8d'); R(x + 54, y + 12, 1, 1, '#e5cf8d'); halo(R, x + 52, y + 10, 14, '253,240,192');
    R(x, y + 32, 73, 7, '#3a2f74'); R(x, y + 32, 73, 1, '#6f60c0'); R(x + 3, y + 17, 3, 18, BRASS[1]); R(x + 5, y + 25, 28, 8, '#6d57c4'); R(x + 5, y + 25, 28, 1, '#a594ee'); R(x + 6, y + 21, 10, 5, '#f1ecff'); R(x + 31, y + 27, 2, 8, BRASS[1]);
    R(x + 60, y + 24, 1, 12, BRASS[2]); R(x + 57, y + 35, 7, 1, BRASS[2]); for (let i = 0; i < 11; i++) R(x + 55 + i, y + 25 - i * 0.6, 3, 4, i > 8 ? BRASS[0] : BRASS[1]);
  },
  (R, x, y) => { // Laboratorio
    R(x, y, 73, 32, '#143a44'); for (let i = 0; i < 73; i += 12) R(x + i, y, 1, 32, '#1e4e59'); for (let i = 0; i < 32; i += 8) R(x, y + i, 73, 1, '#1e4e59'); R(x, y + 32, 73, 7, '#0d2830'); R(x, y + 32, 73, 1, '#4fd6c0');
    R(x + 5, y + 5, 26, 16, BRASS[2]); R(x + 6, y + 6, 24, 14, '#07181d'); for (let i = 0; i < 22; i++) R(x + 7 + i, y + 13 - Math.sin(i * 0.8) * (i % 9), 1, 1, '#6cf5c8'); R(x + 5, y + 26, 28, 2, '#a5b8bf'); R(x + 7, y + 28, 2, 8, '#5a717a'); R(x + 29, y + 28, 2, 8, '#5a717a');
    for (const [a, c] of [[9, '#ff7ba8'], [16, '#ffd884'], [23, '#7ed9ff']]) { R(x + a, y + 21, 4, 5, '#d8f2f2'); R(x + a, y + 23, 4, 3, c); R(x + a + 1, y + 19, 2, 2, '#d8f2f2'); }
    halo(R, x + 55, y + 18, 18, '108,245,200'); R(x + 48, y + 3, 15, 3, BRASS[1]); R(x + 48, y + 32, 15, 4, BRASS[1]); R(x + 49, y + 6, 13, 26, '#bff7e8'); R(x + 50, y + 11, 11, 21, '#45cfa9'); R(x + 50, y + 11, 11, 1, '#e6fff7'); for (const [a, b] of [[53, 24], [57, 18], [55, 14]]) R(x + a, y + b, 2, 2, '#d3fff0'); R(x + 50, y + 7, 1, 23, '#f2fffb');
  },
  (R, x, y) => { // Ático mágico
    R(x, y, 73, 32, '#43204f'); for (let i = 0; i < 73; i += 10) { R(x + i, y, 2, 32, '#52295f'); R(x + i + 5, y + (i % 20 ? 7 : 20), 2, 2, '#7b478c'); } R(x, y + 32, 73, 7, '#2a1233'); R(x, y + 32, 73, 1, BRASS[1]);
    halo(R, x + 37, y + 15, 20, '200,140,255'); for (let i = -11; i <= 11; i++) { const w = Math.sqrt(132 - i * i); R(x + 37 - w, y + 16 + i, w * 2, 1, BRASS[i < -4 ? 0 : 1]); } for (let i = -9; i <= 9; i++) { const w = Math.sqrt(88 - i * i); R(x + 37 - w, y + 16 + i, w * 2, 1, ['#6b3fd0', '#9a5cf0', '#d08bff'][(i + 12) % 3]); } R(x + 34, y + 12, 6, 6, '#f4dcff');
    R(x + 5, y + 10, 5, 25, '#b04be0'); R(x + 6, y + 6, 3, 4, '#e6a5ff'); R(x + 5, y + 10, 1, 25, '#e6a5ff'); R(x + 11, y + 20, 4, 15, '#7d35ad'); R(x + 11, y + 20, 1, 15, '#c98af0');
    R(x + 58, y + 24, 11, 10, '#1d1426'); R(x + 57, y + 23, 13, 2, BRASS[1]); R(x + 59, y + 22, 9, 1, '#7ff0b0'); for (const [a, b] of [[60, 17], [65, 13], [62, 9]]) R(x + a, y + b, 2, 2, '#7ff0b0');
  },
];

function closedRoom(R, x, y) { // cortinas cerradas, a la espera
  R(x, y, 73, 39, '#3b2440');
  for (let i = 0; i < 73; i++) { const k = i % 7; R(x + i, y + 3, 1, 34 - (k === 3 ? 1 : 0), ['#5c3560', '#704475', '#84548a', '#704475', '#5c3560', '#4a2a4f', '#43254a'][k]); }
  for (let i = 0; i < 73; i += 12) { for (let k = 0; k < 6; k++) R(x + i + k, y, Math.min(12 - k * 2, Math.max(0, 73 - i - k)), k + 3, k > 3 ? BRASS[1] : '#84548a'); }
  R(x, y, 73, 2, BRASS[1]); R(x, y, 73, 1, BRASS[0]); R(x, y + 37, 73, 2, '#2a1a2e');
}

function buildBackdrop() {
  const cv = Object.assign(document.createElement('canvas'), { width: W * U, height: H * U });
  const c = cv.getContext('2d');
  c.scale(U, U);
  const R = painter(c);
  const hour = new Date().getHours();
  const night = hour < 7 || hour >= 20;
  const sky = night ? ['#1d2657', '#3a4486'] : hour >= 18 ? ['#e88a6a', '#ffc58f'] : ['#8fcdf0', '#cfeefb'];
  const glass = night ? '#ffd98a' : '#a9dcf3';
  const WALL = ['#fffaf0', '#f3e8d4', '#dccbad', '#b8a37f'];

  // Bandera y chimeneas
  R(92.5, 0, 1, 14, BRASS[1]); R(94, 1, 11, 6, '#c23a55'); R(94, 1, 11, 1, '#e8677c'); R(103, 3, 2, 2, '#f3e8d4');
  for (const x of [48, 128]) { R(x, 9, 10, 14, '#b06a58'); R(x + 7, 9, 3, 14, '#8a4c42'); R(x - 1, 7, 12, 3, WALL[2]); R(x - 1, 7, 12, 1, WALL[0]); }
  // Mansarda de pizarra
  for (let y = 0; y < 47; y++) {
    const half = 58 + 26 * (y / 46) ** 1.7;
    const row = Math.floor(y / 4);
    R(93 - half, 15 + y, half * 2, 1, y % 4 === 3 ? '#2b4a62' : '#3f6882');
    if (y % 4 < 3) for (let x = -Math.floor(half); x < half; x += 7) { const o = x + (row % 2) * 3; if (Math.abs(o) < half - 1) R(93 + o, 15 + y, 1, 1, '#2b4a62'); }
    R(93 - half, 15 + y, 2, 1, '#78a6be'); R(93 + half - 3, 15 + y, 3, 1, '#23405a');
  }
  R(34, 13, 118, 3, BRASS[1]); R(34, 13, 118, 1, BRASS[0]); for (let x = 36; x < 152; x += 6) { R(x, 10, 1, 3, BRASS[1]); R(x - 1, 9, 3, 1, BRASS[0]); }
  // Buhardillas
  for (const x of [30, 132]) {
    for (let i = 0; i < 9; i++) R(x + 12 - i * 1.4 - 1, 25 + i, i * 2.8 + 2, 1, i < 1 ? BRASS[0] : WALL[1]);
    R(x + 1, 34, 22, 21, WALL[1]); R(x + 21, 34, 2, 21, WALL[2]); win(R, x + 6, 36, 12, 16, [glass, glass], WALL[0]); if (night) halo(R, x + 12, 44, 14);
  }
  // Rosetón central
  for (let i = -15; i <= 15; i++) { const w = Math.sqrt(236 - i * i); R(93 - w, 33 + i, w * 2, 1, BRASS[i < -6 ? 0 : i > 7 ? 2 : 1]); }
  for (let i = -12; i <= 12; i++) { const w = Math.sqrt(150 - i * i); R(93 - w, 33 + i, w * 2, 1, i < 0 ? '#ffe9b0' : '#ffd37e'); }
  for (let a = 0; a < 12; a++) R(93 + Math.cos((a / 6) * Math.PI) * 9.5 - 0.5, 33 + Math.sin((a / 6) * Math.PI) * 9.5 - 0.5, 1, 1, '#4a2f1c');
  const hand = (turn, len, color) => { for (let i = 0; i < len; i++) R(93 + Math.sin(turn * Math.PI * 2) * i - 0.5, 33 - Math.cos(turn * Math.PI * 2) * i - 0.5, 1, 1, color); };
  hand((hour % 12) / 12 + new Date().getMinutes() / 720, 6, '#4a2f1c'); hand(new Date().getMinutes() / 60, 9, '#7a4a28');

  // Fachada
  R(9, 61, 168, 5, WALL[0]); R(9, 64, 168, 2, WALL[2]); R(5, 60, 176, 2, BRASS[1]); R(5, 60, 176, 1, BRASS[0]);
  R(12, 66, 162, 188, WALL[1]); R(168, 66, 6, 188, WALL[2]); R(12, 66, 2, 188, WALL[0]);
  for (let y = 70; y < 252; y += 8) { R(12, y, 4, 1, WALL[2]); R(170, y, 4, 1, WALL[3]); }
  R(91, 66, 4, 145, WALL[0]); R(94, 66, 1, 145, WALL[2]);
  C.ROOMS.forEach((room, i) => {
    const { x, y } = roomAt(i);
    R(x - 2, y - 2, ROOM.w + 4, ROOM.h + 4, WALL[0]); R(x - 1, y - 1, ROOM.w + 2, ROOM.h + 2, BRASS[2]);
    if (i >= state.hotel.rooms) return closedRoom(R, x, y);
    c.save(); c.beginPath(); c.rect(x, y, ROOM.w, ROOM.h); c.clip(); THEMES[i](R, x, y, sky); R(x, y, ROOM.w, 2, 'rgba(20,10,30,.22)'); c.restore();
  });
  for (let f = 0; f < 3; f++) { // balaustradas
    const y = 114 + f * 46;
    R(9, y, 168, 2, WALL[0]); R(9, y + 2, 168, 1, WALL[2]); R(7, y - 1, 172, 1, BRASS[1]);
  }

  // Recepción
  const { x, y } = LOBBY;
  R(x - 1, y - 1, LOBBY.w + 2, LOBBY.h + 1, BRASS[2]); R(x, y, LOBBY.w, 33, '#263766'); R(x, y, LOBBY.w, 1, '#4b63a8');
  for (let i = 3; i < LOBBY.w; i += 15) { R(x + i, y + 4, 11, 26, '#2f4379'); R(x + i, y + 4, 11, 1, '#4b63a8'); }
  for (let i = 0; i < 19; i++) for (let k = 0; k < 2; k++) R(x + i * 8, y + 33 + k * 5, Math.min(8, LOBBY.w - i * 8), k ? 4 : 5, (i + k) % 2 ? '#f7efe0' : '#39425f');
  R(x + 8, y + 5, 34, 11, BRASS[2]); R(x + 9, y + 6, 32, 9, '#4a2b22'); for (let i = 0; i < 8; i++) { R(x + 11 + i * 4, y + 8, 2, 2, BRASS[0]); R(x + 11 + i * 4, y + 10, 1, 3, BRASS[1]); }
  halo(R, x + 76, y + 7, 24); R(x + 76, y, 1, 4, BRASS[1]); R(x + 69, y + 4, 15, 1, BRASS[1]); for (const d of [69, 72, 76, 80, 83]) { R(x + d, y + 5, 1, 2, '#fff6d8'); R(x + d, y + 7, 1, 1, BRASS[1]); }
  // Puerta giratoria con toldo
  R(x + 63, y + 12, 28, 21, BRASS[1]); R(x + 64, y + 13, 26, 20, '#121a38'); R(x + 65, y + 14, 11, 19, sky[1]); R(x + 78, y + 14, 11, 19, sky[1]); R(x + 65, y + 14, 3, 19, 'rgba(255,255,255,.4)'); R(x + 74, y + 23, 1, 4, BRASS[0]); R(x + 79, y + 23, 1, 4, BRASS[0]);
  for (let i = 0; i < 8; i++) { R(x + 60 + i * 4.3, y + 9, 4, 5, i % 2 ? '#fff6e4' : '#c23a55'); R(x + 61 + i * 4.3, y + 14, 2, 1, i % 2 ? '#fff6e4' : '#c23a55'); }
  // Máquina de garra en miniatura
  halo(R, x + 126, y + 14, 20, '255,190,120'); R(x + 110, y + 3, 32, 33, BRASS[2]); R(x + 111, y + 4, 30, 31, '#7c2340'); R(x + 111, y + 4, 30, 5, '#a53556'); R(x + 114, y + 5, 24, 2, BRASS[0]);
  R(x + 113, y + 10, 26, 13, '#ffe7bd'); R(x + 113, y + 10, 26, 4, '#ffd29a'); R(x + 125, y + 10, 1, 4, '#5a6478'); R(x + 123, y + 14, 5, 1, '#5a6478'); R(x + 123, y + 15, 1, 2, '#5a6478'); R(x + 127, y + 15, 1, 2, '#5a6478');
  for (const [cx, cy, col] of [[114, 19, '#e8506a'], [119, 19, '#4a90e2'], [124, 19, '#9a6be0'], [129, 19, '#f0a83a'], [134, 19, '#4fc08d'], [117, 16, '#f0a83a'], [131, 16, '#e8506a']]) { R(x + cx, y + cy, 4, 4, col); R(x + cx, y + cy + 2, 4, 2, '#fffaf0'); }
  R(x + 114, y + 26, 9, 7, '#2a0f1c'); R(x + 128, y + 27, 3, 3, BRASS[0]); R(x + 134, y + 27, 3, 3, '#4fc08d');
  // Vereda, jardineras y faroles
  R(2, 253, 182, 3, '#e8dfcf'); R(2, 253, 182, 1, '#fffaf0'); R(2, 256, 182, 5, '#b3a894'); for (let i = 8; i < 184; i += 22) R(i, 256, 1, 5, '#968a75');
  for (const bx of [1, 170]) {
    for (const [a, b, w, k] of [[0, 243, 15, '#3f8260'], [1, 240, 13, '#4f9a6f'], [3, 237, 9, '#6fbb85'], [5, 235, 5, '#8ed29b']]) R(bx + a, b, w, 5, k);
    for (const [a, b, k] of [[3, 242, '#ff9db4'], [9, 240, '#fff2c4'], [6, 245, '#ff9db4'], [12, 245, '#fff2c4']]) R(bx + a, b, 2, 2, k); R(bx, 248, 15, 6, WALL[2]); R(bx, 248, 15, 1, WALL[0]);
  }
  for (const lx of [12, 171]) { halo(R, lx + 1.5, 219, 13); R(lx, 215, 4, 8, BRASS[2]); R(lx + 1, 216, 2, 6, '#fff0bd'); R(lx - 1, 214, 6, 1, BRASS[1]); }
  // Letrero
  R(54, 51, 78, 15, BRASS[2]); R(55, 52, 76, 13, '#1a2450'); R(55, 52, 76, 1, BRASS[0]); R(56, 63, 74, 1, BRASS[1]);
  c.fillStyle = '#ffe3a3'; c.font = '13px Jersey'; c.textAlign = 'center'; c.fillText('Gran Hotel Byte', 93, 61.3);
  backdrop = cv;
}

function guest(id, frame, blink) {
  const f = frame % 8;
  const key = `${id}${f}${blink}`;
  if (!frames.has(key)) {
    const cv = Object.assign(document.createElement('canvas'), { width: 68, height: 76 });
    const c = cv.getContext('2d');
    c.scale(2, 2);
    Art.drawPet(c, 1, 6, { form: 'cursor', skin: id, frame: f, mood: 'calm', blink, dir: 1 });
    frames.set(key, cv);
  }
  return frames.get(key);
}

const guestSpot = (n) => {
  const { x, y } = roomAt(Math.floor(n / 2));
  return { x: (x + (n % 2 ? 38 : 2)) * U, y: (y + ROOM.h) * U - 73 };
};

function draw() {
  if (!state) return;
  const date = new Date();
  const key = `${state.hotel.rooms}:${date.getHours()}:${date.getMinutes()}`;
  if (key !== backdropKey) { buildBackdrop(); backdropKey = key; }
  const now = Date.now();
  const cast = C.guests(state).map((id, n) => ({ id, p: guestSpot(n), sway: Math.round(Math.sin(now / 2300 + n * 1.7) * 3), f: (Math.floor(now / 600) + n) % 8, blink: (now + n * 900) % 4700 < 200 }));
  const clerk = [Math.floor(now / 700) % 8, now % 5200 < 200];
  const scene = key + cast.map((g) => [g.id, g.sway, g.f, g.blink]).join() + clerk;
  if (scene === lastDrawn) return; // nada cambió: no se repinta
  lastDrawn = scene;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(backdrop, 0, 0);
  for (const g of cast) {
    ctx.fillStyle = 'rgba(20,10,30,.28)'; ctx.fillRect(g.p.x + g.sway + 14, g.p.y + 70, 40, 3);
    ctx.drawImage(guest(g.id, g.f, g.blink), g.p.x + g.sway, g.p.y);
  }
  // El recepcionista, detrás de su mostrador
  ctx.drawImage(guest(C.START, ...clerk), 50, 406);
  const R = (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(x, y, w, h); };
  R(38, 470, 100, 5, BRASS[1]); R(38, 470, 100, 2, BRASS[0]); R(42, 475, 92, 28, '#5a3226'); R(42, 475, 92, 3, '#3d2019');
  for (let i = 0; i < 4; i++) { R(47 + i * 22, 481, 17, 17, '#6f4030'); R(47 + i * 22, 481, 17, 2, '#8b5540'); }
  R(116, 462, 10, 2, BRASS[0]); R(114, 464, 14, 6, BRASS[1]);
}

function tell(text, ms = 2400) {
  label.textContent = text;
  label.hidden = false;
  clearTimeout(labelTimer);
  labelTimer = setTimeout(() => { label.hidden = true; }, ms);
}

async function act(action, payload) {
  const r = await byte.act(action, payload);
  if (r.error) tell(r.error);
  return r;
}

function spot(className, x, y, w, h, title, onclick, text = '') {
  const b = document.createElement('button');
  b.className = className;
  b.setAttribute('aria-label', title);
  b.textContent = text;
  Object.assign(b.style, { left: `${x}px`, top: `${y}px` });
  if (w) Object.assign(b.style, { width: `${w}px`, height: `${h}px` });
  b.onclick = onclick;
  b.onmouseenter = () => tell(title, 6000);
  b.onmouseleave = () => { label.hidden = true; };
  document.getElementById('spots').append(b);
  return b;
}

function layout() {
  const ids = C.guests(state);
  const coins = Math.floor(state.hotel.coins);
  const key = JSON.stringify([ids, state.hotel.rooms, coins]);
  if (key === spotsKey) return;
  spotsKey = key;
  confirming = false;
  document.getElementById('spots').replaceChildren();
  const roof = spot('roof', 66, 28, 240, 90, 'Arrastra el techo para mover el hotel', null);
  roof.onpointerdown = (e) => { roof.setPointerCapture(e.pointerId); byte.pointer('hotel-down'); };
  roof.onpointerup = roof.onpointercancel = () => byte.pointer('hotel-up');
  ids.forEach((id, n) => {
    const p = guestSpot(n);
    const s = C.SPECIES[id];
    spot('', p.x, p.y + 6, 66, 68, `${s.name}, ${C.RARITIES[s.rarity].name.toLowerCase()}. Clic para que te acompañe`, () => act('skin', { id }));
  });
  const next = C.ROOMS[state.hotel.rooms];
  if (next) {
    const { x, y } = roomAt(state.hotel.rooms);
    const b = spot('price', x * U + 22, y * U + 24, 0, 0, `Abrir: ${next.name}, para dos huéspedes más`, async () => {
      if (!confirming) { confirming = true; b.textContent = '¿Confirmar?'; return; }
      confirming = false;
      const r = await act('openRoom');
      if (r.error) b.textContent = `${next.price} monedas`;
    }, `${next.price} monedas`);
  }
  spot('', 158, 440, 60, 56, 'Entrar a su casa', () => byte.open('home'));
  spot('', 252, 426, 68, 70, 'Máquina de mascotas', () => byte.open('machine'));
  if (coins > 0) spot('coins', 140, 480, 0, 0, 'Cobrar lo que dejaron los huéspedes', () => act('collect'), `+${coins}`);
}

const C = Catalog;
const update = (next) => { state = next; layout(); };
byte.onState(update);
Promise.all([byte.init(), document.fonts.load('13px Jersey')]).then(([boot]) => { update(boot.state); draw(); setInterval(draw, 160); });
