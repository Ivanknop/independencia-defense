import { describe, expect, it } from 'vitest';
import { galvez } from '../src/datos/batallas/galvez';
import { incursion } from '../src/datos/batallas/incursion';
import { quilmes } from '../src/datos/batallas/quilmes';
import { catalogo } from '../src/datos/catalogo';
import { Mision, type DefMision, type Enemigo, type EventoMision, type Tropa } from '../src/sim/mision';
import { Recorrido } from '../src/sim/recorrido';
import { distancia, type Arma, type TipoTropa } from '../src/sim/tipos';

const { fusil, fusil_patricio: fusilDePatricio, lanza } = catalogo.armas;
const { alcancePersecucion } = catalogo.reglas;
const sinVariacion = { ...catalogo, reglas: { ...catalogo.reglas, variacionDano: 0, desvioMaximo: 0 } };

const calleRecta = (tipo: TipoTropa, cambios: Partial<DefMision> = {}): DefMision => ({
  ingresos: ['a'],
  salidas: ['c'],
  limiteFiltrados: 1000,
  nodos: { a: { x: 0, y: 300 }, b: { x: 600, y: 300 }, c: { x: 1200, y: 300 } },
  tramos: [
    { desde: 'a', hasta: 'b', peso: 1 },
    { desde: 'b', hasta: 'c', peso: 1 },
  ],
  puestos: [{ x: 400, y: 200 }],
  reuniones: [{ x: 400, y: 300 }],
  retaguardia: [],
  pabellones: [],
  produccion: [],
  tropaPrestada: { tipo, grupos: 1, soldadosPorGrupo: 1 },
  oleadas: [[{ unidad: 'linea_britanica', cantidad: 1, segundosEntreUnidades: 1 }]],
  ...cambios,
});

function empezar(def: DefMision): Mision {
  const m = new Mision(def, sinVariacion, quilmes.ajustes, 1806);
  expect(m.ordenar({ tipo: 'colocar', puesto: 0 })).toEqual({ ok: true });
  expect(m.ordenar({ tipo: 'empezar' })).toEqual({ ok: true });
  return m;
}

function hasta(m: Mision, listo: (eventos: EventoMision[]) => boolean): EventoMision[] {
  const vistos: EventoMision[] = [];
  for (let i = 0; i < 20 * 120; i++) {
    const eventos = m.avanzar();
    vistos.push(...eventos);
    if (listo(eventos)) return vistos;
  }
  throw new Error('No pasó lo esperado en dos minutos.');
}

const tira = (id: number) => (eventos: EventoMision[]) => eventos.some((e) => e.tipo === 'disparo' && e.id === id);

