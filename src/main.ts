import * as Phaser from 'phaser';
import { EscenaAtaque } from './escenas/EscenaAtaque';
import { EscenaCampana } from './escenas/EscenaCampana';
import { EscenaInicio } from './escenas/EscenaInicio';
import { EscenaInterludio } from './escenas/EscenaInterludio';
import { EscenaMarcha } from './escenas/EscenaMarcha';
import { EscenaMision } from './escenas/EscenaMision';
import { EscenaMuestra } from './escenas/EscenaMuestra';
import { EscenaPabellones } from './escenas/EscenaPabellones';
import { conectarMusica } from './escenas/musica';
import { opciones } from './escenas/opciones';
import { impedirZoomDelNavegador } from './ui/zoomDelNavegador';
import { cargarLetraAntesDelJuego } from './ui/letra';

await cargarLetraAntesDelJuego();
impedirZoomDelNavegador();

function escenas() {
  if (opciones.muestraTropas) return [EscenaMuestra];
  if (opciones.muestraMarcha) return [EscenaMarcha];
  if (opciones.muestraAtaque) return [EscenaAtaque];
  if (opciones.muestraPabellones) return [EscenaPabellones];
  const juego = [EscenaInicio, EscenaCampana, EscenaMision, EscenaInterludio];
  return opciones.interludioPedido ? [EscenaInterludio, EscenaInicio, EscenaCampana, EscenaMision] : juego;
}

new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'juego',
  width: 1280,
  height: 720,
  backgroundColor: '#d9c69c',
  pixelArt: false,
  input: { activePointers: 2 },
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
  },
  callbacks: { preBoot: conectarMusica },
  scene: escenas(),
});
