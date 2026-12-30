import { expect, test, type Page } from '@playwright/test';
import { exodo } from '../../src/datos/batallas/exodo';
import { huaqui } from '../../src/datos/batallas/huaqui';
import { lasPiedras } from '../../src/datos/batallas/las-piedras';
import type { Nivel } from '../../src/datos/batallas/nivel';
import { tucuman } from '../../src/datos/batallas/tucuman';
import type { Orden } from '../../src/sim/mision';
import type { TipoProduccion } from '../../src/sim/tipos';
import { CARTA } from '../../src/ui/posiciones';
import { defensaBuenaDelExodo, defensaBuenaDeTucuman } from '../jugador';
import { apuntar, correr, dato, enPantalla, enRonda, esperar, intentar, lienzo, opcion, tocar, traerALaVista, type Accion } from './jugador';

type Lugar = readonly [number, number];

const JUGAR = [514, 654] as const;
const SEGUIR = [1214, 51] as const;
const VELOCIDAD = [1098, 51] as const;
/** Desde la esquina de cada carta. */
const BOTON_DE_CARTA = [516, 156] as const;
const ZOOM = [1228, 148] as const;
const CANCELAR = [98, 674] as const;
const COLUMNA = [264, 660] as const;
const FUGAS = [
  [330, 530],
  [735, 600],
] as const;
const DETRAS_DE_LA_PELEA = [499, 195] as const;
const LEJOS_DEL_CAMINO = [640, 400] as const;
const FUERA = [640, 700] as const;

type Paso = (page: Page) => Promise<boolean>;

const orden = (accion: Accion): Paso => (page) => intentar(page, accion, FUERA);

interface Partida {
  readonly nivel: Nivel;
  readonly semilla: number;
  readonly cartas: readonly string[];
  readonly antes: number;
  readonly plan: readonly Paso[];
  readonly esperaEntreOleadas?: number;
  readonly durante?: (page: Page) => Promise<void>;
  readonly alFinal?: (page: Page) => Promise<void>;
}

const conCorral = {
  rancho: (en: Lugar) => orden({ en, elegir: enRonda(en, 0, 3), dato: 'pabellones' }),
  canon: (en: Lugar) => orden({ en, elegir: enRonda(en, 2, 3), dato: 'canones' }),
};
const sinCorral = {
  rancho: (en: Lugar) => orden({ en, elegir: opcion(en, -1), dato: 'pabellones' }),
  canon: (en: Lugar) => orden({ en, elegir: opcion(en, 1), dato: 'canones' }),
};
const convertir = (en: Lugar) => orden({ en, elegir: enRonda(en, 3, 4), dato: 'tropas' });
const mejorar = (en: Lugar) => orden({ en, elegir: enRonda(en, 0, 3), dato: 'niveles' });
const producir = (en: Lugar, x: number) => orden({ en, elegir: [x, 566], dato: 'productores' });
const muro = ([x, y]: Lugar) => orden({ en: [x, y], elegir: [x, Math.min(608, Math.max(285, y)) - 104], dato: 'muros' });

async function mandarColumna(page: Page): Promise<void> {
  const oleada = Number(await dato(page, 'oleada'));
  const usadas = Number(await dato(page, 'columnas'));
  if ((await dato(page, 'estado')) !== 'en-curso' || oleada < 2 || usadas >= oleada - 1) return;
  const foto = (n: string) => page.screenshot({ path: `capturas/las-piedras-columna-${n}-${test.info().project.name}.png` });
  const primera = usadas === 0;
  if (primera) await correr(page, 14);
  await tocar(page, COLUMNA);
  if (primera) {
    await foto('marcar');
    await tocar(page, LEJOS_DEL_CAMINO);
    await expect(lienzo(page)).toHaveAttribute('data-columnas', '0');
    await tocar(page, CANCELAR);
    await tocar(page, FUGAS[0]);
    await expect(lienzo(page)).toHaveAttribute('data-columnas', '0');
    await tocar(page, FUERA);
    await tocar(page, COLUMNA);
  }
  await tocar(page, primera ? DETRAS_DE_LA_PELEA : FUGAS[oleada % 2]!);
  if (!primera) return;
  await expect(lienzo(page)).toHaveAttribute('data-columnas', '1');
  await expect(lienzo(page)).toHaveAttribute('data-jinetes', '6');
  await correr(page, 1.5);
  await foto('entra');
  for (let i = 0; i < 40 && !(await dato(page, 'cargas')); i++) await correr(page, 0.2);
  expect(Number(await dato(page, 'cargas'))).toBeGreaterThan(0);
  await correr(page, 0.5);
  await foto('carga');
}

