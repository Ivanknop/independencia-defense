import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { SONIDO } from '../src/datos/sonidos';
import { Banda, cargarSonidos, parejasPeleando, type Ajuste, type Parlante } from '../src/escenas/sonido';
import { crearAzar } from '../src/sim/azar';
import type { EventoMision, Mision } from '../src/sim/mision';

const en = (x: number) => ({ desde: { x, y: 300 }, hasta: { x, y: 300 } });
const tiro = (x = 640): EventoMision => ({ tipo: 'disparo', id: 1, ...en(x) });
const canonazo = (x = 640): EventoMision => ({ tipo: 'canonazo', puesto: 0, ...en(x) });
const carga = (): EventoMision => ({ tipo: 'carga', id: 1, ...en(640) });
const golpe = (contra: 'soldado' | 'muro' | 'protegido' = 'soldado'): EventoMision => ({ tipo: 'golpe', id: 1, contra, ...en(640) });
const parejas = (...xs: number[]) => xs.map((x) => ({ x, y: 300 }));

function armar(duracion = 1000) {
  const voces: { sonido: string; ajuste: Ajuste; suena: boolean; volumen: number; desde: number; hasta: number }[] = [];
  let ahora = 0;
  let permitido = true;
  const parlante: Parlante = {
    tocar: (sonido, ajuste) => {
      if (!permitido) return null;
      const voz = { sonido, ajuste, volumen: ajuste.volumen, desde: ahora, hasta: ahora + duracion, suena: true };
      voces.push(voz);
      return {
        get suena() {
          return voz.suena && ahora < voz.hasta;
        },
        ajustar: (volumen) => void (voz.volumen = volumen),
        callar: () => {
          voz.suena = false;
          voz.hasta = Math.min(voz.hasta, ahora);
        },
      };
    },
    cuantos: (sonido) => voces.filter((v) => v.sonido === sonido && v.suena && ahora < v.hasta).length,
  };
  const banda = new Banda(parlante, crearAzar(7));
  return {
    voces,
    banda,
    permitir: (si: boolean) => (permitido = si),
    pasar: (ms: number, eventos: EventoMision[] = [], pelean = parejas()) => {
      ahora += ms;
      banda.avanzar(ms, eventos, pelean);
    },
    de: (familia: string) => voces.filter((v) => v.sonido.startsWith(familia)),
  };
}

describe('choques y pelea', () => {
  it('con una sola pareja suena un choque por golpe, con 250 ms o más entre dos', () => {
    const s = armar();
    s.pasar(0, [golpe(), golpe()], parejas(600));
    s.pasar(240, [golpe()], parejas(600));
    expect(s.de('espada')).toHaveLength(1);
    s.pasar(10, [golpe()], parejas(600));
    expect(s.de('espada')).toHaveLength(2);
    expect(s.de('pelea')).toHaveLength(0);
  });

  it('usa los diez choques y nunca repite el último', () => {
    const s = armar();
    for (let i = 0; i < 300; i++) s.pasar(300, [golpe()], parejas(600));
    const sonidos = s.de('espada').map((v) => v.sonido);
    expect(new Set(sonidos).size).toBe(10);
    expect(sonidos.some((c, i) => c === sonidos[i - 1])).toBe(false);
  });

  it('con dos parejas o más suena la pelea, una detrás de otra y sin choques encima', () => {
    const s = armar(1000);
    for (let i = 0; i < 65; i++) s.pasar(50, [golpe()], parejas(500, 700, 900));
    expect(s.voces.map((v) => v.sonido)).toEqual(['pelea-1', 'pelea-2', 'pelea-3', 'pelea-1']);
    s.voces.slice(1).forEach((v, i) => expect(v.desde).toBeGreaterThanOrEqual(s.voces[i]!.hasta));
  });

  it('al terminar el combate la pelea baja y se apaga en 300 ms', () => {
    const s = armar(5000);
    s.pasar(50, [], parejas(500, 700));
    s.pasar(50);
    s.pasar(150);
    const [pelea] = s.voces;
    expect(pelea!.volumen).toBeCloseTo(SONIDO.pelea.volumen / 2);
    expect(pelea!.suena).toBe(true);
    s.pasar(150);
    expect(pelea!.suena).toBe(false);
  });

  it('si queda una sola pareja vuelven los choques, después de apagarse la pelea', () => {
    const s = armar(5000);
    s.pasar(50, [], parejas(500, 700));
    s.pasar(50, [golpe()], parejas(500));
    expect(s.de('espada')).toHaveLength(0);
    s.pasar(300, [golpe()], parejas(500));
    expect(s.de('espada')).toHaveLength(1);
  });

  it('una pelea que vuelve mientras otra se apaga no se superpone', () => {
    const s = armar(5000);
    s.pasar(50, [], parejas(500, 700));
    s.pasar(50);
    s.pasar(100, [], parejas(500, 700));
    expect(s.de('pelea')).toHaveLength(1);
    s.pasar(200, [], parejas(500, 700));
    expect(s.de('pelea')).toHaveLength(2);
    expect(s.voces.filter((v) => v.suena)).toHaveLength(1);
  });

  it('golpear un muro o una carreta no suena', () => {
    const s = armar();
    s.pasar(0, [golpe('muro'), golpe('protegido')]);
    expect(s.voces).toHaveLength(0);
  });
});

