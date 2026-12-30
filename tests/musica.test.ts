import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { MUSICA } from '../src/datos/sonidos';
import { Musica, type Cancion } from '../src/escenas/musica';

function armar({ prendida = true, conToque = true } = {}) {
  const pedidos: string[] = [];
  let suena = false;
  let volumen = 0;
  const cancion: Cancion = {
    get suena() {
      return suena;
    },
    segundo: 0,
    sonar: () => {
      suena = true;
      pedidos.push('sonar');
    },
    pausar: () => {
      suena = false;
      pedidos.push('pausar');
    },
    ponerVolumen: (v) => void (volumen = v),
  };
  const musica = new Musica(() => {
    pedidos.push('cargar');
    return cancion;
  }, prendida);
  if (conToque) musica.alTocar();
  return {
    musica,
    pedidos,
    volumen: () => volumen,
    pasar: (ms: number) => {
      for (let i = 0; i < ms; i += 50) musica.avanzar(50);
    },
  };
}

const { volumen: normal, msDeCambio } = MUSICA;

describe('música según la pantalla', () => {
  it('suena normal en el inicio, al 40 % en el mapa, los interludios y la placa previa, y nada en la batalla', () => {
    const { musica, volumen, pasar } = armar();
    for (const [pantalla, parte] of [
      ['inicio', 1],
      ['mapa', 0.4],
      ['interludio', 0.4],
      ['placa-previa', 0.4],
      ['batalla', 0],
      ['mapa', 0.4],
      ['inicio', 1],
    ] as const) {
      musica.irA(pantalla);
      pasar(msDeCambio);
      expect(volumen(), pantalla).toBeCloseTo(normal * parte);
    }
  });

  it('entre pantallas es una sola canción: se carga una vez y no se corta', () => {
    const { musica, pedidos, pasar } = armar();
    for (const pantalla of ['inicio', 'mapa', 'interludio', 'mapa', 'placa-previa', 'inicio'] as const) {
      musica.irA(pantalla);
      pasar(400);
    }
    expect(pedidos).toEqual(['cargar', 'sonar']);
  });

  it('al empezar la batalla baja de a poco y se calla en un segundo y medio', () => {
    const { musica, pedidos, volumen, pasar } = armar();
    musica.irA('placa-previa');
    pasar(msDeCambio);
    musica.irA('batalla');
    pasar(750);
    expect(volumen()).toBeCloseTo(normal * 0.2);
    pasar(700);
    expect(pedidos).not.toContain('pausar');
    pasar(50);
    expect(volumen()).toBe(0);
    expect(pedidos.at(-1)).toBe('pausar');
    musica.irA('mapa');
    expect(pedidos).toEqual(['cargar', 'sonar', 'pausar', 'sonar']);
  });

  it('espera el primer toque, y la canción ya está cargada', () => {
    const { musica, pedidos, pasar } = armar({ conToque: false });
    musica.irA('inicio');
    pasar(msDeCambio);
    expect(pedidos).toEqual(['cargar']);
    expect(musica.volumenActual).toBe(0);
    musica.alTocar();
    expect(pedidos).toEqual(['cargar', 'sonar']);
    expect(musica.volumenActual).toBe(normal);
  });

  it('se calla con la pestaña oculta y sigue al volver, salvo en la batalla', () => {
    const { musica, pedidos, pasar } = armar();
    musica.irA('mapa');
    musica.ocultar(true);
    musica.alTocar();
    expect(pedidos.at(-1)).toBe('pausar');
    musica.ocultar(false);
    expect(pedidos.at(-1)).toBe('sonar');
    musica.irA('batalla');
    pasar(msDeCambio);
    musica.ocultar(true);
    musica.ocultar(false);
    expect(pedidos.at(-1)).toBe('pausar');
  });

  it('apagada no se carga ni suena, y al prenderla suena enseguida', () => {
    const { musica, pedidos, pasar } = armar({ prendida: false });
    musica.irA('inicio');
    pasar(msDeCambio);
    expect(pedidos).toEqual([]);
    musica.prender(true);
    expect(pedidos).toEqual(['cargar', 'sonar']);
    expect(musica.volumenActual).toBe(normal);
    musica.prender(false);
    expect(pedidos.at(-1)).toBe('pausar');
  });
});

it('la canción está en ogg y en mp3', () => {
  for (const tipo of ['ogg', 'mp3']) expect(existsSync(`public/assets/audio/musica.${tipo}`)).toBe(true);
});
