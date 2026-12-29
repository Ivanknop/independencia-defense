import { placas } from '../textos/placas';
import { cartasDeGalvez } from './galvez-cartas';
import { mapaDeGalvez } from '../mapas/galvez';
import type { Nivel } from './nivel';

const VADO = 'bajo';

export const galvez: Nivel = {
  id: 'galvez',
  ...mapaDeGalvez,
  objetivo: { tipo: 'no-dejar-pasar' },
  limiteFiltrados: 12,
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
