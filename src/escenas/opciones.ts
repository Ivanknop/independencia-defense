import { buscarNivel } from '../datos/batallas/niveles';

const parametros = new URLSearchParams(window.location.search);

export const opciones = {
  muestraTropas: parametros.get('muestra') === 'tropas',
  muestraMarcha: parametros.get('muestra') === 'marcha',
  muestraPabellones: parametros.get('muestra') === 'pabellones',
  nivel: buscarNivel(parametros.get('nivel')),
  oleadasCortas: parametros.get('oleadas') === 'corta',
  depuracion: parametros.has('depuracion'),
  semilla: Number(parametros.get('semilla')) || null,
};
