import { describe, expect, it } from 'vitest';
import { lasPiedras } from '../src/datos/batallas/las-piedras';
import { catalogo } from '../src/datos/catalogo';
import { Mision, type DefMision, type Tropa } from '../src/sim/mision';
import type { Catalogo } from '../src/sim/tipos';

const muchos = { caudales: 9000, madera: 9000, armas: 9000, vestuario: 0 };
const { caballeria, reglas, tropas } = catalogo;
const PUESTO = 4;
const CRUCE = lasPiedras.nodos.cruceNorte!;

const crear = (cambios: Partial<DefMision> = {}, cat: Catalogo = catalogo, semilla = 1811) =>
  new Mision(
    { ...lasPiedras, limiteFiltrados: 1000, desercionDesde: 99, ...cambios },
    cat,
    { ...lasPiedras.ajustes, recursos: muchos },
    semilla,
  );
const correr = (m: Mision, segundos: number) => {
  for (let i = 0; i < segundos * 20; i++) m.avanzar();
};
function hasta(m: Mision, listo: () => boolean, segundos = 120): void {
  for (let i = 0; i < segundos * 20 && !listo(); i++) m.avanzar();
  expect(listo()).toBe(true);
}

function conJinetes(cambios: Partial<DefMision> = {}, cat: Catalogo = catalogo): Mision {
  const m = crear(cambios, cat);
  expect(m.ordenar({ tipo: 'construir', puesto: PUESTO, pabellon: 'jinetes' })).toEqual({ ok: true });
  expect(m.ordenar({ tipo: 'mover-tropa', puesto: PUESTO, a: CRUCE }).ok).toBe(true);
  hasta(m, () => m.tropas.length === 3 && m.tropas.every((t) => t.formado && !t.enMarcha));
  return m;
}

const conFreno = (probabilidad: number): Catalogo => ({
  ...catalogo,
  caballeria: { ...caballeria, probabilidadDeFreno: { lanza: probabilidad, fusil: probabilidad } },
});

const alCargar = (m: Mision): Tropa => {
  m.ordenar({ tipo: 'seguir' });
  hasta(m, () => m.tropas.some((t) => t.carga));
  return m.tropas.find((t) => t.carga)!;
};

describe('caballería', () => {
  it('el corral cuesta madera y caudales, y cada jinete lo suyo', () => {
    const m = conJinetes();
    const { costo, costoSoldado } = catalogo.pabellones.jinetes;
    expect(m.recursos.caudales).toBe(9000 - costo.caudales! - 3 * costoSoldado.caudales!);
    expect(m.recursos.armas).toBe(9000 - 3 * costoSoldado.armas!);
  });

  it('con impulso el golpe vale el triple, y vuelve a su lugar', () => {
    const m = conJinetes({ vecesVidaEnemigo: 100 }, conFreno(0));
    const jinete = alCargar(m);
    expect(jinete.carga!.conImpulso).toBe(true);
    const blanco = m.enemigos.find((e) => e.id === jinete.carga!.blanco)!;
    for (const t of m.tropas) if (t !== jinete) Object.assign(t, { carga: null, pasosParaCargar: 1e6 });
    const { vida } = blanco;
    hasta(m, () => blanco.vida < vida);
    expect(vida - blanco.vida).toBeGreaterThan(tropas.jinete.dano * (caballeria.vecesDano - 1));
    expect([jinete.carga, jinete.frenaA]).toEqual([null, null]);
    const lejos = jinete.x;
    correr(m, 0.5);
    expect(jinete.x).not.toBe(lejos);
  });

  it('avisa una vez por cada salida a cargar', () => {
    const m = conJinetes({ vecesVidaEnemigo: 100 }, conFreno(0));
    m.ordenar({ tipo: 'seguir' });
    let salidas = 0;
    for (let i = 0; i < 60 * 20; i++) {
      const antes = new Set(m.tropas.filter((t) => t.carga).map((t) => t.id));
      const avisos = m.avanzar().filter((e) => e.tipo === 'carga');
      const nuevas = m.tropas.filter((t) => t.carga && !antes.has(t.id));
      expect(avisos.length).toBeGreaterThanOrEqual(nuevas.length);
      salidas += avisos.length;
    }
    expect(salidas).toBeGreaterThan(3);
  });

  it('no frena a nadie por estar parado: pasa el que no carga', () => {
    const m = conJinetes({}, { ...catalogo, caballeria: { ...caballeria, alcance: 0 } });
    m.ordenar({ tipo: 'seguir' });
    hasta(m, () => m.filtrados > 0);
    expect(m.tropas.every((t) => t.frenaA === null)).toBe(true);
  });

  it('retenido, se suelta solo a los dos segundos', () => {
    const m = conJinetes({ vecesVidaEnemigo: 100 }, conFreno(1));
    const jinete = alCargar(m);
    hasta(m, () => jinete.frenaA !== null);
    correr(m, caballeria.segundosFrenado + 0.1);
    expect(jinete.frenaA).toBeNull();
  });

  it('su ancla llega más lejos que la de a pie', () => {
    const m = crear();
    m.ordenar({ tipo: 'construir', puesto: 0, pabellon: 'jinetes' });
    m.ordenar({ tipo: 'construir', puesto: 1, pabellon: 'milicianos' });
    const [corral, rancho] = m.pabellones;
    expect(m.radioDelAncla(corral!)).toBe(280);
    expect(m.radioDelAncla(rancho!)).toBe(reglas.radioAnclaPorNivel[0]);
  });
});

describe('deserción', () => {
  const siempre: Catalogo = { ...catalogo, reglas: { ...reglas, desercion: { ...reglas.desercion, probabilidad: 1 } } };

  function malherido(desercionDesde: number, conRancho = true) {
    const m = crear({ desercionDesde }, siempre);
    if (conRancho) {
      m.ordenar({ tipo: 'construir', puesto: 0, pabellon: 'milicianos' });
      hasta(m, () => m.tropas.length === 4);
    }
    m.ordenar({ tipo: 'seguir' });
    hasta(m, () => m.enemigos.length > 0);
    if (conRancho) m.tropas.splice(0, 1);
    const [enemigo] = m.enemigos;
    enemigo!.vida = enemigo!.vidaMaxima * (reglas.desercion.parteDeVida - 0.05);
    m.avanzar();
    return { m, id: enemigo!.id };
  }

  it('el malherido se suma al rancho más cercano con la mitad de la vida', () => {
    const { m, id } = malherido(1);
    expect(m.enemigos.some((e) => e.id === id)).toBe(false);
    expect([m.desertores, m.tropas.length]).toEqual([1, 4]);
    const nuevo = m.tropas.at(-1)!;
    expect([nuevo.tipo, nuevo.vida / nuevo.vidaMaxima]).toEqual(['miliciano', reglas.desercion.vidaAlPasarse]);
  });

  it('no pasa antes de su oleada, ni si no hay a dónde ir', () => {
    expect(malherido(3).m.desertores).toBe(0);
    expect(malherido(1, false).m.desertores).toBe(0);
  });
});
