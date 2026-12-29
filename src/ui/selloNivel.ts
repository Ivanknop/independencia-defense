import type * as Phaser from 'phaser';
import type { EstadoEpisodio } from '../registro/campana';
import type { Punto } from '../sim/tipos';
import type { BotonColonial } from './botonColonial';
import { COLOR, COLOR_SELLO, letra, PESO, SELLO, TAMANO, TINTA } from './estilo';
import { escucharPulsacion } from './pulsacion';

export interface OpcionesSello extends Punto {
  numero: number;
  estado: EstadoEpisodio;
  etiqueta: string;
  alTocar: () => void;
}

export interface SelloNivel extends BotonColonial {
  elegir: (elegido: boolean) => void;
}

const { radio } = SELLO;
const ELEGIDO = 'sello-elegido';
const CARTEL = 'cartel-sello';
const claveSello = (estado: EstadoEpisodio) => `sello-${estado}`;
const IMAGENES = [claveSello('ganado'), claveSello('disponible'), claveSello('bloqueado'), ELEGIDO, CARTEL];

/** Las imágenes traen la sombra adentro: el centro del lacre queda 2 px arriba y a la izquierda del centro. */
const CORRIMIENTO = 2;
/** El bloqueado deja lugar al candado grabado abajo. */
const SUBE_NUMERO: Record<EstadoEpisodio, number> = { ganado: 2, disponible: 2, bloqueado: 10 };

export function cargarSellos(escena: Phaser.Scene): void {
  for (const nombre of IMAGENES) {
    if (!escena.textures.exists(nombre)) escena.load.image(nombre, `assets/ui/${nombre}.png`);
  }
}

export function crearSelloNivel(escena: Phaser.Scene, o: OpcionesSello): SelloNivel {
  const { x, y, estado, alTocar } = o;
  const foco = escena.add.circle(x, y, radio + 20).setStrokeStyle(6, COLOR.alcance).setVisible(false);
  const eleccion = escena.add.image(x + CORRIMIENTO, y + CORRIMIENTO, ELEGIDO).setVisible(false);
  const disco = escena.add
    .image(x + CORRIMIENTO, y + CORRIMIENTO, claveSello(estado))
    .setInteractive({ useHandCursor: true });
  const { numero: color, relieve } = COLOR_SELLO[estado];
  const numero = escena.add
    .text(x, y - SUBE_NUMERO[estado], String(o.numero), letra(TAMANO.sello, color, PESO.titulo))
    .setOrigin(0.5)
    .setShadow(1, 2, relieve, 0, false, true);
  const cartel = escena.add.image(x, y + radio + 36, CARTEL);
  const texto = escena.add.text(x, y + radio + 35, o.etiqueta, letra(TAMANO.barra, TINTA, PESO.titulo)).setOrigin(0.5);

  escucharPulsacion(disco, (presionado) => [disco, numero].forEach((p) => p.setScale(presionado ? 0.94 : 1)), alTocar);

  const piezas = [foco, eleccion, disco, numero, cartel, texto];
  return {
    piezas: [cartel, texto, numero],
    activar: alTocar,
    marcar: (elegido) => foco.setVisible(elegido),
    elegir: (elegido) => eleccion.setVisible(elegido),
    cambiarTexto: (contenido) => texto.setText(contenido),
    mostrar: (visible) => [disco, numero, cartel, texto].forEach((p) => p.setVisible(visible)),
    habilitar: (habilitado) => {
      if (habilitado) disco.setInteractive();
      else disco.disableInteractive();
    },
    destruir: () => piezas.forEach((p) => p.destroy()),
  };
}
