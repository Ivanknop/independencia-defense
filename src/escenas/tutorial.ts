import * as Phaser from 'phaser';
import type { Nivel, PasoTutorial, Rectangulo } from '../datos/batallas/nivel';
import { textos } from '../datos/textos/es';
import { progreso } from '../registro/progreso';
import type { Mision } from '../sim/mision';
import { crearBotonColonial } from '../ui/botonColonial';
import { COLOR, letra, PROFUNDIDAD, TAMANO, TINTA } from '../ui/estilo';
import { TARJETA_TUTORIAL as TARJETA } from '../ui/posiciones';

const OPACIDAD_VELO = 0.55;

export class Tutorial {
  private actual: PasoTutorial | null = null;
  private piezas: { setVisible: (si: boolean) => unknown; destroy: () => void }[] = [];
  private botones: ReturnType<typeof crearBotonColonial>[] = [];
  private visible = true;
  private espera = 0;

  constructor(
    private readonly escena: Phaser.Scene,
    private readonly nivel: Nivel,
    private readonly mision: Mision,
  ) {}

  get paso(): string {
    return this.actual?.id ?? '';
  }

  avanzar(delta: number, hayMenu: boolean): void {
    if (this.actual?.cumplido?.(this.mision)) this.cerrar();
    if (!this.actual) this.buscar(delta);
    this.mostrar(!hayMenu);
  }

  private buscar(delta: number): void {
    const paso = this.pendientes().find((p) => p.desde(this.mision));
    if (!paso) {
      this.espera = 0;
      return;
    }
    if (paso.cumplido?.(this.mision)) {
      progreso.marcarPaso(this.nivel.id, paso.id);
      return;
    }
    this.espera += delta;
    if (this.espera >= (paso.demora ?? 0)) this.abrir(paso);
  }

  private pendientes(): PasoTutorial[] {
    return (this.nivel.tutorial ?? []).filter((p) => !progreso.pasoVisto(this.nivel.id, p.id));
  }

  private abrir(paso: PasoTutorial): void {
    this.actual = paso;
    this.visible = true;
    this.espera = 0;
    this.iluminar(paso.luz);

    const { x, ancho, alto, margen } = TARJETA;
    const y = TARJETA[paso.tarjeta];
    const izquierda = x - ancho / 2;
    const profundidad = PROFUNDIDAD.tutorial;
    const { add } = this.escena;
    const fondo = add.rectangle(x, y, ancho, alto, COLOR.papel).setStrokeStyle(4, COLOR.tinta);
    const texto = add
      .text(izquierda + margen, y, textos.tutorial.pasos[paso.id], {
        ...letra(TAMANO.detalle, TINTA),
        wordWrap: { width: ancho - margen * 3 - 176 },
      })
      .setOrigin(0, 0.5);
    this.piezas.push(fondo.setInteractive().setDepth(profundidad), texto.setDepth(profundidad));

    const enBoton = { x: x + ancho / 2 - margen - 88, profundidad };
    const boton = (dy: number, contenido: string, alTocar: () => void) =>
      this.botones.push(crearBotonColonial(this.escena, { ...enBoton, tipo: 'medio', y: y + dy, texto: contenido, alTocar }));
    if (paso.cumplido) boton(0, textos.tutorial.saltear, () => this.saltear());
    else {
      boton(-46, textos.tutorial.entendido, () => this.cerrar());
      boton(46, textos.tutorial.saltear, () => this.saltear());
    }
  }

  private iluminar({ x, y, ancho, alto }: Rectangulo): void {
    const { width, height } = this.escena.scale;
    const { add } = this.escena;
    const franjas: Rectangulo[] = [
      { x: 0, y: 0, ancho: width, alto: y },
      { x: 0, y: y + alto, ancho: width, alto: height - y - alto },
      { x: 0, y, ancho: x, alto },
      { x: x + ancho, y, ancho: width - x - ancho, alto },
    ];
    for (const f of franjas) {
      const velo = add.rectangle(f.x, f.y, f.ancho, f.alto, COLOR.tinta, OPACIDAD_VELO).setOrigin(0);
      this.piezas.push(velo.setDepth(PROFUNDIDAD.tutorial).setInteractive());
    }
    const borde = add.graphics().setDepth(PROFUNDIDAD.tutorial).lineStyle(5, COLOR.resaltado);
    this.piezas.push(borde.strokeRoundedRect(x, y, ancho, alto, 10));
  }

  private mostrar(visible: boolean): void {
    if (visible === this.visible) return;
    this.visible = visible;
    for (const pieza of [...this.piezas, ...this.botones.flatMap((b) => b.piezas.slice(1))]) pieza.setVisible(visible);
  }

  private saltear(): void {
    for (const { id } of this.pendientes()) progreso.marcarPaso(this.nivel.id, id);
    this.cerrar();
  }

  private cerrar(): void {
    if (this.actual) progreso.marcarPaso(this.nivel.id, this.actual.id);
    this.actual = null;
    for (const pieza of this.piezas.splice(0)) pieza.destroy();
    for (const boton of this.botones.splice(0)) boton.destruir();
  }
}
