import * as Phaser from 'phaser';
import type { Nivel } from '../datos/batallas/nivel';
import { niveles } from '../datos/batallas/niveles';
import { primeraParte } from '../datos/campana';
import { textos } from '../datos/textos/es';
import { alLlegarAlMapa, episodiosLiberados, estadoDe, type Llegada } from '../registro/campana';
import { progreso } from '../registro/progreso';
import { cargarBotonesColoniales, crearBotonColonial, type BotonColonial } from '../ui/botonColonial';
import { letra, PESO, TAMANO, TINTA } from '../ui/estilo';
import { BOTON_JUGAR_NIVEL, BOTON_VOLVER, PANEL_NIVEL, TITULO_CAMPANA } from '../ui/posiciones';
import { cargarSellos, crearSelloNivel, type SelloNivel } from '../ui/selloNivel';
import { usarTeclado } from '../ui/teclado';

const FONDO = 'fondo-campana-1';
const PANEL = 'panel-campana';

export type LlegadaAlMapa = Llegada<Nivel>;

export class EscenaCampana extends Phaser.Scene {
  private llegada!: LlegadaAlMapa;
  private elegido: Nivel | undefined;
  private sellos = new Map<Nivel, SelloNivel>();
  private nombre!: Phaser.GameObjects.Text;
  private detalle!: Phaser.GameObjects.Text;
  private botonJugar!: BotonColonial;

  constructor() {
    super('campana');
  }

  init(llegada: LlegadaAlMapa): void {
    this.llegada = llegada;
    this.elegido = undefined;
  }

  preload(): void {
    if (!this.textures.exists(FONDO)) this.load.image(FONDO, primeraParte.fondo);
    if (!this.textures.exists(PANEL)) this.load.image(PANEL, 'assets/ui/panel-campana.png');
    cargarBotonesColoniales(this);
    cargarSellos(this);
  }

  create(): void {
    this.add.image(0, 0, FONDO).setOrigin(0);
    const { elegido, finDeParte } = alLlegarAlMapa(niveles, progreso, this.llegada);
    this.crearTitulo(finDeParte);
    this.sellos = new Map(niveles.map((nivel, i) => [nivel, this.crearSello(nivel, i)]));
    const volver = this.crearPanel();
    usarTeclado(this, [...this.sellos.values(), this.botonJugar, volver], () => this.volver());
    if (elegido) this.elegir(elegido);

    const { dataset } = this.game.canvas;
    dataset.liberados = episodiosLiberados(niveles, progreso)
      .map((n) => n.id)
      .join(',');
    dataset.fin = String(finDeParte);
    dataset.estado = 'campana';
  }

  private crearTitulo(finDeParte: boolean): void {
    const { titulo, fechas, fin } = textos.campana;
    const { x, y } = TITULO_CAMPANA;
    this.add.text(x, y, finDeParte ? fin : titulo, letra(TAMANO.titulo, TINTA, PESO.titulo)).setOrigin(0.5);
    this.add.text(x, y + 58, fechas, letra(TAMANO.fechas, TINTA, PESO.texto)).setOrigin(0.5);
  }

  private crearSello(nivel: Nivel, i: number): SelloNivel {
    const estado = estadoDe(nivel, niveles, progreso);
    return crearSelloNivel(this, {
      ...primeraParte.sellos[nivel.id]!,
      numero: i + 1,
      estado,
      etiqueta: textos.episodios[estado],
      alTocar: () => this.elegir(nivel),
    });
  }

  private crearPanel(): BotonColonial {
    const { x, y, textoX } = PANEL_NIVEL;
    this.add.image(x, y, PANEL);
    this.nombre = this.add.text(textoX, y - 22, '', letra(TAMANO.muestra, TINTA, PESO.titulo)).setOrigin(0, 0.5);
    this.detalle = this.add.text(textoX, y + 24, '', letra(TAMANO.ayuda, TINTA)).setOrigin(0, 0.5);
    this.botonJugar = crearBotonColonial(this, {
      ...BOTON_JUGAR_NIVEL,
      texto: textos.jugar,
      profundidad: 1,
      alTocar: () => this.jugar(),
    });
    return crearBotonColonial(this, {
      ...BOTON_VOLVER,
      texto: textos.episodios.volver,
      profundidad: 1,
      alTocar: () => this.volver(),
    });
  }

  private elegir(nivel: Nivel): void {
    this.elegido = nivel;
    this.sellos.forEach((sello, suyo) => sello.elegir(suyo === nivel));
    const { nombres, fechas, fila, bloqueadoPor } = textos.episodios;
    const i = niveles.indexOf(nivel);
    const anterior = niveles[i - 1];
    const jugable = this.sePuedeJugar(nivel);
    this.nombre.setText(fila(i + 1, nombres[nivel.id] ?? nivel.id));
    this.detalle.setText(
      jugable || !anterior ? (fechas[nivel.id] ?? '') : bloqueadoPor(nombres[anterior.id] ?? anterior.id),
    );
    this.botonJugar.mostrar(jugable);
    this.game.canvas.dataset.elegido = nivel.id;
  }

  private sePuedeJugar(nivel: Nivel): boolean {
    return estadoDe(nivel, niveles, progreso) !== 'bloqueado';
  }

  private jugar(): void {
    if (this.elegido && this.sePuedeJugar(this.elegido)) this.scene.start('mision', { nivel: this.elegido });
  }

  private volver(): void {
    this.scene.start('inicio');
  }
}
