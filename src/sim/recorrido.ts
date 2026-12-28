import type { Azar } from './azar';
import { distancia, type Punto } from './tipos';

export interface DefTramo {
  readonly desde: string;
  readonly hasta: string;
  readonly peso: number;
}

export interface DefRecorrido {
  readonly nodos: Readonly<Record<string, Punto>>;
  readonly tramos: readonly DefTramo[];
}

export interface Tramo {
  readonly hasta: string;
  readonly peso: number;
  readonly inicio: Punto;
  readonly fin: Punto;
  readonly largo: number;
  /** Dirección de la marcha, de largo 1. */
  readonly sentido: Punto;
}

/** Un lugar del recorrido: el tramo y la distancia desde su inicio. */
export interface Ubicacion {
  readonly tramo: Tramo;
  readonly avance: number;
}

/** Caminos que se bifurcan y se vuelven a juntar. */
export class Recorrido {
  private readonly tramos: Tramo[] = [];
  private readonly salidas = new Map<string, Tramo[]>();

  constructor({ nodos, tramos }: DefRecorrido) {
    for (const { desde, hasta, peso } of tramos) {
      const inicio = nodos[desde];
      const fin = nodos[hasta];
      if (!inicio || !fin) throw new Error(`El tramo ${desde}-${hasta} usa un nodo que no existe.`);
      const largo = distancia(inicio, fin);
      if (largo === 0 || peso <= 0) throw new Error(`El tramo ${desde}-${hasta} no tiene largo o peso.`);
      const sentido = { x: (fin.x - inicio.x) / largo, y: (fin.y - inicio.y) / largo };
      const tramo = { hasta, peso, inicio, fin, largo, sentido };
      this.tramos.push(tramo);
      this.salidas.set(desde, [...(this.salidas.get(desde) ?? []), tramo]);
    }
  }

  /** Elige un tramo según su peso, o null si el nodo no tiene salida. Solo usa el azar si hay bifurcación. */
  elegir(nodo: string, azar: Azar): Tramo | null {
    const opciones = this.salidas.get(nodo) ?? [];
    if (opciones.length <= 1) return opciones[0] ?? null;
    let resto = azar() * opciones.reduce((suma, t) => suma + t.peso, 0);
    for (const tramo of opciones) {
      resto -= tramo.peso;
      if (resto < 0) return tramo;
    }
    return opciones[opciones.length - 1] ?? null;
  }

  /** Lugar del recorrido más cercano a un punto. */
  ubicar(p: Punto): Ubicacion {
    let mejor: (Ubicacion & { lejania: number }) | null = null;
    for (const tramo of this.tramos) {
      const { inicio, sentido, largo } = tramo;
      const proyeccion = (p.x - inicio.x) * sentido.x + (p.y - inicio.y) * sentido.y;
      const avance = Math.min(largo, Math.max(0, proyeccion));
      const lejania = distancia(p, puntoEnTramo(tramo, avance));
      if (!mejor || lejania < mejor.lejania) mejor = { tramo, avance, lejania };
    }
    if (!mejor) throw new Error('El recorrido no tiene tramos.');
    return mejor;
  }
}

export function puntoEnTramo({ inicio, sentido, largo }: Tramo, avance: number): Punto {
  const d = Math.min(largo, avance);
  return { x: inicio.x + sentido.x * d, y: inicio.y + sentido.y * d };
}
