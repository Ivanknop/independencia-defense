import { mapaDeMuestra } from '../mapas/muestra-caminos';
import type { Nivel } from './nivel';

export const muestraCaminos: Nivel = {
  id: 'muestra-caminos',
  ...mapaDeMuestra,
  objetivo: { tipo: 'no-dejar-pasar' },
  limiteFiltrados: 15,
  pabellones: ['milicianos'],
  conversiones: ['patricios'],
  produccion: ['aserradero'],
  oleadas: [
    [
      { unidad: 'linea_realista', cantidad: 4, segundosEntreUnidades: 1.5 },
      { unidad: 'linea_realista', cantidad: 6, segundosEntreUnidades: 1, ingreso: 'sinuoso0' },
      { unidad: 'linea_britanica', cantidad: 3, segundosEntreUnidades: 2, ingreso: 'arriba' },
    ],
    [{ unidad: 'linea_realista', cantidad: 8, segundosEntreUnidades: 1, ingreso: 'arriba' }],
  ],
  recursos: ['madera', 'armas'],
  ajustes: { segundosHastaOleada: 3, recursos: { caudales: 0, madera: 300, armas: 300, vestuario: 0 } },
};
