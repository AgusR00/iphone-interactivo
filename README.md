# iPhone 14 Pro interactivo

Mini proyecto de frontend hecho con HTML, CSS y JavaScript. Recreé el teléfono con gradientes y sombras de CSS. El reproductor usa un solo elemento `<audio>` para mantener la misma canción y el mismo progreso en la pantalla de bloqueo, la Dynamic Island y la app Música.

**[Probar el simulador](https://iphone-interactivo.vercel.app/)** · **[Ver mi portfolio](https://agustin-rotondaro.vercel.app/)**

Deslizá hacia arriba o tocá la barra inferior e ingresá **1234**. Es un código de demostración. También podés reproducir música desde la pantalla de bloqueo sin desbloquearlo.

[![Pantalla de bloqueo con el reproductor de música y la Dynamic Island activos](iphone-simulador-bloqueo.jpg)](https://iphone-interactivo.vercel.app/)

## Para explorar

- Elegí uno de los cuatro colores debajo del teléfono. Tu elección se guarda en el navegador.
- Abrí Música, reproducí una pista y tocá la isla negra de arriba para controlar la reproducción mientras usás otra app.
- Tocá la batería para abrir el centro de control. Los botones laterales permiten ajustar el volumen, activar el silencio y bloquear la pantalla.
- Probá las otras siete apps. Reloj incluye un cronómetro y un temporizador. También hay Calendario, Notas, Calculadora, Cámara, Fotos y Ajustes.

## Música y cámara

En **Música → Agregar** podés escuchar archivos de tu dispositivo durante la sesión. Para sumar canciones a la lista que viene con la demo, seguí la [guía de la carpeta de audio](audio/README.md).

La cámara arranca con paisajes de muestra. El navegador solo pide permiso si elegís **Usar mi cámara**. Las notas se guardan en el navegador y las fotos se conservan hasta que recargues la página.

## Ejecución local

Descargá el repositorio, descomprimilo y abrí `index.html`. Mantené las carpetas `audio` y `portadas` junto a `app.js` y `styles.css`. No hace falta instalar dependencias. Para probar la cámara real podés usar la demo publicada o un servidor en localhost.
