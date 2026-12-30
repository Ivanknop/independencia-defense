import type * as Phaser from 'phaser';
import { MUSICA } from '../datos/sonidos';
import { progreso } from '../registro/progreso';

export type Pantalla = keyof typeof MUSICA.pantallas;

export interface Cancion {
  readonly suena: boolean;
  readonly segundo: number;
  sonar(): void;
  pausar(): void;
  ponerVolumen(volumen: number): void;
}

const SIN_VOLUMEN = 0;

export class Musica {
  private cancion: Cancion | null = null;
  private meta = SIN_VOLUMEN;
  private inicial = SIN_VOLUMEN;
  private volumen = SIN_VOLUMEN;
  private msDelCambio = 0;
  private huboToque = false;
  private oculta = false;

  constructor(
    private readonly cargar: () => Cancion,
    private prendida: boolean,
  ) {}

  get volumenActual(): number {
    return this.cancion?.suena ? this.volumen : SIN_VOLUMEN;
  }

  get segundo(): number {
    return this.cancion?.segundo ?? 0;
  }

  irA(pantalla: Pantalla): void {
    const meta = MUSICA.volumen * MUSICA.pantallas[pantalla];
    if (meta === this.meta) return;
    this.meta = meta;
    this.inicial = this.volumen;
    this.msDelCambio = 0;
    this.sonarSiCorresponde();
  }

  avanzar(ms: number): void {
    if (this.volumen === this.meta) return;
    this.msDelCambio += ms;
    const parte = Math.min(1, this.msDelCambio / MUSICA.msDeCambio);
    this.volumen = parte === 1 ? this.meta : this.inicial + (this.meta - this.inicial) * parte;
    this.sonarSiCorresponde();
  }

  prender(si: boolean): void {
    this.prendida = si;
    this.sonarSiCorresponde();
  }

  alTocar(): void {
    this.huboToque = true;
    this.sonarSiCorresponde();
  }

  ocultar(si: boolean): void {
    this.oculta = si;
    this.sonarSiCorresponde();
  }

  private sonarSiCorresponde(): void {
    const seOye = this.prendida && (this.meta > SIN_VOLUMEN || this.volumen > SIN_VOLUMEN);
    if (seOye) this.cancion ??= this.cargar();
    const { cancion } = this;
    if (!cancion) return;
    cancion.ponerVolumen(this.volumen);
    const debeSonar = seOye && this.huboToque && !this.oculta;
    if (debeSonar === cancion.suena) return;
    if (debeSonar) cancion.sonar();
    else cancion.pausar();
  }
}

const OGG = 'audio/ogg; codecs="vorbis"';
const TOQUES = ['mousedown', 'pointerup', 'touchend', 'keydown'] as const;
const CLAVE = 'musica';

function crearCancion({ sound }: Phaser.Game): Cancion {
  const audio = new Audio();
  audio.loop = true;
  audio.preload = 'auto';
  audio.src = `assets/audio/musica.${audio.canPlayType(OGG) ? 'ogg' : 'mp3'}`;
  const contexto = 'context' in sound ? sound.context : null;
  const ganancia = contexto?.createGain();
  if (contexto && ganancia) contexto.createMediaElementSource(audio).connect(ganancia).connect(contexto.destination);
  return {
    get suena() {
      return !audio.paused;
    },
    get segundo() {
      return Math.floor(audio.currentTime);
    },
    sonar: () => {
      void contexto?.resume();
      audio.play().catch(() => undefined);
    },
    pausar: () => audio.pause(),
    ponerVolumen: (volumen) => {
      if (ganancia) ganancia.gain.value = volumen;
      else audio.volume = volumen;
    },
  };
}

export function conectarMusica(juego: Phaser.Game): void {
  const musica = new Musica(() => crearCancion(juego), progreso.musica);
  juego.registry.set(CLAVE, musica);
  for (const toque of TOQUES) document.addEventListener(toque, () => musica.alTocar());
  juego.events
    .on('hidden', () => musica.ocultar(true))
    .on('visible', () => musica.ocultar(false))
    .on('step', (_: number, delta: number) => {
      musica.avanzar(delta);
      publicar(juego.canvas, musica);
    });
}

function publicar({ dataset }: HTMLCanvasElement, { volumenActual, segundo }: Musica): void {
  const [volumen, avance] = [volumenActual.toFixed(2), String(segundo)];
  if (dataset.musica !== volumen) dataset.musica = volumen;
  if (dataset.musicaSegundo !== avance) dataset.musicaSegundo = avance;
}

export const musicaDe = ({ registry }: Phaser.Scene): Musica => registry.get(CLAVE) as Musica;
