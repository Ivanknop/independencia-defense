import { describe, expect, it } from 'vitest';
import { ajustes, oleadasCortas, PIES_BAJO_CAMINO } from '../src/datos/ajustes';
import { incursion } from '../src/datos/batallas/incursion';
import { catalogo } from '../src/datos/catalogo';
import { crearAzar } from '../src/sim/azar';
import { Mision, type Ajustes, type DefMision, type EventoMision } from '../src/sim/mision';
import { Recorrido } from '../src/sim/recorrido';
import { distancia, type TipoProduccion, type TipoTropa } from '../src/sim/tipos';

const oleada = (cantidad: number, segundosEntreUnidades = 0.5) => ({
  unidad: 'linea_realista',
  cantidad,
  segundosEntreUnidades,
});
const crear = (cambios: Partial<DefMision> = {}, semilla = 1806, otros: Partial<Ajustes> = {}) =>
  new Mision({ ...incursion, ...cambios }, catalogo, { ...ajustes, ...otros }, semilla);

/** Defensa como "1I 10C": número de puesto en el mapa, desde 1, y tipo de pabellón. */
function defender(m: Mision, defensa: string): Mision {
  for (const parte of defensa.split(' ').filter(Boolean)) {
    const pabellon: TipoTropa = parte.endsWith('I') ? 'infanteria' : 'cazadores';
    expect(m.ordenar({ tipo: 'construir', puesto: parseInt(parte) - 1, pabellon })).toEqual({ ok: true });
  }
  return m;
}

function terminar(m: Mision): EventoMision[] {
  const eventos: EventoMision[] = [];
  for (let i = 0; i < 20 * 900 && m.estado === 'en-curso'; i++) eventos.push(...m.avanzar());
  expect(m.estado).not.toBe('en-curso');
  return eventos;
}

function correr(m: Mision, segundos: number): void {
  for (let i = 0; i < segundos * 20; i++) m.avanzar();
}

const muchos = { caudales: 9000, madera: 9000, armas: 9000, vestuario: 9000 };

describe('recorrido', () => {
  const nodos = { a: { x: 0, y: 0 }, b: { x: 10, y: 0 }, c: { x: 0, y: 10 } };

  it('reparte las bifurcaciones según el peso', () => {
    const r = new Recorrido({
      nodos,
      tramos: [
        { desde: 'a', hasta: 'b', peso: 3 },
        { desde: 'a', hasta: 'c', peso: 1 },
      ],
    });
    const azar = crearAzar(1806);
    let porB = 0;
    for (let i = 0; i < 4000; i++) if (r.elegir('a', azar)?.hasta === 'b') porB++;
    expect(porB / 4000).toBeCloseTo(0.75, 1);
    expect(r.elegir('b', azar)).toBeNull();
  });

  it('rechaza un tramo hacia un nodo que no existe', () => {
    expect(() => new Recorrido({ nodos, tramos: [{ desde: 'a', hasta: 'z', peso: 1 }] })).toThrow();
  });

  it('ubica un punto en el tramo más cercano', () => {
    const { tramo, avance } = new Recorrido(incursion).ubicar({ x: 1018, y: 270 });
    expect([tramo.hasta, avance]).toEqual(['porton', 98]);
  });
});

