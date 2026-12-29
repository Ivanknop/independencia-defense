import { expect, test } from '@playwright/test';

for (const muestra of ['tropas', 'pabellones', 'marcha', 'ataque']) test(`la muestra de ${muestra} carga sin errores`, async ({ page }, info) => {
  const errores: string[] = [];
  page.on('pageerror', (e) => errores.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errores.push(m.text()));

  await page.goto(`/?muestra=${muestra}`);
  await expect(page.locator('#juego canvas')).toHaveAttribute('data-estado', 'muestra');
  await page.waitForTimeout(1800);
  await page.screenshot({ path: `capturas/muestra-${muestra}-${info.project.name}.png` });

  expect(errores).toEqual([]);
});
