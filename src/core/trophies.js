// Los logros de Oleadas y de La Fábrica. Cada uno se gana una sola vez y paga monedas.
(() => {
  const Wear = typeof module !== 'undefined' ? require('./wear') : globalThis.Wear;
  const TIERS = {
    bronce: { name: 'Bronce', coins: 10, metal: ['#ffd0a0', '#cf7f42', '#7a3f1e'], glow: '#ff9a4d' },
    plata: { name: 'Plata', coins: 25, metal: ['#ffffff', '#b9c6de', '#66738f'], glow: '#a9c8ff' },
    oro: { name: 'Oro', coins: 60, metal: ['#fff4b8', '#ffc93d', '#b0741a'], glow: '#ffd04a' },
    diamante: { name: 'Diamante', coins: 150, metal: ['#f0ffff', '#6fe6ff', '#2f7fd0'], glow: '#7af0ff' },
  };
  const made = (w, id) => w.made[id] || 0;
  const sum = (o) => Object.values(o).reduce((a, b) => a + b, 0);

  // of: cuánto llevas y cuánto falta. En Oleadas recibe la partida y las prendas que tienes; en La Fábrica, el mundo.
  // [juego, nombre, qué hay que hacer, metal, dibujo, avance]
  const LIST = {
    primero: ['arena', 'Primera sangre', 'Vence a tu primer monstruo', 'bronce', 'espada', (r) => [r.kills, 1]],
    centena: ['arena', 'Antivirus gratuito', 'Vence a 100 monstruos en una partida', 'bronce', 'escudo', (r) => [r.kills, 100]],
    millar: ['arena', 'Exterminador', 'Vence a 1000 monstruos en una partida', 'oro', 'calavera', (r) => [r.kills, 1000]],
    oleada5: ['arena', 'Agarrando vuelo', 'Supera 5 oleadas', 'bronce', 'ola', (r) => [r.done || 0, 5]],
    oleada10: ['arena', 'Imparable', 'Supera 10 oleadas', 'plata', 'ola', (r) => [r.done || 0, 10]],
    oleada16: ['arena', 'La vuelta completa', 'Supera 16 oleadas y vence a los cuatro jefes', 'oro', 'mundo', (r) => [r.done || 0, 16]],
    oleada24: ['arena', 'Leyenda viva', 'Supera 24 oleadas', 'diamante', 'corona', (r) => [r.done || 0, 24]],
    jefe: ['arena', 'Matajefes', 'Vence a un jefe', 'plata', 'cuernos', (r) => [r.bosses || 0, 1]],
    intacto: ['arena', 'Ni me tocaron', 'Termina una oleada, desde la tercera, sin recibir daño', 'plata', 'pluma', (r) => [r.clean || 0, 1]],
    mate: ['arena', 'Gran maestro', 'Gana 3 duelos de ajedrez en una partida', 'oro', 'caballo', (r) => [r.mates || 0, 3]],
    golpe: ['arena', 'Manotazo', 'Haz 500 de daño en un solo golpe', 'plata', 'puno', (r) => [r.best, 500]],
    golpazo: ['arena', 'Eso tuvo que doler', 'Haz 5000 de daño en un solo golpe', 'diamante', 'puno', (r) => [r.best, 5000]],
    volador: ['arena', 'Sin frenos', 'Llega a la velocidad máxima saltando en 3D', 'plata', 'rayo', (r) => [r.flew || 0, 1]],
    rico: ['arena', 'Forrado en monedas', 'Junta 100 monedas a la vez', 'plata', 'moneda', (r) => [r.coins, 100]],
    gallina: ['arena', 'Gallina de los huevos de oro', 'Atrapa a la gallina dorada', 'oro', 'huevo', (r) => [r.hens || 0, 1]],
    prenda: ['arena', 'Algo que ponerme', 'Encuentra tu primera prenda', 'bronce', 'polera', (r, own) => [own.length, 1]],
    prendas15: ['arena', 'Fashionista', 'Reúne 15 prendas distintas', 'plata', 'polera', (r, own) => [own.length, 15]],
    prendas50: ['arena', 'El clóset infinito', 'Reúne las 50 prendas', 'diamante', 'polera', (r, own) => [own.length, 50]],
    conjunto: ['arena', 'Combinado', 'Pelea con un conjunto completo puesto', 'oro', 'percha', (r) => [Wear.full(r.wear || []).length, 1]],
    mega: ['arena', '¡MEGA!', 'Encuentra una prenda Mega', 'diamante', 'estrella', (r, own) => [own.filter((id) => Wear.ITEMS[id].rarity === 'mega').length, 1]],

    humo: ['fabrica', 'Señales de humo', 'Funde tu primera pieza', 'bronce', 'fuego', (w) => [made(w, 'oblea') + made(w, 'lamina'), 1]],
    maquinas: ['fabrica', 'Esto ya parece fábrica', 'Ten 50 construcciones', 'bronce', 'engranaje', (w) => [w.ents.length, 50]],
    maquinas400: ['fabrica', 'Se me fue de las manos', 'Ten 400 construcciones', 'oro', 'engranaje', (w) => [w.ents.length, 400]],
    brazos: ['fabrica', 'Mira, sin manos', 'Que tus brazos muevan 1000 objetos', 'plata', 'brazo', (w) => [w.moved, 1000]],
    flojo: ['fabrica', 'El arte de no hacer nada', 'Que tus ensambladoras fabriquen 500 cosas', 'plata', 'hamaca', (w) => [w.assembled, 500]],
    millon: ['fabrica', 'Producción en serie', 'Fabrica 10 000 cosas en total', 'oro', 'caja', (w) => [sum(w.made), 10000]],
    explorador: ['fabrica', 'Rumbo a lo desconocido', 'Abre 5 tesoros perdidos', 'plata', 'mapa', (w) => [Object.keys(w.looted).length, 5]],
    sabio: ['fabrica', 'Cerebrito', 'Completa 10 investigaciones', 'oro', 'cerebro', (w) => [w.done.length, 10]],
    muro: ['fabrica', 'No pasarán', 'Sobrevive a 10 ataques', 'plata', 'torre', (w) => [w.waves, 10]],
    fumigador: ['fabrica', 'Fumigador', 'Vence a 500 virus', 'plata', 'calavera', (w) => [w.kills, 500]],
    vecinos: ['fabrica', 'Mal vecino', 'Destruye 5 nidos', 'oro', 'bomba', (w) => [w.nests, 5]],
    jefazo: ['fabrica', 'Renuncio, jefe', 'Vence a 3 jefes', 'oro', 'cuernos', (w) => [w.bosses, 3]],
    midas: ['fabrica', 'Toque de Midas', 'Funde 200 lingotes de oro', 'oro', 'lingote', (w) => [made(w, 'lingote'), 200]],
    cohete: ['fabrica', 'Houston, no hay problema', 'Lanza el cohete', 'diamante', 'cohete', (w) => [w.launched, 1]],
  };
  const ALL = {};
  for (const [id, [game, name, text, tier, icon, of]] of Object.entries(LIST)) ALL[id] = { id, game, name, text, tier, icon, of, coins: TIERS[tier].coins };

  const progress = (id, data, owned = []) => ALL[id].of(data, owned);
  // Los que se acaban de cumplir y todavía no tienes.
  const check = (game, data, have, owned = []) => Object.values(ALL).filter((t) => t.game === game && !have.includes(t.id) && ((a) => a[0] >= a[1])(t.of(data, owned))).map((t) => t.id);

  const api = { TIERS, ALL, progress, check };
  if (typeof module !== 'undefined') module.exports = api;
  else globalThis.Trophies = api;
})();
