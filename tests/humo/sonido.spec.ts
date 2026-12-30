import { expect, test, type Page } from '@playwright/test';
import { correr, dato, esperar, lienzo, tocar } from './jugador';

const JUGAR = [514, 654] as const;
const OPCIONES = [960, 654] as const;
const EFECTOS = [482, 308] as const;
const CREDITOS = [482, 532] as const;
const PAUSA = [1214, 51] as const;
const EFECTOS_EN_PAUSA = [1182, 674] as const;
const SALTEAR = [1180, 44] as const;
const PUESTO = [286, 394] as const;

const guardado = (page: Page) =>
  page.evaluate(() => JSON.parse(window.localStorage.getItem('independencia.progreso') ?? '{}').efectos as boolean | undefined);

async function abrir(page: Page, ruta = '/'): Promise<string[]> {
  const errores: string[] = [];
  page.on('pageerror', (e) => errores.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errores.push(m.text()));
  await page.clock.install();
  await page.goto(ruta);
  await esperar(page, 'estado', 'inicio');
  return errores;
}

async function entrarEnLaPlaza(page: Page): Promise<string[]> {
  const errores = await abrir(page, '/?nivel=incursion&semilla=1806');
  await tocar(page, JUGAR);
  await esperar(page, 'placa', 'placa-previa');
  await page.keyboard.press('Escape');
  await esperar(page, 'carta', 'porton');
  await tocar(page, SALTEAR);
  await page.clock.runFor(600);
  return errores;
}

test('los efectos se apagan en Opciones, se recuerdan y se ven los créditos', async ({ page }, info) => {
  const errores = await abrir(page);
  await tocar(page, OPCIONES);
  await esperar(page, 'estado', 'opciones');
  await tocar(page, EFECTOS);
  expect(await guardado(page)).toBe(false);
  await tocar(page, CREDITOS);
  await esperar(page, 'estado', 'creditos');
  await page.screenshot({ path: `capturas/creditos-${info.project.name}.png` });
  await page.keyboard.press('Escape');
  await esperar(page, 'estado', 'opciones');

  await page.reload();
  await esperar(page, 'estado', 'inicio');
  await tocar(page, OPCIONES);
  await esperar(page, 'estado', 'opciones');
  await page.screenshot({ path: `capturas/opciones-sin-efectos-${info.project.name}.png` });
  await tocar(page, EFECTOS);
  expect(await guardado(page)).toBeUndefined();
  expect(errores).toEqual([]);
});

test('en la batalla suenan la obra y los tiros, y la pausa los detiene', { tag: '@fundamental' }, async ({ page }, info) => {
  const errores = await entrarEnLaPlaza(page);
  await tocar(page, PUESTO);
  await tocar(page, [PUESTO[0] - 62, PUESTO[1] - 84]);
  await tocar(page, [PUESTO[0] - 62, PUESTO[1] - 84]);
  await expect(lienzo(page)).toHaveAttribute('data-sonidos', 'construir:1');

  await tocar(page, PAUSA);
  for (let i = 0; i < 200 && !/espada|pelea/.test((await dato(page, 'sonidos')) ?? ''); i++) await correr(page, 0.5);
  expect(await dato(page, 'sonidos')).toMatch(/espada|pelea/);

  await tocar(page, PAUSA);
  await esperar(page, 'estado', 'pausa');
  const antes = await dato(page, 'sonidos');
  await page.screenshot({ path: `capturas/pausa-efectos-${info.project.name}.png` });
  await tocar(page, EFECTOS_EN_PAUSA);
  expect(await guardado(page)).toBe(false);
  await correr(page, 3);
  expect(await dato(page, 'sonidos')).toBe(antes);
  expect(errores).toEqual([]);
});

test('el sonido espera el primer toque y se detiene al ocultar la pestaña', async ({ page }) => {
  await page.addInitScript(() => {
    const Original = window.AudioContext;
    window.AudioContext = class extends Original {
      constructor() {
        super();
        Object.assign(window, { audioDelJuego: this });
      }
    };
  });
  const audio = () => page.evaluate(() => (window as unknown as { audioDelJuego: AudioContext }).audioDelJuego.state);
  const ocultar = (oculta: boolean) =>
    page.evaluate((si) => {
      Object.defineProperty(document, 'hidden', { configurable: true, get: () => si });
      Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => (si ? 'hidden' : 'visible') });
      document.dispatchEvent(new Event('visibilitychange'));
    }, oculta);

  await abrir(page, '/?nivel=incursion&semilla=1806');
  expect(await audio()).toBe('suspended');
  await tocar(page, JUGAR);
  await esperar(page, 'placa', 'placa-previa');
  await expect.poll(audio).toBe('running');
  await ocultar(true);
  await expect.poll(audio).toBe('suspended');
  await ocultar(false);
  await page.clock.runFor(200);
  await expect.poll(audio).toBe('running');
});