const LIBRES_DE_HUAQUI = [huaqui.puestos[3]!, huaqui.retaguardia[0]!, huaqui.muros[4]!] as const;

async function respondenLosLibresDeHuaqui(page: Page): Promise<boolean[]> {
  const responden: boolean[] = [];
  for (const libre of LIBRES_DE_HUAQUI) {
    await apuntar(page, lugarEn(libre));
    await page.clock.runFor(50);
    responden.push((await lienzo(page).evaluate((c) => c.style.cursor)) === 'pointer');
  }
  return responden;
}

const DE_TRES = { estancia: 396, aserradero: 640, armeria: 884 } as const;
const DE_DOS = { aserradero: 518, armeria: 762 } as const;

const lugarEn = ({ x, y }: { x: number; y: number }): Lugar => [x, y];

function moviendoLaCamara(nivel: Nivel, plan: readonly Orden[]): Paso[] {
  const llevaCorral = nivel.pabellones.includes('jinetes');
  const { rancho, canon } = llevaCorral ? conCorral : sinCorral;
  const edificios: Partial<Record<TipoProduccion, number>> = llevaCorral ? DE_TRES : DE_DOS;
  const enPuesto = { construir: rancho, convertir, mejorar, emplazar: canon } as const;
  const traducir = (o: Orden): [Lugar, (en: Lugar) => Paso] => {
    if (o.tipo === 'construir' || o.tipo === 'convertir' || o.tipo === 'mejorar' || o.tipo === 'emplazar') {
      return [lugarEn(nivel.puestos[o.puesto]!), enPuesto[o.tipo]];
    }
    const x = o.tipo === 'producir' ? edificios[o.edificio] : undefined;
    if (o.tipo === 'producir' && x !== undefined) return [lugarEn(nivel.retaguardia[o.lote]!), (en) => producir(en, x)];
    throw new Error(`Falta traducir ${o.tipo}.`);
  };
  return plan.map((o) => {
    const [lugar, tocarEn] = traducir(o);
    return async (page) => {
      const conQuemarEnElMenu = o.tipo === 'convertir' && (await dato(page, 'caravana'))?.split(',').includes(String(o.puesto));
      return conQuemarEnElMenu || tocarEn(await traerALaVista(page, lugar))(page);
    };
  });
}

async function fotosDelCombate(page: Page, nivel: Nivel, oleada: number, lugar: Lugar): Promise<void> {
  const hechas = test.info().annotations;
  if (Number(await dato(page, 'oleada')) < oleada || hechas.some((a) => a.type === 'combate')) return;
  hechas.push({ type: 'combate' });
  await correr(page, 6);
  await traerALaVista(page, lugar);
  const foto = (n: string) => page.screenshot({ path: `capturas/${nivel.id}-${n}-${test.info().project.name}.png` });
  await foto('combate');
  await tocar(page, ZOOM);
  await foto('alejado');
  await tocar(page, ZOOM);
}

