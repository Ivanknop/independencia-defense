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

async function esperarEstado(page: Page, estado: string): Promise<void> {
  await expect
    .poll(async () => {
      await page.clock.runFor(50);
      return lienzo(page).getAttribute('data-estado');
    })
    .toBe(estado);
}

const REDONDEO_DEL_TOQUE = 3;
const anclas = (page: Page) => lienzo(page).getAttribute('data-anclas');

test('la tropa se mueve con el ancla, también en combate y en pausa', async ({ page }, info) => {
  const captura = (n: string) => page.screenshot({ path: `capturas/ancla-${n}-${info.project.name}.png` });
  const errores: string[] = [];
  page.on('pageerror', (e) => errores.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errores.push(m.text()));
  await page.clock.install();
  await page.goto('/?nivel=incursion&semilla=1806');
  await esperarEstado(page, 'inicio');
  await tocar(page, 514, 654);
  await esperarEstado(page, 'entre-oleadas');
  await page.keyboard.press('Escape');
  await expect
    .poll(async () => {
      await page.clock.runFor(50);
      return lienzo(page).getAttribute('data-carta');
    })
    .toBe('porton');
  await tocar(page, 1180, 44);
  await page.clock.runFor(600);

  const [x, y] = [286, 394];
  await tocar(page, x, y);
  await tocar(page, x - 62, y - 84);
  await tocar(page, x - 62, y - 84);
  await correr(page, 16);
  const inicial = await anclas(page);
  expect(inicial).toMatch(/^\d+,\d+$/);

  const abrirMover = async () => {
    await tocar(page, x, y);
    await tocar(page, x + 73, y + 73);
  };
  await tocar(page, x, y);
  await captura('menu');
  await tocar(page, x + 73, y + 73);
  await captura('circulo');

  await tocar(page, 900, 360);
  await page.clock.runFor(60);
  await captura('tiembla');
  expect(await anclas(page)).toBe(inicial);

  await tocar(page, 270, 500);
  const segunda = await anclas(page);
  expect(segunda).not.toBe(inicial);
  await correr(page, 1);
  await captura('camina');
  await correr(page, 8);
  await captura('llega');
  await tocar(page, 98, 674);

  await tocar(page, 1214, 51);
  await expect(lienzo(page)).toHaveAttribute('data-estado', 'en-curso');
  const disparos = async () => Number((await lienzo(page).getAttribute('data-disparos')) ?? 0);
  for (let i = 0; i < 900 && (await disparos()) < 2; i++) await page.clock.runFor(50);
  expect(await disparos()).toBeGreaterThanOrEqual(2);
  await abrirMover();
  const [ax, ay] = inicial!.split(',').map(Number) as [number, number];
  await tocar(page, ax, ay);
  await captura('combate');
  const [cx, cy] = (await anclas(page))!.split(',').map(Number) as [number, number];
  expect(Math.hypot(cx - ax, cy - ay)).toBeLessThan(REDONDEO_DEL_TOQUE);
  await tocar(page, 98, 674);

  await tocar(page, 1214, 51);
  await abrirMover();
  await tocar(page, 270, 500);
  await captura('pausa');
  const [px, py] = (await anclas(page))!.split(',').map(Number) as [number, number];
  const [sx, sy] = segunda!.split(',').map(Number) as [number, number];
  expect(Math.hypot(px - sx, py - sy)).toBeLessThan(REDONDEO_DEL_TOQUE);
  expect(errores).toEqual([]);
});
