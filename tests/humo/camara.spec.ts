import { expect, test, type Page } from '@playwright/test';
import { arrastrar, correr, dato, enPantalla, enRonda, esperar, lienzo, opcion, rodar, tocar, tocarMapa } from './jugador';

const JUGAR = [514, 654] as const;
const SEGUIR = [1214, 51] as const;
const ZOOM = [1228, 148] as const;
const ENTENDIDO = [836, 556] as const;
const LISTO = [98, 674] as const;
const COLUMNA = [264, 660] as const;

const vista = async (page: Page) => {
  const [x, y, zoom] = (await dato(page, 'camara'))!.split(',').map(Number) as [number, number, number];
  return { x, y, zoom };
};

async function correrHastaElTope(page: Page): Promise<void> {
  for (let i = 0, quietos = 0, antes = ''; i < 100 && quietos < 5; i++) {
    await correr(page, 0.2);
    const ahora = (await dato(page, 'camara'))!;
    quietos = ahora === antes ? quietos + 1 : 0;
    antes = ahora;
  }
}

async function abrir(page: Page, nivel: string): Promise<string[]> {
  const errores: string[] = [];
  page.on('pageerror', (e) => errores.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errores.push(m.text()));
  await page.clock.install();
  await page.goto(`/?nivel=${nivel}&semilla=1810`);
  await esperar(page, 'estado', 'inicio');
  await tocar(page, JUGAR);
  await esperar(page, 'estado', 'entre-oleadas');
  return errores;
}

test('en un mapa grande se arrastra, se acerca y se construye lejos @fundamental', async ({ page }, info) => {
  const foto = (n: string) => page.screenshot({ path: `capturas/camara-grande-${n}-${info.project.name}.png` });
  const errores = await abrir(page, 'muestra-grande');
  expect(await vista(page)).toEqual({ x: 0, y: 0, zoom: 1 });
  await foto('cerca');

  await arrastrar(page, [900, 370], [500, 170]);
  expect((await vista(page)).x).toBeGreaterThan(300);
  await tocar(page, [640, 690]);
  expect(await dato(page, 'pabellones')).toBe('0');

  await arrastrar(page, [900, 600], [100, 100]);
  await arrastrar(page, [900, 600], [100, 100]);
  expect(await vista(page)).toEqual({ x: 640, y: 360, zoom: 1 });
  const lejano = [1700, 870] as const;
  await tocarMapa(page, lejano);
  const boton = opcion(await enPantalla(page, lejano), -1);
  await foto('menu-lejano');
  await tocar(page, boton);
  await tocar(page, boton);
  await expect(lienzo(page)).toHaveAttribute('data-pabellones', '1');

  await tocar(page, ZOOM);
  expect((await vista(page)).zoom).toBeCloseTo(2 / 3);
  await correr(page, 2);
  await foto('alejado');
  await rodar(page, [640, 360], -3000);
  expect((await vista(page)).zoom).toBe(1.6);
  await foto('muy-cerca');
  expect(errores).toEqual([]);
});

test('arrastrar sobre un puesto no abre su menú, y mover la cámara lo cierra', async ({ page }) => {
  const errores = await abrir(page, 'muestra-grande');
  const puesto = [900, 370] as const;
  const boton = opcion(puesto, -1);
  await arrastrar(page, [900, 390], [900, 360]);
  const corrida = await vista(page);
  expect(corrida.y).toBeGreaterThan(0);
  await arrastrar(page, [900, 360], [900, 390]);
  expect((await vista(page)).y).toBeCloseTo(0);
  await tocar(page, boton);
  await tocar(page, boton);
  await expect(lienzo(page)).toHaveAttribute('data-pabellones', '0');

  await tocar(page, puesto);
  await arrastrar(page, [300, 500], [260, 500]);
  await arrastrar(page, [260, 500], [320, 500]);
  expect((await vista(page)).x).toBe(0);
  await tocar(page, boton);
  await tocar(page, boton);
  await expect(lienzo(page)).toHaveAttribute('data-pabellones', '0');

  await tocar(page, puesto);
  await tocar(page, boton);
  await tocar(page, boton);
  await expect(lienzo(page)).toHaveAttribute('data-pabellones', '1');
  expect(errores).toEqual([]);
});

test('el puesto tapado por la barra se destapa, y las flechas del teclado mueven la cámara', async ({ page }) => {
  await abrir(page, 'muestra-grande');
  await page.keyboard.down('ArrowUp');
  await correrHastaElTope(page);
  await page.keyboard.up('ArrowUp');
  expect((await vista(page)).y).toBe(-72);
  await tocarMapa(page, [200, 70]);
  const boton = opcion(await enPantalla(page, [200, 70]), -1);
  await tocar(page, boton);
  await tocar(page, boton);
  await expect(lienzo(page)).toHaveAttribute('data-pabellones', '1');
  await page.keyboard.down('ArrowRight');
  await correrHastaElTope(page);
  await page.keyboard.up('ArrowRight');
  expect((await vista(page)).x).toBe(640);
});

