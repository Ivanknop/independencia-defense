import type { Recursos } from '../../sim/tipos';
import { catalogo } from '../catalogo';
import { textosMayo } from '../textos/interludios';
import type { Interludio, OpcionDecision } from './interludio';

export interface VentajaDeExpedicion extends OpcionDecision {
  readonly aviso: string;
  readonly canones?: number;
  readonly recursos?: Partial<Recursos>;
}

const ARMAS = 60;
const soldadosQueArman = (armas: number) => Math.floor(armas / catalogo.pabellones.milicianos.costoSoldado.armas!);

const { canon, armas } = textosMayo.opciones;

export const ventajasDeMayo: readonly VentajaDeExpedicion[] = [
  { id: 'canon', icono: 'canon', ...canon, canones: 1 },
  { id: 'armas', icono: 'armas', ...armas(ARMAS, soldadosQueArman(ARMAS)), recursos: { armas: ARMAS } },
];

export const mayo: Interludio = {
  id: 'mayo',
  fondo: 'assets/interludios/mayo-fondo.webp',
  cartas: textosMayo.cartas,
  decision: ventajasDeMayo,
};
