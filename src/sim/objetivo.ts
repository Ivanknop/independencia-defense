export type Objetivo =
  | { readonly tipo: 'no-dejar-pasar' }
  /** Cada oleada dura un tiempo fijo, y la siguiente entra aunque queden enemigos. */
  | { readonly tipo: 'resistir'; readonly segundosPorOleada: number };

export interface Situacion {
  readonly filtrados: number;
  readonly limiteFiltrados: number;
  readonly quedanEnemigos: boolean;
  readonly quedanOleadas: boolean;
  readonly vencioElTiempo: boolean;
}

export type Avance = 'sigue' | 'oleada-superada' | 'victoria' | 'derrota';

export const OBJETIVO_COMUN: Objetivo = { tipo: 'no-dejar-pasar' };

const reglas: Record<Objetivo['tipo'], (s: Situacion) => Avance> = {
  'no-dejar-pasar': ({ filtrados, limiteFiltrados, quedanEnemigos, quedanOleadas }) => {
    if (filtrados > limiteFiltrados) return 'derrota';
    if (quedanEnemigos) return 'sigue';
    return quedanOleadas ? 'oleada-superada' : 'victoria';
  },
  resistir: ({ filtrados, limiteFiltrados, vencioElTiempo, quedanOleadas }) => {
    if (filtrados > limiteFiltrados) return 'derrota';
    if (!vencioElTiempo) return 'sigue';
    return quedanOleadas ? 'oleada-superada' : 'victoria';
  },
};

export const evaluar = (objetivo: Objetivo, situacion: Situacion): Avance => reglas[objetivo.tipo](situacion);
