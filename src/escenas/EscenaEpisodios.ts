import * as Phaser from 'phaser';
import { niveles } from '../datos/batallas/niveles';
import { textos } from '../datos/textos/es';
import { episodiosLiberados } from '../registro/episodios';
import { progreso } from '../registro/progreso';
import { cargarBotonesColoniales, crearBotonColonial } from '../ui/botonColonial';
import { COLOR, letra, PAPEL, PESO, TAMANO } from '../ui/estilo';
import { crearFilaEpisodio, FILA_EPISODIO } from '../ui/filaEpisodio';
import { usarTeclado } from '../ui/teclado';

const PRIMERA_FILA = 212;
const ENTRE_FILAS = 20;

export class EscenaEpisodios extends Phaser.Scene {
  constructor() {
    super('episodios');
  }

  preload(): void {
    if (!this.textures.exists('portada')) this.load.image('portada', 'assets/portada/portada.webp');
    cargarBotonesColoniales(this);
  }

  create(): void {
    const { width, height } = this.scale;
    const x = width / 2;
    this.add.image(x, height / 2, 'portada').setDisplaySize(width, height);
    this.add.rectangle(x, height / 2, width, height, COLOR.velo, 0.62);
    this.add.text(x, 84, textos.episodios.titulo, letra(TAMANO.titulo, PAPEL, PESO.titulo)).setOrigin(0.5);

    const liberados = episodiosLiberados(niveles, progreso);
    const filas = niveles.map((nivel, i) => {
      const liberado = liberados.includes(nivel);
      const { ganado, disponible, bloqueado } = textos.episodios;
      const sinGanar = liberado ? disponible : bloqueado;
      return crearFilaEpisodio(this, {
        x,
        y: PRIMERA_FILA + i * (FILA_EPISODIO.alto + ENTRE_FILAS),
        titulo: textos.episodios.fila(i + 1, textos.episodios.nombres[nivel.id] ?? nivel.id),
        estado: progreso.ganado(nivel.id) ? ganado : sinGanar,
        liberado,
        alTocar: () => this.scene.start('mision', { nivel }),
      });
    });
    const alInicio = () => this.scene.start('inicio');
    const volver = crearBotonColonial(this, {
      tipo: 'secundario',
      x,
      y: 640,
      texto: textos.episodios.volver,
      profundidad: 1,
      alTocar: alInicio,
    });
    usarTeclado(this, [...filas.filter((_, i) => liberados.includes(niveles[i]!)), volver], alInicio);
    const { dataset } = this.game.canvas;
    dataset.liberados = liberados.map((n) => n.id).join(',');
    dataset.estado = 'episodios';
  }
}
