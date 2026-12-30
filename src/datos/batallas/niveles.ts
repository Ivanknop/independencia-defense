import { exodo } from './exodo';
import { galvez } from './galvez';
import { huaqui } from './huaqui';
import { incursion } from './incursion';
import { lasPiedras } from './las-piedras';
import { muestraAncha } from './muestra-ancha';
import { muestraCaminos } from './muestra-caminos';
import { muestraGrande } from './muestra-grande';
import type { Nivel } from './nivel';
import { quilmes } from './quilmes';
import { suipacha } from './suipacha';
import { tacuari } from './tacuari';
import { tucuman } from './tucuman';

export const niveles: readonly Nivel[] = [
  quilmes,
  galvez,
  incursion,
  suipacha,
  tacuari,
  lasPiedras,
  huaqui,
  exodo,
  tucuman,
];
export const nivelesEnObra: readonly Nivel[] = [muestraCaminos, muestraGrande, muestraAncha];
