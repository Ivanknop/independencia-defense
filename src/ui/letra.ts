import '@fontsource/ibarra-real-nova/latin-400-italic.css';
import '@fontsource/ibarra-real-nova/latin-600.css';
import '@fontsource/ibarra-real-nova/latin-700.css';
import { FUENTE, PESO } from './estilo';

const ESPERA_MAXIMA = 3000;

/**
 * Phaser dibuja los textos una sola vez, con la letra que haya en ese momento: hay que llamarla antes
 * de crear el juego. Si la letra no llega a tiempo, el juego arranca igual con una genérica.
 */
export async function cargarLetra(): Promise<void> {
  const cargas = Object.values(PESO).map((peso) => document.fonts.load(`${peso} 30px ${FUENTE}`));
  const limite = new Promise((listo) => setTimeout(listo, ESPERA_MAXIMA));
  await Promise.race([Promise.allSettled(cargas), limite]);
}
