import { expect, test, type Page } from '@playwright/test';

const lienzo = (page: Page) => page.locator('#juego canvas');

async function tocar(page: Page, x: number, y: number): Promise<void> {
  const caja = await lienzo(page).boundingBox();
  if (!caja) throw new Error('No se ve el lienzo.');
  await page.mouse.click(caja.x + (x / 1280) * caja.width, caja.y + (y / 720) * caja.height);
  await page.clock.runFor(100);
}

async function correr(page: Page, segundos: number): Promise<void> {
  for (let i = 0; i < segundos * 10; i++) await page.clock.fastForward(100);
  await page.clock.runFor(100);
}

/** La carga de imágenes usa el reloj real y la escena, el simulado: por eso avanza de a poco. */
async function esperarEstado(page: Page, estado: string): Promise<void> {
  await expect
    .poll(async () => {
      await page.clock.runFor(50);
      return lienzo(page).getAttribute('data-estado');
    })
    .toBe(estado);
}

async function cerrarPlacaPrevia(page: Page): Promise<void> {
  await expect(lienzo(page)).toHaveAttribute('data-placa', 'placa-previa');
  await page.keyboard.press('Escape');
  await page.clock.runFor(100);
  await expect(lienzo(page)).not.toHaveAttribute('data-placa');
  await saltearTutorial(page);
}

async function saltearTutorial(page: Page): Promise<void> {
  await expect
    .poll(async () => {
      await page.clock.runFor(50);
      return lienzo(page).getAttribute('data-carta');
    })
    .toBe('porton');
  await tocar(page, 1180, 44);
  await page.clock.runFor(600);
  await expect(lienzo(page)).toHaveAttribute('data-carta', '');
}

async function empezar(page: Page, direccion: string): Promise<string[]> {
  const errores: string[] = [];
  page.on('pageerror', (e) => errores.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errores.push(m.text()));
  await page.clock.install();
  await page.goto(direccion);
  await expect(lienzo(page)).toBeVisible();
  await esperarEstado(page, 'inicio');
  await tocar(page, 514, 654);
  await esperarEstado(page, 'entre-oleadas');
  await cerrarPlacaPrevia(page);
  return errores;
}

function opcionArriba(x: number, y: number, lado: -1 | 1) {
  const entre = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));
  return [entre(x, 148, 1132) + lado * 90, entre(y, 285, 464) - 52] as const;
}

function opcionConstruir(x: number, y: number) {
  const entre = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));
  return [entre(x, 148, 1132) - 62, entre(y, 285, 608) - 84] as const;
}

async function construir(page: Page, x: number, y: number): Promise<void> {
  await tocar(page, x, y);
  const opcion = opcionConstruir(x, y);
  await tocar(page, ...opcion);
  await tocar(page, ...opcion);
}

const acelerar = (page: Page) => tocar(page, 1098, 51);
const alternarPausa = (page: Page) => tocar(page, 1214, 51);
const estado = (page: Page) => lienzo(page).getAttribute('data-estado');

async function seguir(page: Page): Promise<void> {
  await tocar(page, 1214, 51);
  await expect(lienzo(page)).toHaveAttribute('data-estado', 'en-curso');
}

async function terminarOleada(page: Page): Promise<void> {
  for (let i = 0; i < 90 && (await estado(page)) === 'en-curso'; i++) await correr(page, 1);
}

const FICHAS = { aserradero: 528, armeria: 752 } as const;
async function producir(page: Page, y: number, edificio: keyof typeof FICHAS): Promise<void> {
  await tocar(page, 1200, y);
  await tocar(page, FICHAS[edificio], 566);
  await tocar(page, FICHAS[edificio], 566);
}

test('sin construir se pierde al pasar el 21 y se puede reiniciar', async ({ page }, info) => {
  const errores = await empezar(page, '/?nivel=incursion&semilla=1806');
  await acelerar(page);
  for (let oleada = 1; oleada <= 2; oleada++) {
    await seguir(page);
    await terminarOleada(page);
  }
  await expect(lienzo(page)).toHaveAttribute('data-estado', 'derrota');
  await expect(lienzo(page)).toHaveAttribute('data-filtrados', '21');
  await page.screenshot({ path: `capturas/mision-derrota-${info.project.name}.png` });
  await tocar(page, 480, 450);
  await expect(lienzo(page)).toHaveAttribute('data-estado', 'entre-oleadas');
  await expect(lienzo(page)).toHaveAttribute('data-filtrados', '0');
  expect(errores).toEqual([]);
});

