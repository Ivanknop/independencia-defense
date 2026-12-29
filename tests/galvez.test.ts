import { describe, expect, it } from 'vitest';
import { galvez } from '../src/datos/batallas/galvez';
import { niveles } from '../src/datos/batallas/niveles';
import { catalogo } from '../src/datos/catalogo';
import { placas } from '../src/datos/textos/placas';
import { crearAzar } from '../src/sim/azar';
import { Mision, type Orden } from '../src/sim/mision';
import type { Recurso } from '../src/sim/tipos';
import { TARJETA_TUTORIAL } from '../src/ui/posiciones';

const crear = (semilla = 1806, limiteFiltrados = galvez.limiteFiltrados) =>
  new Mision({ ...galvez, limiteFiltrados }, catalogo, galvez.ajustes, semilla);
const sigue = (m: Mision) => m.estado === 'en-curso' || m.estado === 'entre-oleadas';

function correr(m: Mision, segundos: number): void {
  for (let i = 0; i < segundos * 20; i++) m.avanzar();
}

describe('puente de Gálvez', () => {
  it('la primera oleada va solo por el puente; las otras dos se reparten', () => {
    const porOleada = [new Set<string>(), new Set<string>(), new Set<string>()];
    const total = [new Set<number>(), new Set<number>(), new Set<number>()];
    for (const semilla of [1, 2, 3, 4, 5]) {
      const m = crear(semilla, 1000);
      while (sigue(m)) {
        m.ordenar({ tipo: 'seguir' });
        m.avanzar();
        for (const e of m.enemigos) {
          porOleada[m.oleada - 1]!.add(e.tramo.hasta);
          if (semilla === 1) total[m.oleada - 1]!.add(e.id);
        }
      }
    }
    expect(total.map((t) => t.size)).toEqual([8, 10, 12]);
    expect(porOleada[0]).toContain('cabecera');
    expect(porOleada[0]).not.toContain('bajo');
    for (const oleada of porOleada.slice(1)) {
      expect(oleada).toContain('cabecera');
      expect(oleada).toContain('bajo');
    }
  });

  it('la barraca forma milicianos y no hay cazadores', () => {
    const m = crear();
    expect(m.ordenar({ tipo: 'construir', puesto: 2, pabellon: 'cazadores' })).toEqual({
      ok: false,
      motivo: 'no-disponible',
    });
    expect(m.ordenar({ tipo: 'construir', puesto: 2, pabellon: 'infanteria' })).toEqual({ ok: true });
    correr(m, 20);
    expect(m.tropas.map((t) => t.tipo)).toEqual(Array(4).fill('miliciano'));
  });

  it('alcanza para una barraca y un edificio de producción antes de empezar', () => {
    for (const edificio of galvez.produccion) {
      const m = crear();
      expect(m.ordenar({ tipo: 'construir', puesto: 2, pabellon: 'infanteria' })).toEqual({ ok: true });
      expect(m.ordenar({ tipo: 'producir', lote: 0, edificio })).toEqual({ ok: true });
    }
  });

  it('gaste como gaste, en cada pausa se puede construir algo, vendiendo si hace falta', () => {
    const masBarato = Math.min(...galvez.produccion.map((p) => catalogo.produccion[p].costo.madera ?? 0));
    for (let semilla = 1; semilla <= 60; semilla++) {
      const azar = crearAzar(semilla);
      const uno = (n: number) => Math.floor(azar() * n);
      const m = crear(semilla, 1000);
      while (sigue(m)) {
        const ordenes: Orden[] = [
          { tipo: 'construir', puesto: uno(6), pabellon: 'infanteria' },
          { tipo: 'mejorar', puesto: uno(6) },
          { tipo: 'producir', lote: uno(3), edificio: galvez.produccion[uno(2)]! },
          { tipo: 'mejorar-lote', lote: uno(3) },
        ];
        m.ordenar(ordenes[uno(4)]!);
        if (m.estado === 'entre-oleadas') {
          const enEdificios = [...m.pabellones, ...m.productores].map((e) => m.devolucion(e).madera ?? 0);
          expect(enEdificios.reduce((a, b) => a + b, m.recursos.madera)).toBeGreaterThanOrEqual(masBarato);
          if (uno(20) === 0) m.ordenar({ tipo: 'seguir' });
        }
        m.avanzar();
      }
      expect(m.estado).toBe('victoria');
    }
  });

  it('sin construir se pierde; con aserradero, armería y tropa se gana', () => {
    const jugar = (semilla: number, plan: Orden[]) => {
      const m = crear(semilla);
      const pendientes = [...plan];
      while (sigue(m)) {
        while (pendientes[0] && m.ordenar(pendientes[0]).ok) pendientes.shift();
        if (m.estado === 'entre-oleadas') {
          correr(m, 25);
          m.ordenar({ tipo: 'seguir' });
        }
        m.avanzar();
      }
      return m.estado;
    };
    const tropa = (...puestos: number[]) =>
      puestos.map((puesto) => ({ tipo: 'construir', puesto, pabellon: 'infanteria' }) as const);
    const plan: Orden[] = [
      ...tropa(2),
      { tipo: 'producir', lote: 0, edificio: 'armeria' },
      { tipo: 'producir', lote: 1, edificio: 'aserradero' },
      ...tropa(4, 3, 5),
    ];
    const semillas = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
    const victorias = (p: Orden[]) => semillas.filter((s) => jugar(s, p) === 'victoria').length;
    expect(victorias([])).toBe(0);
    expect(victorias(plan)).toBeGreaterThanOrEqual(8);
  });
});

