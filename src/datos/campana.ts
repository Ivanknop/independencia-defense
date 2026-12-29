import type { Punto } from '../sim/tipos';

export interface Parte {
  readonly fondo: string;
  readonly sellos: Readonly<Record<string, Punto>>;
}

/** Los sellos van al lado de cada lugar dibujado en el fondo, para no taparlo. */
export const primeraParte: Parte = {
  fondo: 'assets/mapas/campana-1-fondo.webp',
  sellos: {
    quilmes: { x: 790, y: 464 },
    galvez: { x: 350, y: 440 },
    incursion: { x: 200, y: 160 },
  },
};