const partidas: readonly Partida[] = [
  {
    nivel: lasPiedras,
    semilla: 1811,
    cartas: [],
    antes: 4,
    plan: [
      sinCorral.canon([500, 318]),
      sinCorral.rancho([668, 300]),
      producir([80, 160], DE_DOS.aserradero),
      convertir([668, 300]),
      producir([80, 272], DE_DOS.aserradero),
      producir([190, 160], DE_DOS.armeria),
      sinCorral.rancho([858, 628]),
      convertir([858, 628]),
      sinCorral.rancho([705, 440]),
      convertir([705, 440]),
      sinCorral.rancho([218, 430]),
      convertir([218, 430]),
      mejorar([668, 300]),
      sinCorral.canon([575, 452]),
      mejorar([858, 628]),
    ],
    durante: mandarColumna,
    alFinal: async (page) => {
      expect(Number(await dato(page, 'columnas'))).toBeGreaterThan(0);
      expect(Number(await dato(page, 'desertores'))).toBeGreaterThan(0);
    },
  },
  {
    nivel: huaqui,
    semilla: 1811,
    cartas: ['salvar', 'obraAntes'],
    antes: 7,
    plan: [
      sinCorral.rancho([400, 345]),
      convertir([400, 345]),
      sinCorral.rancho([222, 474]),
      convertir([222, 474]),
      sinCorral.rancho([728, 330]),
      muro([330, 611]),
      async (page) => (await respondenLosLibresDeHuaqui(page)).every(Boolean),
    ],
    durante: async (page) => {
      if ((await dato(page, 'estado')) !== 'en-curso') return;
      expect(await respondenLosLibresDeHuaqui(page)).toEqual([false, false, false]);
    },
    alFinal: async (page) => expect(Number(await dato(page, 'salvados'))).toBeGreaterThanOrEqual(20),
  },
  {
    nivel: exodo,
    semilla: 1812,
    cartas: ['caravana'],
    antes: 5,
    plan: moviendoLaCamara(exodo, defensaBuenaDelExodo),
    durante: async (page) => {
      await fotosDelCombate(page, exodo, 4, lugarEn(exodo.puestos[5]!));
      if ((await dato(page, 'quemados')) || !(await dato(page, 'caravana'))?.split(',').includes('0')) return;
      const en = await traerALaVista(page, lugarEn(exodo.puestos[0]!));
      await tocar(page, en);
      await page.screenshot({ path: `capturas/exodo-menu-quemar-${test.info().project.name}.png` });
      await tocar(page, enRonda(en, 3, 4));
      await tocar(page, enRonda(en, 3, 4));
      await expect(lienzo(page)).toHaveAttribute('data-quemados', '0');
      await correr(page, 1.5);
      await page.screenshot({ path: `capturas/exodo-fuego-${test.info().project.name}.png` });
    },
    alFinal: async (page) => {
      expect(Number(await dato(page, 'salvados'))).toBeGreaterThanOrEqual(6);
      await expect(lienzo(page)).toHaveAttribute('data-quemados', '0');
    },
  },
  {
    nivel: tucuman,
    semilla: 1812,
    cartas: ['jinetes', 'estancia', 'viento'],
    antes: 5,
    plan: moviendoLaCamara(tucuman, defensaBuenaDeTucuman),
    esperaEntreOleadas: 10,
    durante: (page) => fotosDelCombate(page, tucuman, 3, lugarEn(tucuman.puestos[1]!)),
  },
];

