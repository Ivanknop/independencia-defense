import { describe, expect, it } from 'vitest';
import { niveles } from '../src/datos/batallas/niveles';
import { catalogo } from '../src/datos/catalogo';
import { Mision, type DefColumna, type DefMision, type EventoMision } from '../src/sim/mision';
import { distancia, type Punto } from '../src/sim/tipos';
import { ajustesHolgados, nivelConCorral } from './nivel-fijo';

const columna: DefColumna = { jinetes: 6, segundos: 20, usos: 3, usosPorOleada: 1, desdeOleada: 2 };
const { llano, reunion, ingreso, salida } = nivelConCorral.nodos as Record<string, Punto>;
const LEJOS_DEL_CAMINO = { x: 480, y: 265 };
const UNA_OLEADA = [{ unidad: 'linea_realista', cantidad: 4, segundosEntreUnidades: 1 }];

const crear = (cambios: Partial<DefMision> = {}) =>
  new Mision({ ...nivelConCorral, columna, ...cambios }, catalogo, ajustesHolgados, 1811);
const mandar = (m: Mision, a: Punto = llano!) => m.ordenar({ tipo: 'mandar-columna', a });
const jinetes = (m: Mision) => m.tropas.filter((t) => t.puesto === null);
const correr = (m: Mision, segundos: number) => {
  const eventos: EventoMision[] = [];
  for (let i = 0; i < Math.round(segundos * 20); i++) eventos.push(...m.avanzar());
  return eventos;
};
function superarOleada(m: Mision): void {
  m.ordenar({ tipo: 'seguir' });
  for (let i = 0; i < 20 * 200 && m.estado === 'en-curso'; i++) m.avanzar();
  expect(m.estado).toBe('entre-oleadas');
}
function enLaSegunda(cambios?: Partial<DefMision>): Mision {
  const m = crear(cambios);
  superarOleada(m);
  m.ordenar({ tipo: 'seguir' });
  return m;
}

