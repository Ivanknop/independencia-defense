import { galvez } from './galvez';
import { incursion } from './incursion';
import type { Nivel } from './nivel';
import { quilmes } from './quilmes';

export const niveles: readonly Nivel[] = [quilmes, galvez, incursion];
export const primerNivel = quilmes;
