import { describe, expect, it } from 'vitest';
import { suipacha } from '../src/datos/batallas/suipacha';
import { galvez } from '../src/datos/batallas/galvez';
import { catalogo } from '../src/datos/catalogo';
import { elegirBlanco } from '../src/sim/artilleria';
import { Mision, type DefMision, type EventoMision } from '../src/sim/mision';
import type { Recursos } from '../src/sim/tipos';
import { mapaFijo } from './mapa-fijo';

const nivelDePrueba = { ...suipacha, ...mapaFijo };
const { artilleria } = catalogo;
const muchos: Recursos = { caudales: 0, madera: 9000, armas: 9000, vestuario: 0 };
const EXACTO = { ...catalogo, reglas: { ...catalogo.reglas, variacionDano: 0 } };
const SALIDA = 4;
const PUESTO = 2;
const OTRO = 3;
const COBERTURA = 5;

const crear = (cambios: Partial<DefMision> = {}, recursos = muchos, canonesGratis = 0) =>
  new Mision({ ...nivelDePrueba, limiteFiltrados: 1000, ...cambios }, EXACTO, { segundosHastaOleada: 0, recursos, canonesGratis }, 1810);

const enemigo = (x: number, adelanto = 0, vida = 100) => ({ x, y: 0, vida, falta: 1000 - adelanto });
const origen = { x: 0, y: 0 };
const primerNivel = { ...artilleria, alcance: artilleria.alcancePorNivel[0]! };

describe('elección del blanco', () => {
  const { alcance, alcanceMinimo, radioDano } = primerNivel;

  it('no tira a los que tiene encima ni a los que están lejos', () => {
    expect(elegirBlanco(origen, [enemigo(alcanceMinimo - 1), enemigo(alcance + 1)], primerNivel)).toBeUndefined();
    for (const x of [alcanceMinimo, alcance]) expect(elegirBlanco(origen, [enemigo(x)], primerNivel)?.x).toBe(x);
  });

  it('prefiere donde hay más, y si empatan al más adelantado', () => {
    const solo = enemigo(-100, 999);
    const grupo = [enemigo(100, 1), enemigo(100 + radioDano, 2)];
    expect(elegirBlanco(origen, [solo, ...grupo], primerNivel)).toBe(grupo[1]);
    expect(elegirBlanco(origen, [enemigo(100, 5), solo], primerNivel)).toBe(solo);
  });

  it('tira de costado, a izquierda o a derecha, hasta 45 grados', () => {
    const en = (x: number, y: number) => elegirBlanco(origen, [{ ...enemigo(x), y }], primerNivel);
    for (const [x, y] of [[100, 99], [-100, 99], [-100, -99]] as const) expect(en(x, y)).toBeDefined();
    for (const [x, y] of [[0, 150], [0, -150], [100, 101], [-100, -101]] as const) expect(en(x, y)).toBeUndefined();
  });

  it('no cuenta a los caídos', () => {
    expect(elegirBlanco(origen, [enemigo(100, 1, 0)], primerNivel)).toBeUndefined();
  });
});

function conCanon(cambios?: Partial<DefMision>) {
  const m = crear(cambios);
  expect(m.ordenar({ tipo: 'emplazar', puesto: SALIDA })).toEqual({ ok: true });
  m.ordenar({ tipo: 'seguir' });
  return { m, canon: m.canones[0]! };
}

function hastaCanonazo(m: Mision): Extract<EventoMision, { tipo: 'canonazo' }> {
  for (let i = 0; i < 20 * 120; i++) {
    const tiro = m.avanzar().find((e) => e.tipo === 'canonazo');
    if (tiro) return tiro;
  }
  throw new Error('El cañón no tiró.');
}

