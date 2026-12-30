import { describe, expect, it } from 'vitest';
import { galvez } from '../src/datos/batallas/galvez';
import { incursion } from '../src/datos/batallas/incursion';
import { muestraCaminos } from '../src/datos/batallas/muestra-caminos';
import { catalogo } from '../src/datos/catalogo';
import { crearAzar } from '../src/sim/azar';
import { Mision, type DefMision, type Tropa } from '../src/sim/mision';
import { Recorrido } from '../src/sim/recorrido';
import { distancia, type Punto } from '../src/sim/tipos';

const niveles = [
  ['galvez', galvez],
  ['incursion', incursion],
  ['el mapa de curvas', muestraCaminos],
] as const;
const [radioInicial] = catalogo.reglas.radioAnclaPorNivel;
const abundancia = { caudales: 0, madera: 90000, armas: 90000, vestuario: 0 };
const HOLGURA = 0.01;

function crear(nivel: DefMision & { ajustes: typeof galvez.ajustes }, semilla = 1806): Mision {
  const def = { ...nivel, limiteFiltrados: 1000 };
  return new Mision(def, catalogo, { ...nivel.ajustes, recursos: abundancia }, semilla);
}

function lejosDeLaCalle(recorrido: Recorrido, p: Punto): number {
  const { tramo, avance } = recorrido.ubicarMasCercano(p);
  return distancia(p, {
    x: tramo.inicio.x + tramo.direccion.x * avance,
    y: tramo.inicio.y + tramo.direccion.y * avance,
  });
}

const correr = (m: Mision, segundos: number) => {
  for (let i = 0; i < segundos * 20; i++) m.avanzar();
};

const quietos = (m: Mision) => m.tropas.length > 0 && m.tropas.every((t) => t.formado && !t.enMarcha);

function reunirTropa(m: Mision, puesto: number): void {
  expect(m.ordenar({ tipo: 'construir', puesto, pabellon: 'milicianos' }).ok).toBe(true);
  for (let i = 0; i < 20 * 60 && !(quietos(m) && m.tropas.length === 4); i++) m.avanzar();
  expect(quietos(m)).toBe(true);
}

