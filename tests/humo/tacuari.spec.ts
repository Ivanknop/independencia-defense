import { expect, test } from '@playwright/test';
import { correr, dato, enRonda, esperar, intentar, lienzo, opcion, tocar, type Accion } from './jugador';

const JUGAR = [514, 654] as const;
const SEGUIR = [1214, 51] as const;
const VELOCIDAD = [1098, 51] as const;
const ENTENDIDO = [536, 256] as const;
const FUERA = [130, 260] as const;
const HEROE = [264, 660] as const;

test('Tacuarí se gana resistiendo, con muros, cañón y el Tambor', async ({ page }, info) => {
  test.setTimeout(360_000);
  const foto = (n: string) => page.screenshot({ path: `capturas/tacuari-${n}-${info.project.name}.png` });
  const errores: string[] = [];
  page.on('pageerror', (e) => errores.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errores.push(m.text()));
  await page.clock.install();
  await page.goto('/?nivel=tacuari&semilla=1811');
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
    await tocar(page, ENTENDIDO);
    await page.clock.runFor(600);
  };
  await leerCarta('resistir');
  await leerCarta('muro');
  await foto('inicio');

  const [CERRITO, LOMA, PICADA, BOTES] = [[862, 457], [1000, 457], [950, 250], [588, 667]] as const;
  const [MURO_SALIDA, MURO_PASO] = [[875, 574], [440, 398]] as const;
  const LOTES = [[880, 668], [977, 668], [1074, 668]] as const;
  type Lugar = readonly [number, number];
  const arriba = ([x, y]: Lugar): Lugar => [Math.min(1132, x), Math.min(608, Math.max(285, y)) - 104];
  const mil = (en: Lugar): Accion => ({ en, elegir: opcion(en, -1), dato: 'pabellones' });
  const conv = (en: Lugar): Accion => ({ en, elegir: enRonda(en, 3, 4), dato: 'tropas' });
  const mejorar = (en: Lugar): Accion => ({ en, elegir: enRonda(en, 0, 3), dato: 'niveles' });
  const producir = (lote: 0 | 1 | 2, x: number): Accion => ({ en: LOTES[lote], elegir: [x, 566], dato: 'productores' });
  const levantar = (en: Lugar): Accion => ({ en, elegir: arriba(en), dato: 'muros' });
  const mejorarMuro = (en: Lugar): Accion => ({ en, elegir: opcion(en, -1), dato: 'muros' });
  const [ASERRADERO, ARMERIA] = [518, 762];
  const plan = [
    mil(CERRITO),
    producir(0, ASERRADERO),
    producir(1, ARMERIA),
    conv(CERRITO),
    levantar(MURO_SALIDA),
    producir(2, ASERRADERO),
    { en: LOMA, elegir: opcion(LOMA, 1), dato: 'canones' },
    mil(PICADA),
    conv(PICADA),
    mejorarMuro(MURO_SALIDA),
    levantar(MURO_PASO),
    mejorarMuro(MURO_SALIDA),
    { en: LOMA, elegir: opcion(LOMA, -1), dato: 'niveles-canon' },
    mejorar(CERRITO),
    mil(BOTES),
    conv(BOTES),
  ];
  let hechas = 0;
  for (; hechas < 3; hechas++) expect(await intentar(page, plan[hechas]!, FUERA)).toBe(true);
  await tocar(page, MURO_SALIDA);
  await foto('menu-muro');
  await tocar(page, FUERA);
  await correr(page, 12);
  await tocar(page, SEGUIR);

  let [sacadas, rapido] = [0, false];
  for (let i = 0; i < 900 && !(await dato(page, 'resultado')); i++) {
    if (await dato(page, 'carta')) await leerCarta('tambor');
    const oleada = Number((await dato(page, 'oleada')) ?? 0);
    if (oleada >= 3 && !rapido) {
      await tocar(page, VELOCIDAD);
      rapido = true;
    }
    const alientos = Number(await dato(page, 'alientos'));
    if (oleada >= 3 && alientos < oleada - 2) {
      await tocar(page, HEROE);
      await tocar(page, HEROE);
      if (alientos === 0) {
        await correr(page, 0.6);
        await foto('redoble');
      }
    } else if (i % 2 === 1) {
      const vidas = ((await dato(page, 'vidaMuros')) ?? '').split(',').map(Number);
      const muro = [MURO_SALIDA, MURO_PASO][vidas.findIndex((v) => v < 60)];
      if (muro) await intentar(page, { en: muro, elegir: opcion(muro, 1), dato: 'vidaMuros' }, FUERA);
    } else if (plan[hechas] && i % 2 === 0) {
      if (await intentar(page, plan[hechas]!, FUERA)) hechas++;
    }
    await correr(page, 0.3);
    if (oleada > sacadas) await foto(`oleada-${++sacadas}`);
  }
  await foto('victoria');
  expect(await dato(page, 'resultado')).toBe('victoria');
  expect(Number(await dato(page, 'alientos'))).toBeGreaterThan(0);
  await expect(lienzo(page)).toHaveAttribute('data-muros', /4:3/);
  expect(errores).toEqual([]);
});
