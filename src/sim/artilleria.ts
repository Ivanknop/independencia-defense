import { distancia, type Punto } from './tipos';

interface Alcanzable extends Punto {
  readonly vida: number;
  readonly falta: number;
}

interface Tiro {
  readonly alcance: number;
  readonly alcanceMinimo: number;
  readonly radioDano: number;
  readonly gradosDeTiro: number;
}

const enPie = ({ vida }: { readonly vida: number }) => vida > 0;

export function alcanzados<T extends Alcanzable>(centro: Punto, enemigos: readonly T[], radio: number): T[] {
  return enemigos.filter((e) => enPie(e) && distancia(centro, e) <= radio);
}

function deCostado(canon: Punto, { x, y }: Punto, grados: number): boolean {
  const pendiente = Math.tan((grados * Math.PI) / 180);
  return Math.abs(y - canon.y) <= Math.abs(x - canon.x) * pendiente;
}

export function elegirBlanco<T extends Alcanzable>(
  canon: Punto,
  enemigos: readonly T[],
  { alcance, alcanceMinimo, radioDano, gradosDeTiro }: Tiro,
): T | undefined {
  let mejor: { blanco: T; cuantos: number } | undefined;
  for (const blanco of enemigos) {
    const lejos = distancia(canon, blanco);
    if (!enPie(blanco) || lejos < alcanceMinimo || lejos > alcance || !deCostado(canon, blanco, gradosDeTiro)) continue;
    const cuantos = alcanzados(blanco, enemigos, radioDano).length;
    const empata = cuantos === mejor?.cuantos && blanco.falta < mejor.blanco.falta;
    if (!mejor || cuantos > mejor.cuantos || empata) mejor = { blanco, cuantos };
  }
  return mejor?.blanco;
}
