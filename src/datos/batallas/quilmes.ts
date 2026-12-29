import { mapaDeQuilmes } from '../mapas/quilmes';
import type { Nivel } from './nivel';
import { cartasDeQuilmes } from './quilmes-cartas';

export const quilmes: Nivel = {
  id: 'quilmes',
  ...mapaDeQuilmes,
  lluvia: true,
  objetivo: { tipo: 'no-dejar-pasar' },
  limiteFiltrados: 6,
  pabellones: [],
  produccion: [],
  tropaPrestada: { tipo: 'miliciano', grupos: 3, soldadosPorGrupo: 4 },
  oleadas: [
    [
      { unidad: 'linea_britanica', cantidad: 6, segundosEntreUnidades: 2.5 },
      { unidad: 'linea_britanica', cantidad: 12, segundosEntreUnidades: 0.8 },
    ],
  ],
  recursos: [],
  cartas: cartasDeQuilmes(mapaDeQuilmes.puestos),
  siguiente: 'galvez',
  ajustes: {
    segundosHastaOleada: 3,
    recursos: { caudales: 0, madera: 0, armas: 0, vestuario: 0 },
  },
};
