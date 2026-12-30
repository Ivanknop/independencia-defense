import { describe, expect, it } from 'vitest';
import { exodo } from '../src/datos/batallas/exodo';
import { galvez } from '../src/datos/batallas/galvez';
import type { Nivel } from '../src/datos/batallas/nivel';
import { quilmes } from '../src/datos/batallas/quilmes';
import { tucuman } from '../src/datos/batallas/tucuman';
import { BOTON_EMPEZAR, BOTON_SALIR } from '../src/ui/posiciones';
import type { Punto } from '../src/sim/tipos';
import { leerOpacidad } from './png';

const MEDIO_ANCHO_CAMINO = 42;
/** De una llegada, solo el pie queda en el suelo: lo demás se levanta por delante del camino. */
const PIE_DE_LLEGADA = 16;
const PUESTO = { izquierda: 48, arriba: 45, lado: 96 };

type Zona = { izq: number; der: number; arriba: number; abajo: number };
const adentro = ({ izq, der, arriba, abajo }: Zona, x: number, y: number) =>
  x >= izq && x < der && y >= arriba && y < abajo;

const caminoDe = (nivel: Nivel): Zona[] => nivel.tramos.map(({ desde, hasta }) => {
  const [a, b] = [nivel.nodos[desde]!, nivel.nodos[hasta]!];
  return {
    izq: Math.min(a.x, b.x) - MEDIO_ANCHO_CAMINO,
    der: Math.max(a.x, b.x) + MEDIO_ANCHO_CAMINO,
    arriba: Math.min(a.y, b.y) - MEDIO_ANCHO_CAMINO,
    abajo: Math.max(a.y, b.y) + MEDIO_ANCHO_CAMINO,
  };
});
const pisaElCamino = ({ nodos, tramos }: Nivel, x: number, y: number) =>
  tramos.some(({ desde, hasta }) => {
    const [a, b] = [nodos[desde]!, nodos[hasta]!];
    const [dx, dy] = [b.x - a.x, b.y - a.y];
    const parte = Math.min(1, Math.max(0, ((x - a.x) * dx + (y - a.y) * dy) / (dx * dx + dy * dy)));
    return Math.hypot(x - a.x - dx * parte, y - a.y - dy * parte) < MEDIO_ANCHO_CAMINO;
  });
const lotesEn = (centros: readonly Punto[]): Zona[] => centros.map(({ x, y }) => ({
  izq: x - PUESTO.izquierda,
  der: x - PUESTO.izquierda + PUESTO.lado,
  arriba: y - PUESTO.arriba,
  abajo: y - PUESTO.arriba + PUESTO.lado,
}));
const botones: Zona[] = [BOTON_SALIR, BOTON_EMPEZAR].map(({ tipo, x, y }) => {
  const { ancho, alto } = leerOpacidad(`public/assets/ui/boton-${tipo}.png`);
  return { izq: x - ancho / 2, der: x + ancho / 2, arriba: y - alto / 2, abajo: y + alto / 2 };
});

describe.each([
  ['Quilmes', quilmes],
  ['Gálvez', galvez],
  ['Éxodo', exodo],
  ['Tucumán', tucuman],
] as const)('decorado de %s', (_, nivel) => {
  const seMueveDebajo = nivel.tamano !== undefined;
  const camino = caminoDe(nivel);
  const puestos = lotesEn(nivel.puestos);
  const produccion = lotesEn(nivel.retaguardia);

  it.each(nivel.decorado.map((d) => [`${d.imagen} ${d.x},${d.base}`, d] as const))(
    '%s no pisa el camino, un puesto, un lote ni un botón',
    (_nombre, { imagen, x: izquierda, base, espejado }) => {
      const { ancho, alto, opaco } = leerOpacidad(`public/assets/mapas/${nivel.id}/${imagen}.png`);
      const pisados = new Set<string>();
      const desde = imagen.startsWith('llegada-') ? alto - PIE_DE_LLEGADA : 0;
      for (let j = desde; j < alto; j++) {
        for (let i = 0; i < ancho; i++) {
          if (!opaco(espejado ? ancho - 1 - i : i, j)) continue;
          const [x, y] = [izquierda + i, base - alto + j];
          if (pisaElCamino(nivel, x, y)) pisados.add('camino');
          for (const [nombre, zonas] of Object.entries({ puestos, produccion, botones: seMueveDebajo ? [] : botones })) {
            if (zonas.some((z) => adentro(z, x, y))) pisados.add(nombre);
          }
        }
      }
      expect([...pisados]).toEqual([]);
    },
  );

  it.skipIf(seMueveDebajo)('los botones no tapan el camino, un puesto ni un lote', () => {
    for (const b of botones) {
      for (const z of [...camino, ...puestos, ...produccion]) {
        expect(b.izq < z.der && b.der > z.izq && b.arriba < z.abajo && b.abajo > z.arriba).toBe(false);
      }
    }
  });
});
