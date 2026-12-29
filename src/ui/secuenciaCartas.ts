import type { Carta, Nivel } from '../datos/batallas/nivel';
import type { Progreso } from '../registro/progreso';
import type { Mision } from '../sim/mision';

export const MS_DESENROLLAR = 350;

type Fase = 'abriendo' | 'abierta' | 'cerrando';

export class SecuenciaCartas {
  carta: Carta | null = null;
  apertura = 0;
  private fase: Fase = 'abriendo';
  private espera = 0;

  constructor(
    private readonly nivel: Nivel,
    private readonly mision: Mision,
    private readonly progreso: Progreso,
  ) {}

  get abierta(): boolean {
    return this.carta !== null && this.fase === 'abierta';
  }

  get detiene(): boolean {
    if (!this.carta) return false;
    return this.fase !== 'cerrando' || this.sigueOtra();
  }

  get numero(): { orden: number; total: number } | null {
    const { carta } = this;
    if (!carta) return null;
    const tanda = this.cartas.filter((c) => c.tanda === carta.tanda && c.desde(this.mision));
    return tanda.length > 1 ? { orden: tanda.indexOf(carta) + 1, total: tanda.length } : null;
  }

  avanzar(delta: number, puedeAbrir: boolean): void {
    if (this.carta?.cumplida?.(this.mision)) this.seguir();
    if (!this.carta) {
      if (puedeAbrir) this.buscar(delta);
      return;
    }
    const sentido = this.fase === 'cerrando' ? -1 : 1;
    this.apertura = Math.min(1, Math.max(0, this.apertura + (sentido * delta) / MS_DESENROLLAR));
    if (this.fase === 'abriendo' && this.apertura === 1) this.fase = 'abierta';
    if (this.fase === 'cerrando' && this.apertura === 0) this.carta = null;
  }

  seguir(): void {
    if (!this.carta || this.fase === 'cerrando') return;
    this.progreso.marcarPaso(this.nivel.id, this.carta.id);
    this.fase = 'cerrando';
  }

  saltear(): void {
    for (const { id } of this.cartas) this.progreso.marcarPaso(this.nivel.id, id);
    this.seguir();
  }

  private get cartas(): readonly Carta[] {
    return this.nivel.cartas ?? [];
  }

  private proxima(): Carta | undefined {
    return this.cartas.find((c) => {
      if (this.progreso.pasoVisto(this.nivel.id, c.id) || !c.desde(this.mision)) return false;
      if (!c.cumplida?.(this.mision)) return true;
      this.progreso.marcarPaso(this.nivel.id, c.id);
      return false;
    });
  }

  private sigueOtra(): boolean {
    const proxima = this.proxima();
    return proxima !== undefined && !proxima.demora;
  }

  private buscar(delta: number): void {
    const proxima = this.proxima();
    this.espera = proxima ? this.espera + delta : 0;
    if (!proxima || this.espera < (proxima.demora ?? 0)) return;
    this.carta = proxima;
    this.fase = 'abriendo';
    this.apertura = 0;
    this.espera = 0;
  }
}