for (const { nivel: datos, semilla, cartas, antes, plan, esperaEntreOleadas = 0, durante, alFinal } of partidas) {
  const nivel = datos.id;
  test(`${nivel} se gana jugando`, async ({ page }, info) => {
    test.setTimeout(420_000);
    const foto = (n: string) => page.screenshot({ path: `capturas/${nivel}-${n}-${info.project.name}.png` });
    const errores: string[] = [];
    page.on('pageerror', (e) => errores.push(e.message));
    page.on('console', (m) => m.type() === 'error' && errores.push(m.text()));
    await page.clock.install();
    await page.goto(`/?nivel=${nivel}&semilla=${semilla}`);
    await esperar(page, 'estado', 'inicio');
    await page.clock.pauseAt(Date.now() + 3_600_000);
    await tocar(page, JUGAR);
    await esperar(page, 'placa', 'placa-previa');
    await foto('placa-previa');
    await page.keyboard.press('Escape');
    expect((await dato(page, 'camara'))!.startsWith('0,')).toBe(true);
    const leerCarta = async (id: string) => {
      await esperar(page, 'carta', id);
      await page.clock.runFor(600);
      expect(Number(await dato(page, 'renglones'))).toBeLessThanOrEqual(3);
      await foto(`carta-${id}`);
      const { x, y, zonas, senalaInterfaz } = datos.cartas!.find((c) => c.id === id)!;
      for (const zona of senalaInterfaz ? [] : zonas) {
        const [zx, zy] = await enPantalla(page, lugarEn(zona));
        expect(zx > 0 && zx < 1280 && zy > 0 && zy < 720, `la carta ${id} muestra lo que señala`).toBe(true);
        expect(zx > x && zx < x + CARTA.ancho && zy > y && zy < y + CARTA.alto, `la carta ${id} no lo tapa`).toBe(false);
      }
      await tocar(page, [x + BOTON_DE_CARTA[0], y + BOTON_DE_CARTA[1]]);
      await page.clock.runFor(600);
    };
    for (const id of cartas) await leerCarta(id);
    await foto('inicio');

    let hechas = 0;
    for (; hechas < antes; hechas++) {
      expect(await plan[hechas]!(page), `paso ${hechas}`).toBe(true);
      await correr(page, 1);
    }
    await correr(page, 12);
    await foto('listo');
    await tocar(page, SEGUIR);
    await tocar(page, VELOCIDAD);

    const sucesos = new Set<string>();
    let sacadas = 0;
    let pausa = 0;
    for (let i = 0; i < 1500 && !(await dato(page, 'resultado')); i++) {
      const carta = await dato(page, 'carta');
      if (carta) await leerCarta(carta);
      const estado = await dato(page, 'estado');
      if (plan[hechas] && i % 3 === 0 && (await plan[hechas]!(page))) hechas++;
      else if (estado === 'entre-oleadas' && i % 3 === 1 && pausa >= esperaEntreOleadas) await tocar(page, SEGUIR);
      pausa = estado === 'entre-oleadas' ? pausa + 1 : 0;
      await durante?.(page);
      await correr(page, 0.5);
      const suceso = await dato(page, 'suceso');
      if (suceso && !sucesos.has(suceso)) {
        sucesos.add(suceso);
        await correr(page, 1.5);
        await foto(suceso);
      }
      const oleada = Number((await dato(page, 'oleada')) ?? 0);
      if (oleada > sacadas) {
        sacadas = oleada;
        await correr(page, 3);
        await foto(`oleada-${oleada}`);
      }
    }
    await foto('final');
    expect(await dato(page, 'resultado')).toBe('victoria');
    if (nivel === 'tucuman') expect([...sucesos].sort()).toEqual(['langostas', 'viento']);
    await alFinal?.(page);
    expect(errores).toEqual([]);
  });
}

test('en el Éxodo, un ataque a la caravana lejos de la vista se avisa en el borde', async ({ page }, info) => {
  test.setTimeout(120_000);
  await page.clock.install();
  await page.goto('/?nivel=exodo&semilla=1812');
  await esperar(page, 'estado', 'inicio');
  await tocar(page, JUGAR);
  await esperar(page, 'placa', 'placa-previa');
  await page.keyboard.press('Escape');
  await esperar(page, 'carta', 'caravana');
  await page.clock.runFor(600);
  const { x, y } = exodo.cartas![0]!;
  await tocar(page, [x + BOTON_DE_CARTA[0], y + BOTON_DE_CARTA[1]]);
  await esperar(page, 'carta', '');
  await page.clock.runFor(600);
  await tocar(page, SEGUIR);
  await esperar(page, 'estado', 'en-curso');
  await traerALaVista(page, lugarEn(exodo.puestos[9]!));
  const antes = await dato(page, 'camara');
  for (let i = 0; i < 200 && !(await dato(page, 'peligros')); i++) await correr(page, 0.5);
  expect(await dato(page, 'camara')).toBe(antes);
  await page.screenshot({ path: `capturas/exodo-aviso-${info.project.name}.png` });
  expect(await dato(page, 'peligros')).toContain('izquierda:');
  const [, ax, ay] = (await dato(page, 'peligros'))!.split(',')[0]!.split(':');
  await tocar(page, [Number(ax), Number(ay)]);
  expect(await dato(page, 'camara')).not.toBe(antes);
  await page.screenshot({ path: `capturas/exodo-aviso-tocado-${info.project.name}.png` });
});