describe('marcha', () => {
  it('sale el primero tras la espera inicial y avanza a paso fijo', () => {
    const m = crear();
    while (m.enemigos.length === 0) m.avanzar();
    expect(m.paso).toBe(ajustes.esperaInicial * 20);
    const e = m.enemigos[0]!;
    const { x, y } = e;
    for (let i = 0; i < 20; i++) m.avanzar();
    expect(e.x - x).toBeCloseTo(catalogo.enemigos.linea_realista!.velocidad);
    expect(e.y).toBeCloseTo(y);
  });

  it('las oleadas salen completas y espaciadas', () => {
    const m = crear({ oleadas: [oleada(2), oleada(1)] });
    const salidas: number[] = [];
    let vistos = 0;
    while (salidas.length < 3) {
      m.avanzar();
      const ultimo = Math.max(0, ...m.enemigos.map((e) => e.id));
      for (; vistos < ultimo; vistos++) salidas.push(m.paso);
    }
    const inicio = ajustes.esperaInicial * 20;
    expect(salidas).toEqual([inicio, inicio + 10, inicio + 10 + ajustes.esperaEntreOleadas * 20]);
    expect(m.oleada).toBe(2);
  });

  it('usa las cuatro rutas', () => {
    const m = crear({ limiteFiltrados: 1000 });
    const rutas = new Map<number, Set<string>>();
    while (m.estado === 'en-curso') {
      m.avanzar();
      for (const e of m.enemigos) {
        if (!rutas.has(e.id)) rutas.set(e.id, new Set());
        rutas.get(e.id)!.add(e.tramo.hasta);
      }
    }
    expect(new Set([...rutas.values()].map((r) => [...r].join('>'))).size).toBe(4);
  });

  it('se aparta del camino 12 px como máximo', () => {
    const m = crear({ limiteFiltrados: 1000, oleadas: [oleada(200)] });
    while (m.enemigos.length < 40) m.avanzar();
    const apartes = m.enemigos.map(({ desplazamiento: d }) => Math.hypot(d.x, d.y));
    expect(Math.max(...apartes)).toBeLessThanOrEqual(12);
    expect(Math.max(...apartes)).toBeGreaterThan(6);
  });
});

describe('construcción', () => {
  it('cobra el pabellón y rechaza lo que no corresponde', () => {
    const m = defender(crear(), '1I');
    expect(m.recursos).toMatchObject({ caudales: 230, madera: 120 });
    const pedir = (puesto: number) => m.ordenar({ tipo: 'construir', puesto, pabellon: 'infanteria' });
    expect(pedir(0)).toEqual({ ok: false, motivo: 'puesto-ocupado' });
    expect(pedir(10)).toEqual({ ok: false, motivo: 'puesto-inexistente' });
    defender(m, '2I 3I 4I');
    const antes = { ...m.recursos };
    expect(pedir(4)).toEqual({ ok: false, motivo: 'faltan-recursos' });
    expect(m.recursos).toEqual(antes);
  });

  it('completa la dotación, cobra cada soldado y repone la baja', () => {
    const m = defender(crear(), '1I');
    correr(m, 14);
    expect(m.tropas).toHaveLength(4);
    expect(m.recursos).toMatchObject({ armas: 100, vestuario: 80 });
    m.tropas[0]!.vida = 0;
    expect(m.avanzar()).toContainEqual(expect.objectContaining({ tipo: 'baja', bando: 'propio' }));
    expect(m.tropas).toHaveLength(3);
    correr(m, 4);
    expect(m.tropas).toHaveLength(4);
  });

  it('sin armas no entrena y lo avisa', () => {
    const m = defender(crear({}, 1, { recursos: { ...ajustes.recursos, armas: 7 } }), '1I');
    correr(m, 10);
    expect(m.tropas).toHaveLength(1);
    expect(m.pabellones[0]!.sinRecursos).toBe(true);
  });

  it('las formaciones de puestos vecinos no se enciman', () => {
    for (const tipos of ['I', 'C', 'IC', 'CI']) {
      const defensa = incursion.puestos.map((_, i) => `${i + 1}${tipos[i % tipos.length]}`).join(' ');
      const m = defender(crear({}, 1, { recursos: muchos, esperaInicial: 60 }), defensa);
      correr(m, 40);
      for (const a of m.tropas) {
        for (const b of m.tropas) if (a.id < b.id) expect(distancia(a, b)).toBeGreaterThan(17.9);
      }
    }
  });
});

