import { ventajasDeMayo } from '../interludios/mayo';
import { placas } from '../textos/placas';
import { mapaDeSuipacha } from '../mapas/suipacha';
import type { Nivel } from './nivel';
import { cartasDeSuipacha } from './suipacha-cartas';

export const suipacha: Nivel = {
  id: 'suipacha',
  ...mapaDeSuipacha,
  objetivo: { tipo: 'no-dejar-pasar' },
  limiteFiltrados: 15,
  pabellones: ['milicianos'],
  conversiones: ['patricios'],
  retiradaFingida: true,
  produccion: ['aserradero', 'armeria'],
  vecesVidaEnemigo: 1.7,
  oleadas: [
    [{ unidad: 'linea_realista', cantidad: 16, segundosEntreUnidades: 1.4 }],
    [{ unidad: 'linea_realista', cantidad: 26, segundosEntreUnidades: 0.8 }],
    [{ unidad: 'linea_realista', cantidad: 36, segundosEntreUnidades: 0.4 }],
    [{ unidad: 'linea_realista', cantidad: 48, segundosEntreUnidades: 0.2 }],
  ],
  recursos: ['madera', 'armas'],
  ajustes: {
    segundosHastaOleada: 3,
    recursos: { caudales: 0, madera: 150, armas: 120, vestuario: 0 },
  },
  ventajas: { id: 'mayo', decision: ventajasDeMayo },
  cartas: cartasDeSuipacha,
  placaPrevia: placas.antesDeSuipacha,
  placa: placas.suipacha,
};
