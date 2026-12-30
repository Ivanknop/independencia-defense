import type * as Phaser from 'phaser';
import { catalogo } from '../datos/catalogo';
import { SONIDO } from '../datos/sonidos';
import type { EventoMision, Mision, Orden } from '../sim/mision';
import type { Punto } from '../sim/tipos';

const ANCHO_MAPA = 1280;
const varias = (nombre: string, cuantas: number) => Array.from({ length: cuantas }, (_, i) => `${nombre}-${i + 1}`);
const CHOQUES = varias('espada', SONIDO.choque.variantes);
const PELEAS = varias('pelea', SONIDO.pelea.variantes);
const SONIDOS = ['tiro', 'canon', 'clarin', 'construir', ...CHOQUES, ...PELEAS];

const OBRAS: readonly Orden['tipo'][] = [
  'construir',
  'emplazar',
  'producir',
  'levantar-muro',
  'mejorar',
  'mejorar-lote',
  'mejorar-muro',
];

export interface Ajuste {
  readonly volumen: number;
  readonly tono: number;
  readonly lado: number;
}

export interface Voz {
  readonly suena: boolean;
  ajustar(volumen: number, lado: number): void;
  callar(): void;
}

export interface Parlante {
  /** `null` si el navegador todavía no deja sonar. */
  tocar(sonido: string, ajuste: Ajuste): Voz | null;
  cuantos(sonido: string): number;
}

export function cargarSonidos(escena: Phaser.Scene): void {
  for (const s of SONIDOS) {
    if (!escena.cache.audio.exists(s)) escena.load.audio(s, [`assets/audio/${s}.ogg`, `assets/audio/${s}.mp3`]);
  }
}

/** Dónde pelea cada pareja que ya está a mano. */
export function parejasPeleando({ tropas, enemigos }: Pick<Mision, 'tropas' | 'enemigos'>): Punto[] {
  return enemigos.flatMap((e) => {
    const t = tropas.find(({ id }) => id === e.frenadoPor);
    if (!t || t.vida <= 0 || e.vida <= 0) return [];
    const alcance = Math.max(
      catalogo.armas[catalogo.tropas[t.tipo].arma].alcance,
      catalogo.armas[catalogo.enemigos[e.unidad]!.arma].alcance,
    );
    if (Math.hypot(t.x - e.x, t.y - e.y) > alcance) return [];
    return [{ x: (t.x + e.x) / 2, y: (t.y + e.y) / 2 }];
  });
}

const ladoDe = (x: number) => Math.max(-1, Math.min(1, (2 * x) / ANCHO_MAPA - 1)) * SONIDO.lado;

/** Decide qué suena y cuándo, sin saber con qué se reproduce. */
export class Banda {
  private reloj = 0;
  private readonly ultimaVez = new Map<string, number>();
  private ultimoChoque = '';
  private pelea: { voz: Voz; callaEn: number | null } | null = null;
  private peleas = 0;
  private ultimoLado = 0;

  constructor(
    private readonly parlante: Parlante,
    private readonly azar: () => number,
  ) {}

  avanzar(delta: number, eventos: readonly EventoMision[], parejas: readonly Punto[]): void {
    this.reloj += delta;
    this.seguirPelea(parejas);
    for (const e of eventos) {
      if (e.tipo === 'disparo') this.disparar('tiro', e.desde.x);
      else if (e.tipo === 'canonazo') this.disparar('canon', e.desde.x);
      else if (e.tipo === 'golpe' && e.contra === 'soldado') this.chocar(e.hasta.x);
      else if (e.tipo === 'carga') this.tocarSiPaso('clarin', SONIDO.clarin.msEntreDos, 'clarin', SONIDO.clarin.volumen, e.desde.x);
    }
  }

  cumplida(orden: Orden, x: number): void {
    if (OBRAS.includes(orden.tipo)) this.tocar('construir', SONIDO.construir.volumen, x);
  }

  private seguirPelea(parejas: readonly Punto[]): void {
    const { volumen, desdeParejas, msAlCallar } = SONIDO.pelea;
    const sigue = parejas.length >= desdeParejas;
    const lado = parejas.length > 0 ? ladoDe(parejas.reduce((suma, p) => suma + p.x, 0) / parejas.length) : null;
    if (this.pelea) {
      const { voz } = this.pelea;
      if (!sigue) this.pelea.callaEn ??= this.reloj + msAlCallar;
      const parte = this.pelea.callaEn === null ? 1 : (this.pelea.callaEn - this.reloj) / msAlCallar;
      if (voz.suena && parte > 0) {
        this.ultimoLado = lado ?? this.ultimoLado;
        voz.ajustar(volumen * parte, this.ultimoLado);
        return;
      }
      voz.callar();
      this.pelea = null;
    }
    if (!sigue || lado === null) return;
    const voz = this.parlante.tocar(PELEAS[this.peleas % PELEAS.length]!, { volumen, tono: 1, lado });
    if (!voz) return;
    this.peleas++;
    this.ultimoLado = lado;
    this.pelea = { voz, callaEn: null };
  }