describe('el cañón en la batalla', () => {
  it('daña a todos los del área y a nadie más', () => {
    const { m } = conCanon();
    while (m.enemigos.length < 3) m.avanzar();
    for (const e of m.enemigos) Object.assign(e, { vida: 1000, vidaMaxima: 1000 });
    const [a, b, lejos] = m.enemigos;
    const enLaCalle = { tramo: a!.tramo, avanceEnTramo: 0 };
    Object.assign(a!, enLaCalle, { x: 900, y: 360, apunta: { blanco: -1, pasos: 99 } });
    Object.assign(b!, enLaCalle, { x: 930, y: 360, apunta: { blanco: -1, pasos: 99 } });
    m.avanzar();
    const { dano } = artilleria;
    expect([a!.vida, b!.vida, lejos!.vida]).toEqual([1000 - dano, 1000 - dano, 1000]);
  });

  it('espera la recarga entre tiros', () => {
    const { m } = conCanon({ vecesVidaEnemigo: 50 });
    hastaCanonazo(m);
    const primero = m.paso;
    hastaCanonazo(m);
    expect(m.paso - primero).toBeGreaterThanOrEqual(artilleria.segundosRecargaPorNivel[0]! * 20);
  });

  it('mejora primero la recarga y después el alcance', () => {
    const { alcancePorNivel, segundosRecargaPorNivel } = artilleria;
    expect(segundosRecargaPorNivel[1]).toBeLessThan(segundosRecargaPorNivel[0]!);
    expect(alcancePorNivel[1]).toBe(alcancePorNivel[0]);
    expect(alcancePorNivel[2]).toBeGreaterThan(alcancePorNivel[1]!);
    const { m, canon } = conCanon({ vecesVidaEnemigo: 50 });
    for (let i = 0; i < 2; i++) m.ordenar({ tipo: 'mejorar', puesto: SALIDA });
    expect(m.alcanceCanon(canon)).toBe(alcancePorNivel[2]);
    const { desde, hasta } = hastaCanonazo(m);
    expect(Math.hypot(hasta.x - desde.x, hasta.y - desde.y)).toBeGreaterThan(alcancePorNivel[0]!);
    expect(canon.pasosParaTirar).toBe(segundosRecargaPorNivel[2]! * 20);
  });

  it('con un enemigo encima y sin tropa no tira; si la tropa lo cubre, sí', () => {
    const jugar = (conTropa: boolean) => {
      const { m, canon } = conCanon({ vecesVidaEnemigo: 50 });
      if (conTropa) m.ordenar({ tipo: 'construir', puesto: COBERTURA, pabellon: 'milicianos' });
      const tiros = { hostigado: 0, cubierto: 0 };
      while (m.estado === 'en-curso') {
        const cerca = m.enemigos.some((e) => Math.hypot(e.x - canon.x, e.y - canon.y) < 110);
        const hostigado = m.hostigado(canon);
        if (m.avanzar().some((e) => e.tipo === 'canonazo')) {
          if (hostigado && m.hostigado(canon)) tiros.hostigado++;
          else if (cerca) tiros.cubierto++;
        }
      }
      return tiros;
    };
    expect(jugar(false).hostigado).toBe(0);
    const cubierto = jugar(true);
    expect(cubierto.hostigado).toBe(0);
    expect(cubierto.cubierto).toBeGreaterThan(0);
  });

  it('no bloquea: con un cañón solo, los enemigos pasan', () => {
    const { m } = conCanon({ vecesVidaEnemigo: 50 });
    while (m.estado === 'en-curso') m.avanzar();
    expect(m.filtrados).toBe(16);
  });

  it('los enemigos cercanos lo dañan, roto no tira y se repara pagando', () => {
    const { m, canon } = conCanon({ vecesVidaEnemigo: 50 });
    expect(m.ordenar({ tipo: 'reparar-canon', puesto: SALIDA })).toEqual({ ok: false, motivo: 'lote-sano' });
    const { alcance } = catalogo.armas.fusil.disparo!;
    let anterior = canon.vida;
    while (canon.vida > 0 && m.estado === 'en-curso') {
      const cerca = m.enemigos.some((e) => Math.hypot(e.x - canon.x, e.y - canon.y) <= alcance + 5);
      m.avanzar();
      if (canon.vida === anterior) continue;
      expect(cerca).toBe(true);
      if (canon.vida > 1) canon.vida = 1;
      anterior = canon.vida;
    }
    expect(canon.vida).toBeLessThanOrEqual(0);
    m.ordenar({ tipo: 'seguir' });
    for (let i = 0; i < 20 * 20; i++) expect(m.avanzar().some((e) => e.tipo === 'canonazo')).toBe(false);
    const { madera, armas } = m.recursos;
    expect(m.costoReparar(canon)).toEqual({ madera: 10, armas: 20 });
    expect(m.ordenar({ tipo: 'reparar-canon', puesto: SALIDA })).toEqual({ ok: true });
    expect(m.recursos).toMatchObject({ madera: madera - 10, armas: armas - 20 });
    expect(canon.vida).toBe(canon.vidaMaxima);
  });

  it('con tropa a tiro no le apuntan al cañón', () => {
    const { m, canon } = conCanon({ vecesVidaEnemigo: 50 });
    m.ordenar({ tipo: 'construir', puesto: COBERTURA, pabellon: 'milicianos' });
    const { alcance, disparo } = catalogo.armas.fusil;
    const apuntaron = new Set<number>();
    while (m.estado === 'en-curso') {
      const antes = new Set(m.enemigos.filter((e) => e.apunta).map((e) => e.id));
      m.avanzar();
      for (const e of m.enemigos) {
        if (antes.has(e.id) || e.apunta?.blanco !== canon.id) continue;
        apuntaron.add(e.id);
        const aTiro = m.tropas.filter((t) => {
          const lejos = Math.hypot(t.x - e.x, t.y - e.y);
          return t.formado && t.vida > 0 && lejos > alcance && lejos <= disparo!.alcance;
        });
        expect(aTiro).toEqual([]);
      }
    }
    expect(apuntaron.size).toBeGreaterThan(0);
  });
});

