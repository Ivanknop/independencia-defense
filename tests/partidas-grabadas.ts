import { createHash } from 'node:crypto';
import { galvez } from '../src/datos/batallas/galvez';
import { incursion } from '../src/datos/batallas/incursion';
import type { Nivel } from '../src/datos/batallas/nivel';
import { quilmes } from '../src/datos/batallas/quilmes';
import { catalogo } from '../src/datos/catalogo';
import { Mision, type Orden } from '../src/sim/mision';
import type { TipoProduccion } from '../src/sim/tipos';

const colocar = (...puestos: number[]): Orden[] => puestos.map((puesto) => ({ tipo: 'colocar', puesto }));
const rancho = (puesto: number): Orden => ({ tipo: 'construir', puesto, pabellon: 'milicianos' });
const mejorar = (puesto: number): Orden => ({ tipo: 'mejorar', puesto });
const convertir = (puesto: number): Orden => ({ tipo: 'convertir', puesto });
const producir = (lote: number, edificio: TipoProduccion): Orden => ({ tipo: 'producir', lote, edificio });

const partidas: Record<string, { nivel: Nivel; ordenes: readonly Orden[] }> = {
  'quilmes, puestos 1 2 3': { nivel: quilmes, ordenes: colocar(0, 1, 2) },
  'quilmes, puestos 2 3 4': { nivel: quilmes, ordenes: colocar(1, 2, 3) },
  'galvez, sin defensa': { nivel: galvez, ordenes: [] },
  'galvez, un rancho': { nivel: galvez, ordenes: [rancho(2)] },
  'galvez, produciendo': {
    nivel: galvez,
    ordenes: [rancho(2), producir(0, 'armeria'), producir(1, 'aserradero'), rancho(4), rancho(3), mejorar(2)],
  },
  'incursion, sin defensa': { nivel: incursion, ordenes: [] },
  'incursion, un cuartel': { nivel: incursion, ordenes: [rancho(8), convertir(8), mejorar(8), mejorar(8)] },
  'incursion, produciendo': {
    nivel: incursion,
    ordenes: [
      rancho(8),
      convertir(8),
      producir(0, 'aserradero'),
      producir(1, 'armeria'),
      rancho(4),
      convertir(4),
      producir(2, 'aserradero'),
      producir(3, 'armeria'),
      mejorar(8),
      rancho(9),
      convertir(9),
      mejorar(4),
      mejorar(9),
    ],
  },
};
const SEMILLAS = [1, 7, 42, 1806, 1807];
const PASOS_DE_PAUSA = 200;
const PASOS_MAXIMOS = 20 * 1200;

function jugar(nivel: Nivel, ordenes: readonly Orden[], semilla: number) {
  const m = new Mision(nivel, catalogo, nivel.ajustes, semilla);
  const pendientes = [...ordenes];
  const huella = createHash('sha256');
  const cumplirPendientes = () => {
    while (pendientes[0] && m.ordenar(pendientes[0]).ok) pendientes.shift();
  };
  cumplirPendientes();
  if (m.estado === 'preparacion') m.ordenar({ tipo: 'empezar' });
  let enPausa = 0;
  while ((m.estado === 'en-curso' || m.estado === 'entre-oleadas') && m.paso < PASOS_MAXIMOS) {
    enPausa = m.estado === 'entre-oleadas' ? enPausa + 1 : 0;
    if (enPausa > PASOS_DE_PAUSA) m.ordenar({ tipo: 'seguir' });
    const eventos = m.avanzar();
    if (m.paso % 20 === 0) cumplirPendientes();
    const unidades = [...m.tropas, ...m.enemigos].map(({ id, x, y, vida }) => [id, x, y, vida]);
    huella.update(JSON.stringify([m.paso, m.estado, m.recursos, unidades, eventos]));
  }
  const { estado, paso, oleada, filtrados, bajasPropias, bajasEnemigas } = m;
  return { estado, paso, oleada, filtrados, bajasPropias, bajasEnemigas, huella: huella.digest('hex').slice(0, 16) };
}

export const jugarPartidas = () =>
  Object.fromEntries(
    Object.entries(partidas).flatMap(([nombre, { nivel, ordenes }]) =>
      SEMILLAS.map((semilla) => [`${nombre}, semilla ${semilla}`, jugar(nivel, ordenes, semilla)]),
    ),
  );
