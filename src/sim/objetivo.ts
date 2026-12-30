export type Objetivo =
  | { readonly tipo: 'no-dejar-pasar' }
  /** Cada oleada dura un tiempo fijo, y la siguiente entra aunque queden enemigos. */
  | { readonly tipo: 'resistir'; readonly segundosPorOleada: number }
  /** Propios que se retiran: tienen que salir del mapa al menos `minimo`. */
  | { readonly tipo: 'salvar'; readonly minimo: number }
  | { readonly tipo: 'escoltar'; readonly minimo: number; readonly segundosPorOleada: number };

/** Lo que dura cada oleada, si la siguiente no espera a que se vayan los enemigos. */
export const segundosPorOleada = (objetivo: Objetivo): number | null =>
  'segundosPorOleada' in objetivo ? objetivo.segundosPorOleada : null;

export interface Situacion {
  readonly filtrados: number;
  readonly limiteFiltrados: number;
  readonly quedanEnemigos: boolean;
  readonly quedanOleadas: boolean;
  readonly vencioElTiempo: boolean;
  readonly salvados: number;
  /** Protegidos que todavía pueden llegar. */
  readonly enCamino: number;
}

export type Avance = 'sigue' | 'oleada-superada' | 'victoria' | 'derrota';

export const OBJETIVO_COMUN: Objetivo = { tipo: 'no-dejar-pasar' };

function cuidar({ minimo }: { readonly minimo: number }, s: Situacion): Avance {
  if (s.salvados + s.enCamino < minimo) return 'derrota';
  if (s.enCamino === 0) return 'victoria';
  return s.vencioElTiempo && s.quedanOleadas ? 'oleada-superada' : 'sigue';
}

const reglas: { [T in Objetivo['tipo']]: (s: Situacion, objetivo: Extract<Objetivo, { tipo: T }>) => Avance } = {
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
  salvar: (s, objetivo) => cuidar(objetivo, s),
  escoltar: (s, objetivo) => cuidar(objetivo, s),
};

export const evaluar = <O extends Objetivo>(objetivo: O, situacion: Situacion): Avance =>
  (reglas[objetivo.tipo] as (s: Situacion, o: O) => Avance)(situacion, objetivo);
