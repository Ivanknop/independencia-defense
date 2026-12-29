import { expect, test, type Page } from '@playwright/test';

test.use({ contextOptions: { reducedMotion: 'no-preference' } });

const lienzo = (page: Page) => page.locator('#juego canvas');
const estado = (page: Page, valor: string) => expect(lienzo(page)).toHaveAttribute('data-estado', valor);

async function tocar(page: Page, x: number, y: number): Promise<void> {
  const caja = await lienzo(page).boundingBox();
  if (!caja) throw new Error('No se ve el lienzo.');
  await page.mouse.click(caja.x + (x / 1280) * caja.width, caja.y + (y / 720) * caja.height, { delay: 60 });
}

async function abrir(page: Page): Promise<string[]> {
  const errores: string[] = [];
  page.on('pageerror', (e) => errores.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errores.push(m.text()));
  await page.goto('/');
  return errores;
}

test('la portada entra sola, con su letra, y abre Opciones', { tag: '@fundamental' }, async ({ page }, info) => {
  const pedidos: string[] = [];
  page.on('request', (r) => pedidos.push(r.url()));
  const errores = await abrir(page);
  await estado(page, 'inicio');
  await page.waitForTimeout(100);
  await page.screenshot({ path: `capturas/inicio-${info.project.name}.png` });

  const letras = await page.evaluate(() =>
    [...document.fonts].map((f) => `${f.family.replaceAll('"', '')} ${f.style} ${f.weight} ${f.status}`).sort(),
  );
  expect(letras).toEqual([
    'Ibarra Real Nova italic 400 loaded',
    'Ibarra Real Nova normal 600 loaded',
    'Ibarra Real Nova normal 700 loaded',
  ]);
  const { origin } = new URL(page.url());
  expect(pedidos.filter((p) => !p.startsWith(origin) && !p.startsWith('data:') && !p.startsWith('blob:'))).toEqual([]);

  await tocar(page, 960, 654);
  await estado(page, 'opciones');
  await tocar(page, 482, 338);
  await page.waitForTimeout(100);
  await page.screenshot({ path: `capturas/opciones-${info.project.name}.png` });
  await tocar(page, 640, 562);
  await estado(page, 'inicio');
  await tocar(page, 514, 654);
  await estado(page, 'preparacion');
  expect(errores).toEqual([]);
});

test('un toque saltea la entrada sin activar Jugar', async ({ page }) => {
  await page.clock.install();
  await abrir(page);
  await expect
    .poll(async () => {
      await page.clock.runFor(20);
      return lienzo(page).getAttribute('data-estado', { timeout: 200 }).catch(() => null);
    })
    .toBe('entrada');
  await tocar(page, 514, 654);
  await page.clock.runFor(100);
  await estado(page, 'inicio');
});

test('si el dedo sale del botón antes de soltar, no pasa nada', async ({ page }, info) => {
  await abrir(page);
  await estado(page, 'inicio');
  const caja = (await lienzo(page).boundingBox())!;
  const mover = (x: number, y: number) =>
    page.mouse.move(caja.x + (x / 1280) * caja.width, caja.y + (y / 720) * caja.height);
  await mover(514, 654);
  await page.mouse.down();
  await page.waitForTimeout(100);
  await page.screenshot({ path: `capturas/inicio-presionado-${info.project.name}.png` });
  await mover(560, 400);
  await page.waitForTimeout(100);
  await page.mouse.up();
  await page.waitForTimeout(300);
  await estado(page, 'inicio');
  await tocar(page, 420, 608);
  await estado(page, 'preparacion');
});

test('la portada se usa con teclado', async ({ page }, info) => {
  await abrir(page);
  await estado(page, 'inicio');
  await page.keyboard.press('Tab');
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowRight');
  await page.waitForTimeout(100);
  await page.screenshot({ path: `capturas/inicio-teclado-${info.project.name}.png` });
  await page.keyboard.press('Enter');
  await estado(page, 'opciones');
  await page.keyboard.press('Escape');
  await estado(page, 'inicio');
  await page.keyboard.press('Shift+Tab');
  await page.keyboard.press('Shift+Tab');
  await page.keyboard.press('Space');
  await estado(page, 'preparacion');
});

test('en vertical pide girar el teléfono', { tag: '@fundamental' }, async ({ page }, info) => {
  test.skip(info.project.name !== 'celular', 'El aviso es solo para pantallas táctiles');
  const aviso = page.locator('#girar');

  await page.goto('/');
  await expect(aviso).toBeHidden();

  await page.setViewportSize({ width: 390, height: 844 });
  await expect(aviso).toBeVisible();
  await page.screenshot({ path: 'capturas/girar-celular.png' });

  await page.setViewportSize({ width: 844, height: 390 });
  await expect(aviso).toBeHidden();
});
