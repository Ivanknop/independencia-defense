import { describe, expect, it } from 'vitest';
import { niveles, nivelesEnObra } from '../src/datos/batallas/niveles';
import { suipacha } from '../src/datos/batallas/suipacha';
import { catalogo } from '../src/datos/catalogo';
import { crearProgresoHastaRecargar } from '../src/registro/progreso';
import { ajustesConVentaja } from '../src/registro/ventajas';
import { Mision, type Orden } from '../src/sim/mision';
import { contiene } from '../src/ui/zonas';
import { CARTA } from '../src/ui/posiciones';
import { distancia } from '../src/sim/tipos';

function conEleccion(opcion?: string) {
  const progreso = crearProgresoHastaRecargar();
  if (opcion) progreso.decidir('mayo', opcion);
  return ajustesConVentaja(suipacha, progreso);
}

describe('Suipacha', () => {
  it('no se habilita: está aparte de los niveles y ninguno lleva a ella', () => {
    expect(nivelesEnObra).toContain(suipacha);
    expect(niveles).not.toContain(suipacha);
    expect(niveles.map((n) => n.siguiente)).not.toContain(suipacha.id);
  });

  it('son cuatro oleadas de línea realista, ninguna de más de 60, y pueden pasar 15', () => {
    expect(suipacha.oleadas).toHaveLength(4);
    expect(new Set(suipacha.oleadas.flat().map((t) => t.unidad))).toEqual(new Set(['linea_realista']));
    for (const o of suipacha.oleadas) expect(o.reduce((n, t) => n + t.cantidad, 0)).toBeLessThanOrEqual(60);
    expect(suipacha.limiteFiltrados).toBe(15);
  });

  it('cada placa lleva su fuente', () => {
    for (const placa of [suipacha.placa, suipacha.placaPrevia]) expect(placa?.fuente?.length).toBeGreaterThan(0);
  });

  it('puestos y lotes no se pisan, y cada puesto alcanza su punto de reunión', () => {
    const lugares = [...suipacha.puestos, ...suipacha.retaguardia];
    expect(suipacha.reuniones).toHaveLength(suipacha.puestos.length);
    lugares.forEach((a, i) => {
      for (const b of lugares.slice(i + 1)) expect(Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y))).toBeGreaterThanOrEqual(96);
    });
    suipacha.puestos.forEach((p, i) => {
      expect(distancia(p, suipacha.reuniones![i]!)).toBeLessThanOrEqual(catalogo.reglas.radioAnclaPorNivel[0]!);
    });
  });

  it('las cartas entran en la pantalla y no tapan lo que iluminan', () => {
    for (const { x, y, zonas } of suipacha.cartas!) {
      expect(x + CARTA.ancho <= 1280 && y + CARTA.alto <= 720).toBe(true);
      for (const z of zonas) for (const px of [x, x + CARTA.ancho]) expect(contiene(z, px, y)).toBe(false);
    }
  });
});

describe('ventaja elegida en Mayo', () => {
  const { recursos } = suipacha.ajustes;

  it('suma armas o madera, o regala un cañón; sin elegir no cambia nada', () => {
    expect(conEleccion()).toEqual(suipacha.ajustes);
    expect(conEleccion('otra')).toEqual(suipacha.ajustes);
    expect(conEleccion('armas').recursos).toEqual({ ...recursos, armas: recursos.armas + 60 });
    expect(conEleccion('madera').recursos).toEqual({ ...recursos, madera: recursos.madera + 20 });
    expect(conEleccion('canon')).toMatchObject({ recursos, canonesGratis: 1 });
  });
});

describe('la artillería cambia la batalla', () => {
  const mil = (puesto: number): Orden => ({ tipo: 'construir', puesto, pabellon: 'milicianos' });
  const conv = (puesto: number): Orden => ({ tipo: 'convertir', puesto });
  const mejorar = (puesto: number): Orden => ({ tipo: 'mejorar', puesto });
  const canon = (puesto: number): Orden => ({ tipo: 'emplazar', puesto });
  const producir = (lote: number, edificio: 'aserradero' | 'armeria'): Orden => ({ tipo: 'producir', lote, edificio });
  const [madera, armas, masMadera] = [producir(0, 'aserradero'), producir(1, 'armeria'), producir(2, 'aserradero')] as const;

  function victorias(plan: readonly Orden[], ajustes = suipacha.ajustes): number {
    return [1, 2, 3, 4, 5, 6, 7, 8].filter((semilla) => {
      const m = new Mision(suipacha, catalogo, ajustes, semilla);
      const cola = [...plan];
      let pausa = 0;
      while (m.estado === 'en-curso' || m.estado === 'entre-oleadas') {
        while (m.paso % 10 === 0 && cola[0] && m.ordenar(cola[0]).ok) cola.shift();
        for (const { puesto, vida } of m.canones) if (vida <= 0) m.ordenar({ tipo: 'reparar-canon', puesto });
        if (m.estado === 'entre-oleadas' && ++pausa % 100 === 0) m.ordenar({ tipo: 'seguir' });
        m.avanzar();
      }
      return m.estado === 'victoria';
    }).length;
  }

  const primeros = [mil(5), madera];
  const conCanon = [
    ...primeros, canon(4), armas, conv(5), masMadera, mil(3), conv(3), mil(1), conv(1),
    mejorar(5), mejorar(4), mil(2), conv(2), mejorar(3),
  ];
  const sinCanon = [
    ...primeros, armas, conv(5), masMadera, mil(3), conv(3), mil(4), conv(4),
    mejorar(5), mil(1), conv(1), mil(2), conv(2), mejorar(3),
  ];
  const soloCanones = [canon(4), madera, armas, canon(3), masMadera, canon(2), mejorar(4), mejorar(3)];

  it('una buena defensa con un cañón gana', () => {
    expect(victorias(conCanon)).toBeGreaterThanOrEqual(7);
  }, 30_000);

  it('sin construir, con solo tropa o con solo cañones se pierde, también con madera de más', () => {
    expect(victorias([])).toBe(0);
    expect(victorias(sinCanon)).toBe(0);
    expect(victorias(sinCanon, conEleccion('madera'))).toBe(0);
    expect(victorias(soloCanones)).toBe(0);
  }, 30_000);
});
