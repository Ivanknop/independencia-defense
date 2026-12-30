import { distancia, type Punto } from '../sim/tipos';

export interface Gesto {
  readonly desde: Punto;
  readonly hasta: Punto;
  readonly escala: number;
}

const medio = ([a, b = a]: readonly Punto[]): Punto => ({ x: (a!.x + b!.x) / 2, y: (a!.y + b!.y) / 2 });
const separacion = ([a, b]: readonly Punto[]) => (a && b ? Math.max(1, distancia(a, b)) : 1);

export class Gestos {
  arrastra = false;
  private readonly dedos = new Map<number, Punto>();

  constructor(private readonly pxDeToque: () => number) {}

  bajar(id: number, en: Punto): void {
    if (this.dedos.size === 0) this.arrastra = false;
    this.dedos.set(id, en);
    if (this.dedos.size > 1) this.arrastra = true;
  }

  mover(id: number, en: Punto): Gesto | null {
    const antes = this.dedos.get(id);
    if (!antes) return null;
    if (!this.arrastra && distancia(antes, en) <= this.pxDeToque()) return null;
    this.arrastra = true;
    const previos = this.dosPrimeros();
    this.dedos.set(id, en);
    const ahora = this.dosPrimeros();
    return { desde: medio(previos), hasta: medio(ahora), escala: separacion(ahora) / separacion(previos) };
  }

  soltar(id: number): void {
    this.dedos.delete(id);
    if (this.dedos.size === 0) this.arrastra = false;
  }

  private dosPrimeros(): Punto[] {
    return [...this.dedos.values()].slice(0, 2);
  }
}
