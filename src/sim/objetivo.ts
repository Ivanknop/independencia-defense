export interface Objetivo {
  readonly tipo: 'no-dejar-pasar';
}

export interface Situacion {
  readonly filtrados: number;
  readonly limiteFiltrados: number;
  readonly quedanEnemigos: boolean;
  readonly quedanOleadas: boolean;
}

export type Avance = 'sigue' | 'oleada-superada' | 'victoria' | 'derrota';

export const OBJETIVO_COMUN: Objetivo = { tipo: 'no-dejar-pasar' };

const reglas: Record<Objetivo['tipo'], (s: Situacion) => Avance> = {
  'no-dejar-pasar': ({ filtrados, limiteFiltrados, quedanEnemigos, quedanOleadas }) => {
    if (filtrados > limiteFiltrados) return 'derrota';
    if (quedanEnemigos) return 'sigue';
    return quedanOleadas ? 'oleada-superada' : 'victoria';
  },
};

export const evaluar = (objetivo: Objetivo, situacion: Situacion): Avance => reglas[objetivo.tipo](situacion);
