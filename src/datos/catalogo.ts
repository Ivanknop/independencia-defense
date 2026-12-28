import type { Catalogo } from '../sim/tipos';

/** Valores iniciales de balance. Costos y dotaciones salen de docs/DISENO.md; el resto se ajusta jugando. */
export const catalogo: Catalogo = {
  tropas: {
    infanteria: { vida: 180, dano: 14, recarga: 1, alcance: 34, velocidad: 70, bloqueo: 80 },
    cazadores: { vida: 40, dano: 12, recarga: 1.8, alcance: 230, velocidad: 70, bloqueo: null },
  },
  enemigos: {
    linea_realista: { vida: 120, dano: 13, recarga: 1.2, alcance: 84, velocidad: 42 },
  },
  pabellones: {
    infanteria: {
      costo: { caudales: 70, madera: 40 },
      costoSoldado: { armas: 5, vestuario: 5 },
      dotacion: 4,
      entrenamiento: 3,
    },
    cazadores: {
      costo: { caudales: 80, madera: 40 },
      costoSoldado: { armas: 8, vestuario: 4 },
      dotacion: 3,
      entrenamiento: 4,
    },
  },
  // Por entrega y por nivel. Los niveles 2 y 3 rinden x1,6 y x2,4
  produccion: {
    estancia: { costo: { caudales: 30, madera: 40 }, recurso: 'caudales', cantidad: [10, 16, 24] },
    aserradero: { costo: { caudales: 60 }, recurso: 'madera', cantidad: [5, 8, 12] },
    armeria: { costo: { caudales: 60, madera: 20 }, recurso: 'armas', cantidad: [3, 5, 7] },
    tienda: { costo: { caudales: 50, madera: 20 }, recurso: 'vestuario', cantidad: [3, 5, 7] },
  },
  reglas: {
    variacionDano: 0.2,
    desplazamiento: 12,
    formacionInfanteria: { x: 48, y: 20 },
    formacionCazadores: 36,
    separacionFormaciones: 24,
    // Pisa 2 px delante de la base del edificio, que está en y + 40
    puerta: { x: 0, y: 18 },
    segundosEntreEntregas: 10,
    mejora: { costos: [1, 1.5], vida: 0.1, dano: 0.1, dotacion: 1 },
    devolucion: 0.5,
    // Con los pies 24 px debajo del camino, más de 10 hacia abajo pisa el muro
    bordes: { lado: 24, arriba: 40, abajo: 10 },
  },
};