test('el puntero en el borde mueve la cámara, salvo sobre un botón, y sin movimiento reducido se desliza', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await abrir(page, 'muestra-grande');
  const caja = (await lienzo(page).boundingBox())!;
  const apuntar = (x: number, y: number) => page.mouse.move(caja.x + (x / 1280) * caja.width, caja.y + (y / 720) * caja.height);
  await apuntar(1274, 51);
  await correr(page, 1);
  expect((await vista(page)).x).toBe(0);
  await apuntar(1276, 400);
  await correrHastaElTope(page);
  expect((await vista(page)).x).toBe(640);
  await apuntar(640, 400);

  await tocar(page, ZOOM);
  const enCamino = (await vista(page)).zoom;
  expect(enCamino).toBeGreaterThan(2 / 3);
  expect(enCamino).toBeLessThan(1);
  await correrHastaElTope(page);
  expect((await vista(page)).zoom).toBeCloseTo(2 / 3);
});

test('la carta lleva la cámara, y con el mapa corrido se mueven la columna y la tropa', async ({ page }, info) => {
  const foto = (n: string) => page.screenshot({ path: `capturas/camara-ancha-${n}-${info.project.name}.png` });
  const errores = await abrir(page, 'muestra-ancha');
  await esperar(page, 'carta', 'muro');
  await page.clock.runFor(500);
  await foto('carta');
  const [x, y] = await enPantalla(page, [2100, 350]);
  expect(x > 0 && x < 1280 && y > 0 && y < 720).toBe(true);
  await tocar(page, ENTENDIDO);
  await esperar(page, 'carta', '');
  await page.clock.runFor(500);
  await foto('cerca');
  await tocar(page, ZOOM);
  await foto('alejado');
  await tocar(page, ZOOM);

  for (let i = 0; i < 5; i++) await arrastrar(page, [300, 300], [1200, 560]);
  expect(await vista(page)).toEqual({ x: 0, y: 0, zoom: 1 });
  const puesto = [250, 190] as const;
  await tocar(page, puesto);
  for (let i = 0; i < 2; i++) await tocar(page, opcion(puesto, -1));
  await expect(lienzo(page)).toHaveAttribute('data-pabellones', '1');
  await correr(page, 2);
  await tocar(page, puesto);
  await tocar(page, enRonda(puesto, 2, 4));
  const anclas = await dato(page, 'anclas');
  await arrastrar(page, [500, 600], [420, 600]);
  expect((await vista(page)).x).toBeGreaterThan(0);
  expect(await dato(page, 'anclas')).toBe(anclas);
  await tocarMapa(page, [330, 300]);
  const [ax] = (await dato(page, 'anclas'))!.split(',').map(Number) as [number];
  expect(Math.abs(ax - 330)).toBeLessThan(4);
  await tocar(page, LISTO);

  await tocar(page, SEGUIR);
  await correr(page, 4);
  await tocar(page, COLUMNA);
  await arrastrar(page, [900, 600], [300, 600]);
  await expect(lienzo(page)).toHaveAttribute('data-columnas', '0');
  await tocarMapa(page, [1200, 200]);
  await expect(lienzo(page)).toHaveAttribute('data-columnas', '1');
  expect(errores).toEqual([]);
});

test('lo que pasa fuera de la vista se avisa en el borde, y tocarlo lleva hasta ahí', async ({ page }, info) => {
  const errores = await abrir(page, 'muestra-grande');
  await tocar(page, SEGUIR);
  const aviso = async () => (await dato(page, 'peligros')) ?? '';
  for (let i = 0; i < 200 && !(await aviso()); i++) await correr(page, 0.5);
  const antes = await vista(page);
  expect(antes).toEqual({ x: 0, y: 0, zoom: 1 });
  await page.screenshot({ path: `capturas/camara-aviso-${info.project.name}.png` });
  const [, x, y] = (await aviso()).split(',')[0]!.split(':');
  await tocar(page, [Number(x), Number(y)]);
  expect((await vista(page)).x).toBe(640);
  expect(await aviso()).toBe('');
  expect(errores).toEqual([]);
});

test('se pellizca con dos dedos, también en un nivel de una pantalla', async ({ page, browserName }, info) => {
  test.skip(browserName !== 'chromium' || info.project.name === 'escritorio', 'solo en celular');
  await abrir(page, 'muestra-caminos');
  const cdp = await page.context().newCDPSession(page);
  const caja = (await lienzo(page).boundingBox())!;
  const dedos = (separacion: number) =>
    [-1, 1].map((lado, id) => ({ x: caja.x + caja.width / 2 + lado * separacion, y: caja.y + caja.height / 2, id }));
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: dedos(50) });
  for (const s of [55, 60, 65, 70]) await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: dedos(s) });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await page.clock.runFor(100);
  expect((await vista(page)).zoom).toBeCloseTo(1.4, 1);
  expect(await page.evaluate(() => window.visualViewport!.scale)).toBe(1);
  await page.screenshot({ path: `capturas/camara-pellizco-${info.project.name}.png` });
  await tocar(page, ZOOM);
  expect(await vista(page)).toEqual({ x: 0, y: 0, zoom: 1 });
});
