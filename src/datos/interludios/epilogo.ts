import { textosEpilogo } from '../textos/interludios';
import type { Interludio } from './interludio';

/** Provisorio: con el fondo de Mayo, hasta tener el suyo. */
export const epilogo: Interludio = {
  id: 'epilogo',
  fondo: 'assets/interludios/mayo-fondo.webp',
  cartas: textosEpilogo.cartas,
};
