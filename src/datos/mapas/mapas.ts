import { mapaDeExodo } from './exodo';
import { mapaDeGalvez } from './galvez';
import { mapaDeHuaqui } from './huaqui';
import { mapaDeIncursion } from './incursion';
import { mapaDeLasPiedras } from './las-piedras';
import type { Mapa } from './mapa';
import { mapaDeMuestraAncha } from './muestra-ancha';
import { mapaDeMuestra } from './muestra-caminos';
import { mapaDeMuestraGrande } from './muestra-grande';
import { mapaDeQuilmes } from './quilmes';
import { mapaDeSuipacha } from './suipacha';
import { mapaDeTacuari } from './tacuari';
import { mapaDeTucuman } from './tucuman';

export const mapas: Readonly<Record<string, Mapa>> = {
  quilmes: mapaDeQuilmes,
  galvez: mapaDeGalvez,
  incursion: mapaDeIncursion,
  suipacha: mapaDeSuipacha,
  tacuari: mapaDeTacuari,
  lasPiedras: mapaDeLasPiedras,
  huaqui: mapaDeHuaqui,
  exodo: mapaDeExodo,
  tucuman: mapaDeTucuman,
  muestra: mapaDeMuestra,
  muestraGrande: mapaDeMuestraGrande,
  muestraAncha: mapaDeMuestraAncha,
};
