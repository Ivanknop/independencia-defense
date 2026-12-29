import { describe, expect, it } from 'vitest';
import { muestraCaminos } from '../src/datos/batallas/muestra-caminos';
import { catalogo } from '../src/datos/catalogo';
import { Curvas } from '../src/escenas/curvas';
import { vistaHacia, type Vista } from '../src/escenas/vistas';
import { Mision, type DefMision } from '../src/sim/mision';
import { puntoEnTramo, Recorrido } from '../src/sim/recorrido';
import { distancia, type Punto } from '../src/sim/tipos';

const nivel = muestraCaminos;
const recorrido = new Recorrido(nivel);
const { desvioMaximo, separacionInfantes } = catalogo.reglas;
const SOBRE_EL_SINUOSO = 0;

const crear = (cambios: Partial<DefMision> = {}) =>
  new Mision(
    { ...nivel, limiteFiltrados: 1000, ...cambios },
    catalogo,
    { segundosHastaOleada: 0, recursos: { caudales: 0, madera: 9000, armas: 9000, vestuario: 0 } },
    1810,
  );

function lejosDeLaCalle(p: Punto): number {
  const { tramo, avance } = recorrido.ubicarMasCercano(p);
  return distancia(p, puntoEnTramo(tramo, avance));
}

function conRancho(cambios?: Partial<DefMision>) {
  const m = crear(cambios);
  m.ordenar({ tipo: 'construir', puesto: SOBRE_EL_SINUOSO, pabellon: 'milicianos' });
  for (let i = 0; i < 20 * 40; i++) m.avanzar();
  return m;
}

const porElSinuoso = [{ unidad: 'linea_realista', cantidad: 6, segundosEntreUnidades: 1.5, ingreso: 'sinuoso0' }];

describe('en diagonales y curvas de tramos cortos', () => {
  it('marchan sin salirse del camino, sin saltos, y salen por las dos salidas', () => {
    const m = crear();
    const curvas = new Curvas(nivel);
    const antes = new Map<number, Punto>();
    const ultimos = new Map<number, Punto>();
    const paso = catalogo.enemigos.linea_realista!.velocidad / 20;
    m.ordenar({ tipo: 'seguir' });
    while (m.estado === 'en-curso') {
      m.avanzar();
      for (const e of m.enemigos) {
        const centro = { x: e.x - e.desplazamiento.x, y: e.y - e.desplazamiento.y };
        expect(lejosDeLaCalle(centro)).toBeLessThan(0.01);
        const dibujado = curvas.suavizar(e, centro);
        expect(distancia(dibujado, centro)).toBeLessThan(11);
        const previo = antes.get(e.id);
        if (previo) expect(distancia(previo, dibujado)).toBeLessThan(paso * 1.3);
        antes.set(e.id, dibujado);
        ultimos.set(e.id, centro);
      }
    }
    expect(m.filtrados).toBe(13);
    expect(new Set([...ultimos.values()].map((p) => (p.x > 1250 ? 'este' : 'abajo')))).toEqual(new Set(['este', 'abajo']));
  });

  it('la tropa forma sobre el camino, cada uno en su lugar', () => {
    const m = conRancho();
    expect(m.tropas).toHaveLength(4);
    m.tropas.forEach((t, i) => {
      expect(lejosDeLaCalle(t)).toBeLessThan(separacionInfantes.y);
      for (const otro of m.tropas.slice(i + 1)) expect(distancia(t, otro)).toBeGreaterThan(separacionInfantes.y * 0.7);
    });
  });

  it('frena a los que vienen por otro tramo del mismo camino', () => {
    const m = conRancho({ oleadas: [porElSinuoso] });
    const suyo = recorrido.ubicarMasCercano(m.puntoDelAncla(m.pabellones[0]!)).tramo;
    m.ordenar({ tipo: 'seguir' });
    let deOtroTramo = 0;
    const frenados = new Set<number>();
    while (m.estado === 'en-curso') {
      m.avanzar();
      for (const e of m.enemigos) {
        if (e.frenadoPor === null || frenados.has(e.id)) continue;
        frenados.add(e.id);
        if (e.tramo.desde !== suyo.desde) deOtroTramo++;
      }
    }
    expect(deOtroTramo).toBeGreaterThan(0);
  });

  it('al pelear y perseguir nadie corta por el campo ni vuelve atrás', () => {
    const m = conRancho({ oleadas: [porElSinuoso], vecesVidaEnemigo: 3 });
    m.ordenar({ tipo: 'seguir' });
    const falta = new Map<number, number>();
    while (m.estado === 'en-curso') {
      m.avanzar();
      for (const u of [...m.tropas.filter((t) => t.formado), ...m.enemigos]) {
        expect(lejosDeLaCalle(u)).toBeLessThan(desvioMaximo + separacionInfantes.x / 2 + 6);
      }
      for (const e of m.enemigos.filter((e) => e.tramo.desde.startsWith('sinuoso'))) {
        expect(e.falta).toBeLessThanOrEqual((falta.get(e.id) ?? Infinity) + 0.01);
        falta.set(e.id, e.falta);
      }
    }
    expect(m.bajasPropias + m.bajasEnemigas).toBeGreaterThan(0);
  });

  it('en una diagonal de 45 grados la figura no cambia de vista a cada paso', () => {
    let vista: Vista = 'este';
    let cambios = 0;
    for (let i = 0; i < 100; i++) {
      const nueva: Vista = vistaHacia(1, i % 2 ? 1.1 : 0.9, vista)!;
      if (nueva !== vista) cambios++;
      vista = nueva;
    }
    expect(cambios).toBe(0);
    expect(vistaHacia(1, 2, 'este')).toBe('sur');
    expect(vistaHacia(-2, 1, 'sur')).toBe('oeste');
  });
});
