import { describe, expect, it } from 'vitest';
import { galvez } from '../src/datos/batallas/galvez';
import { muestraCaminos } from '../src/datos/batallas/muestra-caminos';
import { tacuari } from '../src/datos/batallas/tacuari';
import { catalogo } from '../src/datos/catalogo';
import { Mision, type DefMision, type Orden } from '../src/sim/mision';
import { distancia } from '../src/sim/tipos';
import { mapaFijoConMuros } from './mapa-fijo';

const muchos = { caudales: 0, madera: 9000, armas: 9000, vestuario: 0 };
const { muro: def, reglas } = catalogo;
const MURO_OESTE = 1;
const PUESTO_OESTE = 1;
const porElOeste = (cantidad: number, unidad = 'miliciano_paraguayo') => [
  { unidad, cantidad, segundosEntreUnidades: 0.6, ingreso: 'oeste' },
];

function crear(cambios: Partial<DefMision> = {}, recursos = muchos): Mision {
  return new Mision(
    { ...tacuari, ...mapaFijoConMuros, objetivo: { tipo: 'no-dejar-pasar' }, limiteFiltrados: 1000, oleadas: [porElOeste(6)], ...cambios },
    catalogo,
    { segundosHastaOleada: 0, recursos },
    1811,
  );
}

const ordenar = (m: Mision, orden: Orden) => expect(m.ordenar(orden)).toEqual({ ok: true });
const hasta = (m: Mision, cumple: () => boolean) => {
  for (let i = 0; i < 20 * 300 && !cumple(); i++) m.avanzar();
  expect(cumple()).toBe(true);
};

function conMuro(cambios?: Partial<DefMision>) {
  const m = crear(cambios);
  ordenar(m, { tipo: 'levantar-muro', punto: MURO_OESTE });
  ordenar(m, { tipo: 'seguir' });
  return { m, muro: m.muros[0]! };
}

