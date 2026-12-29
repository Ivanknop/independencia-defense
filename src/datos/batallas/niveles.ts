import { galvez } from './galvez';
import { incursion } from './incursion';
import { muestraCaminos } from './muestra-caminos';
import type { Nivel } from './nivel';
import { quilmes } from './quilmes';
import { suipacha } from './suipacha';
import { tacuari } from './tacuari';

export const niveles: readonly Nivel[] = [quilmes, galvez, incursion];
/** Se juegan solo por su dirección, `?nivel=`: no salen en el mapa ni en la portada. */
export const nivelesEnObra: readonly Nivel[] = [suipacha, tacuari, muestraCaminos];
export const primerNivel = quilmes;
