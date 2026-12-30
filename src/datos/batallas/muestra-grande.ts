import { mapaDeMuestraGrande } from '../mapas/muestra-grande';
import type { Nivel } from './nivel';

export const muestraGrande: Nivel = {
  id: 'muestra-grande',
  ...mapaDeMuestraGrande,
  objetivo: { tipo: 'no-dejar-pasar' },
  limiteFiltrados: 15,
  pabellones: ['milicianos'],
  conversiones: ['patricios'],
  produccion: ['aserradero', 'armeria'],
  fortificable: true,
  oleadas: [
    [
      { unidad: 'linea_realista', cantidad: 4, segundosEntreUnidades: 1 },
      { unidad: 'linea_realista', cantidad: 4, segundosEntreUnidades: 1, ingreso: 'sur' },
    ],
    [{ unidad: 'linea_realista', cantidad: 8, segundosEntreUnidades: 1, ingreso: 'sur' }],
  ],
  recursos: ['madera', 'armas'],
  ajustes: { segundosHastaOleada: 3, recursos: { caudales: 0, madera: 600, armas: 600, vestuario: 0 } },
};
