import type { Mapa } from './mapa';

const VADO = 'bajo';

export const mapaDeGalvez: Mapa = {
  fondo: 'assets/mapas/galvez-fondo.png',
  decorado: [
    { imagen: 'rancho', x: 95, base: 215, profundidad: 215 },
    { imagen: 'talas', x: 400, base: 165, profundidad: 165 },
    { imagen: 'talas', x: 870, base: 160, profundidad: 160, espejado: true },
    { imagen: 'talas', x: 205, base: 715, profundidad: 715, espejado: true },
    { imagen: 'talas', x: 890, base: 715, profundidad: 715 },
    { imagen: 'llegada-atras', x: 1208, base: 317, profundidad: 317 },
    { imagen: 'llegada-adelante', x: 1190, base: 422, profundidad: 422 },
  ],
  ingresos: ['ingreso'],
  salidas: ['salida'],
  nodos: {
    ingreso: { x: -40, y: 360 },
    cruce: { x: 230, y: 360 },
    cabecera: { x: 500, y: 360 },
    puente: { x: 740, y: 360 },
    bajo: { x: 230, y: 590 },
    paso: { x: 620, y: 590 },
    orilla: { x: 1040, y: 590 },
    reunion: { x: 1040, y: 360 },
    salida: { x: 1320, y: 360 },
  },
  tramos: [
    { desde: 'ingreso', hasta: 'cruce' },
    { desde: 'cruce', hasta: 'cabecera', peso: 2 },
    { desde: 'cabecera', hasta: 'puente' },
    { desde: 'puente', hasta: 'reunion' },
    { desde: 'cruce', hasta: VADO },
    { desde: VADO, hasta: 'paso' },
    { desde: 'paso', hasta: 'orilla' },
    { desde: 'orilla', hasta: 'reunion' },
    { desde: 'reunion', hasta: 'salida' },
  ],
  puestos: [
    { x: 350, y: 250 },
    { x: 400, y: 475 },
    { x: 810, y: 250 },
    { x: 950, y: 250 },
    { x: 810, y: 475 },
    { x: 950, y: 475 },
  ],
  reuniones: [
    { x: 350, y: 360 },
    { x: 400, y: 590 },
    { x: 810, y: 360 },
    { x: 950, y: 360 },
    { x: 810, y: 590 },
    { x: 950, y: 590 },
  ],
  muros: [],
  azoteas: [],
  retaguardia: [
    { x: 1180, y: 190 },
    { x: 1180, y: 490 },
    { x: 1180, y: 610 },
  ],
};
