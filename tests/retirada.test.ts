import { describe, expect, it } from 'vitest';
import { incursion } from '../src/datos/batallas/incursion';
import { suipacha } from '../src/datos/batallas/suipacha';
import { catalogo } from '../src/datos/catalogo';
import { Mision } from '../src/sim/mision';
import { Recorrido, puntoEnTramo } from '../src/sim/recorrido';
import { distancia, type Recursos } from '../src/sim/tipos';
import { mapaFijo } from './mapa-fijo';

const muchos: Recursos = { caudales: 0, madera: 9000, armas: 9000, vestuario: 0 };
const nivelDePrueba = { ...suipacha, ...mapaFijo };
const PUESTO = 5;
const fingir = { tipo: 'fingir-retirada', puesto: PUESTO } as const;
const { alcancePersecucion, segundosRetiradaFingida } = catalogo.reglas;

/** Avanza hasta que haya pelea y varios enemigos cerca del grupo de la salida. */
function enPelea(nivel = nivelDePrueba, cerca = 4) {
  const m = new Mision(
    { ...nivel, limiteFiltrados: 1000, vecesVidaEnemigo: 20, oleadas: [nivelDePrueba.oleadas[2]!] },
    catalogo,
    { ...nivelDePrueba.ajustes, recursos: muchos },
    1810,
  );
  m.ordenar({ tipo: 'construir', puesto: PUESTO, pabellon: 'milicianos' });
  for (let i = 0; i < 20 * 20; i++) m.avanzar();
  m.ordenar({ tipo: 'seguir' });
  const recorrido = new Recorrido(nivel);
  const cercanos = () =>
    m.enemigos.filter((e) => m.tropas.some((t) => t.id === e.frenadoPor || recorrido.porCalle(e, t).largo <= alcancePersecucion));
  for (let i = 0; i < 20 * 120 && cercanos().length < cerca; i++) m.avanzar();
  return { m, recorrido, cercanos };
}

describe('retirada fingida', () => {
  it('la siguen los que están cerca, dejan de pelear y se amontonan en el punto de reunión', () => {
    const { m, cercanos } = enPelea();
    const cerca = cercanos().map((e) => e.id);
    const lejos = m.enemigos.filter((e) => !cerca.includes(e.id)).length;
    expect(cerca.length).toBeGreaterThanOrEqual(4);
    expect(lejos).toBeGreaterThan(0);
    expect(m.ordenar(fingir)).toEqual({ ok: true });
    expect([...m.retirada!.seguidores].sort()).toEqual([...cerca].sort());
    expect(m.tropas.every((t) => t.frenaA === null)).toBe(true);
    for (let i = 0; i < 20 * segundosRetiradaFingida - 2; i++) m.avanzar();
    for (const e of m.enemigos.filter((e) => cerca.includes(e.id))) {
      expect(distancia(e, m.retirada!.reunion)).toBeLessThanOrEqual(catalogo.reglas.desvioMaximo + 1);
    }
    const puerta = nivelDePrueba.puestos[PUESTO]!;
    for (const t of m.tropas) expect(distancia(t, puerta)).toBeLessThan(20);
  });

  it('mientras los siguen no tiran, no salen de la calle y se suman los que llegan', () => {
    const { m, recorrido } = enPelea();
    m.ordenar(fingir);
    const { seguidores } = m.retirada!;
    const alEmpezar = seguidores.size;
    while (m.retirada) {
      const tiros = m.avanzar().filter((e) => e.tipo === 'disparo');
      expect(tiros.filter((e) => 'id' in e && seguidores.has(e.id))).toEqual([]);
      for (const e of m.enemigos) {
        const { tramo, avance } = recorrido.ubicarMasCercano(e);
        expect(distancia(e, puntoEnTramo(tramo, avance))).toBeLessThanOrEqual(42);
      }
    }
    expect(seguidores.size).toBeGreaterThan(alEmpezar);
  });

  it('después el grupo vuelve a pelear y los demás retoman su camino hasta la salida', () => {
    const { m } = enPelea();
    m.ordenar(fingir);
    while (m.retirada) m.avanzar();
    for (let i = 0; i < 20 * 5; i++) m.avanzar();
    expect(m.tropas.some((t) => t.frenaA !== null)).toBe(true);
    m.ordenar({ tipo: 'vender', puesto: PUESTO });
    for (let i = 0; i < 20 * 120 && m.estado === 'en-curso'; i++) m.avanzar();
    expect(m.enemigos).toEqual([]);
    expect(m.filtrados).toBeGreaterThan(0);
  });

  it('se usa una sola vez por batalla', () => {
    const { m } = enPelea();
    m.ordenar(fingir);
    expect(m.ordenar(fingir)).toEqual({ ok: false, motivo: 'retirada-usada' });
    while (m.retirada) m.avanzar();
    expect(m.ordenar(fingir)).toEqual({ ok: false, motivo: 'retirada-usada' });
  });

  it('sin enemigos cerca no se gasta, y en los demás niveles no está', () => {
    const m = new Mision(nivelDePrueba, catalogo, { ...nivelDePrueba.ajustes, recursos: muchos }, 1);
    m.ordenar({ tipo: 'construir', puesto: PUESTO, pabellon: 'milicianos' });
    expect(m.ordenar(fingir)).toEqual({ ok: false, motivo: 'nadie-los-sigue' });
    expect(m.retiradaUsada).toBe(false);
    const otra = new Mision(incursion, catalogo, { ...incursion.ajustes, recursos: muchos }, 1);
    otra.ordenar({ tipo: 'construir', puesto: PUESTO, pabellon: 'milicianos' });
    expect(otra.ordenar(fingir)).toEqual({ ok: false, motivo: 'no-disponible' });
  });

  it('vender el pabellón la corta', () => {
    const { m } = enPelea();
    m.ordenar(fingir);
    m.ordenar({ tipo: 'vender', puesto: PUESTO });
    expect(m.retirada).toBeNull();
  });
});
