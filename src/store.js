// Guardado en disco: escribe en un temporal y conserva la copia anterior por si algo se corta.
const fs = require('node:fs');
const path = require('node:path');
const pet = require('./core/pet');

function open(dir) {
  const file = path.join(dir, 'partida.json');
  const backup = path.join(dir, 'partida.anterior.json');

  function load(now) {
    for (const candidate of [file, backup]) {
      let raw;
      try {
        raw = fs.readFileSync(candidate, 'utf8');
      } catch {
        continue; // no existe todavía
      }
      try {
        return pet.migrate(JSON.parse(raw), now);
      } catch (err) {
        // Se aparta en lugar de sobrescribirla: quizá se pueda recuperar a mano.
        console.error(`No se pudo leer ${candidate}:`, err.message);
        fs.renameSync(candidate, `${candidate}.dañada-${now}`);
      }
    }
    return pet.create(now);
  }

  function save(state) {
    fs.mkdirSync(dir, { recursive: true });
    const tmp = `${file}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(state));
    if (fs.existsSync(file)) fs.copyFileSync(file, backup);
    fs.renameSync(tmp, file);
  }

  return { load, save };
}

module.exports = { open };
