import * as Phaser from 'phaser';
import {
  BANDERIN,
  BASE_EDIFICIO,
  imagenesEdificios,
  techosPabellones,
  type TipoEdificio,
  type TipoPabellon,
} from '../datos/edificios';
import type { Punto } from '../sim/tipos';
import { letra, PAPEL, PROFUNDIDAD, TAMANO, TINTA } from '../ui/estilo';
import { Banderin, cargarBanderin } from './banderin';
import { Senales } from './senales';
import { crearSombraEdificio, levantarPolvo, prepararEfectos } from './efectosEdificio';

export type TipoLote = keyof typeof BASE_EDIFICIO;

const LOTES: readonly TipoLote[] = ['lote-tropa', 'lote-produccion'];
/** Al sumarle recortes a una textura, Phaser usa el primero salvo que se pida la imagen entera. */
export const IMAGEN_ENTERA = '__BASE';
const DURACION_OBRA = 1000;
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
}

/** Un terreno del mapa: primero el lote vacío y, al construir, el edificio en su lugar. */
export class Lote {
  private imagen!: Phaser.GameObjects.Image;
  private sombra: Phaser.GameObjects.Image | null = null;
  private obra: Phaser.Tweens.Tween | null = null;
  private cartel: Phaser.GameObjects.Text | null = null;
  private pabellon: TipoPabellon | null = null;
  private nivel = 0;
  private senales: Senales | null = null;
  private readonly banderines: Banderin[] = [];

  constructor(
    private readonly escena: Phaser.Scene,
    readonly centro: Punto,
    private readonly tipo: TipoLote,
    private readonly alTocar: () => void,
  ) {
    prepararEfectos(escena);
    this.vaciar();
  }

  /** Borde superior de lo que se ve, para poner avisos encima. */
  get techo(): number {
    return this.imagen.getBounds().top;
  }

  /** Vuelve a mostrar el lote libre. */
  vaciar(): void {
    this.limpiar();
    const imagen = this.escena.add.image(this.centro.x - 48, this.centro.y - 45, this.tipo).setOrigin(0);
    this.imagen = this.activar(imagen.setDepth(PROFUNDIDAD.puestos));
  }

  /** El edificio aparece de abajo hacia arriba, entre polvo. */
  construir(tipo: TipoEdificio): void {
    this.limpiar();
    const { x, y } = this.centro;
    const base = y + BASE_EDIFICIO[this.tipo];
    // La profundidad es la base, como en el resto del decorado
    const imagen = this.escena.add.image(x, base, claveEdificio(tipo), IMAGEN_ENTERA).setOrigin(0.5, 1).setDepth(base);
    this.imagen = this.activar(imagen);
    const { width, height } = imagen;
    const sombra = crearSombraEdificio(this.escena, x, base, width, height);
    this.sombra = sombra;

    const mostrar = (parte: number) => {
      const visible = Math.round(height * parte);
      imagen.setCrop(0, height - visible, width, visible);
      sombra.setAlpha(parte);
    };
    mostrar(0);
    levantarPolvo(this.escena, x, base, width, DURACION_OBRA);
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
        // Empieza a trabajar con la obra terminada
        if (this.tipo === 'lote-produccion') this.senales = new Senales(this.escena, imagen, tipo);
      },
    });
  }

  /** Un banderín por nivel. Mientras dura la obra, espera. */
  mostrarNivel(pabellon: TipoPabellon, nivel: number): void {
    this.pabellon = pabellon;
    this.nivel = nivel;
    if (!this.obra) this.ponerBanderines();
  }

  /** `delta` es el tiempo de juego: 0 en pausa. */
  actualizar(ahora: number, delta = 0, danado = false): void {
    for (const b of this.banderines) b.flamear(ahora);
    this.senales?.danar(danado);
    this.senales?.avanzar(delta);
  }

  /** Cartel chico sobre el edificio. Vacío, no se ve. */
  rotular(texto: string): void {
    if (!texto && !this.cartel) return;
    this.cartel ??= this.escena.add
      .text(this.centro.x, this.techo - BANDERIN.asoma - 14, '', {
        ...letra(TAMANO.minimo, PAPEL),
        stroke: TINTA,
        strokeThickness: 6,
      })
      .setOrigin(0.5)
      .setDepth(PROFUNDIDAD.marcas);
    this.cartel.setText(texto);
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
    this.pabellon = null;
    this.nivel = 0;
    this.sombra?.destroy();
    this.sombra = null;
    this.cartel?.destroy();
    this.cartel = null;
    this.imagen?.destroy();
  }

  private activar(imagen: Phaser.GameObjects.Image): Phaser.GameObjects.Image {
    return imagen.setInteractive({ useHandCursor: true }).on(Phaser.Input.Events.GAMEOBJECT_POINTER_UP, this.alTocar);
  }
}
