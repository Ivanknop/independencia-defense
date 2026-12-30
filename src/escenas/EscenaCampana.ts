import * as Phaser from 'phaser';
import { partes, type Episodio, type Parte } from '../datos/campana';
import { textos } from '../datos/textos/es';
import { alLlegarAlMapa, episodiosLiberados, estadoDe, todosLosEpisodios, type Llegada } from '../registro/campana';
import { progreso } from '../registro/progreso';
import { cargarBotonesColoniales, crearBotonColonial, type BotonColonial } from '../ui/botonColonial';
import { letra, PESO, TAMANO, TINTA } from '../ui/estilo';
import { BOTON_JUGAR_NIVEL, BOTON_OTRA_PARTE, BOTON_VOLVER, PANEL_NIVEL, TITULO_CAMPANA } from '../ui/posiciones';
import { cargarSellos, crearSelloNivel, type SelloNivel } from '../ui/selloNivel';
import { usarTeclado } from '../ui/teclado';
import { abrirEpisodio } from './abrirEpisodio';
import { musicaDe } from './musica';

const PANEL = 'panel-campana';

const episodios = todosLosEpisodios(partes);
const claveFondo = ({ id }: Parte) => `fondo-campana-${id}`;

export class EscenaCampana extends Phaser.Scene {
  private llegada!: Llegada;
  private parte!: Parte;
  private elegido: Episodio | undefined;
  private sellos = new Map<Episodio, SelloNivel>();
  private nombre!: Phaser.GameObjects.Text;
  private detalle!: Phaser.GameObjects.Text;
  private botonJugar!: BotonColonial;

  constructor() {
    super('campana');
  }

  init(llegada: Llegada): void {
    this.llegada = llegada;
    this.elegido = undefined;
  }

  preload(): void {
    for (const parte of partes) {
      if (!this.textures.exists(claveFondo(parte))) this.load.image(claveFondo(parte), parte.fondo);
    }
    if (!this.textures.exists(PANEL)) this.load.image(PANEL, 'assets/ui/panel-campana.png');
    cargarBotonesColoniales(this);
    cargarSellos(this);
  }

  create(): void {
    musicaDe(this).irA('mapa');
    const { parte, elegido, finDeParte } = alLlegarAlMapa<Episodio, Parte>(partes, progreso, this.llegada);
    this.parte = parte;
    this.add.image(0, 0, claveFondo(parte)).setOrigin(0);
    this.crearTitulo(finDeParte);
    this.sellos = new Map(parte.episodios.map((e) => [e, this.crearSello(e)]));
    const volver = this.crearPanel();
    const otraParte = this.crearBotonOtraParte();
    usarTeclado(this, [...this.sellos.values(), this.botonJugar, volver, ...otraParte], () => this.volver());
    this.elegir(elegido);

    const { dataset } = this.game.canvas;
    dataset.liberados = episodiosLiberados(episodios, progreso)
      .map((n) => n.id)
      .join(',');
    dataset.parte = parte.id;
    dataset.fin = String(finDeParte);
    dataset.estado = 'campana';
  }

  private crearTitulo(finDeParte: boolean): void {
    const { titulo, fechas, fin } = textos.campana[this.parte.id];
    const { x, y } = TITULO_CAMPANA;
    this.add.text(x, y, finDeParte ? fin : titulo, letra(TAMANO.titulo, TINTA, PESO.titulo)).setOrigin(0.5);
    this.add.text(x, y + 58, fechas, letra(TAMANO.fechas, TINTA, PESO.texto)).setOrigin(0.5);
  }

  private crearBotonOtraParte(): BotonColonial[] {
    const liberados = episodiosLiberados(episodios, progreso);
    const otra = partes.find((p) => p !== this.parte && p.episodios.some((e) => liberados.includes(e)));
    const destino = otra?.episodios.filter((e) => liberados.includes(e)).at(-1);
    if (!otra || !destino) return [];
    return [
      crearBotonColonial(this, {
        ...BOTON_OTRA_PARTE,
        texto: textos.campana[otra.id].boton,
        profundidad: 1,
        alTocar: () => this.scene.restart({ motivo: 'dejar', id: destino.id } satisfies Llegada),
      }),
    ];
  }

  private crearSello(episodio: Episodio): SelloNivel {
    const estado = estadoDe(episodio, episodios, progreso);
    return crearSelloNivel(this, {
      ...episodio.sello,
      numero: episodios.indexOf(episodio) + 1,
      estado,
      etiqueta: textos.episodios[estado],
      alTocar: () => this.elegir(episodio),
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

  private elegir(episodio: Episodio): void {
    this.elegido = episodio;
    this.sellos.forEach((sello, suyo) => sello.elegir(suyo === episodio));
    const { nombres, fechas, fila, bloqueadoPor } = textos.episodios;
    const { id } = episodio;
    const i = episodios.indexOf(episodio);
    const anterior = episodios[i - 1];
    const jugable = this.sePuedeJugar(episodio);
    this.nombre.setText(fila(i + 1, nombres[id] ?? id));
    this.detalle.setText(
      jugable || !anterior ? (fechas[id] ?? '') : bloqueadoPor(nombres[anterior.id] ?? anterior.id),
    );
    this.botonJugar.mostrar(jugable);
    this.game.canvas.dataset.elegido = id;
  }

  private sePuedeJugar(episodio: Episodio): boolean {
    return estadoDe(episodio, episodios, progreso) !== 'bloqueado';
  }

  private jugar(): void {
    if (this.elegido && this.sePuedeJugar(this.elegido)) abrirEpisodio(this, this.elegido);
  }

  private volver(): void {
    this.scene.start('inicio');
  }
}
