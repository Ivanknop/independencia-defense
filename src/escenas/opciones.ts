import { niveles } from '../datos/batallas/niveles';

const parametros = new URLSearchParams(window.location.search);

export const opciones = {
  muestraTropas: parametros.get('muestra') === 'tropas',
  muestraMarcha: parametros.get('muestra') === 'marcha',
  muestraAtaque: parametros.get('muestra') === 'ataque',
  muestraPabellones: parametros.get('muestra') === 'pabellones',
  nivelPedido: niveles.find((n) => n.id === parametros.get('nivel')) ?? null,
  oleadasCortas: parametros.get('oleadas') === 'corta',
  depuracion: parametros.has('depuracion'),
  semilla: Number(parametros.get('semilla')) || null,
};
