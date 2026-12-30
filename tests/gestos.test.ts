import { describe, expect, it } from 'vitest';
import { Gestos } from '../src/escenas/gestos';

const armar = () => new Gestos(() => 10);

describe('gestos sobre el mapa', () => {
  it('hasta 10 píxeles es un toque', () => {
    const g = armar();
    g.bajar(1, { x: 100, y: 100 });
    expect(g.mover(1, { x: 106, y: 108 })).toBeNull();
    expect(g.arrastra).toBe(false);
  });

  it('más de 10 es un arrastre, que no pierde lo ya recorrido', () => {
    const g = armar();
    g.bajar(1, { x: 100, y: 100 });
    expect(g.mover(1, { x: 105, y: 100 })).toBeNull();
    expect(g.mover(1, { x: 111, y: 100 })).toEqual({ desde: { x: 100, y: 100 }, hasta: { x: 111, y: 100 }, escala: 1 });
    expect(g.arrastra).toBe(true);
  });

  it('sigue siendo arrastre aunque vuelva al punto de partida, hasta levantar el dedo', () => {
    const g = armar();
    g.bajar(1, { x: 100, y: 100 });
    g.mover(1, { x: 140, y: 100 });
    g.mover(1, { x: 100, y: 100 });
    expect(g.arrastra).toBe(true);
    g.soltar(1);
    expect(g.arrastra).toBe(false);
  });

  it('dos dedos pellizcan, y levantar uno no convierte el otro en toque', () => {
    const g = armar();
    g.bajar(1, { x: 100, y: 100 });
    g.bajar(2, { x: 200, y: 100 });
    expect(g.mover(2, { x: 300, y: 100 })).toEqual({ desde: { x: 150, y: 100 }, hasta: { x: 200, y: 100 }, escala: 2 });
    g.soltar(1);
    expect(g.arrastra).toBe(true);
  });

  it('un dedo que no se apoyó en el mapa no lo mueve', () => {
    expect(armar().mover(1, { x: 500, y: 500 })).toBeNull();
  });
});
