// Lo que dicen los monstruos cuando se les ocurre hablar.
(() => {
  const LINES = {
    todos: ['¿Aceptas las cookies?', 'Tu prueba gratis terminó', '¡Ayuda, soy de prácticas!', 'Reiniciando en 3, 2…', '¿Eres un robot?', 'Yo solo seguía instrucciones', 'En mi PC funcionaba', '¿Me das tu clave del wifi?', 'Nada personal, es trabajo', 'Tengo reunión a las 5', 'No me hagas correr'],
    bug: ['No soy un error, soy una función', 'Compilé a la primera, ¡miedo!', 'Falta un punto y coma'],
    spam: ['¡Ganaste un crucero!', 'Hola, soy un príncipe', 'Último aviso (n.º 48)', 'Reenvía esto a 10 contactos'],
    gusano: ['Ñam', 'Me comí tu tarea', 'Huele a carpeta vieja'],
    popup: ['¡Suscríbete!', '¿Seguro que quieres salir?', 'Cierra esta ventana. Atrévete'],
    virus: ['¡Achís!', 'Me contagié de otro virus', 'Lávate las manos'],
    troyano: ['Traigo un regalito', 'Soy un caballo normal', 'Firma aquí, por favor'],
    zip: ['Estoy apretadísimo', 'No me abras aquí', 'Ocupo la mitad'],
    fantasma: ['Bu. Eso, bu.', 'Este proceso no responde', 'Me cerraron y volví'],
    jinete: ['En L, siempre en L', 'Hoy ando a pie', '¡Relincho amenazante!'],
    respaldo: ['¿Guardaste los cambios?', 'Tengo una copia de ti', 'Te conozco desde 2009'],
    peon: ['Un día seré reina', 'Me mandan a mí primero'],
    gallina: ['¡Co co co co!', '¡Yo no fui!', '¡Soy vegana!'],
    ventana: ['¿Cerrar? Jamás', 'Tienes 847 pestañas'],
    rey: ['¡Guardias! ¿Guardias?', 'Solo avanzo de a uno'],
    kernel: ['Soy el centro del sistema', '¡Pánico! ¡Pánico!'],
    pantallazo: ['Tranquilo, solo busco un error', '100 % completado. Mentira'],
    bye: ['¡Mi seguro no cubre esto!', '¡Voy a renunciar!', 'Error 404: yo', '¡Dile a mi carpeta que la quiero!', 'Me lo merecía', '¡A la papelera!', 'Buen tiro', 'Dejé la estufa prendida'],
    baile: ['¡Esa es mi canción!', '♪ tun tun ♪', '¡No puedo parar!', 'Mis pies, mis reglas', '¡Vueltaaa!'],
  };
  const any = (list) => list[Math.floor(Math.random() * list.length)];
  globalThis.Jokes = { LINES, pick: (id) => any(id === 'bye' || id === 'baile' || (LINES[id] && Math.random() < 0.6) ? LINES[id] : LINES.todos) };
})();
