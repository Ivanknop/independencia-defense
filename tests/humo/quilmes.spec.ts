import { expect, test, type Page } from '@playwright/test';

const lienzo = (page: Page) => page.locator('#juego canvas');

async function tocar(page: Page, x: number, y: number): Promise<void> {
  const caja = await lienzo(page).boundingBox();
  if (!caja) throw new Error('No se ve el lienzo.');
  await page.mouse.click(caja.x + (x / 1280) * caja.width, caja.y + (y / 720) * caja.height);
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

test('en Quilmes se colocan tres grupos, se mueve uno y se empieza', async ({ page }, info) => {
  test.setTimeout(60_000);
  const captura = (n: string) => page.screenshot({ path: `capturas/quilmes-${n}-${info.project.name}.png` });
  const grupos = (valor: string) => expect(lienzo(page)).toHaveAttribute('data-grupos', valor);
  const errores: string[] = [];
  page.on('pageerror', (e) => errores.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errores.push(m.text()));
  await page.clock.install();
  await page.goto('/?semilla=1806');
  await esperarEstado(page, 'inicio');
  await tocar(page, 560, 654);
  await esperarEstado(page, 'preparacion');
  await captura('vacio');

  await tocar(page, 575, 350);
  await tocar(page, 585, 120);
  await grupos('1,2');
  await tocar(page, 1120, 654);
  await expect(lienzo(page)).toHaveAttribute('data-estado', 'preparacion');
  await tocar(page, 815, 330);
  await grupos('1,2,3');
  await tocar(page, 470, 350);
  await page.clock.runFor(400);
  await captura('elegido');
  await tocar(page, 1080, 420);
  await grupos('2,3,4');
  await page.clock.runFor(400);
  await captura('listo');

  await tocar(page, 1120, 654);
  await expect(lienzo(page)).toHaveAttribute('data-estado', 'en-curso');
  await tocar(page, 1098, 51);
  for (let i = 0; i < 160; i++) await page.clock.fastForward(100);
  await page.clock.runFor(100);
  await captura('combate');
  for (let i = 0; i < 900 && (await lienzo(page).getAttribute('data-estado')) === 'en-curso'; i++)
    await page.clock.fastForward(100);
  await expect(lienzo(page)).toHaveAttribute('data-estado', 'victoria');
  await page.clock.runFor(100);
  await captura('victoria');
  expect(errores).toEqual([]);
});
