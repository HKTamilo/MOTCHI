const canvas = document.getElementById('pet');
const ctx = canvas.getContext('2d');
const bubble = document.getElementById('bubble');
const actor = new Actor();
const TICK_MS = 1000 / 15; // el pixel art no necesita más

let state = null;
let motion = { mode: 'idle', dir: 1, look: { x: 0, y: 0 } };
let bubbleTimer;
let iconForm = '';

function say(text) {
  if (!text) return;
  bubble.textContent = text;
  bubble.hidden = false;
  clearTimeout(bubbleTimer);
  bubbleTimer = setTimeout(() => { bubble.hidden = true; }, 2600 + text.length * 55);
}

function sendIcon() {
  const skin = Skins.of(state);
  const key = state.form + state.skin;
  if (iconForm === key || !skin) return;
  iconForm = key;
  const big = document.createElement('canvas');
  big.width = big.height = 256;
  const c = big.getContext('2d');
  c.scale(8, 8);
  Art.drawPet(c, 0, 0, { form: state.form, skin, frame: 0, mood: 'calm', dir: 1 });
  byte.icon(big.toDataURL());
}

function draw() {
  if (!state) return;
  const px = state.settings.size; // cada unidad de dibujo es un píxel de la mascota
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.setTransform(px, 0, 0, px, 0, 0);
  bubble.style.bottom = `${32 * px + 8}px`;
  if (state.explore) return;
  actor.draw(ctx, canvas.width / px / 2 - 16, canvas.height / px - 31, state, Date.now(), {
    dir: motion.dir,
    look: motion.look,
    walking: motion.mode === 'walk',
    held: motion.mode === 'held' || motion.mode === 'fall',
  });
}

byte.onState((next) => { state = next; sendIcon(); });
byte.onMotion((next) => { motion = next; });
byte.onEvent((event) => { actor.play(event, Date.now()); say(event.say); });
byte.init().then((boot) => { state = boot.state; sendIcon(); });

canvas.addEventListener('pointerdown', (e) => {
  if (e.button !== 0) return;
  canvas.setPointerCapture(e.pointerId);
  byte.pointer('down');
});
canvas.addEventListener('pointerup', (e) => { if (e.button === 0) byte.pointer('up'); });
canvas.addEventListener('pointercancel', () => byte.pointer('up'));
canvas.addEventListener('dblclick', () => byte.pointer('open'));
canvas.addEventListener('contextmenu', (e) => { e.preventDefault(); byte.pointer('menu'); });

setInterval(draw, TICK_MS);
