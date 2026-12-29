import { ajustes } from '../ajustes';
import { placas } from '../textos/placas';
import { cartasDeIncursion } from './incursion-cartas';
import { decorado } from './incursion-decorado';
import type { Nivel } from './nivel';

/**
 * Las coordenadas coinciden con public/assets/mapas/incursion-fondo.png:
 * si se mueve algo aca, hay que rehacer el fondo.
 */
export const incursion: Nivel = {
  id: 'incursion',
  fondo: 'assets/mapas/incursion-fondo.png',
  decorado,
  ingreso: 'ingreso',
  llegada: 'porton',
  objetivo: { tipo: 'no-dejar-pasar' },
  limiteFiltrados: 20,
  nodos: {
    ingreso: { x: -40, y: 360 },
    plaza: { x: 200, y: 360 },
    noroeste: { x: 200, y: 150 },
    suroeste: { x: 200, y: 590 },
    norte: { x: 560, y: 150 },
    sur: { x: 560, y: 590 },
    centro: { x: 560, y: 360 },
    noreste: { x: 920, y: 150 },
    sureste: { x: 920, y: 590 },
    reunion: { x: 920, y: 360 },
    porton: { x: 1130, y: 360 },
  },
  tramos: [
    { desde: 'ingreso', hasta: 'plaza', peso: 1 },
    { desde: 'plaza', hasta: 'noroeste', peso: 1 },
    { desde: 'plaza', hasta: 'suroeste', peso: 1 },
    { desde: 'noroeste', hasta: 'norte', peso: 1 },
    { desde: 'suroeste', hasta: 'sur', peso: 1 },
    { desde: 'norte', hasta: 'noreste', peso: 1 },
    { desde: 'norte', hasta: 'centro', peso: 1 },
    { desde: 'sur', hasta: 'sureste', peso: 1 },
    { desde: 'sur', hasta: 'centro', peso: 1 },
    { desde: 'centro', hasta: 'reunion', peso: 1 },
    { desde: 'noreste', hasta: 'reunion', peso: 1 },
    { desde: 'sureste', hasta: 'reunion', peso: 1 },
    { desde: 'reunion', hasta: 'porton', peso: 1 },
  ],
  puestos: [
    { x: 286, y: 394 },
    { x: 286, y: 504 },
    { x: 474, y: 250 },
    { x: 474, y: 500 },
    { x: 646, y: 255 },
    { x: 834, y: 255 },
    { x: 646, y: 475 },
    { x: 834, y: 475 },
    { x: 1018, y: 270 },
    { x: 1018, y: 450 },
  ],
  reuniones: [
    { x: 200, y: 394 },
    { x: 200, y: 504 },
    { x: 474, y: 150 },
    { x: 474, y: 590 },
    { x: 646, y: 360 },
    { x: 920, y: 255 },
    { x: 560, y: 475 },
    { x: 920, y: 475 },
    { x: 1018, y: 360 },
    { x: 1018, y: 360 },
  ],
  muros: [
    { x: 380, y: 150 },
    { x: 380, y: 590 },
    { x: 740, y: 360 },
    { x: 1018, y: 360 },
  ],
  azoteas: [
    { x: 740, y: 236 },
    { x: 740, y: 456 },
  ],
  retaguardia: [
    { x: 1200, y: 164 },
    { x: 1200, y: 266 },
    { x: 1200, y: 460 },
    { x: 1200, y: 562 },
  ],
  pabellones: ['milicianos'],
  conversiones: ['patricios'],
  produccion: ['aserradero', 'armeria'],
  filtradosDanan: true,
  vecesVidaEnemigo: 1.5,
  oleadas: [
    [{ unidad: 'linea_britanica', cantidad: 10, segundosEntreUnidades: 1.8 }],
    [{ unidad: 'linea_britanica', cantidad: 18, segundosEntreUnidades: 1.4 }],
    [{ unidad: 'linea_britanica', cantidad: 28, segundosEntreUnidades: 1.1 }],
    [{ unidad: 'linea_britanica', cantidad: 42, segundosEntreUnidades: 0.8 }],
    [{ unidad: 'linea_britanica', cantidad: 60, segundosEntreUnidades: 0.5 }],
  ],
  recursos: ['madera', 'armas'],
  ajustes,
  cartas: cartasDeIncursion,
  placaPrevia: placas.defensa,
};

