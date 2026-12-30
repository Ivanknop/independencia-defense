import { describe, expect, it } from 'vitest';
import { exodo } from '../src/datos/batallas/exodo';
import { huaqui } from '../src/datos/batallas/huaqui';
import type { Nivel } from '../src/datos/batallas/nivel';
import { catalogo } from '../src/datos/catalogo';
import { Mision, type DefMision } from '../src/sim/mision';

const muchos = { caudales: 0, madera: 9000, armas: 9000, vestuario: 0 };
const crear = (nivel: Nivel, cambios: Partial<DefMision> = {}) =>
  new Mision({ ...nivel, ...cambios }, catalogo, { ...nivel.ajustes, recursos: muchos }, 1812);
function hasta(m: Mision, listo: () => boolean, segundos = 200): void {
  for (let i = 0; i < segundos * 20 && !listo(); i++) m.avanzar();
  expect(listo()).toBe(true);
}
const SIN_ENEMIGOS = { oleadas: [[{ unidad: 'linea_realista', cantidad: 1, segundosEntreUnidades: 1 }]], ajustes: {} };

describe('Huaqui: salvar a los que se retiran', () => {
  it('se retiran cuarenta y hay que salvar a veinte', () => {
    expect(crear(huaqui).totalProtegidos).toBe(40);
    expect(huaqui.objetivo).toEqual({ tipo: 'salvar', minimo: 20 });
  });

  it('se construye antes, y con la batalla en curso ya no', () => {
    const m = crear(huaqui);
    expect(m.ordenar({ tipo: 'construir', puesto: 0, pabellon: 'milicianos' })).toEqual({ ok: true });
    m.ordenar({ tipo: 'seguir' });
    for (const orden of [
      { tipo: 'construir', puesto: 1, pabellon: 'milicianos' },
      { tipo: 'mejorar', puesto: 0 },
      { tipo: 'levantar-muro', punto: 0 },
    ] as const) {
      expect(m.ordenar(orden)).toEqual({ ok: false, motivo: 'obra-cerrada' });
    }
    expect(m.ordenar({ tipo: 'mover-tropa', puesto: 0, a: m.puntoDelAncla(m.pabellones[0]!) }).ok).toBe(true);
  });

  it('se pierde apenas ya no se puede llegar a veinte', () => {
    const m = crear(huaqui);
    m.ordenar({ tipo: 'seguir' });
    hasta(m, () => m.estado !== 'en-curso');
    expect(m.estado).toBe('derrota');
    expect(m.perdidos).toBe(21);
  });

  it('se gana cuando pasó el último, aunque queden enemigos', () => {
    const m = crear(huaqui, { vecesVidaEnemigo: 1 });
    m.ordenar({ tipo: 'seguir' });
    while (m.estado === 'en-curso') {
      for (const p of m.protegidos) p.vida = p.vidaMaxima;
      m.avanzar();
    }
    expect([m.estado, m.salvados]).toEqual(['victoria', 40]);
  });
});

describe('Éxodo: escoltar la caravana', () => {
  it('las diez carretas van por su camino y llegan si nadie las toca', () => {
    const m = crear(exodo, { oleadas: SIN_ENEMIGOS.oleadas });
    const nodos = new Set<string>();
    m.ordenar({ tipo: 'seguir' });
    while (m.estado === 'en-curso') {
      m.enemigos.splice(0);
      m.avanzar();
      for (const p of m.protegidos) nodos.add(p.tramo.hasta);
    }
    expect([m.estado, m.salvados]).toEqual(['victoria', 10]);
    expect([...nodos]).toEqual(exodo.marcha!.ruta!.slice(1));
  });

  it('con un enemigo suelto al lado, la carreta se detiene', () => {
    const m = crear(exodo);
    m.ordenar({ tipo: 'seguir' });
    hasta(m, () => m.protegidos.some((p) => p.detenido));
    const carreta = m.protegidos.find((p) => p.detenido)!;
    const { x, y } = carreta;
    m.avanzar();
    expect([carreta.x, carreta.y]).toEqual([x, y]);
  });

  it('solo se quema lo que ya pasó toda la caravana: vuelve la mitad y no se construye más ahí', () => {
    const m = crear(exodo);
    m.ordenar({ tipo: 'construir', puesto: 0, pabellon: 'milicianos' });
    m.ordenar({ tipo: 'seguir' });
    expect(m.ordenar({ tipo: 'quemar', puesto: 0 })).toEqual({ ok: false, motivo: 'caravana-cerca' });
    expect(m.ordenar({ tipo: 'quemar', puesto: 1 })).toEqual({ ok: false, motivo: 'puesto-vacio' });
    while (!m.quedoAtras(0)) {
      m.enemigos.splice(0);
      m.avanzar();
    }
    const { madera } = m.recursos;
    const soldados = m.tropas.length;
    expect(m.ordenar({ tipo: 'quemar', puesto: 0 })).toEqual({ ok: true });
    expect(m.recursos.madera - madera).toBe(catalogo.pabellones.milicianos.costo.madera! / 2);
    expect(m.tropas).toHaveLength(soldados);
    expect(m.ordenar({ tipo: 'construir', puesto: 0, pabellon: 'milicianos' })).toEqual({ ok: false, motivo: 'puesto-quemado' });
    expect(m.incendios).toHaveLength(1);
    for (let i = 0; i < catalogo.reglas.incendio.segundos * 20; i++) m.avanzar();
    expect(m.incendios).toHaveLength(0);
  });

  it('el fuego retiene a los enemigos que están cerca', () => {
    const m = crear(exodo);
    m.ordenar({ tipo: 'seguir' });
    hasta(m, () => m.enemigos.length > 0);
    const [e] = m.enemigos;
    m.incendios.push({ puesto: 0, x: e!.x, y: e!.y, pasos: 60 });
    const { distanciaRecorrida } = e!;
    for (let i = 0; i < 50; i++) m.avanzar();
    expect(e!.distanciaRecorrida).toBe(distanciaRecorrida);
    m.protegidos.splice(0);
    for (let i = 0; i < 40; i++) m.avanzar();
    expect(e!.distanciaRecorrida).toBeGreaterThan(distanciaRecorrida);
  });

  it('en los demás niveles no se quema nada', () => {
    expect(crear(huaqui).ordenar({ tipo: 'quemar', puesto: 0 })).toEqual({ ok: false, motivo: 'no-disponible' });
  });
});