describe('salida del pabellón', () => {
  it('sale por la puerta y pelea recién al llegar a su punto de reunión', () => {
    const m = defender(crear({}, 1, { esperaInicial: 0 }), '1I');
    while (m.tropas.length === 0) m.avanzar();
    const t = m.tropas[0]!;
    const { puerta } = catalogo.reglas;
    expect(distancia(t, { x: 286 + puerta.x, y: 394 + puerta.y })).toBeLessThan(5);
    while (!t.formado) {
      expect(t.frenaA).toBeNull();
      m.avanzar();
    }
    expect(distancia(t, incursion.reuniones[0]!)).toBeLessThan(30);
  });

  it('el reemplazo también sale por la puerta', () => {
    const m = defender(crear({}, 1, { esperaInicial: 60 }), '6C');
    correr(m, 20);
    m.tropas[0]!.vida = 0;
    m.avanzar();
    while (m.tropas.length < 3) m.avanzar();
    const nuevo = m.tropas.at(-1)!;
    expect(nuevo.formado).toBe(false);
    expect(distancia(nuevo, incursion.puestos[5]!)).toBeLessThan(25);
  });

  it('la tropa mira hacia donde viene el enemigo', () => {
    const m = crear();
    // Calles hacia el este, el sur y el norte
    expect(m.frente(8)).toMatchObject({ x: -1 });
    expect(m.frente(1)).toMatchObject({ y: -1 });
    expect(m.frente(6)).toMatchObject({ y: 1 });
  });

  it('los puestos 9 y 10 forman separados 24 px', () => {
    const m = defender(crear({}, 1, { esperaInicial: 60 }), '9I 10I');
    correr(m, 30);
    const centro = (puesto: number) => {
      const xs = m.tropas.filter((t) => t.puesto === puesto).map((t) => t.x);
      return xs.reduce((a, b) => a + b, 0) / xs.length;
    };
    expect(Math.abs(centro(8) - centro(9))).toBeCloseTo(24);
  });
});

describe('mejorar y vender', () => {
  const mejorar = (m: Mision, puesto: number) => m.ordenar({ tipo: 'mejorar', puesto });
  const vender = (m: Mision, puesto: number) => m.ordenar({ tipo: 'vender', puesto });

  it('el nivel 2 cuesta lo mismo que construir; el 3, una vez y media; después no hay más', () => {
    const m = defender(crear(), '1I');
    expect(mejorar(m, 0)).toEqual({ ok: true });
    expect(m.recursos).toMatchObject({ caudales: 160, madera: 80 });
    expect(mejorar(m, 0)).toEqual({ ok: true });
    expect(m.recursos).toMatchObject({ caudales: 55, madera: 20 });
    expect(mejorar(m, 0)).toEqual({ ok: false, motivo: 'nivel-maximo' });
    expect(mejorar(m, 1)).toEqual({ ok: false, motivo: 'puesto-vacio' });
  });

  it('sin recursos no mejora ni cobra', () => {
    const m = defender(crear({}, 1, { recursos: { ...muchos, caudales: 100 } }), '1I');
    expect(mejorar(m, 0)).toEqual({ ok: false, motivo: 'faltan-recursos' });
    expect(m.recursos.caudales).toBe(30);
    expect(m.pabellones[0]!.nivel).toBe(1);
  });

  it.each([
    ['infanteria', '1I', 4],
    ['cazadores', '1C', 3],
  ] as const)('cada nivel suma vida y un soldado: %s', (tipo, defensa, base) => {
    const m = defender(crear({}, 1, { esperaInicial: 200, recursos: muchos }), defensa);
    correr(m, 30);
    const porNivel = (n: number) => catalogo.tropas[tipo].vida * (1 + (n - 1) * catalogo.reglas.mejora.vida);
    m.tropas[0]!.vida -= 10;
    mejorar(m, 0);
    // La herida se conserva
    expect(m.tropas[0]).toMatchObject({
      vida: porNivel(2) - 10,
      vidaMaxima: porNivel(2),
    });
    mejorar(m, 0);
    correr(m, 30);
    expect(m.tropas).toHaveLength(base + 2);
    expect(m.tropas.every((t) => t.vidaMaxima === porNivel(3) && t.formado)).toBe(true);
    for (const a of m.tropas) {
      for (const b of m.tropas) if (a.id < b.id) expect(distancia(a, b)).toBeGreaterThan(17.9);
    }
  });

  it('la tropa mejorada pega más fuerte', () => {
    const golpe = (nivel: number) => {
      const m = defender(crear({ oleadas: [oleada(1)] }, 1, { recursos: muchos }), '1I 2I');
      for (const puesto of [0, 1]) for (let n = 1; n < nivel; n++) mejorar(m, puesto);
      for (;;) {
        m.avanzar();
        const e = m.enemigos[0];
        if (e && e.vida < e.vidaMaxima) return e.vidaMaxima - e.vida;
      }
    };
    expect(golpe(3) / golpe(1)).toBeCloseTo(1 + 2 * catalogo.reglas.mejora.dano);
  });

  it('vender devuelve la mitad de lo gastado, retira la tropa y libera el puesto', () => {
    const m = defender(crear({}, 1, { esperaInicial: 200 }), '1I');
    mejorar(m, 0);
    correr(m, 20);
    const { armas } = m.recursos;
    expect(vender(m, 0)).toEqual({ ok: true });
    expect(m.recursos).toMatchObject({ caudales: 160 + 70, madera: 80 + 40, armas });
    expect([m.tropas.length, m.bajasPropias]).toEqual([0, 0]);
    expect(vender(m, 0)).toEqual({ ok: false, motivo: 'puesto-vacio' });
    defender(m, '1C');
  });

  it('al vender en pleno combate, los enemigos frenados siguen camino', () => {
    const m = defender(crear(), '1I 2I');
    while (!m.enemigos.some((e) => e.frenadoPor !== null)) m.avanzar();
    vender(m, 0);
    vender(m, 1);
    expect(m.enemigos.every((e) => e.frenadoPor === null)).toBe(true);
    terminar(m);
  });
});

