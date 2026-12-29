import type { Recursos } from '../../sim/tipos';
import { textosMayo } from '../textos/interludios';
import type { Interludio, OpcionDecision } from './interludio';

export interface VentajaDeExpedicion extends OpcionDecision {
  readonly canones?: number;
  readonly recursos?: Partial<Recursos>;
}

const ARMAS = 60;
const MADERA = 80;

export const ventajasDeMayo: readonly VentajaDeExpedicion[] = [
  { id: 'canon', texto: textosMayo.canon, canones: 1 },
  { id: 'armas', texto: textosMayo.armas(ARMAS), recursos: { armas: ARMAS } },
  { id: 'madera', texto: textosMayo.madera(MADERA), recursos: { madera: MADERA } },
];

export const mayo: Interludio = {
  id: 'mayo',
  fondo: 'assets/interludios/mayo-fondo.webp',
  cartas: textosMayo.cartas,
  decision: ventajasDeMayo,
};
