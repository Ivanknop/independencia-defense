import * as Phaser from 'phaser';
import type { Carta, Nivel, Zona } from '../datos/batallas/nivel';
import { textosCartas } from '../datos/textos/cartas';
import { textos } from '../datos/textos/es';
import type { Camara } from '../escenas/camara';
import { union } from '../escenas/encuadre';
import type { Progreso } from '../registro/progreso';
import type { Mision } from '../sim/mision';
import type { Punto } from '../sim/tipos';
import { Aro, dibujarTrazos } from './aro';
import { crearBotonColonial, type BotonColonial } from './botonColonial';
import { COLOR, letra, PAPEL, PESO, PROFUNDIDAD, TACTIL, TAMANO, TINTA } from './estilo';
import { CARTA } from './posiciones';
import { escucharPulsacion } from './pulsacion';
import { SecuenciaCartas } from './secuenciaCartas';
import { ampliada, cajaDe, contiene, contorno, largoDe } from './zonas';

const IMAGENES = ['pergamino', 'lacre', 'flecha-tutorial'] as const;
const VELO = { clave: 'velo-carta', opacidad: 0.58, borde: 22, capas: 11 } as const;
const AIRE = 28;
const VARILLA = 26;
const CONTENIDO_DESDE = 0.6;
const FLECHA = { px: 6, porSegundo: 1.1 } as const;
const MS_RECORRIDO = 1500;
const SALTEAR = { derecha: 1262, y: 44, ancho: 210 } as const;

type Pieza = Phaser.GameObjects.Image | Phaser.GameObjects.Text;

export function cargarCartas(escena: Phaser.Scene): void {
  for (const nombre of IMAGENES) {
    if (!escena.textures.exists(nombre)) escena.load.image(nombre, `assets/ui/${nombre}.png`);
  }
}

export class CartasTutorial {
  private readonly secuencia: SecuenciaCartas;
  private vista: VistaCarta | null = null;
  private aros: { aro: Aro; sigue: () => boolean }[] = [];
  private segundos = 0;
  private salteado = false;

  constructor(
    private readonly escena: Phaser.Scene,
    private readonly nivel: Nivel,
    private readonly mision: Mision,
    progreso: Progreso,
    private readonly camara: Camara,
    private readonly recorrido: () => readonly Punto[],
  ) {
    this.secuencia = new SecuenciaCartas(nivel, mision, progreso);
  }

  get detiene(): boolean {
    return this.secuencia.detiene;
  }

  get aLaVista(): boolean {
    return this.vista !== null;
  }

  get abierta(): string {
    return this.secuencia.abierta ? this.secuencia.carta!.id : '';
  }

  get renglones(): number {
    return this.vista?.renglones ?? 0;
  }

  avanzar(delta: number, hayMenu: boolean): void {
    this.segundos += delta / 1000;
    if (this.esperaLaCamara) return;
    this.secuencia.avanzar(delta, !hayMenu);
    const { carta, apertura } = this.secuencia;
    if (this.vista && this.vista.carta.id !== carta?.id) {
      this.vista.destruir();
      this.vista = null;
    }
    if (carta && !this.vista) {
      this.llevarLaCamara(carta);
      if (this.esperaLaCamara) return;
      this.vista = this.crearVista(carta);
    }
    this.vista?.mostrar(!hayMenu);
    this.vista?.avanzar(delta, apertura);

    for (const { aro, sigue } of this.aros) {
      if (sigue()) aro.latir(this.segundos);
      else aro.destruir();
    }
    this.aros = this.aros.filter(({ sigue }) => sigue());
  }

  private get esperaLaCamara(): boolean {
    return this.secuencia.carta !== null && this.vista === null && this.camara.viajando;
  }

  private llevarLaCamara({ x, y, zonas, senalaInterfaz }: Carta): void {
    if (senalaInterfaz || zonas.length === 0) return;
    const tapado = { x: x - AIRE, y: y - AIRE, ancho: CARTA.ancho + AIRE * 2, alto: CARTA.alto + AIRE * 2 };
    this.camara.mostrarJuntoA(union(zonas.map(cajaDe)), tapado);
  }

  private enPantalla(carta: Carta): Carta {
    if (carta.senalaInterfaz) return carta;
    const { zoom } = this.camara.vista;
    return {
      ...carta,
      zonas: carta.zonas.map((z) => ampliada(z, this.camara.aPantalla(z), zoom)),
      ...(carta.flechas && { flechas: carta.flechas.map((f) => ({ ...f, ...this.camara.aPantalla(f) })) }),
    };
  }

  private crearVista(carta: Carta): VistaCarta {
    return new VistaCarta(this.escena, this.enPantalla(carta), this.nivel, {
      numero: this.secuencia.numero,
      recorrido: carta.recorrido ? this.recorrido().map((p) => this.camara.aPantalla(p)) : [],
      bloquea: () => this.secuencia.detiene,
      alSeguir: () => {
        if (this.secuencia.abierta) this.secuencia.seguir();
      },
      alSaltear: () => {
        this.salteado = true;
        this.secuencia.saltear();
      },
      alCerrar: () => this.dejarAros(carta),
    });
  }

