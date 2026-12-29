import { describe, expect, it } from 'vitest';
import { incursion } from '../src/datos/batallas/incursion';
import { quilmes } from '../src/datos/batallas/quilmes';
import { catalogo } from '../src/datos/catalogo';
import type { Nivel } from '../src/datos/batallas/nivel';
import { Curvas } from '../src/escenas/curvas';
import { Mision } from '../src/sim/mision';
import { distancia, type Punto } from '../src/sim/tipos';

function recorrer(nivel: Nivel): { real: Punto; dibujado: Punto }[][] {
  const m = new Mision({ ...nivel, limiteFiltrados: 1000 }, catalogo, nivel.ajustes, 1806);
  for (const puesto of [0, 1, 2]) m.ordenar({ tipo: 'colocar', puesto });
  m.ordenar({ tipo: 'empezar' });
  m.tropas.length = 0;
  const curvas = new Curvas(nivel);
  const caminos = new Map<number, { real: Punto; dibujado: Punto }[]>();
  while (m.estado === 'en-curso') {
    m.avanzar();
    for (const e of m.enemigos) {
      const real = { x: e.x - e.desplazamiento.x, y: e.y - e.desplazamiento.y };
      caminos.set(e.id, [...(caminos.get(e.id) ?? []), { real, dibujado: curvas.suavizar(e, real) }]);
    }
  }
  return [...caminos.values()];
}

describe('curvas del dibujo', () => {
  it.each([
    ['quilmes', quilmes],
    ['incursion', incursion],
  ] as const)('en %s el dibujo no salta ni se aleja del recorrido', (_, nivel) => {
    const { velocidad } = catalogo.enemigos.infante_britanico!;
    for (const camino of recorrer(nivel)) {
      camino.forEach(({ real, dibujado }, i) => {
        expect(distancia(real, dibujado)).toBeLessThan(11);
        if (i > 0) expect(distancia(dibujado, camino[i - 1]!.dibujado)).toBeLessThan((velocidad / 20) * 1.05);
      });
    }
  });

  it('en Quilmes dobla sin pasar por la esquina', () => {
    const { pajonal } = quilmes.nodos;
    const [camino] = recorrer(quilmes);
    expect(Math.min(...camino!.map(({ real }) => distancia(real, pajonal!)))).toBeLessThan(2);
    expect(Math.min(...camino!.map(({ dibujado }) => distancia(dibujado, pajonal!)))).toBeGreaterThan(9);
  });
});
