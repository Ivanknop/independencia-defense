import { placas } from '../textos/placas';
import { cartasDeGalvez } from './galvez-cartas';
import type { Nivel } from './nivel';

const VADO = 'bajo';

export const galvez: Nivel = {
  id: 'galvez',
  fondo: 'assets/mapas/galvez-fondo.png',
  decorado: [
    { imagen: 'rancho', x: 95, base: 215, profundidad: 215 },
    { imagen: 'talas', x: 400, base: 165, profundidad: 165 },
    { imagen: 'talas', x: 870, base: 160, profundidad: 160, espejado: true },
    { imagen: 'talas', x: 205, base: 715, profundidad: 715, espejado: true },
    { imagen: 'talas', x: 890, base: 715, profundidad: 715 },
  ],
  ingreso: 'ingreso',
  llegada: 'salida',
  objetivo: { tipo: 'no-dejar-pasar' },
  limiteFiltrados: 12,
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
    { desde: 'ingreso', hasta: 'cruce', peso: 1 },
    { desde: 'cruce', hasta: 'cabecera', peso: 2 },
    { desde: 'cabecera', hasta: 'puente', peso: 1 },
    { desde: 'puente', hasta: 'reunion', peso: 1 },
    { desde: 'cruce', hasta: VADO, peso: 1 },
    { desde: VADO, hasta: 'paso', peso: 1 },
    { desde: 'paso', hasta: 'orilla', peso: 1 },
    { desde: 'orilla', hasta: 'reunion', peso: 1 },
    { desde: 'reunion', hasta: 'salida', peso: 1 },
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
  pabellones: ['milicianos'],
  produccion: ['aserradero', 'armeria'],
  oleadas: [
    [{ unidad: 'linea_britanica', cantidad: 8, segundosEntreUnidades: 2.2, evitaNodo: VADO }],
    [{ unidad: 'linea_britanica', cantidad: 10, segundosEntreUnidades: 1.9 }],
    [{ unidad: 'linea_britanica', cantidad: 12, segundosEntreUnidades: 1 }],
  ],
  recursos: ['madera', 'armas'],
  ajustes: {
    segundosHastaOleada: 3,
    recursos: { caudales: 0, madera: 110, armas: 50, vestuario: 0 },
  },
  cartas: cartasDeGalvez,
  quema: {
    quemado: { imagen: 'puente-quemado', x: 430, y: 285 },
    fuego: { x: 540, y: 325, ancho: 175, alto: 75 },
    caminoY: 360,
  },
  placa: placas.galvez,
  siguiente: 'incursion',
};
