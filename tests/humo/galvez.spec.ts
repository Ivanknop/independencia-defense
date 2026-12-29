import { expect, test, type Page } from '@playwright/test';

const lienzo = (page: Page) => page.locator('#juego canvas');
const estado = (page: Page) => lienzo(page).getAttribute('data-estado');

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

test('en Gálvez se produce, se cubren los dos pasos y se gana', async ({ page }, info) => {
  test.setTimeout(120_000);
  const captura = (n: string) => page.screenshot({ path: `capturas/galvez-${n}-${info.project.name}.png` });
  const seguir = async () => {
    await tocar(page, 1214, 51);
    await expect(lienzo(page)).toHaveAttribute('data-estado', 'en-curso');
  };
  const cerrarAvisoDeArmas = async () => {
    if ((await lienzo(page).getAttribute('data-tutorial')) !== 'sinArmas') return;
    await captura('tutorial-sin-armas');
    await tocar(page, 824, 548);
  };
  const terminarOleada = async () => {
    for (let i = 0; i < 90 && (await estado(page)) === 'en-curso'; i++) {
      await correr(page, 1);
      await cerrarAvisoDeArmas();
    }
  };
  const barraca = async (x: number, y: number, total: number) => {
    await tocar(page, x, y);
    const centro = Math.min(464, Math.max(285, y));
    await tocar(page, x - 62, centro - 84);
    if (total === 1) await captura('menu');
    await tocar(page, x - 62, centro - 84);
    await expect(lienzo(page)).toHaveAttribute('data-pabellones', String(total));
  };
  const producir = async (y: number, x: number, total: number) => {
    await tocar(page, 1180, y);
    await tocar(page, x, 566);
    await tocar(page, x, 566);
    await expect(lienzo(page)).toHaveAttribute('data-productores', String(total));
  };
  const errores: string[] = [];
  page.on('pageerror', (e) => errores.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errores.push(m.text()));
  await page.clock.install();
  await page.goto('/?nivel=galvez&semilla=1806');
  const esperar = (valor: string) =>
    expect
      .poll(async () => {
        await page.clock.runFor(50);
        return estado(page);
      })
      .toBe(valor);
  await esperar('inicio');
  await tocar(page, 560, 654);
  await esperar('entre-oleadas');
  const paso = (id: string) =>
    expect
      .poll(async () => {
        await page.clock.runFor(50);
        return lienzo(page).getAttribute('data-tutorial');
      })
      .toBe(id);
  const entendido = (y: number) => tocar(page, 824, y - 46);
  await paso('recursos');
  await captura('tutorial-recursos');
  await tocar(page, 1214, 51);
  await expect(lienzo(page)).toHaveAttribute('data-estado', 'entre-oleadas');
  await entendido(594);
  await paso('barraca');
  await captura('tutorial-barraca');

  await barraca(810, 250, 1);
  await paso('produccion');
  await captura('tutorial-produccion');
  await producir(490, 528, 1);
  await paso('');
  await correr(page, 17);
  await captura('listo');
  await tocar(page, 1098, 51);
  await seguir();
  await correr(page, 9);
  await captura('puente');
  await terminarOleada();
  await paso('entrega');
  await captura('tutorial-entrega');
  await entendido(594);
  await paso('vado');
  await captura('tutorial-vado');
  await entendido(236);
  await paso('');

  await producir(190, 752, 2);
  await correr(page, 5);
  await seguir();
  await correr(page, 11);
  await captura('combate');
  await cerrarAvisoDeArmas();
  await barraca(810, 475, 2);
  await terminarOleada();
  await expect(lienzo(page)).toHaveAttribute('data-danados', '0');

  await barraca(950, 250, 3);
  await correr(page, 10);
  await seguir();
  await correr(page, 13);
  await captura('tercera');
  for (let i = 0; i < 600 && (await estado(page)) === 'en-curso'; i++) {
    await page.clock.fastForward(100);
    await cerrarAvisoDeArmas();
  }
  await expect(lienzo(page)).toHaveAttribute('data-estado', 'victoria');
  let foto = 0;
  for (let i = 0; i < 24 && !(await lienzo(page).getAttribute('data-resultado')); i++) {
    await page.clock.runFor(400);
    if (i % 2 === 0) await captura(`quema-${++foto}`);
  }
  await expect(lienzo(page)).toHaveAttribute('data-resultado', 'victoria');
  await page.clock.runFor(100);
  await captura('placa');
  expect(errores).toEqual([]);
});
