import { describe, expect, it } from 'vitest';
import { quilmes } from '../src/datos/batallas/quilmes';
import { BOTON_EMPEZAR, BOTON_SALIR } from '../src/ui/posiciones';
import { leerOpacidad } from './png';

const MEDIO_ANCHO_CAMINO = 42;
const PUESTO = { izquierda: 48, arriba: 45, lado: 96 };

type Zona = { izq: number; der: number; arriba: number; abajo: number };
const adentro = ({ izq, der, arriba, abajo }: Zona, x: number, y: number) =>
  x >= izq && x < der && y >= arriba && y < abajo;

const camino: Zona[] = quilmes.tramos.map(({ desde, hasta }) => {
  const [a, b] = [quilmes.nodos[desde]!, quilmes.nodos[hasta]!];
  return {
    izq: Math.min(a.x, b.x) - MEDIO_ANCHO_CAMINO,
    der: Math.max(a.x, b.x) + MEDIO_ANCHO_CAMINO,
    arriba: Math.min(a.y, b.y) - MEDIO_ANCHO_CAMINO,
    abajo: Math.max(a.y, b.y) + MEDIO_ANCHO_CAMINO,
  };
});
const puestos: Zona[] = quilmes.puestos.map(({ x, y }) => ({
  izq: x - PUESTO.izquierda,
  der: x - PUESTO.izquierda + PUESTO.lado,
  arriba: y - PUESTO.arriba,
  abajo: y - PUESTO.arriba + PUESTO.lado,
}));
const botones: Zona[] = [BOTON_SALIR, BOTON_EMPEZAR].map(({ tipo, x, y }) => {
  const { ancho, alto } = leerOpacidad(`public/assets/ui/boton-${tipo}.png`);
  return { izq: x - ancho / 2, der: x + ancho / 2, arriba: y - alto / 2, abajo: y + alto / 2 };
});

describe('decorado de Quilmes', () => {
  it.each(quilmes.decorado.map((d) => [`${d.imagen} ${d.x},${d.base}`, d] as const))(
    '%s no pisa el camino, un puesto ni un botón',
    (_, { imagen, x: izquierda, base, espejado }) => {
      const { ancho, alto, opaco } = leerOpacidad(`public/assets/mapas/quilmes/${imagen}.png`);
      const pisados = new Set<string>();
      for (let j = 0; j < alto; j++) {
        for (let i = 0; i < ancho; i++) {
          if (!opaco(espejado ? ancho - 1 - i : i, j)) continue;
          const [x, y] = [izquierda + i, base - alto + j];
          for (const [nombre, zonas] of Object.entries({ camino, puestos, botones })) {
            if (zonas.some((z) => adentro(z, x, y))) pisados.add(nombre);
          }
        }
      }
      expect([...pisados]).toEqual([]);
    },
  );

  it('los botones no tapan el camino ni un puesto', () => {
    for (const b of botones) {
      for (const z of [...camino, ...puestos]) {
        expect(b.izq < z.der && b.der > z.izq && b.arriba < z.abajo && b.abajo > z.arriba).toBe(false);
      }
    }
  });
});