  private chocar(x: number): void {
    if (this.pelea) return;
    const { volumen, msEntreDos } = SONIDO.choque;
    const posibles = CHOQUES.filter((c) => c !== this.ultimoChoque);
    const elegido = posibles[Math.floor(this.azar() * posibles.length)]!;
    if (this.tocarSiPaso('choque', msEntreDos, elegido, volumen, x)) this.ultimoChoque = elegido;
  }

  private disparar(sonido: 'tiro' | 'canon', x: number): void {
    const { aLaVez, msEntreDos, tono, volumen } = SONIDO.disparo;
    if (this.parlante.cuantos(sonido) >= aLaVez) return;
    this.tocarSiPaso(sonido, msEntreDos, sonido, this.entre(volumen), x, this.entre(tono));
  }

  private entre([min, max]: readonly [number, number]): number {
    return min + this.azar() * (max - min);
  }

  private tocarSiPaso(grupo: string, espera: number, sonido: string, volumen: number, x: number, tono = 1): boolean {
    if (this.reloj - (this.ultimaVez.get(grupo) ?? -Infinity) < espera) return false;
    if (!this.tocar(sonido, volumen, x, tono)) return false;
    this.ultimaVez.set(grupo, this.reloj);
    return true;
  }

  private tocar(sonido: string, volumen: number, x: number, tono = 1): boolean {
    return this.parlante.tocar(sonido, { volumen, tono, lado: ladoDe(x) }) !== null;
  }
}

type Reproductor = Phaser.Sound.WebAudioSoundManager | Phaser.Sound.HTML5AudioSoundManager | Phaser.Sound.NoAudioSoundManager;

const puedeSonar = (sonido: Reproductor) =>
  'context' in sonido ? sonido.context.state === 'running' : !sonido.locked;

function crearParlante(sonido: Reproductor, alTocar: (sonido: string) => void): Parlante {
  return {
    tocar: (clave, { volumen, tono, lado }) => {
      if (!puedeSonar(sonido)) return null;
      const voz = sonido.add(clave);
      let termino = false;
      voz.once('destroy', () => (termino = true));
      voz.once('complete', () => voz.destroy());
      voz.play({ volume: volumen, rate: tono, pan: lado });
      alTocar(clave);
      return {
        get suena() {
          return !termino;
        },
        ajustar: (v, l) => void voz.setVolume(v).setPan(l),
        callar: () => {
          if (!termino) voz.destroy();
        },
      };
    },
    cuantos: (clave) => sonido.getAll(clave).filter((s) => s.isPlaying).length,
  };
}

export class Sonido {
  private readonly banda: Banda;
  private readonly sonido: Reproductor;
  private readonly tocados = new Map<string, number>();
  private detenido = false;

  constructor(private readonly escena: Phaser.Scene, efectos: boolean) {
    this.sonido = escena.sound;
    this.sonido.setVolume(SONIDO.volumen);
    this.activar(efectos);
    this.banda = new Banda(crearParlante(this.sonido, (s) => this.publicar(s)), Math.random);
    const { events } = escena.game;
    events.on('hidden', this.alOcultar).on('visible', this.alVolver);
    escena.events.once('shutdown', () => {
      events.off('hidden', this.alOcultar).off('visible', this.alVolver);
      this.sonido.removeAll();
    });
    delete escena.game.canvas.dataset.sonidos;
  }

  activar(efectos: boolean): void {
    this.sonido.setMute(!efectos);
  }

  avanzar(delta: number, detenido: boolean, eventos: readonly EventoMision[], mision: Mision): void {
    if (detenido !== this.detenido) {
      this.detenido = detenido;
      if (detenido) this.sonido.pauseAll();
      else this.sonido.resumeAll();
    }
    if (detenido) return;
    const pelean = mision.estado === 'en-curso' || mision.estado === 'entre-oleadas';
    this.banda.avanzar(delta, eventos, pelean ? parejasPeleando(mision) : []);
  }

  cumplida(orden: Orden, x: number): void {
    if (!this.detenido) this.banda.cumplida(orden, x);
  }

  /** Al bloquear el celular no siempre se pierde el foco, que es lo único que mira Phaser para callarse. */
  private readonly alOcultar = () => void this.escena.game.events.emit('blur');
  private readonly alVolver = () => void this.escena.game.events.emit('focus');

  private publicar(clave: string): void {
    const familia = clave.replace(/-\d+$/, '');
    this.tocados.set(familia, (this.tocados.get(familia) ?? 0) + 1);
    this.escena.game.canvas.dataset.sonidos = [...this.tocados].map(([s, n]) => `${s}:${n}`).join(',');
  }
}