describe('mover la tropa', () => {
  it.each(niveles)('en %s el ancla nunca queda fuera del radio ni de la calle', (_, nivel) => {
    const m = crear(nivel);
    const recorrido = new Recorrido(nivel);
    const azar = crearAzar(7);
    nivel.puestos.forEach((_p, puesto) => m.ordenar({ tipo: 'construir', puesto, pabellon: 'milicianos' }));
    let [aceptadas, rechazadas] = [0, 0];
    for (let i = 0; i < 1500; i++) {
      const pabellon = m.pabellones[Math.floor(azar() * m.pabellones.length)]!;
      const { puesto } = pabellon;
      if (i % 200 === 199) m.ordenar({ tipo: 'mejorar', puesto });
      const centro = nivel.puestos[puesto]!;
      const radio = m.radioDelAncla(pabellon);
      const a = { x: centro.x + (azar() - 0.5) * 3 * radio, y: centro.y + (azar() - 0.5) * 3 * radio };
      const antes = m.puntoDelAncla(pabellon);
      const { ok } = m.ordenar({ tipo: 'mover-tropa', puesto, a });
      const ahora = m.puntoDelAncla(pabellon);
      if (ok) aceptadas++;
      else {
        rechazadas++;
        expect(ahora).toEqual(antes);
      }
      if (distancia(a, centro) > radio) expect(ok).toBe(false);
      expect(distancia(ahora, centro)).toBeLessThanOrEqual(radio + HOLGURA);
      expect(lejosDeLaCalle(recorrido, ahora)).toBeLessThan(HOLGURA);
    }
    expect(aceptadas).toBeGreaterThan(100);
    expect(rechazadas).toBeGreaterThan(100);
  });

  it.each(niveles)('en %s la tropa llega caminando por la calle y forma en el ancla', (_, nivel) => {
    const recorrido = new Recorrido(nivel);
    nivel.puestos.forEach((centro, puesto) => {
      for (const angulo of [0, 90, 180, 270]) {
        const m = crear(nivel);
        reunirTropa(m, puesto);
        const rad = (angulo * Math.PI) / 180;
        const a = { x: centro.x + Math.cos(rad) * 130, y: centro.y + Math.sin(rad) * 130 };
        expect(m.ordenar({ tipo: 'mover-tropa', puesto, a }).ok).toBe(true);
        for (let i = 0; i < 20 * 40 && !quietos(m); i++) {
          m.avanzar();
          for (const t of m.tropas) expect(lejosDeLaCalle(recorrido, t)).toBeLessThan(30);
        }
        expect(quietos(m)).toBe(true);
        const ancla = m.puntoDelAncla(m.pabellones[0]!);
        for (const t of m.tropas) expect(distancia(t, ancla)).toBeLessThan(60);
      }
    });
  });

  it('no cuesta nada, y al mejorar el ancla queda y crece el radio', () => {
    const m = crear(incursion);
    reunirTropa(m, 0);
    const pabellon = m.pabellones[0]!;
    const { x, y } = incursion.puestos[0]!;
    const inicial = m.puntoDelAncla(pabellon);
    const recursos = { ...m.recursos };
    const a = { x: 2 * x - inicial.x, y: 2 * y - inicial.y };
    expect(m.ordenar({ tipo: 'mover-tropa', puesto: 0, a }).ok).toBe(true);
    expect(m.recursos).toEqual(recursos);
    const movida = m.puntoDelAncla(pabellon);
    expect(m.radioDelAncla(pabellon)).toBe(radioInicial);
    expect(m.ordenar({ tipo: 'mejorar', puesto: 0 }).ok).toBe(true);
    expect(m.puntoDelAncla(pabellon)).toEqual(movida);
    expect(m.radioDelAncla(pabellon)).toBeGreaterThan(radioInicial!);
  });

  it('el que pelea termina antes de ir, y los reemplazos forman en el ancla nueva', () => {
    const m = crear(galvez);
    const puesto = 2;
    reunirTropa(m, puesto);
    m.ordenar({ tipo: 'seguir' });
    const peleando = () => m.tropas.find((t) => t.frenaA !== null);
    for (let i = 0; i < 20 * 120 && !peleando(); i++) m.avanzar();
    const soldado = peleando() as Tropa;
    const rival = soldado.frenaA;
    const centro = galvez.puestos[puesto]!;
    const pabellon = m.pabellones[0]!;
    const reunion = m.puntoDelAncla(pabellon);
    const a = { x: reunion.x - 60, y: reunion.y };
    expect(distancia(a, centro)).toBeLessThan(radioInicial!);
    expect(m.ordenar({ tipo: 'mover-tropa', puesto, a }).ok).toBe(true);
    m.avanzar();
    expect(soldado.frenaA).toBe(rival);

    const primeros = new Set(m.tropas.map((t) => t.id));
    let reemplazo: Tropa | undefined;
    for (let i = 0; i < 20 * 400 && !reemplazo; i++) {
      m.ordenar({ tipo: 'seguir' });
      m.avanzar();
      reemplazo = m.tropas.find((t) => !primeros.has(t.id) && t.formado && !t.enMarcha && t.frenaA === null);
    }
    expect(reemplazo).toBeDefined();
    expect(distancia(reemplazo!, m.puntoDelAncla(pabellon))).toBeLessThan(60);
  });

  it('dos anclas en el mismo lugar se separan', () => {
    const m = crear(galvez);
    for (const puesto of [2, 3]) m.ordenar({ tipo: 'construir', puesto, pabellon: 'milicianos' });
    const a = { x: 880, y: 340 };
    for (const puesto of [2, 3]) expect(m.ordenar({ tipo: 'mover-tropa', puesto, a }).ok).toBe(true);
    const [una, otra] = m.pabellones.map((p) => m.puntoDelAncla(p));
    expect(distancia(una!, otra!)).toBeGreaterThanOrEqual(catalogo.reglas.separacionFormaciones - HOLGURA);
  });

  it('misma semilla y mismas órdenes, mismo resultado', () => {
    const jugar = () => {
      const m = crear(galvez, 42);
      reunirTropa(m, 2);
      m.ordenar({ tipo: 'seguir' });
      for (const dx of [-70, 40, 0, -40]) {
        m.ordenar({ tipo: 'mover-tropa', puesto: 2, a: { x: 810 + dx, y: 340 } });
        correr(m, 6);
      }
      return JSON.stringify([m.tropas, m.enemigos, m.filtrados, m.recursos]);
    };
    expect(jugar()).toBe(jugar());
  });
});
