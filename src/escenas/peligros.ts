import { PELIGRO } from '../datos/camara';
import type { Nivel } from '../datos/batallas/nivel';
import type { Mision } from '../sim/mision';
import { distancia, type Punto } from '../sim/tipos';
import { aPantalla, seVe, type Marco, type Vista } from './encuadre';

export type Lado = 'izquierda' | 'derecha' | 'arriba' | 'abajo';

export const LADOS: readonly Lado[] = ['izquierda', 'derecha', 'arriba', 'abajo'];
export const esLateral = (lado: Lado): boolean => lado === 'izquierda' || lado === 'derecha';

export interface AvisoLejano {
  readonly lado: Lado;
  readonly lugar: Punto;
}

interface Golpeable extends Punto {
  readonly id: number;
  readonly vida: number;
}

type Situacion = Pick<Mision, 'enemigos' | 'muros' | 'canones' | 'protegidos'>;

export class Vigia {
  private readonly vistos = new Map<number, { vida: number; ms: number }>();
  private readonly salidas: readonly Punto[];

  constructor({ salidas, nodos, limiteFiltrados }: Pick<Nivel, 'salidas' | 'nodos' | 'limiteFiltrados'>) {
    this.salidas = Number.isFinite(limiteFiltrados) ? salidas.map((s) => nodos[s]!) : [];
  }

  mirar(delta: number, { enemigos, muros, canones, protegidos }: Situacion): Punto[] {
    const cerca = enemigos
      .map((lugar) => ({ lugar, falta: Math.min(...this.salidas.map((s) => distancia(lugar, s))) }))
      .filter(({ falta }) => falta <= PELIGRO.pxDeSalida)
      .sort((a, b) => a.falta - b.falta);
    const golpeados = [...protegidos, ...canones, ...muros].filter((g) => this.recibeGolpes(g, delta));
    return [...cerca.map(({ lugar }) => lugar), ...golpeados];
  }

  private recibeGolpes({ id, vida }: Golpeable, delta: number): boolean {
    const antes = this.vistos.get(id) ?? { vida, ms: 0 };
    const ms = vida < antes.vida ? PELIGRO.msTrasElGolpe : Math.max(0, antes.ms - delta);
    this.vistos.set(id, { vida, ms });
    return ms > 0;
  }
}

export function ladoDe({ pantalla }: Marco, vista: Vista, lugar: Punto): Lado {
  const { x, y } = aPantalla(vista, lugar);
  const afuera: readonly (readonly [Lado, number])[] = [
    ['izquierda', -x],
    ['derecha', x - pantalla.ancho],
    ['arriba', -y],
    ['abajo', y - pantalla.alto],
  ];
  return afuera.reduce((a, b) => (b[1] > a[1] ? b : a))[0];
}

export function avisosLejanos(marco: Marco, vista: Vista, peligros: readonly Punto[]): AvisoLejano[] {
  const porLado = new Map<Lado, AvisoLejano>();
  for (const { x, y } of peligros) {
    const lugar = { x: Math.min(marco.mapa.ancho, Math.max(0, x)), y: Math.min(marco.mapa.alto, Math.max(0, y)) };
    if (seVe(marco, vista, lugar)) continue;
    const lado = ladoDe(marco, vista, lugar);
    if (!porLado.has(lado)) porLado.set(lado, { lado, lugar });
  }
  return [...porLado.values()];
}

export function separar(lugares: readonly number[], minimo: number, [desde, hasta]: readonly [number, number]): number[] {
  const orden = lugares.map((_, i) => i).sort((a, b) => lugares[a]! - lugares[b]!);
  const puestos = [...lugares];
  orden.forEach((i, n) => {
    const previo = n > 0 ? puestos[orden[n - 1]!]! + minimo : desde;
    puestos[i] = Math.max(previo, puestos[i]!);
  });
  const sobra = Math.max(0, (puestos[orden.at(-1)!] ?? desde) - hasta);
  return puestos.map((p) => p - sobra);
}
