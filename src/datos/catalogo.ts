import type { Catalogo, DefEnemigo, DefTropa } from '../sim/tipos';

const infanteria: DefTropa = {
  vida: 180,
  dano: 14,
  segundosEntreAtaques: 1,
  alcance: 34,
  velocidad: 70,
  radioBloqueo: 80,
};
const infanteriaDeLinea: DefEnemigo = { vida: 120, dano: 13, segundosEntreAtaques: 1.2, alcance: 84, velocidad: 42 };

export const catalogo: Catalogo = {
  tropas: {
    infanteria,
    miliciano: infanteria,
    cazadores: { vida: 40, dano: 12, segundosEntreAtaques: 1.8, alcance: 230, velocidad: 70, radioBloqueo: null },
  },
  enemigos: {
    linea_realista: infanteriaDeLinea,
    linea_britanica: infanteriaDeLinea,
  },
  pabellones: {
    infanteria: {
      costo: { madera: 60 },
      costoSoldado: { armas: 5 },
      dotacion: 4,
      segundosEntrenamiento: 3,
    },
    cazadores: {
      costo: { madera: 70 },
      costoSoldado: { armas: 8 },
      dotacion: 3,
      segundosEntrenamiento: 4,
    },
  },
  produccion: {
    estancia: { costo: { caudales: 30, madera: 40 }, recurso: 'caudales', cantidadPorNivel: [10, 16, 24] },
    aserradero: {
      costo: { madera: 30 },
      recurso: 'madera',
      cantidadPorNivel: [5, 8, 12],
      cantidadPorOleada: [30, 48, 72],
    },
    armeria: {
      costo: { madera: 40 },
      recurso: 'armas',
      cantidadPorNivel: [3, 5, 7],
      cantidadPorOleada: [30, 50, 70],
    },
    tienda: { costo: { caudales: 50, madera: 20 }, recurso: 'vestuario', cantidadPorNivel: [3, 5, 7] },
  },
  reglas: {
    variacionDano: 0.2,
    desvioMaximo: 12,
    separacionInfantes: { x: 48, y: 20 },
    separacionCazadores: 36,
    separacionFormaciones: 24,
    puertaDesdePuesto: { x: 0, y: 18 },
    segundosEntreEntregas: 10,
    mejora: { vecesCosto: [1, 1.5], aumentoVida: 0.1, aumentoDano: 0.1, soldadosExtra: 1 },
    fraccionDevuelta: 0.5,
    fraccionReparacion: 0.25,
    ayudaVecinos: { madera: 20 },
    margenesCalle: { lado: 24, arriba: 40, abajo: 10 },
  },
};
