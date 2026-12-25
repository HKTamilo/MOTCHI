// La telaraña de runas: 8 hilos que salen del centro, con 4 runas cada uno. Lo que desbloqueas te queda para siempre.
// Una runa se puede desbloquear si toca otra que ya tienes, por su hilo o por el anillo.
(() => {
  // [nombre, texto, icono, efecto sobre las estadísticas]. La cuarta de cada hilo es la grande.
  const THREADS = {
    furia: { name: 'Furia', color: '#ff6a4a', runes: [
      ['Chispa', '+5 % de daño', 'mejora-fuerza', (s) => { s.power += 0.05; }],
      ['Llama', '+7 % de daño', 'runa-brasa', (s) => { s.power += 0.07; }],
      ['Incendio', '+10 % de daño', 'runa-gigante', (s) => { s.power += 0.1; }],
      ['Furia total', 'Con menos de la mitad de tu vida, haces 40 % más de daño', 'mejora-multi', (s, run) => { if (run.hero.hp < s.max / 2) s.power += 0.4; }]] },
    filo: { name: 'Filo', color: '#dfe9ff', runes: [
      ['Aguja', '+3 % de golpes críticos', 'mejora-punteria', (s) => { s.crit += 0.03; }],
      ['Navaja', '+4 % de golpes críticos', 'runa-filo', (s) => { s.crit += 0.04; }],
      ['Guadaña', 'Tus críticos hacen ×0.4 más', 'mejora-colmillo', (s) => { s.critMult += 0.4; }],
      ['Verdugo', 'Rematas al instante a quien quede con menos de 12 % de vida, menos a los jefes', 'reina', (s) => { s.execute = 0.12; }]] },
    prisa: { name: 'Prisa', color: '#7be05a', runes: [
      ['Pulso', 'Atacas 4 % más rápido', 'mejora-ritmo', (s) => { s.haste += 0.04; }],
      ['Latido', 'Atacas 5 % más rápido', 'runa-prisa', (s) => { s.haste += 0.05; }],
      ['Tambor', 'Atacas 7 % más rápido', 'runa-trueno', (s) => { s.haste += 0.07; }],
      ['Doble gatillo', 'Cada ataque tiene 12 % de repetirse al instante', 'runa-eco', (s) => { s.echo = 0.12; }]] },
    viento: { name: 'Viento', color: '#7af0ff', runes: [
      ['Brisa', '+4 % de velocidad', 'mejora-pies', (s) => { s.speed *= 1.04; }],
      ['Remolino', 'Recoges monedas 40 % más lejos', 'mejora-manos', (s) => { s.pickup *= 1.4; }],
      ['Ráfaga', '+5 % de velocidad, y en 3D saltas 20 % más fuerte', 'patineta', (s) => { s.speed *= 1.05; s.jump = 1.2; }],
      ['Doble salto', 'En 3D puedes saltar otra vez en el aire', 'resortes', (s) => { s.double = true; }]] },
    vida: { name: 'Vida', color: '#ff5f7e', runes: [
      ['Brote', '+4 de vida máxima', 'mejora-vida', (s) => { s.max += 4; }],
      ['Raíz', '+6 de vida máxima', 'runa-sangre', (s) => { s.max += 6; }],
      ['Savia', 'Te curas 1 cada 10 segundos', 'mejora-regen', (s) => { s.regen += 0.1; }],
      ['Segunda vida', 'Una vez por partida, al caer vuelves con media vida', 'mejora-aliento', () => {}]] },
    muralla: { name: 'Muralla', color: '#8fa8e8', runes: [
      ['Ladrillo', '+1 de armadura', 'mejora-piel', (s) => { s.armor += 1; }],
      ['Muro', '+2 de armadura', 'torre', (s) => { s.armor += 2; }],
      ['Púas', 'Quien te golpea de cerca recibe 6 veces ese daño', 'mejora-espinas', (s) => { s.thorns += 6; }],
      ['Burbuja', 'Cada 14 segundos, un golpe no te hace nada', 'escudo', (s) => { s.ward = 14; }]] },
    fortuna: { name: 'Fortuna', color: '#ffc93d', runes: [
      ['Alcancía', 'Empiezas con 5 monedas', 'runa-fortuna', () => {}],
      ['Regateo', 'La tienda te cobra 6 % menos', 'mejora-rebaja', (s) => { s.off += 0.06; }],
      ['Banco', 'Puedes ganar 3 monedas más de interés', 'monedero', (s) => { s.interest += 3; }],
      ['Bolsillo hondo', 'Un espacio más para comodines', 'mejora-bolsillo', () => {}]] },
    arsenal: { name: 'Arsenal', color: '#c08bff', runes: [
      ['Cartuchera', 'Lo que pillas en 3D te dura 20 % más', 'metralleta', (s) => { s.gear += 0.2; }],
      ['Jugada maestra', '+3 segundos en los duelos de ajedrez', 'mejora-calma', (s) => { s.think += 3; }],
      ['Polvorín', 'Lo que pillas en 3D te dura 30 % más', 'bazuca', (s) => { s.gear += 0.3; }],
      ['Entrada triunfal', 'Tu primera arma empieza en nivel II', 'cohete', () => {}]] },
  };
  const COST = [1, 2, 3, 5];
  const names = Object.keys(THREADS);
  const NODES = {};
  names.forEach((thread, i) => THREADS[thread].runes.forEach(([name, text, icon, apply], ring) => {
    const beside = [1, names.length - 1].map((d) => names[(i + d) % names.length] + ring);
    NODES[thread + ring] = { id: thread + ring, thread, ring, spoke: i, name, text, icon, apply, cost: COST[ring], links: [...beside, ...(ring ? [thread + (ring - 1)] : []), ...(ring < 3 ? [thread + (ring + 1)] : [])] };
  }));

  const spent = (nodes) => nodes.reduce((n, id) => n + NODES[id].cost, 0);
  // Las del primer anillo tocan el centro: siempre están al alcance.
  const reachable = (nodes, id) => !nodes.includes(id) && (NODES[id].ring === 0 || NODES[id].links.some((o) => nodes.includes(o)));
  // Puntos que deja una partida según la oleada en la que terminó.
  function reward(wave) { const n = Math.max(0, wave - 1); return Math.ceil(n / 2) + Math.floor(n / 4); }
  // Lo que se puede conservar de una lista guardada: runas que existen, sin repetir, unidas al centro y pagadas.
  function clean(nodes, earned) {
    const left = [...new Set(Array.isArray(nodes) ? nodes : [])].filter((id) => Object.hasOwn(NODES, id));
    const out = [];
    for (let found = true; found;) {
      const i = left.findIndex((id) => reachable(out, id) && spent(out) + NODES[id].cost <= earned);
      found = i >= 0;
      if (found) out.push(left.splice(i, 1)[0]);
    }
    return out;
  }

  const api = { THREADS, NODES, COST, spent, reachable, reward, clean };
  if (typeof module !== 'undefined') module.exports = api;
  else globalThis.Web = api;
})();
