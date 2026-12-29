import { ajustes } from '../ajustes';
import { placas } from '../textos/placas';
import { cartasDeIncursion } from './incursion-cartas';
import { mapaDeIncursion } from '../mapas/incursion';
import type { Nivel } from './nivel';

export const incursion: Nivel = {
  id: 'incursion',
  ...mapaDeIncursion,
  objetivo: { tipo: 'no-dejar-pasar' },
  limiteFiltrados: 20,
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

