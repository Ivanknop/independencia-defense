import { expect, test, type Page } from '@playwright/test';

const SEGUIR = [1044, 642] as const;
const SALTEAR = [736, 642] as const;
const OPCIONES = { canon: [214, 642], armas: [486, 642], madera: [758, 642] } as const;

const lienzo = (page: Page) => page.locator('#juego canvas');

async function tocar(page: Page, [x, y]: readonly [number, number]): Promise<void> {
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

async function abrir(page: Page): Promise<void> {
  await page.clock.install();
  await page.goto('/?interludio=mayo');
  await esperar(page, 'estado', 'interludio');
}

test('se leen las cuatro cartas, se elige y la elección se puede cambiar', async ({ page }, info) => {
  const errores: string[] = [];
  page.on('pageerror', (e) => errores.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errores.push(m.text()));
  await abrir(page);
  for (const orden of [1, 2, 3, 4]) {
    await esperar(page, 'carta', String(orden));
    expect(Number(await lienzo(page).getAttribute('data-renglones'))).toBeLessThanOrEqual(3);
    await page.screenshot({ path: `capturas/interludio-mayo-${orden}-${info.project.name}.png` });
    if (orden < 4) await tocar(page, SEGUIR);
  }
  await tocar(page, SEGUIR);
  await expect(lienzo(page)).toHaveAttribute('data-estado', 'interludio');
  await tocar(page, OPCIONES.canon);
  await tocar(page, OPCIONES.armas);
  await expect(lienzo(page)).toHaveAttribute('data-elegida', 'armas');
  await page.screenshot({ path: `capturas/interludio-mayo-4-elegida-${info.project.name}.png` });
  await tocar(page, SEGUIR);
  await esperar(page, 'estado', 'campana');

  await page.reload();
  await esperar(page, 'estado', 'interludio');
  await expect(lienzo(page)).toHaveAttribute('data-elegida', 'armas');
  await tocar(page, SALTEAR);
  await esperar(page, 'carta', '4');
  await tocar(page, OPCIONES.madera);
  await tocar(page, SEGUIR);
  await esperar(page, 'estado', 'campana');
  await page.reload();
  await esperar(page, 'elegida', 'madera');
  expect(errores).toEqual([]);
});

test('el interludio se usa con teclado', async ({ page }) => {
  await abrir(page);
  await page.keyboard.press('Tab');
  await page.keyboard.press('Tab');
  await page.keyboard.press('Enter');
  await esperar(page, 'carta', '4');
  await page.keyboard.press('Tab');
  await page.keyboard.press('Enter');
  await expect(lienzo(page)).toHaveAttribute('data-elegida', 'canon');
  await page.keyboard.press('Shift+Tab');
  await page.keyboard.press('Enter');
  await esperar(page, 'estado', 'campana');
});

test('sin pedirlo en la dirección, el interludio no aparece', async ({ page }) => {
  await page.clock.install();
  await page.goto('/?interludio=otro');
  await esperar(page, 'estado', 'inicio');
});
