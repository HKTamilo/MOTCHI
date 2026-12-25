// Guardado en disco: escribe en un temporal y conserva la copia anterior por si algo se corta.
const fs = require('node:fs');
const path = require('node:path');
const factory = require('./core/factory');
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

  function write(target, copy, text) {
    fs.mkdirSync(dir, { recursive: true });
    const tmp = `${target}.tmp`;
    fs.writeFileSync(tmp, text);
    if (fs.existsSync(target)) fs.copyFileSync(target, copy);
    fs.renameSync(tmp, target);
  }
  const save = (state) => write(file, backup, JSON.stringify(state));

  // El mundo de La Fábrica va aparte: puede crecer mucho.
  const world = path.join(dir, 'fabrica.json');
  const worldBackup = path.join(dir, 'fabrica.anterior.json');
  function loadWorld() {
    for (const candidate of [world, worldBackup]) {
      let raw;
      try { raw = fs.readFileSync(candidate, 'utf8'); } catch { continue; }
      try {
        const saved = JSON.parse(raw);
        if (factory.load(saved)) return saved;
      } catch (err) {
        console.error(`No se pudo leer ${candidate}:`, err.message);
      }
      fs.copyFileSync(candidate, `${candidate}.dañada`); // se aparta por si se puede recuperar
    }
    return null;
  }
  function saveWorld(text) {
    try {
      if (typeof text !== 'string' || !text.startsWith('{"v":1,')) return false;
      write(world, worldBackup, text);
      return true;
    } catch (err) {
      console.error('No se pudo guardar la fábrica:', err.message);
      return false;
    }
  }

  return { load, save, loadWorld, saveWorld };
}

module.exports = { open };