describe('ataque según el arma', () => {
  it.each([
    ['quilmes', quilmes],
    ['galvez', galvez],
    ['incursion', incursion],
  ] as const)('en %s la lanza solo pega de cerca y el fusil, nunca a más de su alcance', (_, nivel) => {
    const m = new Mision(
      { ...nivel, limiteFiltrados: 1000 },
      catalogo,
      { ...nivel.ajustes, recursos: { caudales: 0, madera: 9000, armas: 9000, vestuario: 0 } },
      1806,
    );
    for (const puesto of [0, 1, 2]) {
      m.ordenar({ tipo: 'colocar', puesto });
      m.ordenar({ tipo: 'construir', puesto, pabellon: 'milicianos' });
    }
    m.ordenar({ tipo: 'empezar' });
    const armaDe = new Map<number, Arma>();
    let [golpes, disparos] = [0, 0];
    while (m.estado === 'en-curso' || m.estado === 'entre-oleadas') {
      m.ordenar({ tipo: 'seguir' });
      for (const t of m.tropas) armaDe.set(t.id, catalogo.tropas[t.tipo].arma);
      for (const e of m.enemigos) armaDe.set(e.id, catalogo.enemigos[e.unidad]!.arma);
      for (const e of m.avanzar()) {
        if (e.tipo !== 'golpe' && e.tipo !== 'disparo') continue;
        const arma = armaDe.get(e.id) ?? 'fusil';
        const lejos = distancia(e.desde, e.hasta);
        if (e.tipo === 'golpe') {
          golpes++;
          expect(lejos).toBeLessThanOrEqual(catalogo.armas[arma].alcance);
        } else {
          disparos++;
          expect(catalogo.armas[arma].disparo).not.toBeNull();
          expect(lejos).toBeGreaterThan(fusil.alcance);
          expect(lejos).toBeLessThanOrEqual(catalogo.armas[arma].disparo!.alcance);
        }
      }
    }
    expect(lanza.disparo).toBeNull();
    expect(golpes).toBeGreaterThan(0);
    expect(disparos).toBeGreaterThan(0);
  });

  it('el fusil se detiene, apunta, dispara y recarga mientras camina', () => {
    const m = empezar(calleRecta('patricio'));
    const tropa = m.tropas[0]!;
    tropa.vida = 1e6;
    tropa.pasosParaTirar = 1e6;
    hasta(m, () => m.enemigos[0]?.apunta != null);
    const enemigo = m.enemigos[0]!;
    enemigo.vida = 1e6;
    const { x } = enemigo;
    const desde = m.paso;
    hasta(m, tira(enemigo.id));
    expect(enemigo.x).toBe(x);
    expect((m.paso - desde) / 20).toBeCloseTo(fusil.disparo!.segundosApuntar);
    expect(1e6 - tropa.vida).toBeCloseTo(catalogo.enemigos.linea_britanica!.dano * fusil.disparo!.vecesDano);
    expect(fusil.disparo!.vecesDano).toBeLessThan(1);
    expect(enemigo.pasosParaTirar / 20).toBe(fusil.disparo!.segundosRecarga);
  });
});

describe('responder al tiro', () => {
  it('el miliciano herido va hacia quien le tiró, lo mata de cerca y vuelve a su lugar', () => {
    const oleadas = [[{ unidad: 'linea_britanica', cantidad: 2, segundosEntreUnidades: 30 }]];
    const m = empezar(calleRecta('miliciano', { oleadas }));
    const tropa = m.tropas[0]!;
    tropa.vida = 1e6;
    const lugar = { x: tropa.x, y: tropa.y };
    hasta(m, (e) => e.some((x) => x.tipo === 'disparo'));
    const enemigo = m.enemigos[0]!;
    expect(distancia(tropa, enemigo)).toBeGreaterThan(80);
    expect([tropa.frenaA, enemigo.frenadoPor]).toEqual([enemigo.id, tropa.id]);
    const parado = enemigo.x;
    hasta(m, (e) => e.some((x) => x.tipo === 'golpe' && x.id === tropa.id));
    expect(enemigo.x).toBe(parado);
    expect(distancia(tropa, lugar)).toBeGreaterThan(30);
    enemigo.vida = 0;
    m.avanzar();
    expect(tropa.frenaA).toBeNull();
    for (let i = 0; i < 20 * 5; i++) m.avanzar();
    expect(distancia(tropa, lugar)).toBeLessThan(0.01);
    expect(m.filtrados).toBe(0);
  });

  it('el enemigo herido va hacia el patricio y después retoma su camino', () => {
    const m = empezar(calleRecta('patricio'));
    const tropa = m.tropas[0]!;
    hasta(m, tira(tropa.id));
    const enemigo = m.enemigos[0]!;
    enemigo.vida = 1e6;
    hasta(m, () => enemigo.frenadoPor !== null);
    expect([enemigo.frenadoPor, enemigo.sale]).toEqual([tropa.id, true]);
    hasta(m, (e) => e.some((x) => x.tipo === 'golpe' && x.id === enemigo.id));
    expect(distancia(tropa, enemigo)).toBeLessThanOrEqual(fusil.alcance);
    const { x } = enemigo;
    tropa.vida = 0;
    hasta(m, () => enemigo.enCamino);
    expect(enemigo.x).toBeGreaterThanOrEqual(x);
    hasta(m, (e) => e.some((f) => f.tipo === 'filtrado'));
    expect(m.filtrados).toBe(1);
  });

  it('el patricio pega desde lejos, antes de que le puedan tirar, y varias veces hasta que llegan', () => {
    const m = empezar(calleRecta('patricio'));
    const tropa = m.tropas[0]!;
    tropa.vida = 1e6;
    hasta(m, tira(tropa.id));
    const enemigo = m.enemigos[0]!;
    const primera = distancia(tropa, enemigo);
    expect(primera).toBeGreaterThan(fusilDePatricio.disparo!.alcance - 20);
    expect(primera).toBeGreaterThan(fusil.disparo!.alcance);
    enemigo.vida = 1e6;
    const vistos = hasta(m, () => distancia(tropa, enemigo) <= fusil.alcance);
    expect(vistos.filter((e) => e.tipo === 'disparo' && e.id === tropa.id).length).toBeGreaterThanOrEqual(2);
  });

  it('si está a más de 160 px caminando, no va', () => {
    const vuelta: Partial<DefMision> = {
      nodos: { a: { x: 0, y: 300 }, b: { x: 600, y: 300 }, d: { x: 600, y: 400 }, c: { x: 0, y: 400 } },
      tramos: [
        { desde: 'a', hasta: 'b', peso: 1 },
        { desde: 'b', hasta: 'd', peso: 1 },
        { desde: 'd', hasta: 'c', peso: 1 },
      ],
      puestos: [{ x: 300, y: 500 }],
      reuniones: [{ x: 300, y: 400 }],
    };
    const m = empezar(calleRecta('miliciano', vuelta));
    const tropa = m.tropas[0]!;
    tropa.vida = 1e6;
    hasta(m, (e) => e.some((x) => x.tipo === 'disparo'));
    expect(tropa.vida).toBeLessThan(1e6);
    expect(new Recorrido(m.definicion).porCalle(tropa, m.enemigos[0]!).largo).toBeGreaterThan(alcancePersecucion);
    expect(tropa.frenaA).toBeNull();
  });

  it('mientras pelea, un enemigo no se filtra; y quien ya pelea no atrae a otro', () => {
    const def = calleRecta('miliciano', { tropaPrestada: { tipo: 'miliciano', grupos: 1, soldadosPorGrupo: 4 } });
    const m = empezar(def);
    for (const t of m.tropas) t.vida = 1e6;
    hasta(m, () => m.enemigos[0]?.frenadoPor != null);
    m.enemigos[0]!.vida = 1e6;
    for (let i = 0; i < 20 * 60; i++) {
      m.avanzar();
      expect(m.tropas.filter((t) => t.frenaA !== null)).toHaveLength(1);
    }
    expect([m.filtrados, m.enemigos.length]).toEqual([0, 1]);
  });
});

