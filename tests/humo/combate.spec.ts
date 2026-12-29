import { expect, test, type Page } from '@playwright/test';

const lienzo = (page: Page) => page.locator('#juego canvas');

async function tocar(page: Page, x: number, y: number): Promise<void> {
  const caja = await lienzo(page).boundingBox();
  if (!caja) throw new Error('No se ve el lienzo.');
  await page.mouse.click(caja.x + (x / 1280) * caja.width, caja.y + (y / 720) * caja.height);
  await page.clock.runFor(100);
}

async function esperar(page: Page, dato: string, valor: string): Promise<void> {
  await expect
    .poll(async () => {
      await page.clock.runFor(50);
      return lienzo(page).getAttribute(`data-${dato}`);
    })
    .toBe(valor);
}

async function capturarDisparos(page: Page, nombre: string): Promise<void> {
  const disparos = async () => Number((await lienzo(page).getAttribute('data-disparos')) ?? 0);
  for (const n of [1, 6]) {
    for (let i = 0; i < 900 && (await disparos()) < n; i++) await page.clock.runFor(50);
    expect(await disparos()).toBeGreaterThanOrEqual(n);
    await page.screenshot({ path: `capturas/${nombre}-disparo-${n}.png` });
  }
}

test('en Quilmes los británicos tiran y los milicianos les responden', async ({ page }, info) => {
  await page.clock.install();
  await page.goto('/?semilla=1806');
  await esperar(page, 'estado', 'inicio');
  await tocar(page, 514, 654);
  await esperar(page, 'carta', 'desembarco');
  await tocar(page, 1180, 44);
  await page.clock.runFor(600);
  for (const [x, y] of [
    [575, 350],
    [585, 120],
    [815, 330],
  ] as const)
    await tocar(page, x, y);
  await tocar(page, 1132, 51);
  await capturarDisparos(page, `combate-quilmes-${info.project.name}`);
});

test('en la plaza el rancho se convierte y los patricios tiran desde su lugar', async ({ page }, info) => {
  const captura = (n: string) => page.screenshot({ path: `capturas/plaza-${n}-${info.project.name}.png` });
  const errores: string[] = [];
  page.on('pageerror', (e) => errores.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errores.push(m.text()));
  await page.clock.install();
  await page.goto('/?nivel=incursion&semilla=1806');
  await esperar(page, 'estado', 'inicio');
  await tocar(page, 514, 654);
  await esperar(page, 'placa', 'placa-previa');
  await page.clock.runFor(200);
  await captura('placa-previa');
  await tocar(page, 640, 514);
  await expect(lienzo(page)).not.toHaveAttribute('data-placa');
  await esperar(page, 'carta', 'porton');
  await tocar(page, 1180, 44);
  await page.clock.runFor(600);

  const [x, y] = [286, 394];
  await tocar(page, x, y);
  await captura('construir');
  await tocar(page, x - 62, y - 84);
  await tocar(page, x - 62, y - 84);
  await expect(lienzo(page)).toHaveAttribute('data-tropas', 'milicianos');
  for (let i = 0; i < 180; i++) await page.clock.fastForward(100);
  await tocar(page, x, y);
  await captura('menu');
  await tocar(page, x - 73, y + 73);
  await captura('convertir');
  await tocar(page, x - 73, y + 73);
  await expect(lienzo(page)).toHaveAttribute('data-tropas', 'patricios');
  await page.clock.runFor(1500);
  await captura('cuartel');
  await tocar(page, 1214, 51);
  await capturarDisparos(page, `combate-plaza-${info.project.name}`);
  expect(errores).toEqual([]);
});