describe('tiros, cañón, clarín y obra', () => {
  it.each([
    ['tiro', tiro],
    ['canon', canonazo],
  ] as const)('%s: hasta cuatro a la vez, con 60 ms o más entre dos', (sonido, evento) => {
    const s = armar(1000);
    s.pasar(0, [evento(), evento()]);
    s.pasar(59, [evento()]);
    expect(s.de(sonido)).toHaveLength(1);
    s.pasar(1, [evento()]);
    expect(s.de(sonido)).toHaveLength(2);
    for (let i = 0; i < 8; i++) s.pasar(60, [evento()]);
    expect(s.de(sonido)).toHaveLength(4);
    s.pasar(1000, [evento()]);
    expect(s.de(sonido)).toHaveLength(5);
  });

  it('cada tiro cambia de tono y de volumen dentro de sus márgenes, y supera a la pelea', () => {
    const s = armar(10);
    for (let i = 0; i < 300; i++) s.pasar(60, [tiro(), canonazo()]);
    const tonos = s.voces.map((v) => v.ajuste.tono);
    const volumenes = s.voces.map((v) => v.ajuste.volumen);
    for (const [valores, min, max] of [[tonos, 0.92, 1.08], [volumenes, 0.75, 1]] as const) {
      expect(Math.min(...valores)).toBeGreaterThanOrEqual(min);
      expect(Math.max(...valores)).toBeLessThanOrEqual(max);
      expect(Math.max(...valores) - Math.min(...valores)).toBeGreaterThan((max - min) * 0.9);
    }
    expect(SONIDO.pelea.volumen).toBeLessThan(Math.min(...volumenes));
  });

  it('el clarín suena una vez cada seis segundos como máximo', () => {
    const s = armar();
    s.pasar(0, [carga(), carga()]);
    s.pasar(5999, [carga()]);
    expect(s.de('clarin')).toHaveLength(1);
    s.pasar(1, [carga()]);
    expect(s.de('clarin')).toHaveLength(2);
  });

  it('suena de un lado o del otro según dónde pasa', () => {
    const s = armar();
    for (const x of [0, 640, 1280]) s.pasar(100, [tiro(x)]);
    expect(s.voces.map((v) => v.ajuste.lado)).toEqual([-SONIDO.lado, 0, SONIDO.lado]);
  });

  it('suena la obra al construir o mejorar, y nada más', () => {
    const s = armar();
    s.banda.cumplida({ tipo: 'construir', puesto: 0, pabellon: 'milicianos' }, 640);
    s.banda.cumplida({ tipo: 'mejorar', puesto: 0 }, 640);
    s.banda.cumplida({ tipo: 'vender', puesto: 0 }, 640);
    s.banda.cumplida({ tipo: 'seguir' }, 640);
    expect(s.de('construir')).toHaveLength(2);
  });

  it('bajas, oleadas y avisos quedan en silencio', () => {
    const s = armar();
    s.pasar(0, [
      { tipo: 'baja', id: 1, bando: 'propio' },
      { tipo: 'filtrado', id: 1 },
      { tipo: 'oleada-superada', ayuda: {} },
      { tipo: 'suceso', suceso: 'langostas' },
      { tipo: 'fin', estado: 'victoria' },
    ]);
    expect(s.voces).toHaveLength(0);
  });

  it('lo que no pudo sonar antes del primer toque no gasta la espera', () => {
    const s = armar();
    s.permitir(false);
    s.pasar(0, [tiro(), carga()], parejas(1, 2));
    s.permitir(true);
    s.pasar(1, [tiro(), carga()], parejas(1, 2));
    expect(s.voces.map((v) => v.sonido).sort()).toEqual(['clarin', 'pelea-1', 'tiro']);
  });
});

it('solo cuentan las parejas vivas que ya están a mano', () => {
  const tropa = (id: number, x: number, vida = 10) => ({ id, x, y: 0, vida, tipo: 'miliciano' });
  const enemigo = (frenadoPor: number | null, x: number) => ({ x, y: 0, vida: 10, unidad: 'linea_realista', frenadoPor });
  const mision = {
    tropas: [tropa(1, 100), tropa(2, 100), tropa(3, 100, 0)],
    enemigos: [enemigo(1, 110), enemigo(2, 400), enemigo(3, 110), enemigo(null, 110)],
  } as unknown as Mision;
  expect(parejasPeleando(mision)).toEqual([{ x: 105, y: 0 }]);
});

it('cada sonido se carga en ogg y mp3, y los archivos existen', () => {
  const pedidos: string[] = [];
  cargarSonidos({
    cache: { audio: { exists: () => false } },
    load: { audio: (_: string, rutas: string[]) => pedidos.push(...rutas) },
  } as never);
  expect(pedidos).toHaveLength(34);
  for (const ruta of pedidos) expect(existsSync(`public/${ruta}`), ruta).toBe(true);
});
