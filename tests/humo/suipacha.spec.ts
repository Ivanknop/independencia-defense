import { expect, test, type Page } from '@playwright/test';

const JUGAR = [514, 654] as const;
const SEGUIR = [1214, 51] as const;
const PUESTO_TROPA = [1020, 240] as const;
const PUESTO_CANON = [1020, 460] as const;
const RETIRADA = [921, 302] as const;
const SALTEAR = [1180, 44] as const;
const VELOCIDAD = [1098, 51] as const;
const FUERA = [640, 640] as const;
const ENTENDIDO_CANON = [546, 578] as const;
const ENTENDIDO_RETIRADA = [836, 398] as const;

const lienzo = (page: Page) => page.locator('#juego canvas');
const dato = (page: Page, nombre: string) => lienzo(page).getAttribute(`data-${nombre}`);

async function tocar(page: Page, [x, y]: readonly [number, number]): Promise<void> {
  const caja = await lienzo(page).boundingBox();
  if (!caja) throw new Error('No se ve el lienzo.');
  await page.mouse.click(caja.x + (x / 1280) * caja.width, caja.y + (y / 720) * caja.height);
  await page.clock.runFor(100);
}

async function esperar(page: Page, nombre: string, valor: string): Promise<void> {
  await expect
    .poll(async () => {
      await page.clock.runFor(50);
      return dato(page, nombre);
    })
    .toBe(valor);
}

async function correr(page: Page, segundos: number): Promise<void> {
  for (let i = 0; i < segundos * 10; i++) await page.clock.fastForward(100);
  await page.clock.runFor(100);
}

/** Menú de dos opciones: la primera arriba a la izquierda y la segunda arriba a la derecha. */
function opcion([x, y]: readonly [number, number], lado: -1 | 1): [number, number] {
  const entre = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));
  return [entre(x, 148, 1132) + lado * 84, entre(y, 285, 608) - 61];
}

async function construir(page: Page, puesto: readonly [number, number], lado: -1 | 1, captura?: string): Promise<void> {
  await tocar(page, puesto);
  await tocar(page, opcion(puesto, lado));
  if (captura) await page.screenshot({ path: captura });
  await tocar(page, opcion(puesto, lado));
}

test('en Suipacha se usa el cañón y la retirada fingida, y no queda en el mapa', async ({ page }, info) => {
  test.setTimeout(240_000);
  const captura = (n: string) => `capturas/suipacha-${n}-${info.project.name}.png`;
  const foto = (n: string) => page.screenshot({ path: captura(n) });
  const errores: string[] = [];
  page.on('pageerror', (e) => errores.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errores.push(m.text()));
  await page.clock.install();
  await page.goto('/?nivel=suipacha&semilla=1810');
  await esperar(page, 'estado', 'inicio');
  await tocar(page, JUGAR);
  await esperar(page, 'placa', 'placa-previa');
  await foto('placa-previa');
  await page.keyboard.press('Escape');
  await esperar(page, 'carta', 'canon');
  expect(Number(await dato(page, 'renglones'))).toBeLessThanOrEqual(3);
  await foto('carta-canon');
  await tocar(page, ENTENDIDO_CANON);
  await esperar(page, 'carta', '');
  await page.clock.runFor(600);

  await tocar(page, PUESTO_TROPA);
  await tocar(page, opcion(PUESTO_TROPA, 1));
  await foto('puesto-sin-canon');
  await tocar(page, opcion(PUESTO_TROPA, 1));
  await expect(lienzo(page)).toHaveAttribute('data-canones', '0');
  await page.keyboard.press('Escape');
  await tocar(page, [640, 640]);
  await construir(page, PUESTO_CANON, 1, captura('menu-artilleria'));
  await expect(lienzo(page)).toHaveAttribute('data-canones', '1');
  await construir(page, PUESTO_TROPA, -1);
  await expect(lienzo(page)).toHaveAttribute('data-pabellones', '1');
  await correr(page, 14);
  await tocar(page, PUESTO_CANON);
  await foto('menu-canon');
  await page.keyboard.press('Escape');
  await tocar(page, [640, 360]);

  await tocar(page, SEGUIR);
  for (let i = 0; i < 90 && !(await dato(page, 'canonazos')); i++) await correr(page, 0.3);
  await foto('canonazo');
  for (let i = 0; i < 120 && (await dato(page, 'estado')) === 'en-curso'; i++) await correr(page, 1);
  await expect(lienzo(page)).toHaveAttribute('data-estado', 'entre-oleadas');

  await tocar(page, SEGUIR);
  for (let i = 0; i < 120 && (await dato(page, 'carta')) !== 'retirada'; i++) await correr(page, 0.5);
  await expect(lienzo(page)).toHaveAttribute('data-carta', 'retirada');
  expect(Number(await dato(page, 'renglones'))).toBeLessThanOrEqual(3);
  await foto('carta-retirada');
  await tocar(page, ENTENDIDO_RETIRADA);
  await page.clock.runFor(600);
  await tocar(page, SEGUIR);
  await tocar(page, PUESTO_TROPA);
  await foto('menu-pabellon');
  await tocar(page, RETIRADA);
  await tocar(page, RETIRADA);
  await expect(lienzo(page)).toHaveAttribute('data-retirada', 'usada');
  await tocar(page, SEGUIR);
  await correr(page, 4);
  await foto('retirada');
  await tocar(page, VELOCIDAD);

  for (let i = 0; i < 300 && !(await dato(page, 'resultado')); i++) {
    if ((await dato(page, 'estado')) === 'entre-oleadas') await tocar(page, SEGUIR);
    await correr(page, 1);
  }
  await expect(lienzo(page)).toHaveAttribute('data-resultado', 'derrota');
  await page.keyboard.press('Tab');
  await page.keyboard.press('Tab');
  await page.keyboard.press('Enter');
  await esperar(page, 'estado', 'inicio');
  expect(errores).toEqual([]);
});

