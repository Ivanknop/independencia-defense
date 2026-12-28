import type * as Phaser from 'phaser';
import { COLOR, COLOR_BOTON, letra, PESO, TAMANO } from './estilo';
import { escucharPulsacion } from './pulsacion';

export type TipoBoton = keyof typeof COLOR_BOTON;

type Pieza = Phaser.GameObjects.Image | Phaser.GameObjects.Text | Phaser.GameObjects.Graphics;

export interface BotonColonial {
  /** Todo lo que se dibuja, para animarlo. */
  readonly piezas: readonly Pieza[];
  activar: () => void;
  /** Muestra que es el elegido con el teclado. */
  marcar: (elegido: boolean) => void;
  cambiarTexto: (texto: string) => void;
  mostrar: (visible: boolean) => void;
  /** Mientras está inhabilitado se ve, pero no responde a los toques. */
  habilitar: (habilitado: boolean) => void;
  destruir: () => void;
}

export interface OpcionesBotonColonial {
  tipo: TipoBoton;
  /** Centro de la imagen. */
  x: number;
  y: number;
  texto: string;
  profundidad: number;
  alTocar: () => void;
}

/** Tamaño de los botones principal y secundario. Las imágenes se dibujan sin estirar. */
export const ANCHO_COLONIAL = 284;
export const ALTO_COLONIAL = 96;

/** Lugar libre para el texto, sin tocar viñetas ni filetes. */
const ANCHO_TEXTO: Record<TipoBoton, number> = {
  principal: 150,
  secundario: 150,
  medio: 130,
  chico: 62,
  'chico-azul': 86,
};
const SUBIDO = 2;
const HUNDIDO = 3;
const TIPOS = Object.keys(COLOR_BOTON) as TipoBoton[];

const clave = (tipo: TipoBoton, presionado = false) => `boton-${tipo}${presionado ? '-presionado' : ''}`;

/** Llamar desde preload() en cada escena que use estos botones. */
export function cargarBotonesColoniales(escena: Phaser.Scene): void {
  for (const nombre of TIPOS.flatMap((tipo) => [clave(tipo), clave(tipo, true)])) {
    if (!escena.textures.exists(nombre)) escena.load.image(nombre, `assets/ui/${nombre}.png`);
  }
}

export function crearBotonColonial(escena: Phaser.Scene, o: OpcionesBotonColonial): BotonColonial {
  const { tipo, x, y, profundidad, alTocar } = o;
  const filete = escena.add.graphics({ x, y }).setVisible(false);
  // La zona táctil es la imagen entera, también las esquinas transparentes
  const imagen = escena.add.image(x, y, clave(tipo)).setInteractive({ useHandCursor: true });
  dibujarFilete(filete, imagen.width, imagen.height);
  const etiqueta = escena.add
    .text(x, y - SUBIDO, '', letra(TAMANO.botonColonial, COLOR_BOTON[tipo], PESO.titulo))
    .setOrigin(0.5);
  const piezas = [filete, imagen, etiqueta];
  piezas.forEach((p) => p.setDepth(profundidad));

  const cambiarTexto = (texto: string) => {
    let tamano: number = TAMANO.botonColonial;
    etiqueta.setText(texto).setFontSize(tamano);
    while (etiqueta.width > ANCHO_TEXTO[tipo] && tamano > TAMANO.minimo) etiqueta.setFontSize(--tamano);
  };
  cambiarTexto(o.texto);

  escucharPulsacion(
    imagen,
    (presionado) => {
      imagen.setTexture(clave(tipo, presionado));
      etiqueta.setY(y - SUBIDO + (presionado ? HUNDIDO : 0));
    },
    alTocar,
  );

  return {
    piezas,
    activar: alTocar,
    marcar: (elegido) => filete.setVisible(elegido),
    cambiarTexto,
    mostrar: (visible) => {
      imagen.setVisible(visible);
      etiqueta.setVisible(visible);
    },
    habilitar: (habilitado) => {
      if (habilitado) imagen.setInteractive();
      else imagen.disableInteractive();
    },
    destruir: () => piezas.forEach((p) => p.destroy()),
  };
}

/** Sigue las esquinas recortadas del botón. Lleva un borde oscuro para verse también sobre papel. */
function dibujarFilete(g: Phaser.GameObjects.Graphics, ancho: number, alto: number): void {
  const der = ancho / 2 + 1;
  const izq = -der;
  const arriba = 1 - alto / 2;
  const abajo = alto / 2 - 2;
  const r = 17;
  for (const [grosor, color] of [
    [8, COLOR.tinta],
    [4, COLOR.foco],
  ] as const) {
    g.lineStyle(grosor, color).beginPath();
    g.arc(der, arriba, r, Math.PI, Math.PI / 2, true);
    g.arc(der, abajo, r, -Math.PI / 2, -Math.PI, true);
    g.arc(izq, abajo, r, 0, -Math.PI / 2, true);
    g.arc(izq, arriba, r, Math.PI / 2, 0, true);
    g.closePath().strokePath();
  }
}
