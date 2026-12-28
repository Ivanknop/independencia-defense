import '@fontsource/ibarra-real-nova/latin-400-italic.css';
import '@fontsource/ibarra-real-nova/latin-600.css';
import '@fontsource/ibarra-real-nova/latin-700.css';
import { FUENTE, PESO } from './estilo';

const ESPERA_MAXIMA_MS = 3000;

/** Phaser dibuja cada texto una sola vez, con la letra cargada en ese momento: llamarla antes de crear el juego. */
export async function cargarLetra(): Promise<void> {
  const cargas = Object.values(PESO).map((peso) => document.fonts.load(`${peso} 30px ${FUENTE}`));
  const limite = new Promise((listo) => setTimeout(listo, ESPERA_MAXIMA_MS));
  await Promise.race([Promise.allSettled(cargas), limite]);
}