describe('producción', () => {
  const producir = (m: Mision, lote: number, edificio: TipoProduccion) =>
    m.ordenar({ tipo: 'producir', lote, edificio });

  it('cobra, permite repetir y rechaza lo que no corresponde', () => {
    const m = crear();
    expect(producir(m, 0, 'estancia')).toEqual({ ok: true });
    expect(m.recursos).toMatchObject({ caudales: 270, madera: 120 });
    expect(producir(m, 1, 'estancia')).toEqual({ ok: true });
    expect(producir(m, 1, 'tienda')).toEqual({ ok: false, motivo: 'lote-ocupado' });
    expect(producir(m, 4, 'tienda')).toEqual({ ok: false, motivo: 'lote-inexistente' });
    expect(producir(m, 2, 'estancia')).toEqual({ ok: true });
    expect(producir(m, 3, 'estancia')).toEqual({ ok: true });
    expect(m.recursos).toMatchObject({ caudales: 180, madera: 0 });
  });

  it.each([
    ['estancia', 'caudales', [10, 16, 24]],
    ['aserradero', 'madera', [5, 8, 12]],
    ['armeria', 'armas', [3, 5, 7]],
    ['tienda', 'vestuario', [3, 5, 7]],
  ] as const)('%s entrega %s cada 10 segundos, según su nivel', (edificio, recurso, porNivel) => {
    const m = crear({}, 1, { esperaInicial: 200, recursos: muchos });
    producir(m, 0, edificio);
    porNivel.forEach((cantidad, i) => {
      if (i > 0)
        expect(m.ordenar({ tipo: 'mejorar-lote', lote: 0 })).toEqual({
          ok: true,
        });
      const antes = m.recursos[recurso];
      const eventos: EventoMision[] = [];
      for (let paso = 0; paso < 20 * 30; paso++) eventos.push(...m.avanzar());
      expect(eventos).toEqual(
        [1, 2, 3].map(() => ({
          tipo: 'produccion',
          lote: 0,
          recurso,
          cantidad,
        })),
      );
      expect(m.recursos[recurso]).toBe(antes + cantidad * 3);
    });
    expect(m.ordenar({ tipo: 'mejorar-lote', lote: 0 })).toEqual({
      ok: false,
      motivo: 'nivel-maximo',
    });
  });

  it('vender devuelve la mitad, mejoras incluidas, y libera el lote', () => {
    const m = crear();
    producir(m, 0, 'aserradero');
    m.ordenar({ tipo: 'mejorar-lote', lote: 0 });
    expect(m.recursos.caudales).toBe(180);
    expect(m.ordenar({ tipo: 'vender-lote', lote: 0 })).toEqual({ ok: true });
    expect(m.recursos.caudales).toBe(240);
    expect(m.ordenar({ tipo: 'vender-lote', lote: 0 })).toEqual({
      ok: false,
      motivo: 'lote-vacio',
    });
    expect(producir(m, 0, 'tienda')).toEqual({ ok: true });
  });

  it('un enemigo que pasa daña un edificio: no produce hasta la oleada siguiente', () => {
    // Pasa el único de la primera mucho antes de que salga la segunda
    const m = crear({ oleadas: [oleada(1), oleada(1)] }, 1, {
      esperaInicial: 0,
      esperaEntreOleadas: 120,
    });
    producir(m, 0, 'estancia');
    producir(m, 1, 'aserradero');
    while (m.filtrados === 0) m.avanzar();
    const danado = m.productores.find((p) => p.danado)!;
    expect(m.productores.filter((p) => p.danado)).toHaveLength(1);

    const entregas: number[] = [];
    while (m.oleada === 1) for (const e of m.avanzar()) if (e.tipo === 'produccion') entregas.push(e.lote);
    expect(entregas.length).toBeGreaterThan(2);
    expect(entregas).not.toContain(danado.lote);
    expect(danado.danado).toBe(false);

    const despues: number[] = [];
    for (let paso = 0; paso < 20 * 10; paso++) {
      for (const e of m.avanzar()) if (e.tipo === 'produccion') despues.push(e.lote);
    }
    expect(despues).toContain(danado.lote);
  });
});

