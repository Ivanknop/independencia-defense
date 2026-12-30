import { expect, test } from '@playwright/test';

test('con varios ingresos se avisa por dónde entra cada grupo', async ({ page }, info) => {
  const errores: string[] = [];
  page.on('pageerror', (e) => errores.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errores.push(m.text()));
  const lienzo = page.locator('#juego canvas');
  const foto = (n: string) => page.screenshot({ path: `capturas/ingresos-${n}-${info.project.name}.png` });
  const tocar = async (x: number, y: number) => {
    const caja = (await lienzo.boundingBox())!;
    await page.mouse.click(caja.x + (x / 1280) * caja.width, caja.y + (y / 720) * caja.height);
    await page.clock.runFor(100);
  };
  await page.clock.install();
  await page.goto('/?nivel=muestra-caminos&semilla=1810');
  await expect.poll(async () => (await page.clock.runFor(50), lienzo.getAttribute('data-estado'))).toBe('inicio');
  await tocar(514, 654);
  await expect.poll(async () => (await page.clock.runFor(50), lienzo.getAttribute('data-estado'))).toBe('entre-oleadas');
  await expect(lienzo).toHaveAttribute('data-vienen', 'noroeste:linea_realista:4,sinuoso0:linea_realista:6,arriba:linea_britanica:3');
  await foto('aviso');
  await tocar(1214, 51);
  await page.clock.runFor(1000);
  await foto('cuenta');
  for (let i = 0; i < 60; i++) await page.clock.fastForward(100);
  await page.clock.runFor(100);
  await expect(lienzo).toHaveAttribute('data-vienen', '');
  await foto('entrando');
  expect(errores).toEqual([]);
});
