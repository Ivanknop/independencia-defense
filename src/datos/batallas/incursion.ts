/**
 * Mision generica: una incursion enemiga en una ciudad colonial.
 * Las coordenadas son del lienzo logico de 1280 x 720 y coinciden con
 * public/assets/mapas/incursion-fondo.png. Si se mueve algo aca, hay que
 * rehacer el fondo. Oleadas y pesos son hipotesis de balance.
 */
export interface Punto {
  readonly x: number;
  readonly y: number;
}

export interface Tramo {
  readonly desde: string;
  readonly hasta: string;
  /** Probabilidad relativa de tomar este tramo cuando el camino se bifurca. */
  readonly peso: number;
}

export interface Oleada {
  readonly unidad: string;
  readonly cantidad: number;
  readonly segundosEntreUnidades: number;
}

export interface Mision {
  readonly id: string;
  readonly fondo: string;
  readonly ingreso: string;
  readonly llegada: string;
  /** Se pierde cuando pasan MAS de esta cantidad: con 20, al pasar el 21. */
  readonly limiteFiltrados: number;
  readonly nodos: Readonly<Record<string, Punto>>;
  readonly tramos: readonly Tramo[];
  readonly puestos: readonly Punto[];
  readonly muros: readonly Punto[];
  readonly azoteas: readonly Punto[];
  /** Dónde forma en la calle la tropa de cada puesto, en el mismo orden. */
  readonly reuniones: readonly Punto[];
  /** Lotes de producción. */
  readonly retaguardia: readonly Punto[];
  readonly oleadas: readonly Oleada[];
}

export const incursion: Mision = {
  id: 'incursion',
  fondo: 'assets/mapas/incursion-fondo.png',
  ingreso: 'ingreso',
  llegada: 'porton',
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
  oleadas: [
    { unidad: 'linea_realista', cantidad: 6, segundosEntreUnidades: 2.5 },
    { unidad: 'linea_realista', cantidad: 8, segundosEntreUnidades: 2.2 },
    { unidad: 'linea_realista', cantidad: 10, segundosEntreUnidades: 2 },
    { unidad: 'linea_realista', cantidad: 14, segundosEntreUnidades: 1.8 },
    { unidad: 'linea_realista', cantidad: 20, segundosEntreUnidades: 1.5 },
  ],
};

