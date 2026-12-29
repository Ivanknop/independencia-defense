import { describe, expect, it } from 'vitest';
import { galvez } from '../src/datos/batallas/galvez';
import { incursion } from '../src/datos/batallas/incursion';
import type { Nivel } from '../src/datos/batallas/nivel';
import { niveles } from '../src/datos/batallas/niveles';
import { quilmes } from '../src/datos/batallas/quilmes';
import { catalogo } from '../src/datos/catalogo';
import { Mision, type DefMision } from '../src/sim/mision';
import type { Recursos } from '../src/sim/tipos';

const muchos: Recursos = { caudales: 0, madera: 9000, armas: 9000, vestuario: 0 };
const { conversion } = catalogo.pabellones.milicianos;
const costo = conversion!.costo;

const crear = (nivel: Nivel, recursos: Recursos = muchos, cambios: Partial<DefMision> = {}) =>
  new Mision({ ...nivel, ...cambios }, catalogo, { ...nivel.ajustes, recursos }, 1806);

function hasta(m: Mision, listo: () => boolean, segundos = 120): void {
  for (let i = 0; i < segundos * 20 && !listo(); i++) m.avanzar();
  expect(listo()).toBe(true);
}

const formados = (m: Mision, cuantos: number) => () =>
  m.tropas.length === cuantos && m.tropas.every((t) => t.formado && !t.enMarcha);

function conRancho(recursos?: Recursos, cambios?: Partial<DefMision>, puesto = 0): Mision {
  const m = crear(incursion, recursos, cambios);
  expect(m.ordenar({ tipo: 'construir', puesto, pabellon: 'milicianos' })).toEqual({ ok: true });
  hasta(m, formados(m, 4));
  return m;
}

const convertir = (m: Mision, puesto = 0) => m.ordenar({ tipo: 'convertir', puesto });

describe('tropas por nivel', () => {
  it('se juega Quilmes, Gálvez y la Defensa, contra británicos', () => {
    expect(niveles.map(({ id, siguiente }) => [id, siguiente])).toEqual([
      ['quilmes', 'galvez'],
      ['galvez', 'incursion'],
      ['incursion', undefined],
    ]);
    const enemigos = niveles.flatMap((n) => n.oleadas.flat().map((t) => t.unidad));
    expect([...new Set(enemigos)]).toEqual(['linea_britanica']);
    expect(quilmes.tropaPrestada!.tipo).toBe('miliciano');
  });

  it.each([
    ['galvez', galvez],
    ['incursion', incursion],
  ] as const)('en %s solo se construye el rancho de milicianos', (_, nivel) => {
    const m = crear(nivel);
    expect(m.ordenar({ tipo: 'construir', puesto: 0, pabellon: 'patricios' })).toEqual({
      ok: false,
      motivo: 'no-disponible',
    });
    expect(m.ordenar({ tipo: 'construir', puesto: 0, pabellon: 'milicianos' })).toEqual({ ok: true });
    hasta(m, formados(m, 4));
    expect(m.tropas.every((t) => t.tipo === 'miliciano')).toBe(true);
  });

  it('en Gálvez el rancho no se convierte', () => {
    const m = crear(galvez);
    m.ordenar({ tipo: 'construir', puesto: 0, pabellon: 'milicianos' });
    expect(m.conversionDe(m.pabellones[0]!)).toBeNull();
    expect(convertir(m)).toEqual({ ok: false, motivo: 'no-disponible' });
  });
});

describe('convertir el rancho en cuartel', () => {
  it('se paga, conserva nivel y ancla, y no se repite', () => {
    const m = conRancho();
    const pabellon = m.pabellones[0]!;
    m.ordenar({ tipo: 'mejorar', puesto: 0 });
    expect(m.ordenar({ tipo: 'mover-tropa', puesto: 0, a: { x: 200, y: 480 } }).ok).toBe(true);
    const ancla = m.puntoDelAncla(pabellon);
    const { madera, armas } = m.recursos;
    expect(convertir(m)).toEqual({ ok: true });
    expect(m.recursos).toMatchObject({ madera: madera - costo.madera!, armas: armas - costo.armas! });
    expect(pabellon).toMatchObject({ tipo: 'patricios', nivel: 2 });
    expect(m.puntoDelAncla(pabellon)).toEqual(ancla);
    expect(convertir(m)).toEqual({ ok: false, motivo: 'no-disponible' });
  });

  it.each(['madera', 'armas'] as const)('sin %s no se convierte ni se cobra', (falta) => {
    const m = conRancho();
    m.recursos[falta] = costo[falta]! - 1;
    const antes = { ...m.recursos };
    expect(convertir(m)).toEqual({ ok: false, motivo: 'faltan-recursos' });
    expect(m.recursos).toEqual(antes);
    expect(m.pabellones[0]!.tipo).toBe('milicianos');
  });

  it('la tropa pasa a patricios en el acto, con el mismo porcentaje de vida', () => {
    const m = conRancho();
    const herido = m.tropas[0]!;
    herido.vida = herido.vidaMaxima * 0.4;
    convertir(m);
    expect(m.tropas.every((t) => t.tipo === 'patricio')).toBe(true);
    expect(herido.vida / herido.vidaMaxima).toBeCloseTo(0.4);
  });

  it('el que pelea termina como miliciano y recién después pasa a patricio', () => {
    const m = conRancho();
    m.ordenar({ tipo: 'seguir' });
    hasta(m, () => m.tropas.some((t) => t.frenaA !== null));
    const pelea = m.tropas.find((t) => t.frenaA !== null)!;
    convertir(m);
    expect(pelea.tipo).toBe('miliciano');
    expect(m.tropas.filter((t) => t.frenaA === null).every((t) => t.tipo === 'patricio')).toBe(true);
    pelea.vida = pelea.vidaMaxima;
    const { vida } = pelea;
    for (let i = 0; i < 20 * 60 && pelea.frenaA !== null; i++) {
      expect(pelea.tipo).toBe('miliciano');
      pelea.vida = vida;
      m.avanzar();
    }
    m.avanzar();
    expect(pelea.frenaA).toBeNull();
    expect(pelea.tipo).toBe('patricio');
  });

  it('los reemplazos salen patricios y cuestan sus armas', () => {
    const m = conRancho();
    convertir(m);
    m.tropas.splice(0, 1);
    const { armas } = m.recursos;
    hasta(m, formados(m, 4));
    expect(m.tropas.every((t) => t.tipo === 'patricio')).toBe(true);
    expect(armas - m.recursos.armas).toBe(catalogo.pabellones.patricios.costoSoldado.armas);
  });

  it('al vender el cuartel vuelve la mitad de la madera, y las armas no', () => {
    const m = conRancho();
    convertir(m);
    const { madera, armas } = m.recursos;
    m.ordenar({ tipo: 'vender', puesto: 0 });
    const gastada = catalogo.pabellones.milicianos.costo.madera! + costo.madera!;
    expect(m.recursos).toMatchObject({ madera: madera + gastada / 2, armas });
  });
});
