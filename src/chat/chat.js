const $ = (id) => document.getElementById(id);

function add(text, className = '') {
  const p = Object.assign(document.createElement('p'), { textContent: text, className });
  $('log').append(p);
  $('log').scrollTop = $('log').scrollHeight;
  return p;
}

$('form').onsubmit = async (e) => {
  e.preventDefault();
  const text = $('text').value.trim();
  if (!text || $('send').disabled) return;
  $('text').value = '';
  add(text, 'me');
  const wait = add('Pensando...');
  $('send').disabled = true;
  const { reply, error } = await byte.chat(text);
  wait.textContent = reply || error;
  if (error) wait.className = 'error';
  $('send').disabled = false;
  $('log').scrollTop = $('log').scrollHeight;
  $('text').focus();
};
$('close').onclick = () => byte.close();
addEventListener('keydown', (e) => { if (e.key === 'Escape') byte.close(); });
Promise.all([byte.init(), byte.aiConfig()]).then(([{ state }, ai]) => {
  $('who').textContent = state.name || 'Tu mascota';
  add(ai.ready ? '¡Hola! ¿Qué me cuentas?' : 'Todavía no tengo una IA conectada. Elígela en mi casa, en Ajustes.');
  $('text').focus();
});
