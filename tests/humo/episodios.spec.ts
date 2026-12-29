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

const FILAS = [212, 344, 476] as const;

test('los episodios se liberan en orden y se recuerdan al recargar', async ({ page }, info) => {
  const captura = (n: string) => page.screenshot({ path: `capturas/episodios-${n}-${info.project.name}.png` });
  await page.clock.install();
  await page.goto('/');
  await esperar(page, 'estado', 'inicio');
  await tocar(page, 764, 654);
  await esperar(page, 'estado', 'episodios');
  await expect(lienzo(page)).toHaveAttribute('data-liberados', 'quilmes');
  await captura('primero');
  await tocar(page, 640, FILAS[1]);
  await page.clock.runFor(500);
  await expect(lienzo(page)).toHaveAttribute('data-estado', 'episodios');
  await tocar(page, 640, 640);
  await esperar(page, 'estado', 'inicio');

  await page.evaluate(() =>
    localStorage.setItem('independencia.progreso', '{"versionEsquema":1,"pasos":[],"ganados":["quilmes"]}'),
  );
  await page.reload();
  await esperar(page, 'estado', 'inicio');
  await tocar(page, 764, 654);
  await esperar(page, 'liberados', 'quilmes,galvez');
  await captura('segundo');
  await tocar(page, 640, FILAS[0]);
  await esperar(page, 'nivel', 'quilmes');

  await page.reload();
  await esperar(page, 'estado', 'inicio');
  await tocar(page, 514, 654);
  await esperar(page, 'nivel', 'galvez');
});

test('la plaza enseña a convertir, producir y mejorar', async ({ page }, info) => {
  const errores: string[] = [];
  page.on('pageerror', (e) => errores.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errores.push(m.text()));
  const carta = async (id: string) => {
    await esperar(page, 'carta', id);
    expect(Number(await lienzo(page).getAttribute('data-renglones'))).toBeLessThanOrEqual(3);
    await page.screenshot({ path: `capturas/plaza-carta-${id}-${info.project.name}.png` });
  };
  const terminarOleada = async () => {
    await tocar(page, 1214, 51);
    for (let i = 0; i < 900 && (await lienzo(page).getAttribute('data-estado')) !== 'entre-oleadas'; i++) {
      await page.clock.fastForward(100);
    }
    await expect(lienzo(page)).toHaveAttribute('data-estado', 'entre-oleadas');
  };
  await page.clock.install();
  await page.goto('/?nivel=incursion&semilla=1806&oleadas=corta');
  await esperar(page, 'estado', 'inicio');
  await tocar(page, 514, 654);
  await esperar(page, 'placa', 'placa-previa');
  await page.clock.runFor(1000);
  await expect(lienzo(page)).toHaveAttribute('data-carta', '');
  await page.keyboard.press('Escape');

  const [x, y] = [1018, 270];
  await carta('porton');
  await tocar(page, x, y);
  await tocar(page, x - 62, 285 - 84);
  await tocar(page, x - 62, 285 - 84);
  await expect(lienzo(page)).toHaveAttribute('data-tropas', 'milicianos');
  await carta('conversion');
  await tocar(page, x, y);
  await tocar(page, x - 73, 285 + 73);
  await tocar(page, x - 73, 285 + 73);
  await expect(lienzo(page)).toHaveAttribute('data-tropas', 'patricios');
  await esperar(page, 'carta', '');
  await page.clock.runFor(1500);
  await terminarOleada();
  await carta('calles');
  await tocar(page, 696, 398);
  await page.clock.runFor(600);
  await esperar(page, 'carta', '');
  expect(errores).toEqual([]);
});
