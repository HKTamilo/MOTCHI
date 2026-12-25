// Convierte el estado y los eventos en una animación. Lo usan el escritorio y la casa.
(() => {
  const FX_ICON = { heart: 'corazon', sparkle: 'brillo', bubbles: 'burbuja', evolve: 'brillo' };

  class Actor {
    constructor() {
      this.until = {};
      this.particles = [];
      this.food = null;
    }

    play(event, now) {
      if (!event.fx) return;
      const ms = { eat: 1800, evolve: 2600, wiggle: 500, heart: 1200 }[event.fx] || 1600;
      this.until[event.fx] = now + ms;
      if (event.fx === 'eat') this.food = event.food;
      const icon = FX_ICON[event.fx];
      const count = { heart: 2, evolve: 12 }[event.fx] || 6;
      if (icon) {
        for (let i = 0; i < count; i++) {
          this.particles.push({ icon, x: 2 + Math.random() * 22, y: 4 + Math.random() * 16, born: now + i * 110, life: 1100 });
        }
      }
    }

    // Dibuja en (x, y) la caja de 32×32 de la mascota.
    draw(ctx, x, y, state, now, pose = {}) {
      const active = (fx) => now < (this.until[fx] || 0);
      const frame = Math.floor(now / (pose.walking ? 170 : state.asleep ? 1100 : 550));
      const s = state.stats;
      const low = Math.min(s.hambre, s.animo, s.higiene, s.energia) < 25;
      const happy = active('heart') || active('sparkle') || active('bubbles') || active('evolve');
      const jump = !state.asleep && happy ? Math.round(Math.abs(Math.sin(now / 120)) * 3) : 0;
      const shake = active('wiggle') ? Math.round(Math.sin(now / 35)) : 0;
      const flash = active('evolve') && Math.floor(now / 110) % 2;

      ctx.fillStyle = 'rgba(31,26,40,.22)'; // sombra en el suelo
      if (!pose.held) ctx.fillRect(x + 7 + jump, y + 29, 18 - jump * 2, 2);

      if (flash) ctx.filter = 'brightness(1.9)';
      Art.drawPet(ctx, x + shake, y - jump, {
        form: state.form,
        skin: Skins.of(state),
        frame: active('eat') ? Math.floor(now / 180) : frame,
        mood: state.asleep ? 'sleep' : happy ? 'happy' : low ? 'sad' : 'calm',
        blink: now % 4300 < 140,
        look: pose.dir < 0 && pose.look ? { x: -pose.look.x, y: pose.look.y } : pose.look,
        dir: pose.dir || 1,
        walking: pose.walking,
        held: pose.held,
        eating: active('eat'),
        hat: state.room.gorro,
        wear: state.wear?.on,
        crack: state.xp,
      });
      ctx.filter = 'none';

      if (active('eat') && this.food) Art.drawIcon(ctx, this.food, x + (pose.dir < 0 ? -5 : 27), y + 17);
      if (state.asleep) {
        const t = (now / 1400) % 2;
        ctx.globalAlpha = t < 1.6 ? 1 : 0.4;
        Art.drawIcon(ctx, 'zeta', x + 22 + Math.round(t * 2), y + 4 - Math.round(t * 4));
        ctx.globalAlpha = 1;
      }
      this.particles = this.particles.filter((p) => now < p.born + p.life);
      for (const p of this.particles) {
        if (now < p.born) continue;
        Art.drawIcon(ctx, p.icon, x + p.x, y + p.y - ((now - p.born) / p.life) * 14);
      }
    }
  }

  globalThis.Actor = Actor;
})();
