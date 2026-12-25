// Las prendas de Oleadas: 50, y cada una la suelta un monstruo en particular. Se quedan contigo para siempre.
// Puedes llevar una por lugar del cuerpo. Con las 3 de un conjunto ganas su bono.
(() => {
  // odds: peso al sortear. dup: monedas que da una repetida.
  const RARITY = {
    comun: { name: 'Común', color: '#b9c2d6', odds: 100, dup: 3 },
    raro: { name: 'Rara', color: '#5fb4ff', odds: 40, dup: 8 },
    legendario: { name: 'Legendaria', color: '#ffb52e', odds: 14, dup: 20 },
    mitico: { name: 'Mítica', color: '#ff5a7a', odds: 6, dup: 40 },
    secreto: { name: 'Secreta', color: '#c08bff', odds: 2.5, dup: 80 },
    mega: { name: 'Mega', color: '#6ffff0', odds: 1.2, dup: 150 },
  };
  const SLOTS = { cabeza: 'Cabeza', cara: 'Cara', cuello: 'Cuello', espalda: 'Espalda' };

  const pct = (k) => `${Math.round(k * 100)} %`;
  // Cada efecto: cómo se lee y cómo cambia las estadísticas.
  const GIVES = {
    max: [(n) => `+${n} de vida`, (s, n) => { s.max += n; }],
    armor: [(n) => `+${n} de armadura`, (s, n) => { s.armor += n; }],
    regen: [(n) => `Recuperas ${n} de vida por segundo`, (s, n) => { s.regen += n; }],
    speed: [(n) => `Corres ${pct(n)} más rápido`, (s, n) => { s.speed *= 1 + n; }],
    haste: [(n) => `Atacas ${pct(n)} más rápido`, (s, n) => { s.haste += n; }],
    crit: [(n) => `+${pct(n)} de golpes críticos`, (s, n) => { s.crit += n; }],
    power: [(n) => `+${pct(n)} de daño`, (s, n) => { s.power += n; }],
    mult: [(n) => `+${n} multi`, (s, n) => { s.mult += n; }],
    pickup: [(n) => `Atraes monedas ${pct(n)} más lejos`, (s, n) => { s.pickup *= 1 + n; }],
    jump: [(n) => `Saltas ${pct(n)} más alto en 3D`, (s, n) => { s.jump += n; }],
    echo: [(n) => `Tus ataques se repiten ${pct(n)} de las veces`, (s, n) => { s.echo += n; }],
    execute: [(n) => `Rematas a quien tenga menos de ${pct(n)} de vida`, (s, n) => { s.execute = Math.max(s.execute, n); }],
    interest: [(n) => `Hasta ${n} moneda${n > 1 ? 's' : ''} más de interés`, (s, n) => { s.interest += n; }],
    double: [() => 'Doble salto en 3D', (s) => { s.double = true; }],
  };

  const SETS = {
    fiesta: { name: 'Cumpleañero', gives: { pickup: 0.3, speed: 0.04 } },
    chef: { name: 'Cocinero', gives: { max: 8, regen: 0.2 } },
    dieciocho: { name: 'Dieciochero', gives: { max: 8, speed: 0.05 } },
    vaquero: { name: 'Vaquero', gives: { haste: 0.08 } },
    pirata: { name: 'Pirata', gives: { crit: 0.08, interest: 2 } },
    mago: { name: 'Gran mago', gives: { echo: 0.08 } },
    astronauta: { name: 'Astronauta', gives: { double: 1, armor: 3 } },
    vampiro: { name: 'Conde nocturno', gives: { execute: 0.08, regen: 0.3 } },
    realeza: { name: 'Su Majestad', gives: { mult: 0.6 } },
  };

  // [nombre, lugar, rareza, quién la suelta, efectos, comentario, conjunto]
  const LIST = {
    lana: ['Gorro de lana', 'cabeza', 'comun', 'bug', { max: 2 }, 'Tejido por una abuelita. Pica.'],
    platano: ['Cáscara de plátano', 'cabeza', 'comun', 'bug', { speed: 0.02 }, 'Todos se resbalan menos tú.'],
    corbata: ['Corbata de oficina', 'cuello', 'comun', 'spam', { crit: 0.01 }, 'Esta reunión pudo ser un correo.'],
    abuelita: ['Lentes de abuelita', 'cara', 'comun', 'spam', { crit: 0.02 }, '¿Comiste, mi niño?'],
    bufanda: ['Bufanda', 'cuello', 'comun', 'spam', { max: 3 }, 'Abrígate, que afuera hay virus.'],
    cubeta: ['Balde', 'cabeza', 'comun', 'gusano', { armor: 1 }, 'Mejor casco por mil pesos.'],
    cono: ['Cono de tránsito', 'cabeza', 'comun', 'gusano', { armor: 1 }, 'Nadie preguntó de dónde salió.'],
    cumple: ['Gorro de cumpleaños', 'cabeza', 'comun', 'popup', { pickup: 0.1 }, 'Hoy no es tu cumpleaños. Shhh.', 'fiesta'],
    narizota: ['Nariz de payaso', 'cara', 'comun', 'popup', { max: 2 }, 'Suena si la aprietas.', 'fiesta'],
    chupete: ['Chupete', 'cara', 'comun', 'virus', { regen: 0.05 }, 'Quien dispara primero no llora.'],
    mochila: ['Mochila escolar', 'espalda', 'comun', 'troyano', { pickup: 0.1 }, 'Lleva una tarea de 2014.'],
    sarten: ['Sartén', 'espalda', 'comun', 'troyano', { armor: 1 }, 'Para balas perdidas y huevos fritos.', 'chef'],
    chef: ['Gorro de chef', 'cabeza', 'comun', 'zip', { regen: 0.05 }, 'Hoy se cocina: virus al ajillo.', 'chef'],
    bigote: ['Bigote de cocinero', 'cara', 'comun', 'zip', { max: 2 }, 'Es de verdad. No lo tires.', 'chef'],
    panuelo: ['Pañuelo vaquero', 'cuello', 'comun', 'fantasma', { haste: 0.02 }, 'Este disco es muy chico para los dos.', 'vaquero'],
    chupalla: ['Chupalla', 'cabeza', 'comun', 'jinete', { speed: 0.02 }, '¡Tiki tiki tí!', 'dieciocho'],

    esnorquel: ['Esnórquel', 'cara', 'raro', 'gusano', { regen: 0.1 }, 'Para bucear en la papelera.'],
    globos: ['Globos', 'espalda', 'raro', 'popup', { jump: 0.1 }, 'No los sueltes.', 'fiesta'],
    lentes3d: ['Lentes 3D', 'cara', 'raro', 'virus', { power: 0.03 }, 'En 2D no se nota la diferencia.'],
    helice: ['Gorro con hélice', 'cabeza', 'raro', 'virus', { jump: 0.12 }, 'Vuela. Un poquito.'],
    vaquero: ['Sombrero vaquero', 'cabeza', 'raro', 'troyano', { haste: 0.04 }, 'Yija.', 'vaquero'],
    pato: ['Patito de goma', 'cabeza', 'raro', 'zip', { pickup: 0.2 }, 'Él sabe por qué falla tu código.'],
    humita: ['Corbatín', 'cuello', 'raro', 'fantasma', { crit: 0.03 }, 'Elegante hasta para pegar.'],
    guitarra: ['Guitarra', 'espalda', 'raro', 'fantasma', { haste: 0.03 }, 'Se sabe una sola canción.', 'vaquero'],
    empanada: ['Collar de empanada', 'cuello', 'raro', 'jinete', { max: 5 }, 'De pino, con aceituna y todo.', 'dieciocho'],
    flotador: ['Flotador', 'cuello', 'raro', 'respaldo', { armor: 2 }, 'Tu mascota no sabe nadar.'],
    parche: ['Parche pirata', 'cara', 'raro', 'respaldo', { crit: 0.03 }, 'El ojo está perfecto, es por estilo.', 'pirata'],
    pirata: ['Sombrero pirata', 'cabeza', 'raro', 'respaldo', { crit: 0.03 }, 'Copias de seguridad, siempre originales.', 'pirata'],

    loro: ['Loro', 'espalda', 'legendario', 'bug', { crit: 0.05 }, 'Repite tus contraseñas en voz alta.', 'pirata'],
    chamanto: ['Chamanto', 'espalda', 'legendario', 'jinete', { armor: 3 }, 'Se usa todo septiembre.', 'dieciocho'],
    mago: ['Sombrero de mago', 'cabeza', 'legendario', 'ventana', { echo: 0.04 }, 'Adentro hay otro sombrero.', 'mago'],
    barba: ['Barba de mago', 'cara', 'legendario', 'ventana', { haste: 0.05 }, 'Trescientos años sin afeitarse.', 'mago'],
    casco: ['Casco espacial', 'cabeza', 'legendario', 'ventana', { armor: 4 }, 'Huele a queso de luna.', 'astronauta'],
    monoculo: ['Monóculo', 'cara', 'legendario', 'rey', { crit: 0.05 }, 'Qué barbaridad, oiga.', 'realeza'],
    medalla: ['Medalla lunar', 'cuello', 'legendario', 'rey', { mult: 0.15 }, 'Primer lugar en llegar segundo.', 'astronauta'],
    colmillos: ['Colmillos', 'cara', 'legendario', 'kernel', { execute: 0.04 }, 'De plástico, pero muerden.', 'vampiro'],
    murcielago: ['Alas de murciélago', 'espalda', 'legendario', 'kernel', { speed: 0.06 }, 'Duerme de cabeza desde entonces.', 'vampiro'],

    laser: ['Ojos láser', 'cara', 'mitico', 'ventana', { power: 0.08 }, 'No mires fijo a la gente.'],
    corona: ['Corona del Rey Negro', 'cabeza', 'mitico', 'rey', { mult: 0.25 }, 'Todavía está tibia.', 'realeza'],
    cuernos: ['Cuernos del Kernel', 'cabeza', 'mitico', 'kernel', { power: 0.08 }, 'No pasa por las puertas.', 'vampiro'],
    cadena: ['Cadena de oro', 'cuello', 'mitico', 'kernel', { interest: 2, power: 0.03 }, 'Pesa más que tu mascota.'],
    cohetes: ['Mochila cohete', 'espalda', 'mitico', 'pantallazo', { speed: 0.08, jump: 0.15 }, 'Sin instrucciones ni frenos.', 'astronauta'],
    capa: ['Capa estelar', 'espalda', 'mitico', 'pantallazo', { echo: 0.06 }, 'Se le caen estrellas.', 'mago'],

    pixelado: ['Lentes de jefe', 'cara', 'secreto', 'ventana', { crit: 0.08, power: 0.04 }, 'Así se hace.'],
    manto: ['Manto real', 'espalda', 'secreto', 'rey', { mult: 0.2, armor: 3 }, 'Barre el piso por donde pasa.', 'realeza'],
    monitor: ['Monitor en la cabeza', 'cabeza', 'secreto', 'pantallazo', { power: 0.08, armor: 3 }, '¿Probaste apagarlo y prenderlo?'],
    alas: ['Alas de ángel', 'espalda', 'secreto', 'pantallazo', { max: 10, regen: 0.3 }, 'Devolver antes de medianoche.'],

    agujero: ['Agujero negro de bolsillo', 'cuello', 'mega', 'rey', { pickup: 1, power: 0.08 }, 'Se tragó el manual.'],
    dragon: ['Cabeza de dragón', 'cabeza', 'mega', 'kernel', { power: 0.12, crit: 0.05 }, 'Es un gorro. Creemos.'],
    arcoiris: ['Alas arcoíris', 'espalda', 'mega', 'pantallazo', { speed: 0.1, haste: 0.08 }, 'Brillan en tres idiomas.'],
  };
  const ITEMS = {};
  for (const [id, [name, slot, rarity, from, gives, joke, set]] of Object.entries(LIST)) ITEMS[id] = { id, name, slot, rarity, from, gives, joke, set };
  for (const [id, set] of Object.entries(SETS)) set.pieces = Object.keys(ITEMS).filter((k) => ITEMS[k].set === id);

  const read = (gives) => Object.entries(gives).map(([k, n]) => GIVES[k][0](n)).join('. ');
  const full = (ids) => Object.keys(SETS).filter((id) => SETS[id].pieces.every((k) => ids.includes(k)));
  // Suma lo que llevas puesto a las estadísticas de la pelea.
  function apply(s, ids) {
    const add = (gives) => { for (const [k, n] of Object.entries(gives)) GIVES[k][1](s, n); };
    for (const id of ids) if (Object.hasOwn(ITEMS, id)) add(ITEMS[id].gives);
    for (const id of full(ids)) add(SETS[id].gives);
  }

  // Sortea entre las que suelta ese monstruo. Las que ya tienes salen bastante menos.
  function roll(foe, owned, r) {
    const pool = Object.values(ITEMS).filter((i) => i.from === foe).map((i) => [i.id, RARITY[i.rarity].odds * (owned.includes(i.id) ? 0.3 : 1)]);
    if (!pool.length) return null;
    let left = r * pool.reduce((n, [, w]) => n + w, 0);
    for (const [id, w] of pool) { left -= w; if (left < 0) return id; }
    return pool[pool.length - 1][0];
  }

  // Repara lo guardado: solo prendas que existen, y puestas solo las que tienes.
  function clean(saved) {
    const owned = {};
    for (const id of Object.keys(ITEMS)) { const n = Math.floor(Number(saved?.owned?.[id])); if (n > 0) owned[id] = Math.min(n, 9999); }
    const on = {};
    for (const slot of Object.keys(SLOTS)) { const id = saved?.on?.[slot]; if (typeof id === 'string' && owned[id] && ITEMS[id].slot === slot) on[slot] = id; }
    return { owned, on };
  }

  const api = { RARITY, SLOTS, SETS, ITEMS, read, full, apply, roll, clean };
  if (typeof module !== 'undefined') module.exports = api;
  else globalThis.Wear = api;
})();
