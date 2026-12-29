import type * as Phaser from 'phaser';
import type { EstadoEpisodio } from '../registro/campana';
import type { Punto } from '../sim/tipos';
import type { BotonColonial } from './botonColonial';
import { COLOR, letra, PAPEL, PESO, SELLO, TAMANO, TINTA } from './estilo';
import { crearMarcoColonial } from './marcoColonial';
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
const RADIO_INSIGNIA = 19;
const LACRE = 'lacre';
const ESCALA_LACRE = 1.68;

export function cargarSellos(escena: Phaser.Scene): void {
  if (!escena.textures.exists(LACRE)) escena.load.image(LACRE, `assets/ui/${LACRE}.png`);
}

export function crearSelloNivel(escena: Phaser.Scene, o: OpcionesSello): SelloNivel {
  const { x, y, estado, alTocar } = o;
  const foco = escena.add.circle(x, y, radio + 20).setStrokeStyle(6, COLOR.alcance).setVisible(false);
  const eleccion = escena.add
    .circle(x, y, radio + 9, COLOR.resaltado)
    .setStrokeStyle(4, COLOR.tinta)
    .setVisible(false);
  const ganado = estado === 'ganado';
  const disco = escena.add.circle(x, y, radio).setInteractive({ useHandCursor: true });
  const lacre = ganado ? escena.add.image(x, y, LACRE).setScale(ESCALA_LACRE) : null;
  if (!ganado) {
    const relleno = estado === 'disponible' ? COLOR.episodioLiberado : COLOR.episodioBloqueado;
    disco.setFillStyle(relleno).setStrokeStyle(5, COLOR.tinta);
  }
  const numero = escena.add
    .text(x, y, String(o.numero), letra(TAMANO.titulo, ganado ? PAPEL : TINTA, PESO.titulo))
    .setOrigin(0.5);
  if (ganado) numero.setStroke(TINTA, 8);
  const insignia = escena.add.graphics({ x: x + radio * 0.75, y: y - radio * 0.75 });
  dibujarInsignia(insignia, estado);
  const texto = escena.add.text(x, y + radio + 32, o.etiqueta, letra(TAMANO.ayuda, TINTA, PESO.titulo)).setOrigin(0.5);
  const cartel = crearMarcoColonial(escena, {
    x,
    y: y + radio + 32,
    ancho: texto.width + 40,
    alto: 42,
    esquina: 9,
    filete: 5,
  });
  texto.setDepth(1);

  escucharPulsacion(disco, (presionado) => {
    disco.setScale(presionado ? 0.94 : 1);
    lacre?.setScale(ESCALA_LACRE * (presionado ? 0.94 : 1));
  }, alTocar);

  const visibles = [disco, ...(lacre ? [lacre] : []), numero, insignia, cartel, texto];
  return {
    piezas: [insignia, cartel, texto, numero],
    activar: alTocar,
    marcar: (elegido) => foco.setVisible(elegido),
    elegir: (elegido) => eleccion.setVisible(elegido),
    cambiarTexto: (contenido) => texto.setText(contenido),
    mostrar: (visible) => visibles.forEach((p) => p.setVisible(visible)),
    habilitar: (habilitado) => {
      if (habilitado) disco.setInteractive();
      else disco.disableInteractive();
    },
    destruir: () => [foco, eleccion, ...visibles].forEach((p) => p.destroy()),
  };
}

function dibujarInsignia(g: Phaser.GameObjects.Graphics, estado: EstadoEpisodio): void {
  if (estado === 'disponible') return;
  g.fillStyle(COLOR.papel).fillCircle(0, 0, RADIO_INSIGNIA);
  g.lineStyle(3, COLOR.tinta).strokeCircle(0, 0, RADIO_INSIGNIA);
  if (estado === 'ganado') {
    g.lineStyle(5, COLOR.tinta).beginPath();
    g.moveTo(-9, 0).lineTo(-2, 8).lineTo(10, -8).strokePath();
    return;
  }
  g.lineStyle(4, COLOR.tinta).beginPath();
  g.arc(0, -3, 6, Math.PI, 0).strokePath();
  g.fillStyle(COLOR.tinta).fillRect(-9, -3, 18, 13);
}
