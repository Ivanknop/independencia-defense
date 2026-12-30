import { mapaDeMuestraAncha, rutaDeMuestra } from '../mapas/muestra-ancha';
import { antesDeOleada } from './cartas-comunes';
import type { Nivel } from './nivel';

const [ATRAS, NORTE, SUR] = mapaDeMuestraAncha.ingresos as readonly [string, string, string];
const CARRETAS = 6;
const MURO_LEJANO = mapaDeMuestraAncha.muros[2]!;

export const muestraAncha: Nivel = {
  id: 'muestra-ancha',
  ...mapaDeMuestraAncha,
  objetivo: { tipo: 'escoltar', minimo: 2, segundosPorOleada: 40 },
  limiteFiltrados: Infinity,
  marcha: {
    unidad: 'carreta',
    grupos: Array.from({ length: CARRETAS }, (_, i) => ({ ingreso: ATRAS, cantidad: 1, alSegundo: i * 4 })),
    ruta: rutaDeMuestra,
  },
  columna: { jinetes: 6, segundos: 20, usos: 3, usosPorOleada: 1, desdeOleada: 1 },
  pabellones: ['milicianos'],
  conversiones: ['patricios'],
  produccion: ['aserradero', 'armeria'],
  fortificable: true,
  oleadas: [
    [
      { unidad: 'linea_realista', cantidad: 26, segundosEntreUnidades: 0.5, ingreso: ATRAS },
      { unidad: 'linea_realista', cantidad: 20, segundosEntreUnidades: 0.5, ingreso: NORTE },
      { unidad: 'linea_realista', cantidad: 20, segundosEntreUnidades: 0.5, ingreso: SUR },
    ],
    [{ unidad: 'linea_realista', cantidad: 10, segundosEntreUnidades: 1, ingreso: NORTE }],
  ],
  recursos: ['madera', 'armas'],
  ajustes: { segundosHastaOleada: 3, recursos: { caudales: 0, madera: 600, armas: 600, vestuario: 0 } },
  cartas: [
    {
      id: 'muro',
      tanda: 1,
      desde: antesDeOleada(1),
      x: 320,
      y: 400,
      zonas: [{ forma: 'elipse', ...MURO_LEJANO, radioX: 50, radioY: 50 }],
    },
  ],
};
