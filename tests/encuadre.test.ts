import { describe, expect, it } from 'vitest';
import { CAMARA } from '../src/datos/camara';
import {
  acercar,
  alternarZoom,
  aMapa,
  aPantalla,
  limitar,
  llevar,
  mostrarJuntoA,
  seVe,
  vistaInicial,
  zoomMinimo,
  type Marco,
} from '../src/escenas/encuadre';

const pantalla = { ancho: 1280, alto: 720 };
const comun: Marco = { pantalla, mapa: pantalla, techo: 200 };
const grande: Marco = { pantalla, mapa: { ancho: 1920, alto: 1080 }, techo: 25 };
const ancha: Marco = { pantalla, mapa: { ancho: 2520, alto: 1080 }, techo: 200 };

describe('encuadre de la cámara', () => {
  it('el zoom mínimo cubre toda la pantalla y el máximo es 1,6', () => {
    expect(zoomMinimo(comun)).toBe(1);
    expect(zoomMinimo(grande)).toBeCloseTo(2 / 3);
    expect(zoomMinimo(ancha)).toBeCloseTo(2 / 3);
    expect(limitar(ancha, { x: 0, y: 0, zoom: 0.1 }).zoom).toBeCloseTo(2 / 3);
    expect(limitar(ancha, { x: 0, y: 0, zoom: 9 }).zoom).toBe(1.6);
  });

  it.each([0.1, 2 / 3, 1, 1.3, 5])('con zoom %f nunca muestra fuera del mapa', (zoom) => {
    for (const marco of [comun, ancha]) {
      for (const [x, y] of [[-9000, -9000], [9000, 9000], [300, 200]] as const) {
        const vista = limitar(marco, { x, y, zoom });
        const fin = aMapa(vista, { x: 1280, y: 720 });
        expect(vista.x).toBeGreaterThanOrEqual(0);
        expect(vista.y).toBeGreaterThanOrEqual(0);
        expect(fin.x).toBeLessThanOrEqual(marco.mapa.ancho + 1e-6);
        expect(fin.y).toBeLessThanOrEqual(marco.mapa.alto + 1e-6);
      }
    }
  });

  it.each([2 / 3, 1, 1.6])('con zoom %f arriba se corre lo justo para destapar el puesto más alto', (zoom) => {
    const vista = limitar(grande, { x: 0, y: -9000, zoom });
    expect(aPantalla(vista, { x: 0, y: grande.techo }).y).toBeCloseTo(CAMARA.franjaDeArriba);
  });

  it('de la pantalla al mapa y de vuelta da el mismo punto', () => {
    const vista = { x: 310, y: 120, zoom: 1.37 };
    const vuelta = aPantalla(vista, aMapa(vista, { x: 777, y: 333 }));
    expect(vuelta.x).toBeCloseTo(777);
    expect(vuelta.y).toBeCloseTo(333);
  });

  it('al acercar, lo que está bajo los dedos no se mueve', () => {
    const vista = { x: 600, y: 200, zoom: 1 };
    const en = { x: 900, y: 500 };
    const antes = aMapa(vista, en);
    const despues = aMapa(acercar(ancha, vista, en, 1.4), en);
    expect(despues.x).toBeCloseTo(antes.x);
    expect(despues.y).toBeCloseTo(antes.y);
  });

  it('un mapa de una pantalla arranca entero, y uno grande en zoom 1 mirando al ingreso', () => {
    expect(vistaInicial({ ...comun, techo: 25 }, { x: -40, y: 360 })).toEqual({ x: 0, y: 0, zoom: 1 });
    expect(vistaInicial(ancha, { x: 2560, y: 900 })).toEqual({ x: 1240, y: 360, zoom: 1 });
    expect(vistaInicial(grande, { x: -40, y: 180 })).toEqual({ x: 0, y: 0, zoom: 1 });
  });

  it('el botón alterna entre alejado y cerca', () => {
    const lejos = alternarZoom(ancha, { x: 600, y: 200, zoom: 1 });
    expect(lejos.zoom).toBeCloseTo(2 / 3);
    expect(alternarZoom(ancha, lejos).zoom).toBe(1);
    expect(alternarZoom(comun, { x: 0, y: 0, zoom: 1 }).zoom).toBe(1.6);
  });

  it('para una carta, lo señalado queda entero, a la vista y sin que la carta lo tape', () => {
    const carta = { x: 320, y: 240, ancho: 640, alto: 240 };
    const lugar = { x: 2050, y: 300, ancho: 100, alto: 100 };
    const vista = mostrarJuntoA(ancha, { x: 0, y: 0, zoom: 1 }, lugar, carta);
    const { x, y } = aPantalla(vista, lugar);
    const fin = aPantalla(vista, { x: 2150, y: 400 });
    expect(x >= 0 && y >= 0 && fin.x <= 1280 && fin.y <= 720).toBe(true);
    expect(fin.x <= 320 || x >= 960 || fin.y <= 240 || y >= 480).toBe(true);
    expect(mostrarJuntoA(ancha, vista, lugar, carta)).toBe(vista);
  });

  it('llevar centra el lugar si hay mapa alrededor', () => {
    const vista = llevar(ancha, { x: 1300, y: 500 }, 1);
    expect(aPantalla(vista, { x: 1300, y: 500 })).toEqual({ x: 640, y: 360 });
    expect(seVe(ancha, vista, { x: 100, y: 500 })).toBe(false);
  });
});