describe('tutorial de Gálvez', () => {
  const pasos = galvez.tutorial ?? [];
  const seMuestra = (id: string, m: Mision) => {
    const paso = pasos.find((p) => p.id === id)!;
    return paso.desde(m) && !paso.cumplido?.(m);
  };
  const jugarOleada = (m: Mision) => {
    m.ordenar({ tipo: 'seguir' });
    while (m.estado === 'en-curso') m.avanzar();
  };

  it('cada paso aparece cuando corresponde', () => {
    const m = crear(1, 1000);
    expect(pasos.filter((p) => seMuestra(p.id, m)).map((p) => p.id)).toEqual(['recursos', 'barraca', 'produccion']);
    m.ordenar({ tipo: 'construir', puesto: 2, pabellon: 'infanteria' });
    expect(seMuestra('barraca', m)).toBe(false);
    m.ordenar({ tipo: 'producir', lote: 0, edificio: 'aserradero' });
    expect(seMuestra('produccion', m)).toBe(false);
    jugarOleada(m);
    expect(pasos.filter((p) => seMuestra(p.id, m)).map((p) => p.id)).toEqual(['entrega', 'vado']);
    m.recursos.armas = 0;
    m.tropas.forEach((t) => (t.vida = 0));
    m.ordenar({ tipo: 'seguir' });
    correr(m, 1);
    expect(seMuestra('sinArmas', m)).toBe(true);
  });

  it('sin edificios de producción no habla de su entrega', () => {
    const m = crear(1, 1000);
    jugarOleada(m);
    expect(seMuestra('entrega', m)).toBe(false);
    expect(seMuestra('vado', m)).toBe(true);
  });

  it('la tarjeta nunca tapa lo iluminado', () => {
    const { x, ancho, alto } = TARJETA_TUTORIAL;
    for (const { luz, tarjeta } of pasos) {
      const y = TARJETA_TUTORIAL[tarjeta];
      const separadas =
        luz.x >= x + ancho / 2 || luz.x + luz.ancho <= x - ancho / 2 || luz.y >= y + alto / 2 || luz.y + luz.alto <= y - alto / 2;
      expect(separadas).toBe(true);
    }
  });
});

describe('orden de los niveles', () => {
  it('después de Quilmes viene Gálvez', () => {
    expect(niveles.find((n) => n.id === 'quilmes')?.siguiente).toBe('galvez');
    for (const { siguiente } of niveles) if (siguiente) expect(niveles.map((n) => n.id)).toContain(siguiente);
  });

  it('cada placa lleva su fuente', () => {
    for (const { texto, fuente } of Object.values(placas)) {
      expect(texto).not.toBe('');
      expect(fuente?.length).toBeGreaterThan(0);
    }
  });
});

describe('recursos de cada nivel', () => {
  it.each(niveles.map((n) => [n.id, n] as const))('%s solo cobra y produce lo que muestra', (_, nivel) => {
    const usados = new Set<Recurso>();
    const sumar = (costo: object) => Object.keys(costo).forEach((r) => usados.add(r as Recurso));
    for (const p of nivel.pabellones) {
      sumar(catalogo.pabellones[p].costo);
      sumar(catalogo.pabellones[p].costoSoldado);
    }
    for (const p of nivel.produccion) {
      sumar(catalogo.produccion[p].costo);
      usados.add(catalogo.produccion[p].recurso);
    }
    expect([...usados].filter((r) => !nivel.recursos.includes(r))).toEqual([]);
  });
});