  private dejarAros({ zonas, senalaInterfaz }: Carta): void {
    if (this.salteado) return;
    for (const zona of zonas) {
      const { sigueMientras } = zona;
      if (!sigueMientras?.(this.mision)) continue;
      const aro = new Aro(this.escena, zona, senalaInterfaz ? PROFUNDIDAD.interfaz : PROFUNDIDAD.puestos);
      this.aros.push({ aro, sigue: () => sigueMientras(this.mision) });
    }
  }
}

interface OpcionesVista {
  readonly numero: { orden: number; total: number } | null;
  readonly recorrido: readonly Punto[];
  readonly bloquea: () => boolean;
  readonly alSeguir: () => void;
  readonly alSaltear: () => void;
  readonly alCerrar: () => void;
}

class VistaCarta {
  readonly renglones: number;
  private readonly velo: Phaser.GameObjects.Image;
  private readonly aros: Aro[];
  private readonly flechas: { imagen: Phaser.GameObjects.Image; desde: Punto; rumbo: Punto }[];
  private readonly camino: Phaser.GameObjects.Graphics;
  private readonly rollo: { cuerpo: Pieza; arriba: Pieza; abajo: Pieza };
  private readonly contenido: Pieza[];
  private readonly saltear: Pieza;
  private readonly zonas: Phaser.GameObjects.Zone[];
  private readonly boton: BotonColonial | null;
  private ms = 0;
  private apertura = 0;
  private trazado = 0;
  private visible = true;

  constructor(
    escena: Phaser.Scene,
    readonly carta: Carta,
    nivel: Nivel,
    private readonly o: OpcionesVista,
  ) {
    const { x, y } = carta;
    const { width, height } = escena.scale;
    const profundidad = PROFUNDIDAD.tutorial;
    const { titulo, texto, boton } = textosCartas[carta.id];
    const { add } = escena;

    pintarVelo(escena, carta.zonas);
    this.velo = add.image(0, 0, VELO.clave).setOrigin(0).setDepth(profundidad);
    const pantalla = add
      .zone(0, 0, width, height)
      .setOrigin(0)
      .setDepth(profundidad)
      .setInteractive(
        new Phaser.Geom.Rectangle(0, 0, width, height),
        (_: unknown, px: number, py: number) =>
          o.bloquea() && !(this.lista() && carta.zonas.some((z) => contiene(z, px, py))),
      );
    this.camino = add.graphics().setDepth(profundidad);
    this.aros = carta.zonas.map((z) => new Aro(escena, z, profundidad));
    this.flechas = (carta.flechas ?? []).map(({ x: fx, y: fy, angulo }) => ({
      imagen: add.image(fx, fy, 'flecha-tutorial').setAngle(angulo).setDepth(profundidad),
      desde: { x: fx, y: fy },
      rumbo: { x: Math.cos(Phaser.Math.DegToRad(angulo)), y: Math.sin(Phaser.Math.DegToRad(angulo)) },
    }));

    const pergamino = () => add.image(x, y, 'pergamino').setOrigin(0).setDepth(profundidad + 1);
    this.rollo = {
      cuerpo: pergamino(),
      arriba: pergamino().setCrop(0, 0, CARTA.ancho, VARILLA),
      abajo: pergamino().setCrop(0, CARTA.alto - VARILLA, CARTA.ancho, VARILLA),
    };
    const parrafo = add.text(x + 78, y + 84, texto(nivel), {
      ...letra(TAMANO.cartaTexto, TINTA),
      wordWrap: { width: CARTA.anchoTexto },
    });
    this.renglones = parrafo.getWrappedText().length;
    const { numero } = o;
    this.contenido = [
      add.text(x + 48, y + 27, titulo, letra(TAMANO.cartaTitulo, TINTA, PESO.titulo)),
      add
        .text(
          x + CARTA.ancho - 48,
          y + 31,
          numero ? textos.tutorial.numero(numero.orden, numero.total) : '',
          letra(TAMANO.minimo, TINTA, PESO.placa),
        )
        .setOrigin(1, 0),
      parrafo,
      add.image(x - 14, y + 150, 'lacre').setOrigin(0),
    ];
    for (const pieza of this.contenido) pieza.setDepth(profundidad + 2);
    this.boton = boton
      ? crearBotonColonial(escena, {
          tipo: 'medio',
          x: x + 428 + 88,
          y: y + 112 + 46,
          texto: boton,
          profundidad: profundidad + 2,
          alTocar: o.alSeguir,
        })
      : null;

    this.saltear = add
      .text(SALTEAR.derecha, SALTEAR.y, textos.tutorial.saltear, letra(TAMANO.minimo, PAPEL))
      .setOrigin(1, 0.5)
      .setDepth(profundidad + 1);
    const zonaSaltear = add
      .zone(width - SALTEAR.ancho, 0, SALTEAR.ancho, TACTIL)
      .setOrigin(0)
      .setDepth(profundidad + 1)
      .setInteractive({ useHandCursor: true });
    escucharPulsacion(zonaSaltear, () => undefined, o.alSaltear);
    const tapa = add
      .zone(x, y, CARTA.ancho, CARTA.alto)
      .setOrigin(0)
      .setDepth(profundidad + 1)
      .setInteractive();
    this.zonas = [pantalla, zonaSaltear, tapa];
  }

