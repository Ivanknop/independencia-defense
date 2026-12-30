import * as Phaser from 'phaser';
import {
  BANDERIN,
  BASE_EDIFICIO,
  EMPLAZAMIENTO,
  imagenesEdificios,
  techosPabellones,
  type TipoEdificio,
  type TipoPabellon,
} from '../datos/edificios';
import type { Punto } from '../sim/tipos';
import { letra, PAPEL, PROFUNDIDAD, TAMANO, TINTA } from '../ui/estilo';
import { Banderin, cargarBanderin } from './banderin';
import { cargarEmplazamiento, claveArtilleria, Emplazamiento } from './emplazamiento';
import { Senales } from './senales';
import { crearSombraEdificio, levantarPolvo, prepararEfectos } from './efectosEdificio';

export type TipoLote = keyof typeof BASE_EDIFICIO;

const LOTES: readonly TipoLote[] = ['lote-tropa', 'lote-produccion'];
export const IMAGEN_ENTERA = '__BASE';
const DURACION_OBRA = 1000;
const MARCA_DE_CANON = { y: 34, escala: 0.75 } as const;
/** En píxeles de la imagen: más alta que el cañón, para que entre el dedo. */
const ZONA_DEL_CANON = new Phaser.Geom.Rectangle(8, -8, 80, 80);
export const claveEdificio = (tipo: TipoEdificio) => `edificio-${tipo}`;

export function cargarLotes(escena: Phaser.Scene): void {
  const cargar = (clave: string, archivo: string) => {
    if (!escena.textures.exists(clave)) escena.load.image(clave, archivo);
  };
  for (const lote of LOTES) cargar(lote, `assets/ui/${lote}.png`);
  for (const [tipo, archivo] of Object.entries(imagenesEdificios)) {
    cargar(claveEdificio(tipo as TipoEdificio), archivo);
  }
  cargarBanderin(escena);
  cargarEmplazamiento(escena);
}

export class Lote {
  private imagen!: Phaser.GameObjects.Image;
  private sombra: Phaser.GameObjects.Image | null = null;
  private obra: Phaser.Tweens.Tween | null = null;
  private cartel: Phaser.GameObjects.Text | null = null;
  private pabellon: TipoPabellon | null = null;
  private nivel = 0;
  private libre = true;
  private senales: Senales | null = null;
  private emplazamiento: Emplazamiento | null = null;
  private marca: Phaser.GameObjects.Image | null = null;
  private readonly banderines: Banderin[] = [];

  constructor(
    private readonly escena: Phaser.Scene,
    readonly centro: Punto,
    private readonly tipo: TipoLote,
    private readonly alTocar: () => void,
    private readonly admiteCanon = false,
  ) {
    prepararEfectos(escena);
    this.vaciar();
  }

  get techo(): number {
    return this.imagen.getBounds().top;
  }

  vaciar(): void {
    this.limpiar();
    this.libre = true;
    const imagen = this.escena.add.image(this.centro.x - 48, this.centro.y - 45, this.tipo).setOrigin(0);
    this.imagen = this.activar(imagen.setDepth(PROFUNDIDAD.puestos));
    if (!this.admiteCanon) return;
    const { x, y } = this.centro;
    this.marca = this.escena.add
      .image(x, y + MARCA_DE_CANON.y, claveArtilleria('canon'))
      .setScale(MARCA_DE_CANON.escala)
      .setFlipX(true)
      .setDepth(PROFUNDIDAD.puestos);
  }

  ofrecer(si: boolean): void {
    if (!this.libre) return;
    this.imagen.setVisible(si);
    this.marca?.setVisible(si);
  }

  atenuar(si: boolean): void {
    this.imagen.setAlpha(si ? 0.4 : 1);
  }