/** Las opciones de un menú de tres o más, en ronda desde arriba. */
function enRonda([x, y]: readonly [number, number], i: number, cuantas: number): [number, number] {
  const entre = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));
  const angulo = -Math.PI / 2 + ((i - 0.5) * 2 * Math.PI) / cuantas;
  return [entre(x, 148, 1132) + Math.cos(angulo) * 104, entre(y, 285, 464) + Math.sin(angulo) * 104];
}

test('Suipacha se gana jugando de punta a punta', async ({ page }, info) => {
  test.setTimeout(240_000);
  const errores: string[] = [];
  page.on('pageerror', (e) => errores.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errores.push(m.text()));
  await page.clock.install();
  await page.goto('/?nivel=suipacha&semilla=1810');
  await esperar(page, 'estado', 'inicio');
  await page.clock.pauseAt(Date.now() + 3_600_000);
  await tocar(page, JUGAR);
  await esperar(page, 'placa', 'placa-previa');
  await page.keyboard.press('Escape');
  await esperar(page, 'carta', 'canon');

  const [MILICIANOS, CONVERTIR] = [-1, 3] as const;
  const LOTES = [[1230, 200], [1235, 470], [1235, 590]] as const;
  const mil = (p: readonly [number, number]) => ({ en: p, elegir: opcion(p, MILICIANOS), dato: 'pabellones' });
  const conv = (p: readonly [number, number]) => ({ en: p, elegir: enRonda(p, CONVERTIR, 5), dato: 'tropas' });
  const mejorar = (p: readonly [number, number]) => ({ en: p, elegir: enRonda(p, 0, 4), dato: 'niveles' });
  const producir = (lote: 0 | 1 | 2, x: number) => ({ en: LOTES[lote], elegir: [x, 566] as const, dato: 'productores' });
  const [ASERRADERO, ARMERIA] = [518, 762];
  const [CENTRO, CAMINO, ALTO] = [[760, 475], [480, 475], [760, 240]] as const;
  const plan = [
    mil(PUESTO_TROPA),
    producir(0, ASERRADERO),
    { en: PUESTO_CANON, elegir: opcion(PUESTO_CANON, 1), dato: 'canones' },
    producir(1, ARMERIA),
    conv(PUESTO_TROPA),
    producir(2, ASERRADERO),
    mil(CENTRO),
    conv(CENTRO),
    mil(CAMINO),
    conv(CAMINO),
    mejorar(PUESTO_TROPA),
    { en: PUESTO_CANON, elegir: opcion(PUESTO_CANON, -1), dato: 'niveles-canon' },
    mil(ALTO),
    conv(ALTO),
    mejorar(CENTRO),
  ];
  await tocar(page, SALTEAR);
  await page.clock.runFor(600);
  await tocar(page, VELOCIDAD);
  let hechas = 0;
  for (let i = 0; i < 700 && !(await dato(page, 'resultado')); i++) {
    if (await dato(page, 'carta')) {
      await tocar(page, SALTEAR);
      await page.clock.runFor(600);
    }
    const reparar = { en: PUESTO_CANON, elegir: opcion(PUESTO_CANON, -1), dato: 'rotos' };
    const roto = (await dato(page, 'rotos')) === '1';
    const accion = roto ? reparar : plan[hechas];
    if (accion && i % 2 === 0) {
      const antes = await dato(page, accion.dato);
      await tocar(page, accion.en);
      await tocar(page, accion.elegir);
      await tocar(page, accion.elegir);
      if ((await dato(page, accion.dato)) !== antes) hechas += roto ? 0 : 1;
      else await tocar(page, FUERA);
    } else if ((await dato(page, 'estado')) === 'entre-oleadas') {
      if (i % 9 === 1) await tocar(page, SEGUIR);
    }
    await correr(page, 0.4);
  }
  await page.screenshot({ path: `capturas/suipacha-victoria-${info.project.name}.png` });
  expect(await dato(page, 'resultado')).toBe('victoria');
  expect(errores).toEqual([]);
});

test('el mapa y la portada no muestran Suipacha', async ({ page }) => {
  await page.clock.install();
  await page.addInitScript(() => {
    const ganados = ['quilmes', 'galvez', 'incursion'];
    window.localStorage.setItem('independencia.progreso', JSON.stringify({ versionEsquema: 1, pasos: [], ganados }));
  });
  await page.goto('/');
  await esperar(page, 'estado', 'inicio');
  await tocar(page, [764, 654]);
  await esperar(page, 'estado', 'campana');
  await expect(lienzo(page)).toHaveAttribute('data-liberados', 'quilmes,galvez,incursion');
  await page.goto('/');
  await esperar(page, 'estado', 'inicio');
  await tocar(page, JUGAR);
  await esperar(page, 'nivel', 'incursion');
});