describe('muros', () => {
  it('nadie lo cruza mientras está en pie; roto, pasan todos', () => {
    const { m, muro } = conMuro();
    while (muro.vida > 0 && m.estado === 'en-curso') {
      m.avanzar();
      if (muro.vida > 0) for (const e of m.enemigos) expect(e.x).toBeLessThan(muro.x);
    }
    expect(muro.vida).toBeLessThanOrEqual(0);
    hasta(m, () => m.estado !== 'en-curso');
    expect(m.filtrados).toBe(6);
  });

  it('se amontonan en filas y solo golpean las primeras', () => {
    const { m, muro } = conMuro({ oleadas: [porElOeste(20)] });
    muro.vida = muro.vidaMaxima = 1e6;
    for (let i = 0; i < 20 * 40; i++) m.avanzar();
    const { enemigos, queGolpean, distancia: primera, separacion } = def.fila;
    expect(m.enemigos.every((e) => e.anteMuro?.id === muro.id)).toBe(true);
    expect(m.enemigos.filter((e) => e.anteMuro?.golpea)).toHaveLength(enemigos * queGolpean);
    const lejos = Math.max(...m.enemigos.map((e) => muro.x - e.x));
    expect(lejos).toBeLessThan(primera + separacion * 5 + reglas.desvioMaximo);
    expect(muro.vida).toBeLessThan(muro.vidaMaxima);
  });

  it('la tropa lo atraviesa para pelear del otro lado', () => {
    const { m, muro } = conMuro();
    ordenar(m, { tipo: 'construir', puesto: PUESTO_OESTE, pabellon: 'milicianos' });
    ordenar(m, { tipo: 'mover-tropa', puesto: PUESTO_OESTE, a: { x: 440, y: 360 } });
    muro.vida = muro.vidaMaxima = 1e6;
    hasta(m, () => m.tropas.some((t) => t.frenaA !== null && t.x < muro.x));
  });

  it('los patricios tiran por encima, y a quien le tiran no cruza', () => {
    const { m, muro } = conMuro({ pabellones: ['milicianos', 'patricios'] });
    ordenar(m, { tipo: 'construir', puesto: PUESTO_OESTE, pabellon: 'patricios' });
    ordenar(m, { tipo: 'mover-tropa', puesto: PUESTO_OESTE, a: { x: 435, y: 360 } });
    muro.vida = muro.vidaMaxima = 1e6;
    let porEncima = 0;
    while (m.estado === 'en-curso') {
      for (const e of m.avanzar()) if (e.tipo === 'disparo' && e.desde.x > muro.x && e.hasta.x < muro.x) porEncima++;
      for (const e of m.enemigos) expect(e.x).toBeLessThan(muro.x);
    }
    expect(porEncima).toBeGreaterThan(0);
    expect(m.filtrados).toBe(0);
  });

  it('sube tres niveles y se paga cada uno', () => {
    const m = crear({}, { ...muchos, madera: 100 });
    ordenar(m, { tipo: 'levantar-muro', punto: 0 });
    const muro = m.muros[0]!;
    expect([m.recursos.madera, muro.vida]).toEqual([70, 300]);
    ordenar(m, { tipo: 'mejorar-muro', punto: 0 });
    expect([m.recursos.madera, muro.vida]).toEqual([40, 600]);
    ordenar(m, { tipo: 'mejorar-muro', punto: 0 });
    expect([m.recursos.madera, muro.vida, muro.nivel]).toEqual([0, 900, 3]);
    expect(m.ordenar({ tipo: 'mejorar-muro', punto: 0 })).toEqual({ ok: false, motivo: 'nivel-maximo' });
    expect(m.ordenar({ tipo: 'levantar-muro', punto: 1 })).toEqual({ ok: false, motivo: 'faltan-recursos' });
  });

  it('se repara en proporción al daño, salvo que lo estén golpeando', () => {
    const { m, muro } = conMuro();
    expect(m.ordenar({ tipo: 'reparar-muro', punto: MURO_OESTE })).toEqual({ ok: false, motivo: 'lote-sano' });
    hasta(m, () => muro.vida < muro.vidaMaxima);
    expect(m.ordenar({ tipo: 'reparar-muro', punto: MURO_OESTE })).toEqual({ ok: false, motivo: 'muro-atacado' });
    hasta(m, () => m.estado !== 'en-curso');
    const roto = crear();
    ordenar(roto, { tipo: 'levantar-muro', punto: 0 });
    roto.muros[0]!.vida = -5;
    expect(roto.ordenar({ tipo: 'mejorar-muro', punto: 0 })).toEqual({ ok: false, motivo: 'muro-roto' });
    const { madera } = roto.recursos;
    ordenar(roto, { tipo: 'reparar-muro', punto: 0 });
    expect(madera - roto.recursos.madera).toBe(Math.ceil(30 * reglas.fraccionReparacion));
    expect(roto.muros[0]!.vida).toBe(300);
  });

  it('recién roto no se levanta con los enemigos encima; al irse, sí', () => {
    const { m, muro } = conMuro();
    hasta(m, () => muro.vida <= 0);
    expect(m.ordenar({ tipo: 'reparar-muro', punto: MURO_OESTE })).toEqual({ ok: false, motivo: 'muro-atacado' });
    hasta(m, () => m.enemigos.every((e) => distancia(e, muro) > def.distanciaAtacado));
    ordenar(m, { tipo: 'reparar-muro', punto: MURO_OESTE });
    expect(muro.vida).toBe(muro.vidaMaxima);
  });

  it('va solo en los puntos marcados y en los niveles que lo admiten', () => {
    const m = crear();
    expect(m.ordenar({ tipo: 'levantar-muro', punto: 99 })).toEqual({ ok: false, motivo: 'punto-inexistente' });
    expect(m.ordenar({ tipo: 'reparar-muro', punto: 0 })).toEqual({ ok: false, motivo: 'sin-muro' });
    ordenar(m, { tipo: 'levantar-muro', punto: 0 });
    expect(m.ordenar({ tipo: 'levantar-muro', punto: 0 })).toEqual({ ok: false, motivo: 'muro-levantado' });
    const otro = new Mision(galvez, catalogo, { ...galvez.ajustes, recursos: muchos }, 1);
    expect(otro.ordenar({ tipo: 'levantar-muro', punto: 0 })).toEqual({ ok: false, motivo: 'no-disponible' });
  });

  it('también frena en un camino curvo de tramos cortos', () => {
    const punto = muestraCaminos.nodos.sinuoso9!;
    const otro = muestraCaminos.nodos.sinuoso10!;
    const enMedio = { x: (punto.x + otro.x) / 2, y: (punto.y + otro.y) / 2 };
    const m = new Mision(
      {
        ...muestraCaminos,
        muros: [enMedio],
        fortificable: true,
        limiteFiltrados: 1000,
        oleadas: [[{ unidad: 'miliciano_paraguayo', cantidad: 16, segundosEntreUnidades: 0.5, ingreso: 'sinuoso0' }]],
      },
      catalogo,
      { segundosHastaOleada: 0, recursos: muchos },
      1,
    );
    ordenar(m, { tipo: 'levantar-muro', punto: 0 });
    ordenar(m, { tipo: 'seguir' });
    const [muro] = m.muros;
    muro!.vida = 1e6;
    for (let i = 0; i < 20 * 40; i++) m.avanzar();
    expect(m.enemigos).toHaveLength(16);
    for (const e of m.enemigos) {
      expect(e.anteMuro).not.toBeNull();
      expect(distancia(e, muro!)).toBeLessThan(def.fila.distancia + 4 * def.fila.separacion + reglas.desvioMaximo);
    }
  });
});
