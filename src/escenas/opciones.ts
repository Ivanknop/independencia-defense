import { niveles, nivelesEnObra } from '../datos/batallas/niveles';
import { interludios } from '../datos/interludios/interludios';

const parametros = new URLSearchParams(window.location.search);

export const opciones = {
  muestraTropas: parametros.get('muestra') === 'tropas',
  muestraMarcha: parametros.get('muestra') === 'marcha',
  muestraAtaque: parametros.get('muestra') === 'ataque',
  muestraPabellones: parametros.get('muestra') === 'pabellones',
  nivelPedido: [...niveles, ...nivelesEnObra].find((n) => n.id === parametros.get('nivel')) ?? null,
  interludioPedido: interludios.find((i) => i.id === parametros.get('interludio')) ?? null,
  oleadasCortas: parametros.get('oleadas') === 'corta',
  depuracion: parametros.has('depuracion'),
  semilla: Number(parametros.get('semilla')) || null,
};
