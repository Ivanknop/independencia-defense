import * as Phaser from 'phaser';
import type { BotonColonial } from './botonColonial';

interface Grupo {
  readonly botones: readonly BotonColonial[];
  readonly alCerrar?: (() => void) | undefined;
  elegido: number;
}

const AVANZAR = ['ArrowRight', 'ArrowDown'];
const RETROCEDER = ['ArrowLeft', 'ArrowUp'];
const ACTIVAR = ['Enter', ' '];

/** Grupos de botones de cada escena. Solo responde el último: un recuadro tapa a los de abajo. */
const pilas = new WeakMap<Phaser.Scene, Grupo[]>();

/** Tab o flechas para moverse, Enter o Espacio para activar, Escape para cerrar. Devuelve cómo quitarlo. */
export function usarTeclado(
  escena: Phaser.Scene,
  botones: readonly BotonColonial[],
  alCerrar?: () => void,
): () => void {
  const grupo: Grupo = { botones, alCerrar, elegido: -1 };
  let pila = pilas.get(escena);
  if (!pila) {
    pila = [];
    pilas.set(escena, pila);
    escena.events.once(Phaser.Scenes.Events.SHUTDOWN, () => pilas.delete(escena));
  }
  const propia = pila;
  propia.push(grupo);

  const alPulsar = (tecla: KeyboardEvent) => {
    if (propia.at(-1) === grupo) atender(grupo, tecla);
  };
  const evento = Phaser.Input.Keyboard.Events.ANY_KEY_DOWN;
  escena.input.keyboard?.on(evento, alPulsar);

  return () => {
    escena.input.keyboard?.off(evento, alPulsar);
    propia.splice(propia.indexOf(grupo), 1);
  };
}

function atender(grupo: Grupo, tecla: KeyboardEvent): void {
  const { key } = tecla;
  if (key === 'Escape') {
    grupo.alCerrar?.();
  } else if (key === 'Tab' || AVANZAR.includes(key) || RETROCEDER.includes(key)) {
    tecla.preventDefault();
    const atras = RETROCEDER.includes(key) || (key === 'Tab' && tecla.shiftKey);
    elegir(grupo, atras ? -1 : 1);
  } else if (ACTIVAR.includes(key) && !tecla.repeat) {
    tecla.preventDefault();
    const boton = grupo.botones[grupo.elegido];
    // Sin nada elegido, primero muestra dónde está parado
    if (boton) boton.activar();
    else elegir(grupo, 1);
  }
}

function elegir(grupo: Grupo, paso: number): void {
  const { length } = grupo.botones;
  const desde = grupo.elegido < 0 && paso < 0 ? 0 : grupo.elegido;
  grupo.elegido = (desde + paso + length) % length;
  grupo.botones.forEach((b, i) => b.marcar(i === grupo.elegido));
}