  avanzar(delta: number, apertura: number): void {
    this.apertura = apertura;
    if (!this.visible) return;
    this.ms += delta;
    const segundos = this.ms / 1000;
    this.velo.setAlpha(apertura);
    this.saltear.setAlpha(apertura);
    for (const aro of this.aros) aro.latir(segundos, apertura);
    const empuje = (FLECHA.px * (1 - Math.cos(segundos * FLECHA.porSegundo * Math.PI * 2))) / 2;
    for (const { imagen, desde, rumbo } of this.flechas) {
      imagen.setPosition(desde.x + rumbo.x * empuje, desde.y + rumbo.y * empuje).setAlpha(apertura);
    }
    this.trazarCamino(apertura);
    this.desenrollar(apertura);
  }

  mostrar(visible: boolean): void {
    if (visible === this.visible) return;
    this.visible = visible;
    for (const pieza of this.todas()) pieza.setVisible(visible);
    for (const zona of this.zonas) zona.setVisible(visible);
    if (!visible) for (const aro of this.aros) aro.latir(0, 0);
    this.boton?.mostrar(visible);
  }

  destruir(): void {
    for (const pieza of [...this.todas(), ...this.zonas, ...this.aros.map((a) => ({ destroy: () => a.destruir() }))]) {
      pieza.destroy();
    }
    this.boton?.destruir();
    this.o.alCerrar();
  }

  private lista(): boolean {
    return this.apertura === 1;
  }

  private todas() {
    return [
      this.velo,
      this.camino,
      this.saltear,
      ...this.flechas.map((f) => f.imagen),
      ...Object.values(this.rollo),
      ...this.contenido,
    ];
  }

  private trazarCamino(apertura: number): void {
    const { recorrido } = this.o;
    if (recorrido.length === 0) return;
    this.camino.setAlpha(apertura);
    const parte = Math.min(1, this.ms / MS_RECORRIDO);
    if (this.trazado === parte) return;
    this.trazado = parte;
    this.camino.clear();
    dibujarTrazos(this.camino, recorrido, largoDe(recorrido) * parte);
  }

  private desenrollar(apertura: number): void {
    const { y } = this.carta;
    const medio = CARTA.alto / 2;
    const abierto = Phaser.Math.Linear(VARILLA, medio, Phaser.Math.Easing.Cubic.Out(apertura));
    const { cuerpo, arriba, abajo } = this.rollo;
    cuerpo.setCrop(0, medio - abierto + VARILLA / 2, CARTA.ancho, (abierto - VARILLA / 2) * 2);
    arriba.setY(y + medio - abierto);
    abajo.setY(y - medio + abierto);
    for (const pieza of Object.values(this.rollo)) pieza.setAlpha(Math.min(1, apertura * 5));
    const alfa = Phaser.Math.Clamp((apertura - CONTENIDO_DESDE) / (1 - CONTENIDO_DESDE), 0, 1);
    for (const pieza of [...this.contenido, ...(this.boton?.piezas ?? [])]) pieza.setAlpha(alfa);
  }
}

function pintarVelo(escena: Phaser.Scene, zonas: readonly Zona[]): void {
  const { width, height } = escena.scale;
  const { textures } = escena;
  const textura = textures.exists(VELO.clave)
    ? (textures.get(VELO.clave) as Phaser.Textures.CanvasTexture)
    : textures.createCanvas(VELO.clave, width, height);
  if (!textura) return;
  const pincel = textura.context;
  pincel.globalCompositeOperation = 'source-over';
  pincel.clearRect(0, 0, width, height);
  pincel.fillStyle = Phaser.Display.Color.IntegerToColor(COLOR.velo).rgba;
  pincel.globalAlpha = VELO.opacidad;
  pincel.fillRect(0, 0, width, height);
  pincel.globalCompositeOperation = 'destination-out';
  for (let capa = 1; capa <= VELO.capas; capa++) {
    pincel.globalAlpha = 1 / (VELO.capas - capa + 1);
    pincel.beginPath();
    for (const zona of zonas) {
      contorno(zona, VELO.borde * (1 - capa / VELO.capas)).forEach(({ x, y }, i) =>
        i === 0 ? pincel.moveTo(x, y) : pincel.lineTo(x, y),
      );
      pincel.closePath();
    }
    pincel.fill();
  }
  pincel.globalAlpha = 1;
  textura.refresh();
}