describe('caminar por la calle', () => {
  it('dobla en los nodos y va por el lado más corto', () => {
    const r = new Recorrido(incursion);
    expect(r.porCalle({ x: 400, y: 150 }, { x: 560, y: 250 })).toEqual({ largo: 260, nodos: [{ x: 560, y: 150 }] });
    expect(r.porCalle({ x: 560, y: 250 }, { x: 400, y: 150 }).nodos).toEqual([{ x: 560, y: 150 }]);
    expect(r.porCalle({ x: 400, y: 150 }, { x: 920, y: 250 }).nodos).toEqual([
      { x: 560, y: 150 },
      { x: 920, y: 150 },
    ]);
  });

  it('nadie da saltos: ni al perseguir ni al volver', () => {
    for (const nivel of [quilmes, galvez]) {
      const m = new Mision({ ...nivel, limiteFiltrados: 1000 }, catalogo, nivel.ajustes, 7);
      for (const puesto of [0, 1, 2]) {
        m.ordenar({ tipo: 'colocar', puesto });
        m.ordenar({ tipo: 'construir', puesto, pabellon: 'milicianos' });
      }
      m.ordenar({ tipo: 'empezar' });
      while (m.estado === 'en-curso' || m.estado === 'entre-oleadas') {
        m.ordenar({ tipo: 'seguir' });
        m.avanzar();
        const paso = (u: Tropa | Enemigo) => Math.hypot(u.x - u.xPrevio, u.y - u.yPrevio);
        for (const t of m.tropas) expect(paso(t)).toBeLessThan(3.6);
        for (const e of m.enemigos) expect(paso(e)).toBeLessThan(2.2);
      }
    }
  });
});
