// Lo que dice la mascota. Las frases salen de su personalidad, su estado y sus recuerdos.
const C = require('./catalog');

const pick = (list, rng) => list[Math.floor(rng() * list.length)];
const top = (counts) => Object.entries(counts).sort((a, b) => b[1] - a[1])[0];

const BY_TRAIT = {
  curioso: ['¿Qué hay detrás de esa ventana?', '¿Para qué sirve este botón? ¿Y este?', 'Quiero saber qué hay en la papelera.'],
  jugueton: ['¿Jugamos? ¿Jugamos? ¿Jugamos?', '¡Te hago una carrera hasta la otra esquina!', 'Me aburro de caminar. ¡Un juego!'],
  mimoso: ['Me gusta estar aquí contigo.', 'Un mimo y sigo.', 'Tu escritorio es mi lugar favorito.'],
  gloton: ['¿Eso que huelo es pizza?', 'Las cookies del navegador no llenan.', 'Estoy pensando en comida. Otra vez.'],
};

function memories(state) {
  const { memory: m, tastes } = state;
  const out = [];
  const food = top(m.foods);
  if (food && food[1] >= 3) out.push(`Ya me diste ${C.FOODS[food[0]].name.toLowerCase()} ${food[1]} veces. Llevo la cuenta.`);
  if (m.knowsLike) out.push(`${C.FOODS[tastes.like].name}. Solo digo eso: ${C.FOODS[tastes.like].name.toLowerCase()}.`);
  if (m.knowsDislike) out.push(`Todavía me acuerdo de aquel ${C.FOODS[tastes.dislike].name.toLowerCase()}. Puaj.`);
  const game = top(Object.fromEntries(Object.entries(m.games).map(([id, g]) => [id, g.plays])));
  if (game && game[1] >= 2) {
    out.push(`Nuestro récord en ${C.GAMES[game[0]].name} es ${m.games[game[0]].best}. ¿Lo superamos?`);
  }
  if (m.streak >= 2) out.push(`¡Llevamos ${m.streak} días seguidos juntos!`);
  if (m.pets >= 20) out.push(`Me hiciste ${m.pets} mimos desde que nací.`);
  const found = Object.keys(state.items).length;
  if (found >= 2) out.push(`Ya encontramos ${found} tesoros. Faltan ${Object.keys(C.ITEMS).length - found}.`);
  return out;
}

function chatter(state, trait, now, rng) {
  const { stats } = state;
  if (stats.hambre < 25) return pick(['Mi panza hace ruido de módem.', '¿Hay algo para comer?'], rng);
  if (stats.energia < 20) return pick(['Se me cierran los ojos...', 'Batería baja.'], rng);
  if (stats.higiene < 25) return pick(['Creo que necesito un baño.', 'Tengo polvo hasta en los píxeles.'], rng);
  if (stats.animo < 25) return pick(['Hoy estoy un poco triste.', '¿Me haces un mimo?'], rng);
  const recalled = memories(state);
  if (recalled.length && rng() < 0.5) return pick(recalled, rng);
  const hour = new Date(now).getHours();
  if (rng() < 0.3) {
    const who = state.settings.userName ? `, ${state.settings.userName}` : '';
    if (hour < 6) return `Es tardísimo${who}. ¿No duermes?`;
    if (hour < 12) return `¡Buenos días${who}!`;
    if (hour >= 21) return `Ya es de noche${who}. Qué tranquilo está todo.`;
  }
  return pick(BY_TRAIT[trait], rng);
}

function greeting(state, awayMs) {
  const who = state.settings.userName ? `, ${state.settings.userName}` : '';
  const hours = awayMs / 3600e3;
  if (hours >= 48) return `¡Volviste${who}! Pasaron ${Math.floor(hours / 24)} días.`;
  if (hours >= 6) return `¡Hola otra vez${who}! Te extrañé.`;
  return `¡Hola${who}!`;
}

module.exports = { chatter, greeting, memories, pick };
