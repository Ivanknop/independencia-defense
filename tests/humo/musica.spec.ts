import { expect, test, type Page } from '@playwright/test';
import { dato, esperar, tocar } from './jugador';

const JUGAR = [514, 654] as const;
const MAPA = [764, 654] as const;
const OPCIONES = [960, 654] as const;
const EFECTOS = [482, 308] as const;
const MUSICA = [798, 308] as const;
const JUGAR_NIVEL = [1096, 640] as const;
const SALIR = [98, 674] as const;
const SALIR_DE_VERDAD = [798, 450] as const;
const SALTEAR = [1180, 44] as const;
const SEGUIR_O_PAUSA = [1214, 51] as const;

const [NORMAL, SUAVE, CALLADA] = ['0.70', '0.28', '0.00'] as const;

const segundo = async (page: Page) => Number(await dato(page, 'musica-segundo'));

async function abrir(page: Page, guardado: object = {}): Promise<string[]> {
  const errores: string[] = [];
  page.on('pageerror', (e) => errores.push(e.message));
  page.on('console', (m) => ['error', 'warning'].includes(m.type()) && errores.push(m.text()));
  await page.clock.install();
  await page.addInitScript((extra) => {
    const clave = 'independencia.progreso';
    const inicial = { versionEsquema: 1, pasos: [], ganados: ['quilmes', 'galvez', 'incursion', 'mayo'], ...extra };
    if (!window.localStorage.getItem(clave)) window.localStorage.setItem(clave, JSON.stringify(inicial));
    window.Audio = class extends window.Audio {
      constructor() {
        super();
        Object.assign(window, { cancionDelJuego: this });
      }
    };
  }, guardado);
  await page.goto('/');
  await esperar(page, 'estado', 'inicio');
  return errores;
}

async function esperarQueAvance(page: Page): Promise<number> {
  const antes = await segundo(page);
  await expect
    .poll(async () => {
      await page.clock.runFor(50);
      return segundo(page);
    })
    .toBeGreaterThan(antes);
  return segundo(page);
}

const callada = (page: Page) =>
  page.evaluate(() => (window as unknown as { cancionDelJuego: HTMLAudioElement }).cancionDelJuego.paused);

const ocultar = (page: Page, oculta: boolean) =>
  page.evaluate((si) => {
    Object.defineProperty(document, 'hidden', { configurable: true, get: () => si });
    Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => (si ? 'hidden' : 'visible') });
    document.dispatchEvent(new Event('visibilitychange'));
  }, oculta);

test('la música sigue entre el inicio y el mapa, se calla en la batalla y vuelve al salir', { tag: '@fundamental' }, async ({ page }) => {
  const errores = await abrir(page);
  await page.clock.runFor(1600);
  expect(await dato(page, 'musica')).toBe(CALLADA);
  await tocar(page, [640, 300]);
  await esperar(page, 'musica', NORMAL);
  const enElInicio = await esperarQueAvance(page);

  await tocar(page, MAPA);
  await esperar(page, 'estado', 'campana');
  expect(await segundo(page)).toBeGreaterThanOrEqual(enElInicio);
  await esperar(page, 'musica', SUAVE);
  const enElMapa = await esperarQueAvance(page);

  await tocar(page, JUGAR_NIVEL);
  await esperar(page, 'placa', 'placa-previa');
  await page.clock.runFor(1600);
  expect(await dato(page, 'musica')).toBe(SUAVE);
  expect(await segundo(page)).toBeGreaterThanOrEqual(enElMapa);
  await page.keyboard.press('Escape');
  await page.clock.runFor(700);
  const bajando = Number(await dato(page, 'musica'));
  expect(bajando).toBeGreaterThan(0);
  expect(bajando).toBeLessThan(Number(SUAVE));
  await page.clock.runFor(1000);
  expect(await dato(page, 'musica')).toBe(CALLADA);
  const enLaBatalla = await segundo(page);

  await tocar(page, SALTEAR);
  await page.clock.runFor(600);
  await tocar(page, SEGUIR_O_PAUSA);
  await esperar(page, 'estado', 'en-curso');
  await tocar(page, SEGUIR_O_PAUSA);
  await esperar(page, 'estado', 'pausa');
  await page.clock.runFor(1600);
  expect(await dato(page, 'musica')).toBe(CALLADA);
  await tocar(page, SALIR);
  await tocar(page, SALIR_DE_VERDAD);
  await esperar(page, 'estado', 'campana');
  await esperar(page, 'musica', SUAVE);
  expect(await segundo(page)).toBeGreaterThanOrEqual(enLaBatalla);
  await esperarQueAvance(page);
  expect(errores).toEqual([]);
});

test('la música se apaga aparte de los efectos, se recuerda y se calla con la pestaña oculta', async ({ page }, info) => {
  const errores = await abrir(page, { efectos: false });
  await tocar(page, OPCIONES);
  await esperar(page, 'estado', 'opciones');
  await esperar(page, 'musica', NORMAL);
  await tocar(page, EFECTOS);
  await tocar(page, EFECTOS);
  expect(await dato(page, 'musica')).toBe(NORMAL);
  await ocultar(page, true);
  expect(await callada(page)).toBe(true);
  await ocultar(page, false);
  expect(await callada(page)).toBe(false);
  await esperar(page, 'musica', NORMAL);
  await esperarQueAvance(page);

  await tocar(page, MUSICA);
  await page.clock.runFor(100);
  expect(await dato(page, 'musica')).toBe(CALLADA);
  await page.screenshot({ path: `capturas/opciones-sin-musica-${info.project.name}.png` });
  await page.reload();
  await esperar(page, 'estado', 'inicio');
  await tocar(page, MAPA);
  await esperar(page, 'estado', 'campana');
  await page.clock.runFor(1600);
  expect(await dato(page, 'musica')).toBe(CALLADA);
  expect(errores).toEqual([]);
});

test('sin placa previa, al entrar a la batalla se calla igual', async ({ page }) => {
  await abrir(page, { pasos: ['suipacha/placa-previa'] });
  await tocar(page, JUGAR);
  await esperar(page, 'nivel', 'suipacha');
  await page.clock.runFor(1600);
  expect(await dato(page, 'musica')).toBe(CALLADA);
});
