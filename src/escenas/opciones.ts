/** Opciones de prueba que se pasan en la dirección. No forman parte del juego. */
const parametros = new URLSearchParams(window.location.search);

export const opciones = {
  muestraTropas: parametros.get('muestra') === 'tropas',
  muestraMarcha: parametros.get('muestra') === 'marcha',
  muestraPabellones: parametros.get('muestra') === 'pabellones',
  oleadasCortas: parametros.get('oleadas') === 'corta',
  depuracion: parametros.has('depuracion'),
  /** Fija el azar, para repetir una partida. */
  semilla: Number(parametros.get('semilla')) || null,
};
