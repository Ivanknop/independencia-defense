import { describe, expect, it } from 'vitest';
import { galvez } from '../src/datos/batallas/galvez';
import { incursion } from '../src/datos/batallas/incursion';
import type { IdCarta, Nivel } from '../src/datos/batallas/nivel';
import { quilmes } from '../src/datos/batallas/quilmes';
import { catalogo } from '../src/datos/catalogo';
import { textosCartas } from '../src/datos/textos/cartas';
import { Cadencia } from '../src/escenas/cadencia';
import { Curvas } from '../src/escenas/curvas';
import { crearProgresoHastaRecargar } from '../src/registro/progreso';
import { Mision, type Orden } from '../src/sim/mision';
import { CARTA } from '../src/ui/posiciones';
import { MS_DESENROLLAR, SecuenciaCartas } from '../src/ui/secuenciaCartas';
import { cajaDe, contiene, largoDe, trazos } from '../src/ui/zonas';

const CUADRO = 50;

function jugar(nivel: Nivel, progreso = crearProgresoHastaRecargar()) {
  const mision = new Mision(nivel, catalogo, nivel.ajustes, 1806);
  const cartas = new SecuenciaCartas(nivel, mision, progreso);
  const cadencia = new Cadencia();
  const correr = (ms: number) => {
    for (let t = 0; t < ms; t += CUADRO) {
      cartas.avanzar(CUADRO, true);
      cadencia.avanzar(mision, CUADRO, 1, cartas.detiene);
    }
  };
  const ordenar = (orden: Orden) => expect(mision.ordenar(orden)).toEqual({ ok: true });
  const hasta = (id: IdCarta) => {
    for (let i = 0; i < 4000 && !(cartas.abierta && cartas.carta?.id === id); i++) correr(CUADRO);
    expect(cartas.carta?.id).toBe(id);
  };
  return { mision, cartas, progreso, correr, ordenar, hasta };
}

const foto = (m: Mision) =>
  JSON.stringify([m.estado, m.recursos, m.segundosHastaOleada, m.tropas, m.enemigos, m.pabellones, m.productores]);

