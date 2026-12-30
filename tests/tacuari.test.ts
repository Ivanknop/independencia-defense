import { describe, expect, it } from 'vitest';
import { galvez } from '../src/datos/batallas/galvez';
import { tacuari } from '../src/datos/batallas/tacuari';
import { catalogo } from '../src/datos/catalogo';
import { CARTA } from '../src/ui/posiciones';
import { contiene } from '../src/ui/zonas';
import { Mision, type DefMision, type Orden } from '../src/sim/mision';

const muchos = { caudales: 0, madera: 9000, armas: 9000, vestuario: 0 };
const { tambor } = catalogo.heroes;
const SEGUNDOS = tacuari.objetivo.tipo === 'resistir' ? tacuari.objetivo.segundosPorOleada : 0;

const crear = (cambios: Partial<DefMision> = {}) =>
  new Mision({ ...tacuari, limiteFiltrados: 1000, ...cambios }, catalogo, { ...tacuari.ajustes, recursos: muchos }, 1811);
const correr = (m: Mision, segundos: number) => {
  for (let i = 0; i < segundos * 20; i++) m.avanzar();
};

describe('Tacuarí', () => {
  it('son cinco oleadas cada vez más grandes, solo con lanceros que pelean de cerca, y todas entran a tiempo', () => {
    const totales = tacuari.oleadas.map((o) => o.reduce((n, t) => n + t.cantidad, 0));
    expect(totales).toEqual([24, 32, 40, 48, 56]);
    for (const o of tacuari.oleadas) {
      for (const { unidad } of o) expect(catalogo.armas[catalogo.enemigos[unidad]!.arma].disparo).toBeNull();
      for (const ingreso of tacuari.ingresos) {
        const tarda = o.filter((t) => t.ingreso === ingreso).reduce((s, t) => s + t.cantidad * t.segundosEntreUnidades, 0);
        expect(tacuari.ajustes.segundosHastaOleada + tarda).toBeLessThan(SEGUNDOS);
      }
    }
  });

  it('la primera entra solo por el paso, y desde la tercera la picada trae el grupo más grande', () => {
    const [paso, botes, picada] = tacuari.ingresos;
    const por = (oleada: number, ingreso?: string) =>
      tacuari.oleadas[oleada]!.filter((t) => t.ingreso === ingreso).reduce((n, t) => n + t.cantidad, 0);
    expect([por(0, paso) > 0, por(0, botes), por(0, picada)]).toEqual([true, 0, 0]);
    for (const i of [2, 3, 4]) expect(por(i, picada)).toBeGreaterThan(Math.max(por(i, paso), por(i, botes)));
  });

  it('la oleada siguiente entra a su hora aunque queden enemigos, y ahí llega la ayuda', () => {
    const m = crear();
    m.ordenar({ tipo: 'levantar-muro', punto: 0 });
    m.muros[0]!.vida = 1e6;
    m.ordenar({ tipo: 'seguir' });
    correr(m, SEGUNDOS - 0.05);
    const vivos = m.enemigos.length;
    expect([m.oleada, vivos > 0]).toEqual([1, true]);
    const { madera } = m.recursos;
    expect(m.avanzar().map((e) => e.tipo)).toContain('oleada-superada');
    expect(m.recursos.madera).toBe(madera + catalogo.reglas.ayudaVecinos.madera!);
    expect(m.estado).toBe('en-curso');
    correr(m, tacuari.ajustes.segundosHastaOleada + 1);
    expect(m.oleada).toBe(2);
    expect(m.enemigos.length).toBeGreaterThan(vivos);
  });

  it('se gana al vencer la quinta, con enemigos todavía en el mapa', () => {
    const m = crear();
    m.ordenar({ tipo: 'levantar-muro', punto: 4 });
    m.muros[0]!.vida = 1e6;
    m.ordenar({ tipo: 'seguir' });
    correr(m, SEGUNDOS * 5 + 1);
    expect(m.estado).toBe('victoria');
    expect(m.enemigos.length).toBeGreaterThan(0);
  });

  it('las cartas entran en la pantalla y no tapan lo que iluminan', () => {
    for (const { x, y, zonas } of tacuari.cartas!) {
      expect(x + CARTA.ancho <= 1280 && y + CARTA.alto <= 720).toBe(true);
      for (const z of zonas) for (const px of [x, x + CARTA.ancho]) expect(contiene(z, px, y)).toBe(false);
    }
  });
});

