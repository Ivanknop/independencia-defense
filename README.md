# Independencia

Tower defense web sobre el proceso de independencia argentino.

## Empezar

1. Copiá `.env.example` como `.env` y completá las claves. Sin ese archivo el contenedor no arranca; si cambiás una clave, reconstruilo.
2. Abrí la carpeta en VS Code y elegí **Dev Containers: Reopen in Container**.
3. En la terminal: `npm run dev`, y abrí http://localhost:5173

Desde el celular, en la misma red: `http://IP-DE-TU-PC:5173`

## Comandos

| Comando | Qué hace |
|---|---|
| `npm run dev` | Servidor local |
| `npm test` | Pruebas de la simulación |
| `npm run lint` | Estilo y tipos |
| `npm run build` | Compila en `dist/` |
| `npm run humo` | Abre el juego en Chromium y guarda capturas |

## Opciones de prueba

Se agregan a la dirección:

| Opción | Qué hace |
|---|---|
| `?oleadas=corta` | Pocos enemigos en la misión, para ver la victoria |
| `?depuracion` | Muestra caminos, puestos, muros y azoteas desde el inicio. Con teclado: tecla D |
| `?semilla=1806` | Fija el azar, para repetir una partida |
| `?muestra=tropas` | Sprites de tropas en todas sus vistas |
