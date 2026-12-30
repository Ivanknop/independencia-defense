import { describe, expect, it } from 'vitest';
import { catalogo } from '../src/datos/catalogo';
import { galvez } from '../src/datos/batallas/galvez';
import { Mision, type DefMision, type Oleada } from '../src/sim/mision';

const tanda = (cantidad: number, ingreso?: string) => ({
  unidad: 'linea_realista',
  cantidad,
  segundosEntreUnidades: 1,
  ...(ingreso && { ingreso }),
});

const mapa: DefMision = {
  ingresos: ['norte', 'oeste', 'arriba'],
  salidas: ['salidaNorte', 'salidaSur'],
  limiteFiltrados: 100,
  nodos: {
    norte: { x: 0, y: 100 },
    oeste: { x: 0, y: 500 },
    arriba: { x: 300, y: -40 },
    cruce: { x: 300, y: 100 },
    bajo: { x: 300, y: 500 },
    salidaNorte: { x: 600, y: 100 },
    salidaSur: { x: 600, y: 500 },
  },
  tramos: [
    { desde: 'norte', hasta: 'cruce', peso: 1 },
    { desde: 'arriba', hasta: 'cruce', peso: 1 },
    { desde: 'oeste', hasta: 'bajo', peso: 1 },
    { desde: 'cruce', hasta: 'bajo', peso: 1 },
    { desde: 'cruce', hasta: 'salidaNorte', peso: 1 },
    { desde: 'bajo', hasta: 'salidaSur', peso: 1 },
  ],
  puestos: [],
  reuniones: [],
  retaguardia: [],
  pabellones: [],
  produccion: [],
  oleadas: [[tanda(4), tanda(3, 'oeste'), tanda(2, 'arriba'), tanda(1, 'oeste')], [tanda(2, 'arriba')]],
};

const crear = (cambios: Partial<DefMision> = {}, segundosHastaOleada = 3) =>
  new Mision(
    { ...mapa, ...cambios },
    catalogo,
    { segundosHastaOleada, recursos: { caudales: 0, madera: 0, armas: 0, vestuario: 0 } },
    1810,
  );

describe('varios ingresos', () => {
  it('cada grupo entra por el suyo, todos a la vez, y sin dato por el primero', () => {
    const m = crear();
    m.ordenar({ tipo: 'seguir' });
    const entradas: Record<string, number[]> = {};
    const vistos = new Set<number>();
    while (m.estado === 'en-curso') {
      m.avanzar();
      for (const e of m.enemigos) {
        if (vistos.has(e.id)) continue;
        vistos.add(e.id);
        (entradas[e.tramo.desde] ??= []).push(m.paso / 20);
      }
    }
    expect(entradas).toEqual({ norte: [3, 4, 5, 6], oeste: [3, 4, 5, 6], arriba: [3, 4] });
  });

  it('avisa cuántos vienen por cada uno, en la pausa y en la cuenta, hasta que sale el primero', () => {
    const m = crear();
    const primera = [
      { ingreso: 'norte', unidad: 'linea_realista', cantidad: 4 },
      { ingreso: 'oeste', unidad: 'linea_realista', cantidad: 4 },
      { ingreso: 'arriba', unidad: 'linea_realista', cantidad: 2 },
    ];
    expect(m.gruposPorVenir).toEqual(primera);
    m.ordenar({ tipo: 'seguir' });
    while (m.enemigos.length === 0) {
      expect(m.gruposPorVenir).toEqual(primera);
      m.avanzar();
    }
    expect(m.gruposPorVenir).toEqual([]);
    while (m.estado === 'en-curso') m.avanzar();
    expect(m.gruposPorVenir).toEqual([{ ingreso: 'arriba', unidad: 'linea_realista', cantidad: 2 }]);
  });
});

describe('varias salidas', () => {
  it('se filtran por las dos, y el límite las suma', () => {
    const m = crear();
    m.ordenar({ tipo: 'seguir' });
    const salidas = new Set<string>();
    while (m.estado === 'en-curso') {
      const antes = m.enemigos.map((e) => ({ id: e.id, y: e.y }));
      for (const e of m.avanzar()) {
        if (e.tipo === 'filtrado') salidas.add(antes.find((a) => a.id === e.id)!.y > 300 ? 'sur' : 'norte');
      }
    }
    expect(m.filtrados).toBe(10);
    expect(salidas).toEqual(new Set(['norte', 'sur']));

    const justo = crear({ limiteFiltrados: 9 });
    justo.ordenar({ tipo: 'seguir' });
    while (justo.estado === 'en-curso') justo.avanzar();
    expect(justo.estado).toBe('derrota');
  });
});

describe('un mapa mal armado falla al cargar', () => {
  it('si una oleada nombra un ingreso que no existe', () => {
    const oleadas: Oleada[] = [[tanda(1, 'cruce')]];
    expect(() => crear({ oleadas })).toThrow('cruce, que no es un ingreso');
  });

  it('si desde un nodo no se llega a ninguna salida', () => {
    const tramos = [...mapa.tramos, { desde: 'cruce', hasta: 'pozo', peso: 1 }];
    expect(() => crear({ tramos, nodos: { ...mapa.nodos, pozo: { x: 400, y: 50 } } })).toThrow('Desde pozo no se llega');
  });

  it('los niveles de un solo ingreso avisan solo ese', () => {
    const m = new Mision(galvez, catalogo, galvez.ajustes, 1);
    expect(m.gruposPorVenir.map((g) => g.ingreso)).toEqual(galvez.ingresos);
  });
});