describe('el Tambor', () => {
  it('alienta pocas veces, de a una y solo en combate', () => {
    const m = crear();
    expect(m.ordenar({ tipo: 'alentar' })).toEqual({ ok: false, motivo: 'sin-combate' });
    m.ordenar({ tipo: 'seguir' });
    for (let i = 0; i < tambor.usos; i++) {
      expect(m.ordenar({ tipo: 'alentar' })).toEqual({ ok: true });
      expect(m.ordenar({ tipo: 'alentar' })).toEqual({ ok: false, motivo: 'heroe-alentando' });
      correr(m, tambor.segundos);
      expect(m.segundosDeAliento).toBe(0);
    }
    expect(m.ordenar({ tipo: 'alentar' })).toEqual({ ok: false, motivo: 'heroe-gastado' });
  });

  it('en los niveles sin héroe no se puede', () => {
    const m = new Mision(galvez, catalogo, galvez.ajustes, 1);
    m.ordenar({ tipo: 'seguir' });
    expect(m.ordenar({ tipo: 'alentar' })).toEqual({ ok: false, motivo: 'no-disponible' });
  });

  it('mientras dura, la tropa pega el doble y aguanta el doble', () => {
    const exacto = { ...catalogo, reglas: { ...catalogo.reglas, variacionDano: 0 } };
    const golpes = (alienta: boolean) => {
      const m = new Mision({ ...tacuari, limiteFiltrados: 1000 }, exacto, { ...tacuari.ajustes, recursos: muchos }, 1811);
      m.ordenar({ tipo: 'construir', puesto: 1, pabellon: 'milicianos' });
      m.ordenar({ tipo: 'seguir' });
      for (let i = 0; i < 20 * 60 && !m.tropas.some((t) => t.frenaA !== null); i++) m.avanzar();
      if (alienta) m.ordenar({ tipo: 'alentar' });
      const vidas = () => new Map([...m.tropas, ...m.enemigos].map((u) => [u.id, u.vida]));
      const menor = { tropa: Infinity, enemigo: Infinity };
      for (let i = 0; i < 20 * 8; i++) {
        const antes = vidas();
        m.avanzar();
        for (const u of [...m.tropas, ...m.enemigos]) {
          const perdio = (antes.get(u.id) ?? u.vida) - u.vida;
          const bando = 'formado' in u ? 'tropa' : 'enemigo';
          if (perdio > 0) menor[bando] = Math.min(menor[bando], perdio);
        }
      }
      return menor;
    };
    const [sin, con] = [golpes(false), golpes(true)];
    expect(con.enemigo).toBeCloseTo(sin.enemigo * tambor.vecesDano);
    expect(con.tropa).toBeCloseTo(sin.tropa / tambor.vecesVida);
  });
});

describe('los muros cambian la batalla', () => {
  const mil = (puesto: number): Orden => ({ tipo: 'construir', puesto, pabellon: 'milicianos' });
  const conv = (puesto: number): Orden => ({ tipo: 'convertir', puesto });
  const mejorar = (puesto: number): Orden => ({ tipo: 'mejorar', puesto });
  const muro = (punto: number): Orden => ({ tipo: 'levantar-muro', punto });
  const mejorarMuro = (punto: number): Orden => ({ tipo: 'mejorar-muro', punto });
  const producir = (lote: number, edificio: 'aserradero' | 'armeria'): Orden => ({ tipo: 'producir', lote, edificio });
  const [madera, armas, masMadera] = [producir(0, 'aserradero'), producir(1, 'armeria'), producir(2, 'aserradero')] as const;
  const [PASO, PICADA, SALIDA] = [0, 2, 4];

  function victorias(plan: readonly Orden[]): number {
    return [1, 2, 3, 4, 5, 6].filter((semilla) => {
      const m = new Mision(tacuari, catalogo, tacuari.ajustes, semilla);
      const cola = [...plan];
      while (m.estado === 'en-curso' || m.estado === 'entre-oleadas') {
        if (m.paso % 10 === 0) {
          while (cola[0] && m.ordenar(cola[0]).ok) cola.shift();
          for (const { punto, vida, vidaMaxima } of m.muros) if (vida < vidaMaxima * 0.6) m.ordenar({ tipo: 'reparar-muro', punto });
          if (m.oleada >= 3 && m.tropas.filter((t) => t.frenaA !== null).length >= 4) m.ordenar({ tipo: 'alentar' });
        }
        if (m.paso === 300) m.ordenar({ tipo: 'seguir' });
        m.avanzar();
      }
      return m.estado === 'victoria';
    }).length;
  }

  it('con muros, tropa y un cañón se gana', () => {
    const plan = [
      mil(5), madera, armas, conv(5), muro(SALIDA), masMadera, { tipo: 'emplazar', puesto: 6 } as const, mil(2), conv(2),
      mejorarMuro(SALIDA), muro(PASO), mejorarMuro(SALIDA), mejorar(6), mejorar(5), mil(1), conv(1),
    ];
    expect(victorias(plan)).toBeGreaterThanOrEqual(5);
  }, 60_000);

  it('dos cuarteles, con madera y armas, alcanzan casi siempre', () => {
    expect(victorias([mil(5), conv(5), madera, armas, mil(6), conv(6)])).toBeGreaterThanOrEqual(4);
  }, 60_000);

  it('sin construir, solo con milicianos o solo con muros, se pierde', () => {
    const milicianos = [mil(5), madera, armas, masMadera, mil(6), mil(4), mejorar(5), mejorar(6), mil(3), mejorar(4), mil(2)];
    const muros = [
      muro(SALIDA), madera, masMadera, muro(PICADA), muro(1), muro(PASO), muro(3), mejorarMuro(SALIDA), mejorarMuro(SALIDA), mejorarMuro(PICADA),
    ];
    expect([[], milicianos, muros].map(victorias)).toEqual([0, 0, 0]);
  }, 60_000);
});