describe('combate', () => {
  it('cada infante frena a uno solo y dentro de su calle', () => {
    const m = defender(crear({ limiteFiltrados: 1000, oleadas: [oleada(40)] }), '1I 5I 9I');
    let frenados = 0;
    while (m.estado === 'en-curso') {
      m.avanzar();
      const frenan = m.tropas.filter((t) => t.frenaA !== null);
      expect(new Set(frenan.map((t) => t.frenaA)).size).toBe(frenan.length);
      for (const t of frenan) {
        const enemigo = m.enemigos.find((e) => e.id === t.frenaA)!;
        expect(enemigo.frenadoPor).toBe(t.id);
        const calle = new Recorrido(incursion).ubicar(incursion.reuniones[t.puesto]!).tramo;
        expect([enemigo.tramo.inicio, enemigo.tramo.fin]).toEqual([calle.inicio, calle.fin]);
        frenados++;
      }
    }
    expect(frenados).toBeGreaterThan(0);
    // Los que sobran siguen de largo
    expect(m.filtrados).toBeGreaterThan(0);
  });

  it('los cazadores tiran de lejos y no bloquean', () => {
    const m = defender(crear({ oleadas: [oleada(3, 2)] }), '9C 10C');
    const eventos = terminar(m);
    const { alcance } = catalogo.tropas.cazadores;
    const disparos = eventos.filter((e) => e.tipo === 'disparo');
    expect(disparos.length).toBeGreaterThan(0);
    for (const d of disparos) expect(distancia(d.desde, d.hasta)).toBeLessThanOrEqual(alcance);
    expect(m.enemigos.every((e) => e.frenadoPor === null)).toBe(true);
  });

  it('un enemigo muerto no cuenta como filtrado', () => {
    const m = defender(crear({ oleadas: oleadasCortas }), '1I 2C 9I 10C');
    const eventos = terminar(m);
    expect(m.bajasEnemigas).toBeGreaterThan(0);
    expect(m.bajasEnemigas + m.filtrados).toBe(10);
    expect(eventos.filter((e) => e.tipo === 'filtrado')).toHaveLength(m.filtrados);
  });

  it('nadie pisa los muros: enemigos y tropa formada quedan enteros en la calle', () => {
    // Las calles miden 40 desde el centro, salvo hacia abajo: 39
    const calles = incursion.tramos.map(({ desde, hasta }) => {
      const [a, b] = [incursion.nodos[desde]!, incursion.nodos[hasta]!];
      return {
        izq: Math.min(a.x, b.x) - 40,
        der: Math.max(a.x, b.x) + 40,
        arriba: Math.min(a.y, b.y) - 40,
        abajo: Math.max(a.y, b.y) + 39,
      };
    });
    const adentro = (x: number, y: number) =>
      calles.some((c) => x >= c.izq && x <= c.der && y >= c.arriba && y <= c.abajo);
    for (const tipos of ['IIIIIIIIII', 'CCCCCCCCCC', 'ICICICICIC', 'CICICICICI']) {
      const defensa = [...tipos].map((t, i) => `${i + 1}${t}`).join(' ');
      const m = defender(crear({ limiteFiltrados: 1000 }, 7, { recursos: muchos }), defensa);
      // Con la formación más grande
      for (const { puesto } of m.pabellones) for (let n = 1; n < 3; n++) m.ordenar({ tipo: 'mejorar', puesto });
      const afuera = new Set<string>();
      while (m.estado === 'en-curso') {
        m.avanzar();
        for (const u of [...m.enemigos, ...m.tropas.filter((t) => t.formado)]) {
          for (const dx of [-14, 14]) {
            for (const dy of [-4.5, 4.5]) {
              if (!adentro(u.x + dx, u.y + PIES_BAJO_CAMINO + dy)) {
                afuera.add(`${'tipo' in u ? `${u.tipo} ${u.puesto + 1}` : 'enemigo'} ${Math.round(u.x)},${Math.round(u.y)}`);
              }
            }
          }
        }
      }
      expect([...afuera].slice(0, 5)).toEqual([]);
    }
  });
});

