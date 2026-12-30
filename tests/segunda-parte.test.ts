import { describe, expect, it } from 'vitest';
import { exodo } from '../src/datos/batallas/exodo';
import { huaqui } from '../src/datos/batallas/huaqui';
import { lasPiedras } from '../src/datos/batallas/las-piedras';
import type { Nivel } from '../src/datos/batallas/nivel';
import { tucuman } from '../src/datos/batallas/tucuman';
import { catalogo } from '../src/datos/catalogo';
import { Mision, type Orden } from '../src/sim/mision';
import { CARTA } from '../src/ui/posiciones';
import { contiene } from '../src/ui/zonas';

const niveles = [lasPiedras, huaqui, exodo, tucuman].map((n) => [n.id, n] as const);

function reparar(m: Mision): void {
  for (const c of m.canones) if (c.vida <= 0) m.ordenar({ tipo: 'reparar-canon', puesto: c.puesto });
  for (const w of m.muros) if (w.vida < w.vidaMaxima * 0.6) m.ordenar({ tipo: 'reparar-muro', punto: w.punto });
}

function jugar(nivel: Nivel, plan: readonly Orden[], semilla: number): Mision {
  const m = new Mision(nivel, catalogo, nivel.ajustes, semilla);
  const cola = [...plan];
  for (let pausa = 0; m.estado === 'en-curso' || m.estado === 'entre-oleadas'; m.avanzar()) {
    while (cola[0] && m.ordenar(cola[0]).ok) cola.shift();
    if (m.paso % 10 === 0) reparar(m);
    if (m.estado === 'entre-oleadas' && ++pausa % 200 === 0) m.ordenar({ tipo: 'seguir' });
  }
  return m;
}

const cuartel = (puesto: number): Orden[] => [
  { tipo: 'construir', puesto, pabellon: 'milicianos' },
  { tipo: 'convertir', puesto },
];
const corral = (puesto: number): Orden => ({ tipo: 'construir', puesto, pabellon: 'jinetes' });
const producir = (lote: number, edificio: 'aserradero' | 'armeria'): Orden => ({ tipo: 'producir', lote, edificio });
const mover = (puesto: number, x: number, y: number): Orden => ({ tipo: 'mover-tropa', puesto, a: { x, y } });
const canon = (puesto: number): Orden => ({ tipo: 'emplazar', puesto });
const mejorar = (puesto: number): Orden => ({ tipo: 'mejorar', puesto });

const buenos: Record<string, Orden[]> = {
  'las-piedras': [
    ...cuartel(4),
    producir(0, 'aserradero'),
    corral(2),
    producir(1, 'armeria'),
    canon(0),
    ...cuartel(3),
    mejorar(4),
    ...cuartel(1),
    mejorar(3),
  ],
  huaqui: [
    { tipo: 'construir', puesto: 0, pabellon: 'milicianos' },
    mover(0, 300, 200),
    { tipo: 'convertir', puesto: 0 },
    ...cuartel(6),
    { tipo: 'levantar-muro', punto: 1 },
    { tipo: 'levantar-muro', punto: 2 },
  ],
  exodo: [
    { tipo: 'construir', puesto: 2, pabellon: 'milicianos' },
    mover(2, 330, 560),
    producir(0, 'aserradero'),
    { tipo: 'convertir', puesto: 2 },
    { tipo: 'construir', puesto: 4, pabellon: 'milicianos' },
    mover(4, 800, 360),
    producir(1, 'armeria'),
    { tipo: 'convertir', puesto: 4 },
    ...cuartel(0),
    canon(5),
    mejorar(2),
    mejorar(4),
  ],
  tucuman: [
    ...cuartel(6),
    producir(0, 'aserradero'),
    ...cuartel(7),
    producir(1, 'armeria'),
    corral(3),
    corral(1),
    canon(5),
    ...cuartel(4),
    mejorar(6),
    mejorar(7),
  ],
};

describe.each(niveles)('%s', (id, nivel) => {
  it.each([1, 2, 3])('sin construir se pierde, y con un buen plan se gana (semilla %i)', { timeout: 30_000 }, (semilla) => {
    expect(jugar(nivel, [], semilla).estado).toBe('derrota');
    expect(jugar(nivel, buenos[id]!, semilla).estado).toBe('victoria');
  });

  it('misma semilla y mismas órdenes, mismo final', { timeout: 30_000 }, () => {
    const [a, b] = [1, 2].map(() => jugar(nivel, buenos[id]!, 7));
    expect(JSON.stringify([a!.paso, a!.recursos, a!.tropas])).toBe(JSON.stringify([b!.paso, b!.recursos, b!.tropas]));
  });

  it('cada placa lleva su fuente', () => {
    for (const placa of [nivel.placa, nivel.placaPrevia]) expect(placa?.fuente?.length).toBeGreaterThan(0);
  });

  it('las cartas entran en la pantalla y no tapan lo que iluminan', () => {
    for (const { x, y, zonas } of nivel.cartas!) {
      expect(x + CARTA.ancho <= 1280 && y + CARTA.alto <= 720).toBe(true);
      for (const z of zonas) for (const px of [x, x + CARTA.ancho]) expect(contiene(z, px, y)).toBe(false);
    }
  });
});
