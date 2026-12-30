import type { Recurso } from '../../sim/tipos';

export interface CartaInterludio {
  readonly titulo: string;
  readonly texto: string;
  readonly fuente: readonly string[] | null;
}

export type IconoDecision = 'canon' | Recurso;

export interface OpcionDecision {
  readonly id: string;
  readonly icono: IconoDecision;
  readonly titulo: string;
  readonly detalle: string;
}

export interface Interludio {
  readonly id: string;
  readonly fondo: string;
  readonly cartas: readonly CartaInterludio[];
  readonly decision?: readonly OpcionDecision[];
}