describe('cartas del tutorial', () => {
  it('Quilmes muestra sus tres cartas en orden y después no hay más', () => {
    const { cartas, correr, hasta, ordenar, mision } = jugar(quilmes);
    (['desembarco', 'camino', 'tropas'] as const).forEach((id, i) => {
      hasta(id);
      expect(cartas.numero).toEqual({ orden: i + 1, total: 3 });
      cartas.seguir();
    });
    correr(MS_DESENROLLAR * 2);
    expect(cartas.carta).toBeNull();
    for (const puesto of [0, 1]) ordenar({ tipo: 'colocar', puesto });
    expect(mision.ordenar({ tipo: 'empezar' })).toEqual({ ok: false, motivo: 'faltan-grupos' });
    ordenar({ tipo: 'colocar', puesto: 2 });
    ordenar({ tipo: 'empezar' });
    while (mision.estado === 'en-curso') {
      correr(CUADRO);
      expect(cartas.carta).toBeNull();
    }
  });

  it('colocar un grupo cierra la tercera, y siguen marcados los puestos libres hasta usar los tres', () => {
    const { mision, cartas, correr, hasta, ordenar } = jugar(quilmes);
    hasta('desembarco');
    cartas.seguir();
    hasta('camino');
    cartas.seguir();
    hasta('tropas');
    const { zonas } = cartas.carta!;
    const marcados = () => zonas.flatMap((z, i) => (z.sigueMientras?.(mision) ? [i] : []));
    ordenar({ tipo: 'colocar', puesto: 1 });
    correr(MS_DESENROLLAR + CUADRO * 2);
    expect(cartas.carta).toBeNull();
    expect(marcados()).toEqual([0, 2, 3]);
    ordenar({ tipo: 'colocar', puesto: 0 });
    ordenar({ tipo: 'colocar', puesto: 3 });
    expect(marcados()).toEqual([]);
  });

  it('con una carta abierta la simulación no avanza, tampoco en pleno combate', () => {
    const { mision, cartas, correr, hasta, ordenar } = jugar(galvez);
    hasta('recursos');
    const antes = foto(mision);
    correr(5000);
    expect(foto(mision)).toBe(antes);
    cartas.seguir();
    hasta('rancho');
    ordenar({ tipo: 'construir', puesto: 2, pabellon: 'milicianos' });
    hasta('produccion');
    ordenar({ tipo: 'producir', lote: 0, edificio: 'aserradero' });
    correr(20_000);
    mision.recursos.armas = 0;
    ordenar({ tipo: 'seguir' });
    hasta('sinArmas');
    expect(mision.estado).toBe('en-curso');
    expect(mision.enemigos.length).toBeGreaterThan(0);
    const enCombate = foto(mision);
    correr(5000);
    expect(foto(mision)).toBe(enCombate);
    cartas.seguir();
    correr(1000);
    expect(foto(mision)).not.toBe(enCombate);
  });

  it('tras la oleada 1 numera la entrega y el vado, o solo muestra el vado si nadie produce', () => {
    for (const produce of [true, false]) {
      const { mision, cartas, hasta, ordenar } = jugar({ ...galvez, limiteFiltrados: 1000 });
      if (produce) ordenar({ tipo: 'producir', lote: 0, edificio: 'aserradero' });
      ordenar({ tipo: 'seguir' });
      while (mision.estado === 'en-curso') mision.avanzar();
      if (produce) {
        hasta('entrega');
        expect(cartas.numero).toEqual({ orden: 1, total: 2 });
        cartas.seguir();
      }
      hasta('vado');
      expect(cartas.numero).toEqual(produce ? { orden: 2, total: 2 } : null);
    }
  });

  it('la plaza enseña a construir, convertir, producir y, desde la oleada 2, mejorar', () => {
    const { mision, cartas, hasta, ordenar } = jugar({ ...incursion, limiteFiltrados: 1000, filtradosDanan: false });
    const superarOleada = () => {
      ordenar({ tipo: 'seguir' });
      while (mision.estado === 'en-curso') mision.avanzar();
    };
    hasta('porton');
    ordenar({ tipo: 'construir', puesto: 8, pabellon: 'milicianos' });
    hasta('conversion');
    ordenar({ tipo: 'convertir', puesto: 8 });
    superarOleada();
    hasta('calles');
    cartas.seguir();
    superarOleada();
    hasta('mejora');
    ordenar({ tipo: 'mejorar', puesto: 8 });
    expect(cartas.carta!.cumplida!(mision)).toBe(true);
  });

  it('la carta de mejorar espera a que alcance la madera', () => {
    const mejora = incursion.cartas!.find((c) => c.id === 'mejora')!;
    const mision = new Mision({ ...incursion, limiteFiltrados: 1000 }, catalogo, incursion.ajustes, 1806);
    mision.ordenar({ tipo: 'construir', puesto: 8, pabellon: 'milicianos' });
    for (let oleada = 0; oleada < 2; oleada++) {
      mision.ordenar({ tipo: 'seguir' });
      while (mision.estado === 'en-curso') mision.avanzar();
    }
    mision.recursos.madera = 59;
    expect(mejora.desde(mision)).toBe(false);
    mision.recursos.madera = 60;
    expect(mejora.desde(mision)).toBe(true);
  });

  it('saltear las apaga todas y se recuerda al volver a jugar', () => {
    const { cartas, progreso, correr, hasta } = jugar(quilmes);
    hasta('desembarco');
    cartas.saltear();
    correr(3000);
    expect(cartas.carta).toBeNull();
    const otra = jugar(quilmes, progreso);
    otra.correr(3000);
    expect(otra.cartas.carta).toBeNull();
  });

  it('ninguna carta tapa lo que ilumina ni sus flechas, y entra en la pantalla', () => {
    for (const { cartas = [] } of [quilmes, galvez, incursion]) {
      for (const { id, x, y, zonas, flechas = [] } of cartas) {
        expect([x, y, x + CARTA.ancho <= 1280, y + CARTA.alto <= 720]).toEqual([x, y, true, true]);
        const puntas = flechas.map((f) => ({ x: f.x - 55, y: f.y - 55, ancho: 110, alto: 110 }));
        for (const c of [...zonas.map(cajaDe), ...puntas]) {
          const separadas = c.x >= x + CARTA.ancho || c.x + c.ancho <= x || c.y >= y + CARTA.alto || c.y + c.alto <= y;
          expect(separadas, id).toBe(true);
        }
      }
    }
  });

  it('el límite y los grupos salen del nivel', () => {
    const otro = { ...quilmes, limiteFiltrados: 9, tropaPrestada: { ...quilmes.tropaPrestada!, grupos: 2 } };
    expect(textosCartas.camino.texto(otro)).toContain('más de 9,');
    expect(textosCartas.tropas.texto(otro)).toContain('Tenés 2 grupos');
  });
});

describe('dibujo de las cartas', () => {
  it('el recorrido va de la playa a la salida sin saltos', () => {
    const linea = new Curvas(quilmes).trazar(quilmes.ingresos[0]!);
    expect(linea[0]).toEqual(quilmes.nodos.desembarco);
    expect(linea.at(-1)).toEqual(quilmes.nodos.salida);
    linea.slice(1).forEach((p, i) => expect(Math.hypot(p.x - linea[i]!.x, p.y - linea[i]!.y)).toBeLessThan(12));
  });

  it('corta los trazos y se detiene donde le dicen', () => {
    const linea = [
      { x: 0, y: 0 },
      { x: 100, y: 0 },
    ];
    expect(trazos(linea, 10, 10).length).toBe(5);
    expect(trazos(linea, Infinity, 0, 40).map(largoDe)).toEqual([40]);
  });

  it('solo toma como iluminado lo de adentro de la zona', () => {
    const elipse = { forma: 'elipse', x: 100, y: 100, radioX: 50, radioY: 20 } as const;
    expect(contiene(elipse, 145, 100)).toBe(true);
    expect(contiene(elipse, 140, 118)).toBe(false);
  });
});
