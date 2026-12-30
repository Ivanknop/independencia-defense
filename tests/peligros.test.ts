import { describe, expect, it } from 'vitest';
import { PELIGRO } from '../src/datos/camara';
import { avisosLejanos, separar, Vigia } from '../src/escenas/peligros';
import type { Mision } from '../src/sim/mision';

const marco = { pantalla: { ancho: 1280, alto: 720 }, mapa: { ancho: 2520, alto: 1080 }, techo: 200 };
const vista = { x: 600, y: 200, zoom: 1 };
const mapa = { salidas: ['fin'], nodos: { fin: { x: 2560, y: 350 } }, limiteFiltrados: 10 };

type Lugar = { id: number; x: number; y: number; vida: number };
const situacion = (cosas: { enemigos?: Lugar[]; muros?: Lugar[]; canones?: Lugar[]; protegidos?: Lugar[] }) =>
  ({ enemigos: [], muros: [], canones: [], protegidos: [], ...cosas }) as unknown as Mision;

describe('avisos fuera de la vista', () => {
  it('uno por borde como máximo, y gana el más urgente', () => {
    const avisos = avisosLejanos(marco, vista, [{ x: 2400, y: 400 }, { x: 2100, y: 500 }, { x: 100, y: 300 }, { x: 900, y: 1050 }]);
    expect(avisos).toEqual([
      { lado: 'derecha', lugar: { x: 2400, y: 400 } },
      { lado: 'izquierda', lugar: { x: 100, y: 300 } },
      { lado: 'abajo', lugar: { x: 900, y: 1050 } },
    ]);
  });

  it('lo que ya se ve no se avisa', () => {
    expect(avisosLejanos(marco, vista, [{ x: 1000, y: 500 }])).toEqual([]);
    expect(avisosLejanos({ ...marco, mapa: marco.pantalla }, { x: 0, y: 0, zoom: 1 }, [{ x: 1310, y: 300 }])).toEqual([]);
  });

  it('avisa del enemigo cerca de una salida, primero el que menos le falta', () => {
    const vigia = new Vigia(mapa);
    const lejos = { id: 1, x: 1500, y: 350, vida: 10 };
    const cerca = { id: 2, x: 2300, y: 350, vida: 10 };
    const encima = { id: 3, x: 2500, y: 350, vida: 10 };
    expect(vigia.mirar(50, situacion({ enemigos: [lejos, cerca, encima] }))).toEqual([encima, cerca]);
  });

  it('si pasar no cuenta, las salidas no se avisan', () => {
    const vigia = new Vigia({ ...mapa, limiteFiltrados: Infinity });
    expect(vigia.mirar(50, situacion({ enemigos: [{ id: 3, x: 2500, y: 350, vida: 10 }] }))).toEqual([]);
  });

  it.each(['muros', 'canones', 'protegidos'] as const)('avisa si golpean %s, y se calla un rato después', (que) => {
    const vigia = new Vigia(mapa);
    const con = (vida: number) => situacion({ [que]: [{ id: 7, x: 300, y: 300, vida }] });
    expect(vigia.mirar(50, con(100))).toEqual([]);
    expect(vigia.mirar(50, con(90))).toHaveLength(1);
    expect(vigia.mirar(PELIGRO.msTrasElGolpe - 1, con(90))).toHaveLength(1);
    expect(vigia.mirar(1, con(90))).toEqual([]);
  });

  it('los avisos del mismo borde se separan sin salirse', () => {
    expect(separar([300, 310], 150, [250, 520])).toEqual([300, 450]);
    expect(separar([520, 520], 150, [250, 520])).toEqual([520 - 150, 520]);
    expect(separar([], 150, [250, 520])).toEqual([]);
  });
});
