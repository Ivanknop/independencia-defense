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

async function esperarCarta(page: Page, id: string): Promise<void> {
  await expect
    .poll(async () => {
      await page.clock.runFor(50);
      return lienzo(page).getAttribute('data-carta');
    })
    .toBe(id);
}

async function zonaConLluvia(page: Page): Promise<Buffer> {
  const caja = await lienzo(page).boundingBox();
  if (!caja) throw new Error('No se ve el lienzo.');
  const escala = caja.width / 1280;
  return page.screenshot({
    clip: { x: caja.x + 650 * escala, y: caja.y + 90 * escala, width: 400 * escala, height: 110 * escala },
  });
}

test('en Quilmes se colocan tres grupos, se mueve uno y se empieza', async ({ page }, info) => {
  const captura = (n: string) => page.screenshot({ path: `capturas/quilmes-${n}-${info.project.name}.png` });
  const grupos = (valor: string) => expect(lienzo(page)).toHaveAttribute('data-grupos', valor);
  const errores: string[] = [];
  page.on('pageerror', (e) => errores.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errores.push(m.text()));
  await page.clock.install();
  await page.goto('/?semilla=1810');
  await esperarEstado(page, 'inicio');
  await tocar(page, 514, 654);
  await esperarEstado(page, 'preparacion');
  const cartas = [
    { id: 'desembarco', x: 1076, y: 394 },
    { id: 'camino', x: 1046, y: 638 },
  ];
  for (const { id, x, y } of cartas) {
    await esperarCarta(page, id);
    expect(Number(await lienzo(page).getAttribute('data-renglones'))).toBeLessThanOrEqual(3);
    await page.clock.runFor(1700);
    await captura(`carta-${id}`);
    const lluvia = await zonaConLluvia(page);
    await page.clock.runFor(700);
    expect((await zonaConLluvia(page)).equals(lluvia)).toBe(true);
    await tocar(page, 575, 350);
    await grupos('');
    await tocar(page, x, y);
  }
  await page.clock.runFor(450);
  await captura('carta-desenrollando');
  await esperarCarta(page, 'tropas');
  expect(Number(await lienzo(page).getAttribute('data-renglones'))).toBeLessThanOrEqual(3);
  await captura('carta-tropas');
  await tocar(page, 1000, 250);
  await expect(lienzo(page)).toHaveAttribute('data-estado', 'preparacion');
  await tocar(page, 846, 638);
  await page.clock.runFor(500);
  await captura('vacio');

  await tocar(page, 575, 350);
  await tocar(page, 585, 120);
  await grupos('1,2');
  await page.clock.runFor(400);
  await captura('falta-uno');
  await tocar(page, 1132, 51);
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

  await tocar(page, 1132, 51);
  await expect(lienzo(page)).toHaveAttribute('data-estado', 'en-curso');
  const correr = async (segundos: number) => {
    for (let i = 0; i < segundos * 10; i++) await page.clock.fastForward(100);
    await page.clock.runFor(100);
  };
  await correr(6.5);
  await captura('agua');
  await tocar(page, 1098, 51);
  await correr(13);
  await captura('combate');

  await tocar(page, 1214, 51);
  await page.clock.runFor(500);
  const quieta = await page.screenshot();
  await page.clock.runFor(1500);
  expect((await page.screenshot()).equals(quieta)).toBe(true);
  await tocar(page, 1214, 51);
  for (let i = 0; i < 900 && (await lienzo(page).getAttribute('data-estado')) === 'en-curso'; i++)
    await page.clock.fastForward(100);
  await expect(lienzo(page)).toHaveAttribute('data-estado', 'victoria');
  await page.clock.runFor(100);
  await captura('victoria');
  await tocar(page, 482, 450);
  await esperarEstado(page, 'campana');
  await expect(lienzo(page)).toHaveAttribute('data-elegido', 'galvez');
  await tocar(page, 1096, 640);
  await esperarEstado(page, 'entre-oleadas');
  await expect(lienzo(page)).toHaveAttribute('data-nivel', 'galvez');
  await esperarCarta(page, 'recursos');
  await tocar(page, 1180, 44);
  await page.clock.runFor(1000);
  await expect(lienzo(page)).toHaveAttribute('data-carta', '');
  await tocar(page, 1214, 51);
  await expect(lienzo(page)).toHaveAttribute('data-estado', 'en-curso');
  expect(errores).toEqual([]);
});

test('la lluvia se apaga desde Opciones', async ({ page }, info) => {
  await page.clock.install();
  await page.goto('/');
  await esperarEstado(page, 'inicio');
  await tocar(page, 960, 654);
  await tocar(page, 482, 450);
  await page.screenshot({ path: `capturas/opciones-lluvia-${info.project.name}.png` });
  await tocar(page, 640, 562);
  await tocar(page, 514, 654);
  await esperarEstado(page, 'preparacion');
  await esperarCarta(page, 'desembarco');
  await tocar(page, 1180, 44);
  await page.clock.runFor(600);
  await page.screenshot({ path: `capturas/quilmes-sin-lluvia-${info.project.name}.png` });
});

test('en la tercera carta se puede tocar un puesto iluminado', { tag: ['@fundamental', '@webgl'] }, async ({ page }) => {
  await page.clock.install();
  await page.goto('/?semilla=1806');
  await esperarEstado(page, 'inicio');
  await tocar(page, 514, 654);
  await esperarCarta(page, 'desembarco');
  await tocar(page, 1076, 394);
  await esperarCarta(page, 'camino');
  await tocar(page, 1046, 638);
  await esperarCarta(page, 'tropas');
  await tocar(page, 1080, 420);
  await expect(lienzo(page)).toHaveAttribute('data-grupos', '4');
  await tocar(page, 585, 120);
  await expect(lienzo(page)).toHaveAttribute('data-grupos', '4,2');
});
