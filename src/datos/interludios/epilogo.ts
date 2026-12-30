import { textosEpilogo } from '../textos/interludios';
import type { Interludio } from './interludio';

export const epilogo: Interludio = {
  id: 'epilogo',
  fondo: 'assets/interludios/mayo-fondo.webp',
  cartas: textosEpilogo.cartas,
};