describe('final', () => {
  it('con 20 filtrados se sigue y se puede ganar', () => {
    const m = crear({ oleadas: [oleada(20)] });
    const eventos = terminar(m);
    expect(m.filtrados).toBe(20);
    expect(eventos.at(-1)).toEqual({ tipo: 'fin', estado: 'victoria' });
  });

  it('con 21 se pierde y la misión se detiene', () => {
    const m = crear({ oleadas: [oleada(30)] });
    terminar(m);
    expect([m.filtrados, m.estado]).toEqual([21, 'derrota']);
    const { paso } = m;
    expect(m.avanzar()).toEqual([]);
    expect(m.paso).toBe(paso);
    expect(m.ordenar({ tipo: 'construir', puesto: 0, pabellon: 'infanteria' })).toEqual({
      ok: false,
      motivo: 'mision-terminada',
    });
  });
});

describe('balance de la incursión', () => {
  const victorias = (defensa: string) =>
    [1, 2, 3, 4, 5].filter((s) => {
      const m = defender(crear({}, s * 7919), defensa);
      terminar(m);
      return m.estado === 'victoria';
    }).length;

  it.each(['', '3I 4I 6I 8I', '6I 8I 9I 10I', '1C 3C 4C', '6C 9C 10C', '9I 10C'])('se pierde con "%s"', (defensa) => {
    expect(victorias(defensa)).toBeLessThanOrEqual(1);
  });

  it.each(['1I 2C 3I 4C', '1I 2C 9I 10C'])('se gana con "%s"', (defensa) => {
    expect(victorias(defensa)).toBeGreaterThanOrEqual(3);
  });

  it('con producción también se gana', () => {
    // Construye en orden, cada cosa apenas alcanza
    const plan = ['estancia', '1I', '9I', '10C', 'aserradero', '2C'];
    const gano = [1, 2, 3, 4, 5].filter((s) => {
      const m = crear({}, s * 7919);
      const pendientes = [...plan];
      while (m.estado === 'en-curso') {
        const p = pendientes[0];
        if (p === 'estancia' || p === 'aserradero') {
          if (m.ordenar({ tipo: 'producir', lote: m.productores.length, edificio: p }).ok) pendientes.shift();
        } else if (p) {
          const pabellon = p.endsWith('I') ? 'infanteria' : 'cazadores';
          if (m.ordenar({ tipo: 'construir', puesto: parseInt(p) - 1, pabellon }).ok) pendientes.shift();
        }
        m.avanzar();
      }
      return m.estado === 'victoria';
    });
    expect(gano.length).toBeGreaterThanOrEqual(3);
  });
});

describe('determinismo', () => {
  const partida = (semilla: number) => {
    const m = defender(crear({}, semilla), '1I 2C 9I 10C');
    const pasos: unknown[] = [];
    for (let i = 0; i < 1600; i++) {
      pasos.push(m.avanzar(), [...m.enemigos, ...m.tropas].map((u) => [u.id, u.x, u.y, u.vida]));
    }
    return JSON.stringify(pasos);
  };

  it('misma semilla, mismo resultado; otra semilla, otro', () => {
    expect(partida(1806)).toBe(partida(1806));
    expect(partida(1806)).not.toBe(partida(1807));
  });
});