test('los lotes de producción dan recursos, se dañan, se reparan y los iconos dicen su nombre', async ({ page }, info) => {
  const captura = (n: string) => page.screenshot({ path: `capturas/mision-${n}-${info.project.name}.png` });
  const errores = await empezar(page, '/?nivel=incursion&semilla=1806&oleadas=corta');
  await captura('sin-edificios');
  await tocar(page, 350, 36);
  await captura('nombre-recurso');

  await tocar(page, 1200, 164);
  await tocar(page, FICHAS.armeria, 566);
  await captura('menu-produccion');
  await tocar(page, 60, 300);
  for (const [i, y] of [164, 266, 460, 562].entries()) {
    await producir(page, y, i % 2 === 0 ? 'aserradero' : 'armeria');
    await expect(lienzo(page)).toHaveAttribute('data-productores', String(i + 1));
  }
  await page.clock.runFor(1200);
  await seguir(page);
  await acelerar(page);
  for (let i = 0; i < 60 && !(await lienzo(page).getAttribute('data-produjo')); i++) await correr(page, 0.3);
  await captura('produccion');
  await expect(lienzo(page)).toHaveAttribute('data-produjo', '4');
  await page.clock.runFor(500);
  await captura('vuelo');

  await alternarPausa(page);
  await expect(lienzo(page)).toHaveAttribute('data-estado', 'pausa');
  await page.clock.runFor(500);
  const quieta = await page.screenshot();
  await page.clock.runFor(1500);
  expect((await page.screenshot()).equals(quieta)).toBe(true);
  await alternarPausa(page);

  for (let i = 0; i < 60 && (await lienzo(page).getAttribute('data-danados')) === '0'; i++) await correr(page, 1);
  await page.clock.runFor(900);
  await captura('danado');

  await terminarOleada(page);
  await expect(lienzo(page)).toHaveAttribute('data-estado', 'entre-oleadas');
  await captura('entre-oleadas');
  await expect(lienzo(page)).toHaveAttribute('data-danados', '4');
  await tocar(page, 1200, 460);
  await tocar(page, ...opcionArriba(1200, 460, -1));
  await captura('reparar');
  await tocar(page, ...opcionArriba(1200, 460, -1));
  await expect(lienzo(page)).toHaveAttribute('data-danados', '3');
  expect(errores).toEqual([]);
});

test('un pabellón se mejora y se vende; la artillería no se elige', { tag: '@fundamental' }, async ({ page }, info) => {
  const captura = (n: string) => page.screenshot({ path: `capturas/mision-${n}-${info.project.name}.png` });
  const errores = await empezar(page, '/?nivel=incursion&semilla=1806');
  const [x, y] = [474, 500];

  await tocar(page, x, y);
  await tocar(page, x + 62, y - 84);
  await captura('artilleria');
  await tocar(page, x + 62, y - 84);
  await expect(lienzo(page)).toHaveAttribute('data-pabellones', '0');
  await tocar(page, x, y);

  await construir(page, x, y);
  await page.clock.runFor(350);
  await captura('obra');
  await page.clock.runFor(1200);
  const elegir = async (lado: -1 | 1) => {
    await tocar(page, x, y);
    await tocar(page, ...opcionArriba(x, y, lado));
    if (lado === 1) await captura('vender');
    await tocar(page, ...opcionArriba(x, y, lado));
  };
  await elegir(-1);
  await expect(lienzo(page)).toHaveAttribute('data-niveles', '2');
  await correr(page, 6);
  await tocar(page, x, y);
  await captura('menu-pabellon');
  await tocar(page, x, 464);
  await elegir(1);
  await expect(lienzo(page)).toHaveAttribute('data-pabellones', '0');
  await page.clock.runFor(700);
  await captura('vendido');
  expect(errores).toEqual([]);
});

test('un edificio de producción se mejora y se vende, y lo que no alcanza queda apagado', async ({ page }, info) => {
  const captura = (n: string) => page.screenshot({ path: `capturas/mision-${n}-${info.project.name}.png` });
  const errores = await empezar(page, '/?nivel=incursion&semilla=1806');
  await producir(page, 460, 'aserradero');
  await page.clock.runFor(1200);
  await tocar(page, 1200, 460);
  await captura('menu-edificio');
  await tocar(page, ...opcionArriba(1200, 460, -1));
  await tocar(page, ...opcionArriba(1200, 460, -1));
  await construir(page, 286, 394);
  await expect(lienzo(page)).toHaveAttribute('data-pabellones', '1');
  await producir(page, 266, 'armeria');
  await expect(lienzo(page)).toHaveAttribute('data-productores', '2');

  await producir(page, 164, 'armeria');
  await captura('menu-sin-recursos');
  await expect(lienzo(page)).toHaveAttribute('data-productores', '2');
  await tocar(page, 60, 300);
  await tocar(page, 1200, 460);
  await tocar(page, ...opcionArriba(1200, 460, 1));
  await tocar(page, ...opcionArriba(1200, 460, 1));
  await expect(lienzo(page)).toHaveAttribute('data-productores', '1');
  expect(errores).toEqual([]);
});

test('se construye entre oleadas y en pausa, y se gana produciendo', async ({ page }, info) => {
  const captura = (n: string) => page.screenshot({ path: `capturas/mision-${n}-${info.project.name}.png` });
  const pabellones = (n: number) => expect(lienzo(page)).toHaveAttribute('data-pabellones', String(n));
  const errores = await empezar(page, '/?nivel=incursion&semilla=1806&oleadas=corta');

  await producir(page, 164, 'aserradero');
  await producir(page, 266, 'armeria');
  await construir(page, 1018, 270);
  await pabellones(1);
  await correr(page, 15);
  await acelerar(page);
  await seguir(page);
  await terminarOleada(page);

  await seguir(page);
  await alternarPausa(page);
  await expect(lienzo(page)).toHaveAttribute('data-estado', 'pausa');
  await captura('pausa');
  await tocar(page, 1018, 450);
  await tocar(page, 1018 - 62, 450 - 84);
  await captura('menu');
  await tocar(page, 1018 - 62, 450 - 84);
  await pabellones(2);
  await alternarPausa(page);
  await correr(page, 10);
  await captura('combate');
  await page.keyboard.press('d');
  await page.clock.runFor(50);
  await captura('depuracion');
  await page.keyboard.press('d');
  await terminarOleada(page);
  await expect(lienzo(page)).toHaveAttribute('data-estado', 'victoria');
  await captura('victoria');

  await tocar(page, 800, 450);
  await esperarEstado(page, 'inicio');
  expect(errores).toEqual([]);
});