  construir(tipo: TipoEdificio): void {
    this.limpiar();
    this.libre = false;
    const { x, y } = this.centro;
    const esCanon = tipo === 'artilleria';
    const base = y + (esCanon ? EMPLAZAMIENTO.base : BASE_EDIFICIO[this.tipo]);
    if (esCanon) this.emplazamiento = new Emplazamiento(this.escena, { x, y: base });
    const imagen =
      this.emplazamiento?.canon ??
      this.escena.add.image(x, base, claveEdificio(tipo), IMAGEN_ENTERA).setOrigin(0.5, 1).setDepth(base);
    this.imagen = this.activar(imagen, esCanon ? ZONA_DEL_CANON : undefined);
    const { width, height } = imagen;
    const { ancho, alto } = esCanon ? EMPLAZAMIENTO.dibujo : { ancho: width, alto: height };
    const sombra = crearSombraEdificio(this.escena, x, base, ancho, alto);
    this.sombra = sombra;

    const mostrar = (parte: number) => {
      const visible = Math.round(height * parte);
      imagen.setCrop(0, height - visible, width, visible);
      sombra.setAlpha(parte);
    };
    mostrar(0);
    levantarPolvo(this.escena, x, base, ancho, DURACION_OBRA);
    this.obra = this.escena.tweens.addCounter({
      from: 0,
      to: 1,
      duration: DURACION_OBRA,
      onUpdate: (t) => mostrar(t.getValue() ?? 1),
      onComplete: () => {
        this.obra = null;
        imagen.setCrop();
        sombra.setAlpha(1);
        this.ponerBanderines();
        if (this.tipo === 'lote-produccion' || esCanon) this.senales = new Senales(this.escena, imagen, tipo);
      },
    });
  }

  mostrarNivel(pabellon: TipoPabellon, nivel: number): void {
    this.pabellon = pabellon;
    this.nivel = nivel;
    if (!this.obra) this.ponerBanderines();
  }

  actualizar(ahora: number, delta = 0, danado = false): void {
    for (const b of this.banderines) b.flamear(ahora);
    this.senales?.danar(danado);
    this.emplazamiento?.actualizar(delta, !danado && !this.obra);
    this.senales?.avanzar(delta);
  }

  disparar(hacia: Punto): Punto {
    return this.emplazamiento?.disparar(hacia) ?? this.centro;
  }

  mostrarCartel(texto: string): void {
    if (!texto && !this.cartel) return;
    this.cartel ??= this.escena.add
      .text(this.centro.x, this.techo - BANDERIN.asoma - 14, '', {
        ...letra(TAMANO.minimo, PAPEL),
        stroke: TINTA,
        strokeThickness: 6,
      })
      .setOrigin(0.5)
      .setDepth(PROFUNDIDAD.marcas);
    this.cartel.setText(texto).setScale(Math.max(1, 1 / this.escena.cameras.main.zoom));
  }

  private ponerBanderines(): void {
    if (!this.pabellon) return;
    const { bordeIzquierdo, bajada } = techosPabellones[this.pabellon];
    const { left, top } = this.imagen.getBounds();
    for (let i = this.banderines.length; i < this.nivel; i++) {
      const x = left + bordeIzquierdo + i * BANDERIN.separacion;
      const y = top - BANDERIN.asoma + (i > 0 ? bajada : 0);
      this.banderines.push(new Banderin(this.escena, x, y, this.imagen.depth, i));
    }
  }

  private limpiar(): void {
    this.obra?.remove();
    this.obra = null;
    for (const b of this.banderines.splice(0)) b.destruir();
    this.senales?.destruir();
    this.senales = null;
    this.emplazamiento?.destruir();
    this.emplazamiento = null;
    this.marca?.destroy();
    this.marca = null;
    this.pabellon = null;
    this.nivel = 0;
    this.sombra?.destroy();
    this.sombra = null;
    this.cartel?.destroy();
    this.cartel = null;
    this.imagen?.destroy();
  }

  private activar(imagen: Phaser.GameObjects.Image, zona?: Phaser.Geom.Rectangle): Phaser.GameObjects.Image {
    const area = zona && { hitArea: zona, hitAreaCallback: Phaser.Geom.Rectangle.Contains };
    return imagen.setInteractive({ useHandCursor: true, ...area }).on(Phaser.Input.Events.GAMEOBJECT_POINTER_UP, this.alTocar);
  }
}
