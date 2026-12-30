import { mapaDeLasPiedras } from '../mapas/las-piedras';
import { placas } from '../textos/placas';
import { cartasDeLasPiedras } from './las-piedras-cartas';
import type { Nivel } from './nivel';

export const lasPiedras: Nivel = {
  id: 'las-piedras',
  ...mapaDeLasPiedras,
  objetivo: { tipo: 'no-dejar-pasar' },
  limiteFiltrados: 15,
  pabellones: ['milicianos'],
  conversiones: ['patricios'],
  produccion: ['aserradero', 'armeria'],
  desercionDesde: 3,
  vecesVidaEnemigo: 2.4,
  columna: { jinetes: 6, segundos: 20, usos: 3, usosPorOleada: 1, desdeOleada: 2 },
  oleadas: [
    [{ unidad: 'linea_realista', cantidad: 26, segundosEntreUnidades: 1.3 }],
    [{ unidad: 'linea_realista', cantidad: 36, segundosEntreUnidades: 1 }],
    [{ unidad: 'linea_realista', cantidad: 46, segundosEntreUnidades: 0.7 }],
    [{ unidad: 'linea_realista', cantidad: 58, segundosEntreUnidades: 0.5 }],
  ],
  recursos: ['madera', 'armas'],
  ajustes: {
    segundosHastaOleada: 3,
    recursos: { caudales: 0, madera: 220, armas: 140, vestuario: 0 },
  },
  cartas: cartasDeLasPiedras,
  placaPrevia: placas.antesDeLasPiedras,
  placa: placas.lasPiedras,
};
