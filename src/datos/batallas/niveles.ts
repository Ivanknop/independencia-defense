import { galvez } from './galvez';
import { incursion } from './incursion';
import { muestraIngresos } from './muestra-ingresos';
import type { Nivel } from './nivel';
import { quilmes } from './quilmes';
import { suipacha } from './suipacha';

export const niveles: readonly Nivel[] = [quilmes, galvez, incursion];
/** Se juegan solo por su dirección, `?nivel=`: no salen en el mapa ni en la portada. */
export const nivelesEnObra: readonly Nivel[] = [suipacha, muestraIngresos];
export const primerNivel = quilmes;
