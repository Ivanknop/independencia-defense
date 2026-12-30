import type { Punto } from '../sim/tipos';
import type { Nivel } from './batallas/nivel';
import { exodo } from './batallas/exodo';
import { galvez } from './batallas/galvez';
import { huaqui } from './batallas/huaqui';
import { incursion } from './batallas/incursion';
import { lasPiedras } from './batallas/las-piedras';
import { quilmes } from './batallas/quilmes';
import { suipacha } from './batallas/suipacha';
import { tacuari } from './batallas/tacuari';
import { tucuman } from './batallas/tucuman';
import { epilogo } from './interludios/epilogo';
import type { Interludio } from './interludios/interludio';
import { mayo } from './interludios/mayo';

export type Episodio =
  | { readonly id: string; readonly nivel: Nivel; readonly sello: Punto }
  | { readonly id: string; readonly interludio: Interludio; readonly sello: Punto };

export interface Parte {
  readonly id: 'primera' | 'segunda';
  readonly fondo: string;
  /** En el orden en que se juegan. Los sellos van al lado de cada lugar del fondo, para no taparlo. */
  readonly episodios: readonly Episodio[];
  /** Se lee al terminar el último. */
  readonly epilogo?: Interludio;
}

const batalla = (nivel: Nivel, x: number, y: number): Episodio => ({ id: nivel.id, nivel, sello: { x, y } });
const lectura = (interludio: Interludio, x: number, y: number): Episodio => ({ id: interludio.id, interludio, sello: { x, y } });

export const partes: readonly Parte[] = [
  {
    id: 'primera',
    fondo: 'assets/mapas/campana-1-fondo.webp',
    episodios: [batalla(quilmes, 790, 464), batalla(galvez, 350, 440), batalla(incursion, 200, 160)],
  },
  {
    id: 'segunda',
    fondo: 'assets/mapas/campana-2-fondo.webp',
    episodios: [
      lectura(mayo, 660, 440),
      batalla(suipacha, 290, 160),
      batalla(tacuari, 890, 262),
      batalla(lasPiedras, 1020, 410),
      batalla(huaqui, 120, 100),
      batalla(exodo, 430, 300),
      batalla(tucuman, 240, 430),
    ],
    epilogo,
  },
];