describe('cubrir el cañón', () => {
  it('deja de tirar solo por un enemigo cerca que nadie frena', () => {
    const { m, canon } = conCanon();
    while (m.enemigos.length < 1) m.avanzar();
    const e = m.enemigos[0]!;
    const a = (px: number, frenadoPor: number | null) => {
      Object.assign(e, { x: canon.x + px, y: canon.y, frenadoPor });
      return m.hostigado(canon);
    };
    expect(a(artilleria.distanciaHostigado, null)).toBe(true);
    expect(a(artilleria.distanciaHostigado, 1)).toBe(false);
    expect(a(artilleria.distanciaHostigado + 1, null)).toBe(false);
  });
});

describe('construir, mejorar y vender el cañón', () => {
  it('cuesta más armas que madera y ocupa el puesto', () => {
    const m = crear();
    m.ordenar({ tipo: 'emplazar', puesto: PUESTO });
    const { madera, armas } = artilleria.costo;
    expect(armas!).toBeGreaterThan(madera!);
    expect(m.recursos).toMatchObject({ madera: 9000 - madera!, armas: 9000 - armas! });
    const ocupado = { ok: false, motivo: 'puesto-ocupado' };
    expect(m.ordenar({ tipo: 'emplazar', puesto: PUESTO })).toEqual(ocupado);
    expect(m.ordenar({ tipo: 'construir', puesto: PUESTO, pabellon: 'milicianos' })).toEqual(ocupado);
    m.ordenar({ tipo: 'construir', puesto: OTRO, pabellon: 'milicianos' });
    expect(m.ordenar({ tipo: 'emplazar', puesto: OTRO })).toEqual(ocupado);
    expect(m.ordenar({ tipo: 'emplazar', puesto: 99 })).toEqual({ ok: false, motivo: 'puesto-inexistente' });
  });

  it('va solo en los puestos con cañón, que también admiten un pabellón', () => {
    const m = crear();
    nivelDePrueba.puestos.forEach((_, puesto) => {
      const conCanon = nivelDePrueba.puestosDeCanon!.includes(puesto);
      expect(m.ordenar({ tipo: 'emplazar', puesto })).toEqual(conCanon ? { ok: true } : { ok: false, motivo: 'sin-emplazamiento' });
    });
    expect(crear().ordenar({ tipo: 'construir', puesto: PUESTO, pabellon: 'milicianos' })).toEqual({ ok: true });
  });

  it('sin recursos no se construye, y en los demás niveles no está', () => {
    expect(crear({}, { ...muchos, armas: 79 }).ordenar({ tipo: 'emplazar', puesto: PUESTO })).toEqual({ ok: false, motivo: 'faltan-recursos' });
    const m = new Mision(galvez, catalogo, { ...galvez.ajustes, recursos: muchos }, 1);
    expect(m.ordenar({ tipo: 'emplazar', puesto: PUESTO })).toEqual({ ok: false, motivo: 'no-disponible' });
  });

  it('llega a nivel 3, y al venderlo vuelve la mitad de la madera y el puesto queda libre', () => {
    const m = crear();
    m.ordenar({ tipo: 'emplazar', puesto: PUESTO });
    for (let i = 0; i < 2; i++) expect(m.ordenar({ tipo: 'mejorar', puesto: PUESTO })).toEqual({ ok: true });
    expect(m.ordenar({ tipo: 'mejorar', puesto: PUESTO })).toEqual({ ok: false, motivo: 'nivel-maximo' });
    const { madera, armas } = m.recursos;
    m.ordenar({ tipo: 'vender', puesto: PUESTO });
    expect(m.recursos).toMatchObject({ madera: madera + (40 + 40 + 60) / 2, armas });
    expect(m.ordenar({ tipo: 'construir', puesto: PUESTO, pabellon: 'milicianos' })).toEqual({ ok: true });
  });

  it('el gratis es uno solo, y venderlo no da nada', () => {
    const m = crear({}, muchos, 1);
    m.ordenar({ tipo: 'emplazar', puesto: PUESTO });
    expect(m.recursos).toEqual(muchos);
    m.ordenar({ tipo: 'vender', puesto: PUESTO });
    expect(m.recursos).toEqual(muchos);
    m.ordenar({ tipo: 'emplazar', puesto: PUESTO });
    expect(m.recursos.armas).toBe(9000 - artilleria.costo.armas!);
  });
});