describe('la columna de caballería', () => {
  it('llega desde la segunda oleada, y solo en combate', () => {
    const m = crear();
    expect(mandar(m)).toEqual({ ok: false, motivo: 'sin-combate' });
    m.ordenar({ tipo: 'seguir' });
    expect(mandar(m)).toEqual({ ok: false, motivo: 'columna-no-llego' });
    for (let i = 0; i < 20 * 200 && m.estado === 'en-curso'; i++) m.avanzar();
    m.ordenar({ tipo: 'seguir' });
    expect(mandar(m)).toEqual({ ok: true });
    expect(jinetes(m)).toHaveLength(columna.jinetes);
  });

  it('una por oleada: aunque la primera ya se haya ido', () => {
    const m = enLaSegunda({ vecesVidaEnemigo: 100 });
    expect(mandar(m)).toEqual({ ok: true });
    expect(mandar(m)).toEqual({ ok: false, motivo: 'columna-en-campo' });
    correr(m, columna.segundos + 10);
    expect([m.estado, jinetes(m).length]).toEqual(['en-curso', 0]);
    expect(mandar(m)).toEqual({ ok: false, motivo: 'columna-ya-cargo' });
  });

  it('no más que sus usos', () => {
    const m = crear({ oleadas: Array.from({ length: 5 }, () => UNA_OLEADA) });
    superarOleada(m);
    for (let i = 1; i <= columna.usos; i++) {
      m.ordenar({ tipo: 'seguir' });
      expect(mandar(m)).toEqual({ ok: true });
      expect([m.columnasUsadas, m.columnasLibres]).toEqual([i, columna.usos - i]);
      for (let n = 0; n < 20 * 200 && m.estado === 'en-curso'; n++) m.avanzar();
      correr(m, columna.segundos + 10);
      expect([m.estado, jinetes(m).length]).toEqual(['entre-oleadas', 0]);
    }
    m.ordenar({ tipo: 'seguir' });
    expect(mandar(m)).toEqual({ ok: false, motivo: 'columna-gastada' });
  });

  it('sin marcar un punto del camino no sale nadie ni se gasta el uso', () => {
    const m = enLaSegunda();
    expect(mandar(m, LEJOS_DEL_CAMINO)).toEqual({ ok: false, motivo: 'fuera-del-camino' });
    expect([m.columnasLibres, jinetes(m).length, m.rechazoDeColumna]).toEqual([columna.usos, 0, null]);
  });

  it.each([
    ['ingreso', llano!, ingreso!],
    ['salida', reunion!, salida!],
  ])('entra por el borde más cercano: %s', (_, punto, borde) => {
    const m = enLaSegunda();
    mandar(m, punto);
    const [primero] = jinetes(m);
    expect([primero!.x, primero!.y]).toEqual([borde.x, borde.y]);
    for (const { x } of jinetes(m)) expect(x <= 0 || x >= 1280).toBe(true);
    correr(m, 6);
    expect(jinetes(m).some((t) => distancia(t, punto) < catalogo.caballeria.alcance)).toBe(true);
  });

  it('carga contra los que rodean el punto', () => {
    const m = enLaSegunda();
    correr(m, 10);
    mandar(m);
    const eventos = correr(m, columna.segundos);
    const cargas = eventos.filter((e) => e.tipo === 'carga');
    expect(cargas.length).toBeGreaterThan(0);
    for (const { hasta } of cargas) expect(distancia(hasta, llano!)).toBeLessThanOrEqual(catalogo.caballeria.alcance);
  });

  it('al terminar el tiempo deja de pelear y se va por donde vino, sin contar como baja', () => {
    const m = enLaSegunda({ vecesVidaEnemigo: 100 });
    correr(m, 10);
    mandar(m, reunion!);
    correr(m, columna.segundos - 0.1);
    expect(m.segundosDeColumna).toBeGreaterThan(0);
    const bajas = m.bajasPropias;
    const quedan = jinetes(m).length;
    expect(quedan).toBeGreaterThan(0);
    correr(m, 0.1);
    expect(m.segundosDeColumna).toBe(0);
    for (const t of jinetes(m)) expect([t.frenaA, t.carga]).toEqual([null, null]);
    const eventos = correr(m, 8);
    expect(jinetes(m)).toEqual([]);
    expect(eventos.filter((e) => e.tipo === 'jinete-se-fue')).toHaveLength(quedan - (m.bajasPropias - bajas));
    for (const e of m.enemigos) expect(e.frenadoPor).toBeNull();
  });

  it('no cuesta nada ni ocupa puesto', () => {
    const m = enLaSegunda();
    const antes = { ...m.recursos };
    mandar(m);
    correr(m, columna.segundos + 8);
    expect(m.recursos).toEqual(antes);
    expect(m.pabellones).toEqual([]);
    for (let puesto = 0; puesto < nivelConCorral.puestos.length; puesto++) {
      expect(m.ordenar({ tipo: 'mejorar', puesto })).toEqual({ ok: false, motivo: 'puesto-vacio' });
      expect(m.ordenar({ tipo: 'vender', puesto })).toEqual({ ok: false, motivo: 'puesto-vacio' });
    }
  });

  it('solo aparece en Las Piedras; tenerla sin usarla no cambia la batalla', () => {
    expect(niveles.filter((n) => n.columna).map((n) => n.id)).toEqual(['las-piedras']);
    const [sin, con] = [nivelConCorral, { ...nivelConCorral, columna }].map((nivel) => {
      const m = new Mision(nivel, catalogo, ajustesHolgados, 1811);
      superarOleada(m);
      m.ordenar({ tipo: 'seguir' });
      if (!nivel.columna) expect(mandar(m)).toEqual({ ok: false, motivo: 'no-disponible' });
      correr(m, 30);
      return JSON.stringify([m.paso, m.recursos, m.enemigos]);
    });
    expect(con).toBe(sin);
  });
});
