import type { Punto } from '../sim/tipos';

export interface Parte {
  readonly fondo: string;
  readonly sellos: Readonly<Record<string, Punto>>;
}

/** Los sellos van al lado de cada lugar dibujado en el fondo, para no taparlo. */
export const primeraParte: Parte = {
  fondo: 'assets/mapas/campana-1-fondo.png',
  sellos: {
    quilmes: { x: 800, y: 474 },
    galvez: { x: 316, y: 474 },
    incursion: { x: 226, y: 170 },
  },
};
