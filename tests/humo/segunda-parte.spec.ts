import { expect, test, type Page } from '@playwright/test';
import { correr, dato, enRonda, esperar, intentar, lienzo, opcion, tocar, type Accion } from './jugador';

type Lugar = readonly [number, number];

const JUGAR = [514, 654] as const;
const SEGUIR = [1214, 51] as const;
const VELOCIDAD = [1098, 51] as const;
/** Desde la esquina de cada carta. */
const BOTON_DE_CARTA = [516, 156] as const;
const CARTAS_AL_CENTRO = { x: 320, y: 240 } as const;
const CARTAS: Record<string, { x: number; y: number }> = {
  jinetes: { x: 620, y: 440 },
  estancia: { x: 460, y: 240 },
  obraAntes: { x: 600, y: 440 },
  caravana: { x: 620, y: 440 },
  quemar: { x: 620, y: 440 },
};
const LISTO = [98, 674] as const;
const CANCELAR = LISTO;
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
const mover =
  (en: Lugar, a: Lugar): Paso =>
  async (page) => {
    await tocar(page, en);
    await tocar(page, enRonda(en, 2, 4));
    await tocar(page, a);
    await tocar(page, LISTO);
    return true;
  };

interface Partida {
  readonly nivel: string;
  readonly semilla: number;
  readonly cartas: readonly string[];
  readonly antes: number;
  readonly plan: readonly Paso[];
  readonly durante?: (page: Page) => Promise<void>;
  readonly alFinal?: (page: Page) => Promise<void>;
}

const conCorral = {
  rancho: (en: Lugar) => orden({ en, elegir: enRonda(en, 0, 3), dato: 'pabellones' }),
  corral: (en: Lugar) => orden({ en, elegir: enRonda(en, 1, 3), dato: 'pabellones' }),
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

const DE_TRES = { aserradero: 640, armeria: 884 } as const;
const DE_DOS = { aserradero: 518, armeria: 762 } as const;

const partidas: readonly Partida[] = [
  {
    nivel: 'las-piedras',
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
    nivel: 'huaqui',
    semilla: 1811,
    cartas: ['salvar', 'obraAntes'],
    antes: 8,
    plan: [
      sinCorral.rancho([410, 265]),
      mover([410, 265], [300, 200]),
      sinCorral.rancho([140, 460]),
      convertir([140, 460]),
      convertir([410, 265]),
      sinCorral.rancho([410, 460]),
      mover([410, 460], [300, 540]),
      muro([460, 360]),
    ],
    alFinal: async (page) => expect(Number(await dato(page, 'salvados'))).toBeGreaterThanOrEqual(20),
  },
  {
    nivel: 'exodo',
    semilla: 1812,
    cartas: ['caravana'],
    antes: 5,
    plan: [
      sinCorral.rancho([420, 460]),
      mover([420, 460], [330, 560]),
      producir([1218, 240], DE_DOS.aserradero),
      convertir([420, 460]),
      sinCorral.rancho([720, 460]),
      mover([720, 460], [800, 360]),
      producir([1218, 370], DE_DOS.armeria),
      convertir([720, 460]),
      sinCorral.rancho([120, 290]),
      sinCorral.canon([980, 440]),
      mejorar([420, 460]),
    ],
    durante: async (page) => {
      if ((await dato(page, 'quemados')) || !(await dato(page, 'caravana'))?.includes('0')) return;
      const en = [120, 290] as const;
      await tocar(page, en);
      await page.screenshot({ path: `capturas/exodo-menu-quemar-${test.info().project.name}.png` });
      await tocar(page, enRonda(en, 4, 5));
      await tocar(page, enRonda(en, 4, 5));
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
    nivel: 'tucuman',
    semilla: 1812,
    cartas: ['jinetes', 'estancia', 'viento'],
    antes: 5,
    plan: [
      conCorral.rancho([1010, 265]),
      producir([1190, 280], DE_TRES.aserradero),
      convertir([1010, 265]),
      conCorral.rancho([1010, 460]),
      producir([1190, 450], DE_TRES.armeria),
      convertir([1010, 460]),
      conCorral.corral([540, 460]),
      conCorral.corral([300, 460]),
      conCorral.canon([780, 460]),
      conCorral.rancho([780, 265]),
      convertir([780, 265]),
      mejorar([1010, 265]),
      mejorar([1010, 460]),
    ],
  },
];

for (const { nivel, semilla, cartas, antes, plan, durante, alFinal } of partidas) {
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
    const leerCarta = async (id: string) => {
      await esperar(page, 'carta', id);
      await page.clock.runFor(600);
      expect(Number(await dato(page, 'renglones'))).toBeLessThanOrEqual(3);
      await foto(`carta-${id}`);
      const { x, y } = CARTAS[id] ?? CARTAS_AL_CENTRO;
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
    for (let i = 0; i < 1500 && !(await dato(page, 'resultado')); i++) {
      const carta = await dato(page, 'carta');
      if (carta) await leerCarta(carta);
      const estado = await dato(page, 'estado');
      if (plan[hechas] && i % 3 === 0 && (await plan[hechas]!(page))) hechas++;
      else if (estado === 'entre-oleadas' && i % 3 === 1) await tocar(page, SEGUIR);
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
