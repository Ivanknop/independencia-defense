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
  readonly desde: string;
  readonly hasta: string;
  readonly peso: number;
  readonly inicio: Punto;
  readonly fin: Punto;
  readonly largo: number;
  readonly direccion: Punto;
}

export interface Ubicacion {
  readonly tramo: Tramo;
  readonly avance: number;
}

export class Recorrido {
  private readonly tramos: Tramo[] = [];
  private readonly salidas = new Map<string, Tramo[]>();
  private readonly saltos: ReadonlyMap<string, ReadonlyMap<string, Salto>>;
  private readonly nodos: Readonly<Record<string, Punto>>;

  constructor({ nodos, tramos }: DefRecorrido) {
    this.nodos = nodos;
    for (const { desde, hasta, peso } of tramos) {
      const inicio = nodos[desde];
      const fin = nodos[hasta];
      if (!inicio || !fin) throw new Error(`El tramo ${desde}-${hasta} usa un nodo que no existe.`);
      const largo = distancia(inicio, fin);
      if (largo === 0 || peso <= 0) throw new Error(`El tramo ${desde}-${hasta} no tiene largo o peso.`);
      const direccion = { x: (fin.x - inicio.x) / largo, y: (fin.y - inicio.y) / largo };
      const tramo = { desde, hasta, peso, inicio, fin, largo, direccion };
      this.tramos.push(tramo);
      this.salidas.set(desde, [...(this.salidas.get(desde) ?? []), tramo]);
    }
    this.saltos = calcularSaltos(this.tramos);
  }

  sortearTramo(nodo: string, azar: Azar, evita?: string): Tramo | null {
    const opciones = (this.salidas.get(nodo) ?? []).filter((t) => t.hasta !== evita);
    if (opciones.length <= 1) return opciones[0] ?? null;
    let resto = azar() * opciones.reduce((suma, t) => suma + t.peso, 0);
    for (const tramo of opciones) {
      resto -= tramo.peso;
      if (resto < 0) return tramo;
    }
    return opciones[opciones.length - 1] ?? null;
  }

  /** `desde` y todos los nodos a los que se llega caminando hacia adelante, sin pasar de una meta. */
  alcanzables(desde: string, metas: ReadonlySet<string>): ReadonlySet<string> {
    const vistos = new Set([desde]);
    for (const nodo of vistos) {
      if (metas.has(nodo)) continue;
      for (const { hasta } of this.salidas.get(nodo) ?? []) vistos.add(hasta);
    }
    return vistos;
  }

  unicaSalida(nodo: string): Tramo | null {
    const opciones = this.salidas.get(nodo) ?? [];
    return opciones.length === 1 ? opciones[0]! : null;
  }

  /** Nodos por los que hay que pasar y largo total, caminando la calle en cualquier sentido. */
  porCalle(a: Punto, b: Punto): { largo: number; nodos: Punto[] } {
    const [desde, hasta] = [this.ubicarMasCercano(a), this.ubicarMasCercano(b)];
    if (desde.tramo === hasta.tramo) return { largo: distancia(a, b), nodos: [] };
    let mejor = { largo: Infinity, sale: '', entra: '' };
    for (const [sale, primero] of extremos(desde)) {
      for (const [entra, ultimo] of extremos(hasta)) {
        const medio = sale === entra ? 0 : (this.saltos.get(sale)?.get(entra)?.largo ?? Infinity);
        const largo = primero + medio + ultimo;
        if (largo < mejor.largo) mejor = { largo, sale, entra };
      }
    }
    if (mejor.largo === Infinity) return { largo: Infinity, nodos: [] };
    const nombres = [mejor.sale];
    while (nombres.at(-1) !== mejor.entra) nombres.push(this.saltos.get(nombres.at(-1)!)!.get(mejor.entra)!.siguiente);
    return { largo: mejor.largo, nodos: nombres.map((n) => this.nodos[n]!) };
  }

  /** El punto de calle más cercano a `p` entre los que quedan dentro del círculo. */
  ubicarEnCirculo(p: Punto, centro: Punto, radio: number): (Ubicacion & { desde: number; hasta: number }) | null {
    let mejor: (Ubicacion & { desde: number; hasta: number; lejania: number }) | null = null;
    for (const tramo of this.tramos) {
      const { inicio, direccion, largo } = tramo;
      const proyectar = (q: Punto) => (q.x - inicio.x) * direccion.x + (q.y - inicio.y) * direccion.y;
      const pie = proyectar(centro);
      const altura = distancia(centro, { x: inicio.x + direccion.x * pie, y: inicio.y + direccion.y * pie });
      if (altura > radio) continue;
      const medio = Math.sqrt(radio ** 2 - altura ** 2);
      const [desde, hasta] = [Math.max(0, pie - medio), Math.min(largo, pie + medio)];
      if (desde > hasta) continue;
      const avance = Math.min(hasta, Math.max(desde, proyectar(p)));
      const lejania = distancia(p, puntoEnTramo(tramo, avance));
      if (!mejor || lejania < mejor.lejania) mejor = { tramo, avance, desde, hasta, lejania };
    }
    return mejor;
  }

  ubicarMasCercano(p: Punto): Ubicacion {
    let mejor: (Ubicacion & { lejania: number }) | null = null;
    for (const tramo of this.tramos) {
      const { inicio, direccion, largo } = tramo;
      const proyeccion = (p.x - inicio.x) * direccion.x + (p.y - inicio.y) * direccion.y;
      const avance = Math.min(largo, Math.max(0, proyeccion));
      const lejania = distancia(p, puntoEnTramo(tramo, avance));
      if (!mejor || lejania < mejor.lejania) mejor = { tramo, avance, lejania };
    }
    if (!mejor) throw new Error('El recorrido no tiene tramos.');
    return mejor;
  }
}

interface Salto {
  readonly largo: number;
  readonly siguiente: string;
}

const extremos = ({ tramo, avance }: Ubicacion) =>
  [
    [tramo.desde, avance],
    [tramo.hasta, tramo.largo - avance],
  ] as const;

function calcularSaltos(tramos: readonly Tramo[]): Map<string, Map<string, Salto>> {
  const saltos = new Map<string, Map<string, Salto>>();
  const probar = (a: string, b: string, salto: Salto) => {
    if (!saltos.has(a)) saltos.set(a, new Map());
    const conocidos = saltos.get(a)!;
    if (a !== b && salto.largo < (conocidos.get(b)?.largo ?? Infinity)) conocidos.set(b, salto);
  };
  for (const { desde, hasta, largo } of tramos) {
    probar(desde, hasta, { largo, siguiente: hasta });
    probar(hasta, desde, { largo, siguiente: desde });
  }
  const nombres = [...saltos.keys()];
  for (const medio of nombres) {
    for (const a of nombres) {
      const ida = saltos.get(a)!.get(medio);
      if (!ida) continue;
      for (const [b, vuelta] of saltos.get(medio)!) {
        probar(a, b, { largo: ida.largo + vuelta.largo, siguiente: ida.siguiente });
      }
    }
  }
  return saltos;
}

export function puntoEnTramo({ inicio, direccion, largo }: Tramo, avance: number): Punto {
  const d = Math.min(largo, avance);
  return { x: inicio.x + direccion.x * d, y: inicio.y + direccion.y * d };
}
