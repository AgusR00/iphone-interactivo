// 1. Elementos que usamos en varias partes del teléfono
const porId = id => document.getElementById(id);
const todos = selector => document.querySelectorAll(selector);
const telefono = porId('telefono');
const pantalla = porId('pantalla');
const isla = porId('isla');
const panel = porId('panel');
const audio = porId('audio');
const guia = porId('guia');

let vista = 'bloqueo';
let bloqueado = true;
let apagado = false;
let pin = '';
let errorPin = false;
let avisoPendiente;
let cierreAviso;
let cierreIsla;
let cierreVolumen;
let arranque;

function texto(selector, valor) {
    for (const elemento of todos(selector)) elemento.textContent = valor;
}

function icono(nombre) {
    return '<svg class="ico" aria-hidden="true"><use href="#i-' + nombre + '"></use></svg>';
}

// Si el navegador bloquea el almacenamiento, la demo sigue funcionando en memoria.
function leer(clave, inicial) {
    try {
        const dato = localStorage.getItem('iphone-' + clave);
        if (dato !== null) return JSON.parse(dato);
    } catch (error) {
        console.warn('No se pudo leer ' + clave);
    }
    return inicial;
}

function guardar(clave, valor) {
    try {
        localStorage.setItem('iphone-' + clave, JSON.stringify(valor));
        return true;
    } catch (error) {
        return false;
    }
}

// 2. Colores del marco y del fondo
const colores = [
    { id: 'deep-purple', nombre: 'Morado oscuro', muestra: '#775f91' },
    { id: 'gold', nombre: 'Dorado', muestra: '#f0cf9a' },
    { id: 'space-black', nombre: 'Negro espacial', muestra: '#37373d' },
    { id: 'silver', nombre: 'Plateado', muestra: '#d9dbe1' }
];

function cambiarColor(color) {
    telefono.dataset.color = color.id;
    porId('nombreColor').textContent = color.nombre;
    for (const boton of todos('.swatch')) {
        boton.setAttribute('aria-pressed', boton.dataset.color === color.id);
    }
    guardar('color', color.id);
}

for (const paleta of todos('.palette')) {
    for (const color of colores) {
        const boton = document.createElement('button');
        boton.className = 'swatch';
        boton.title = color.nombre;
        boton.setAttribute('aria-label', color.nombre);
        boton.dataset.color = color.id;
        boton.style.setProperty('--muestra', color.muestra);
        boton.onclick = () => cambiarColor(color);
        paleta.append(boton);
    }
}
const colorInicial = leer('color', 'deep-purple');
cambiarColor(colores.find(color => color.id === colorInicial) || colores[0]);

// 3. Navegación, encendido y bloqueo
function cambiarVista(nombre) {
    if (vista === 'camara') detenerCamara();
    if (vista === 'notas') cerrarNota();
    if (document.activeElement) document.activeElement.blur();
    cerrarPanel();
    cerrarIsla();
    porId('notificacion').hidden = true;
    porId(vista).hidden = true;
    vista = nombre;
    porId(vista).hidden = false;
    telefono.classList.toggle('clara', porId(vista).classList.contains('clara'));
    porId('operador').hidden = !bloqueado;
    porId('horaCorta').hidden = bloqueado;

    if (vista === 'notas') mostrarNotas();
    if (vista === 'fotos') mostrarFotos();
    if (vista === 'calendario') irAHoy();
    if (vista === 'clave') limpiarPin();
    if (vista === 'camara') {
        const hayFoto = !bloqueado || fotos.length > fotosAlBloquear;
        porId('ultimaFoto').disabled = !hayFoto;
        document.querySelector('#ultimaFoto img').src = hayFoto ? fotos[0] : 'portadas/horizonte.svg';
    }
}

function volver() {
    if (apagado) return encender();
    if (!panel.hidden) return cerrarPanel();
    if (isla.classList.contains('abierta')) return cerrarIsla();
    if (vista === 'bloqueo') cambiarVista('clave');
    else cambiarVista(bloqueado ? 'bloqueo' : 'inicio');
}

for (const boton of todos('[data-app]')) {
    boton.onclick = () => cambiarVista(boton.dataset.app);
}
porId('inicioBarra').onclick = volver;
porId('desbloquear').onclick = volver;
porId('fechaGrande').onclick = volver;

function encender() {
    if (!apagado) return;
    apagado = false;
    porId('apagado').classList.add('arranca');
    arranque = setTimeout(() => {
        porId('apagado').hidden = true;
        porId('apagado').classList.remove('arranca');
        activarPantalla(true);
    }, 680);
}

function activarPantalla(activa) {
    for (const parte of pantalla.children) {
        if (parte.id !== 'apagado') parte.inert = !activa;
    }
}

function bloquear() {
    if (apagado) return encender();
    clearTimeout(arranque);
    apagado = true;
    bloqueado = true;
    fotosAlBloquear = fotos.length;
    document.querySelector('#ultimaFoto img').src = 'portadas/horizonte.svg';
    cambiarVista('bloqueo');
    activarPantalla(false);
    porId('apagado').classList.remove('arranca');
    porId('apagado').hidden = false;
}
porId('encendido').onclick = bloquear;
porId('apagado').onclick = encender;

// El código es solo para practicar. No protege datos reales.
function dibujarPuntos() {
    todos('#puntos i').forEach((punto, i) => punto.classList.toggle('lleno', i < pin.length));
    porId('cancelarPin').textContent = pin.length ? 'Borrar' : 'Cancelar';
}

function limpiarPin() {
    pin = '';
    errorPin = false;
    porId('puntos').classList.remove('error');
    porId('pedidoClave').textContent = 'Ingresá el código';
    dibujarPuntos();
}

function marcar(numero) {
    if (errorPin || pin.length === 4) return;
    pin += numero;
    dibujarPuntos();
    if (pin.length !== 4) return;
    if (pin === '1234') {
        bloqueado = false;
        cambiarVista('inicio');
    } else {
        errorPin = true;
        porId('puntos').classList.add('error');
        porId('pedidoClave').textContent = 'Código incorrecto';
        setTimeout(limpiarPin, 560);
    }
}

const letras = ['', 'ABC', 'DEF', 'GHI', 'JKL', 'MNO', 'PQRS', 'TUV', 'WXYZ', ''];
'1234567890'.split('').forEach((numero, indice) => {
    const tecla = document.createElement('button');
    tecla.innerHTML = '<strong>' + numero + '</strong><small>' + letras[indice] + '</small>';
    tecla.onclick = () => marcar(numero);
    porId('teclasPin').append(tecla);
});
porId('cancelarPin').onclick = () => {
    if (errorPin) return;
    if (!pin) return cambiarVista('bloqueo');
    pin = pin.slice(0, -1);
    dibujarPuntos();
};

// 4. Isla, notificaciones y centro de control
function cerrarIsla() {
    clearTimeout(cierreIsla);
    isla.classList.remove('abierta', 'aviso');
    telefono.classList.remove('pantallaExpandida', 'escuchando');
    porId('islaMusica').hidden = true;
    porId('avisoIsla').hidden = true;
    porId('abrirIsla').hidden = false;
    porId('abrirIsla').setAttribute('aria-expanded', 'false');
}

porId('abrirIsla').onclick = () => {
    cerrarPanel();
    porId('notificacion').hidden = true;
    isla.classList.add('abierta');
    telefono.classList.add('pantallaExpandida', 'escuchando');
    porId('abrirIsla').hidden = true;
    porId('abrirIsla').setAttribute('aria-expanded', 'true');
    porId('islaMusica').hidden = false;
};

isla.addEventListener('click', evento => {
    if (!evento.target.closest('button, input')) cerrarIsla();
});
document.addEventListener('pointerdown', evento => {
    if (!isla.contains(evento.target) && !evento.target.closest('.buttons')) cerrarIsla();
});

function avisoIsla(dibujo, mensaje, color) {
    if (apagado) return;
    cerrarIsla();
    isla.classList.add('aviso');
    telefono.classList.add('pantallaExpandida');
    const aviso = porId('avisoIsla');
    aviso.innerHTML = icono(dibujo);
    aviso.append(mensaje);
    aviso.style.setProperty('--aviso', color);
    aviso.hidden = false;
    porId('abrirIsla').hidden = true;
    cierreIsla = setTimeout(cerrarIsla, 1750);
}

function notificar(titulo, detalle, sonar = true) {
    if (apagado) encender();
    clearTimeout(cierreAviso);
    cerrarIsla();
    porId('tituloAviso').textContent = titulo;
    porId('textoAviso').textContent = detalle;
    porId('notificacion').hidden = false;
    cierreAviso = setTimeout(() => porId('notificacion').hidden = true, 4100);
    if (sonar && !modos.silencio) {
        const alerta = porId('alerta');
        alerta.currentTime = 0;
        alerta.volume = volumen / 100;
        alerta.play().catch(() => {});
    }
}

function probarAviso() {
    cerrarPanel();
    guia.close();
    clearTimeout(avisoPendiente);
    avisoPendiente = setTimeout(() => notificar('Mensajes', 'Agus, ¿me pasás el tema que está sonando?'), 450);
}
porId('notificacion').onclick = () => porId('notificacion').hidden = true;
porId('prueba').onclick = probarAviso;
porId('notificacionPrueba').onclick = probarAviso;
porId('cerrarYProbar').onclick = probarAviso;
porId('ayuda').onclick = () => guia.showModal();
porId('cerrarAyuda').onclick = () => guia.close();
guia.onclick = evento => { if (evento.target === guia) guia.close(); };

function cerrarPanel() {
    panel.hidden = true;
    porId('abrirPanel').setAttribute('aria-expanded', 'false');
    telefono.classList.remove('panelAbierto');
    porId(vista).inert = false;
}

function abrirPanel() {
    if (apagado) return;
    cerrarIsla();
    porId('notificacion').hidden = true;
    panel.hidden = false;
    telefono.classList.add('panelAbierto');
    porId('abrirPanel').setAttribute('aria-expanded', 'true');
    porId(vista).inert = true;
}
porId('abrirPanel').onclick = () => panel.hidden ? abrirPanel() : cerrarPanel();
porId('cerrarPanel').onclick = cerrarPanel;

const modos = { wifi:true, bluetooth:true, senal:true, avion:false, silencio:false, carga:false, linterna:false };
let bateria = 84;

function actualizarEstado() {
    for (const boton of todos('[data-modo]')) {
        boton.setAttribute('aria-pressed', modos[boton.dataset.modo]);
    }
    porId('iWifi').hidden = !modos.wifi;
    porId('iSenal').hidden = !modos.senal;
    porId('iAvion').hidden = !modos.avion;
    texto('.porcentaje', bateria);
    telefono.style.setProperty('--carga', bateria + '%');
    telefono.classList.toggle('carga', modos.carga);
    telefono.classList.toggle('linterna', modos.linterna);
    porId('operador').textContent = modos.avion ? 'Avión' : modos.senal ? 'Personal' : 'Sin señal';
}

function alternar(modo) {
    modos[modo] = !modos[modo];
    const activo = modos[modo];
    if (modo === 'avion') {
        modos.senal = !activo;
        modos.wifi = !activo;
        modos.bluetooth = !activo;
    }
    if (modo === 'senal' && activo) modos.avion = false;
    if (modo === 'silencio') {
        if (activo) porId('alerta').pause();
        avisoIsla(activo ? 'mudo' : 'campana', activo ? 'Silencio' : 'Sonido', activo ? '#ff624e' : 'white');
    }
    if (modo === 'carga') {
        avisoIsla('rayo', (activo ? 'Carga ' : 'Batería ') + bateria + '%', '#62ef85');
    }
    if (modo === 'linterna') avisoIsla('linterna', activo ? 'Linterna' : 'Apagada', '#ffde7a');
    actualizarEstado();
}

for (const boton of todos('[data-modo]')) boton.onclick = () => alternar(boton.dataset.modo);
actualizarEstado();
// La batería ilustrada se recarga de a un punto por segundo.
setInterval(() => {
    if (modos.carga && bateria < 100) {
        bateria++;
        actualizarEstado();
        if (bateria === 100) notificar('Batería', 'Carga completa.');
    }
}, 1000);
setInterval(() => {
    if (!modos.carga && !apagado && bateria > 1) {
        bateria--;
        actualizarEstado();
    }
}, 60000);

// 5. Música. Cada tarjeta usa el mismo elemento <audio>.
const canciones = [
    { titulo:'Horizonte', artista:'Bruma', audio:'audio/horizonte.mp3', portada:'portadas/horizonte.svg' },
    { titulo:'Órbita', artista:'Norte', audio:'audio/orbita.mp3', portada:'portadas/orbita.svg' },
    { titulo:'Marea', artista:'Costa Sur', audio:'audio/marea.mp3', portada:'portadas/marea.svg' }
];
let indice = 0;
let volumen = 35;

function minutosSegundos(total) {
    const minutos = Math.floor(total / 60);
    const segundos = Math.floor(total % 60);
    return minutos + ':' + String(segundos).padStart(2, '0');
}

function pintarBarra(selector, valor) {
    for (const barra of todos(selector)) {
        barra.value = valor;
        const porcentaje = (valor - barra.min) / (barra.max - barra.min) * 100;
        barra.style.setProperty('--nivel', porcentaje + '%');
    }
}

function cambiarVolumen(valor, mostrar = false) {
    volumen = Math.min(100, Math.max(0, valor));
    audio.volume = volumen / 100;
    audio.muted = volumen === 0;
    pintarBarra('.volumen', volumen);
    if (mostrar && !apagado) {
        clearTimeout(cierreVolumen);
        porId('volumenLateral').hidden = false;
        document.querySelector('#volumenLateral i').style.height = volumen + '%';
        cierreVolumen = setTimeout(() => porId('volumenLateral').hidden = true, 1300);
    }
}
porId('subir').onclick = () => cambiarVolumen(volumen + 5, true);
porId('bajar').onclick = () => cambiarVolumen(volumen - 5, true);
for (const barra of todos('.volumen')) barra.oninput = () => cambiarVolumen(Number(barra.value));
for (const barra of todos('.brillo')) {
    barra.oninput = () => {
        porId('oscuridad').style.opacity = 1 - barra.value / 100;
        pintarBarra('.brillo', Number(barra.value));
    };
}
cambiarVolumen(volumen);
pintarBarra('.brillo', 100);

function actualizarProgreso() {
    const duracion = audio.duration || 0;
    const actual = audio.currentTime;
    texto('.transcurrido', minutosSegundos(actual));
    texto('.falta', '−' + minutosSegundos(Math.max(0, Math.ceil(duracion - actual))));
    pintarBarra('.progreso', duracion ? 100 * actual / duracion : 0);
}
for (const barra of todos('.progreso')) {
    barra.oninput = () => {
        if (audio.duration) audio.currentTime = audio.duration * barra.value / 100;
        actualizarProgreso();
    };
}
audio.ontimeupdate = actualizarProgreso;
audio.onloadedmetadata = actualizarProgreso;

function actualizarPlay() {
    telefono.classList.toggle('sonando', !audio.paused);
    for (const boton of todos('.play')) {
        boton.innerHTML = icono(audio.paused ? 'play' : 'pausa');
        boton.setAttribute('aria-label', audio.paused ? 'Reproducir' : 'Pausar');
    }
}
audio.onplay = actualizarPlay;
audio.onpause = actualizarPlay;

function reproducir() {
    audio.play().catch(error => {
        if (error.name !== 'AbortError') notificar('Música', 'No pude reproducir ese audio. Probá con un MP3.', false);
        actualizarPlay();
    });
}
function pausaPlay() {
    if (audio.paused) reproducir();
    else audio.pause();
}

function cambiarCancion(numero, sonar = true) {
    indice = (numero + canciones.length) % canciones.length;
    const cancion = canciones[indice];
    audio.src = cancion.audio;
    texto('.tituloCancion', cancion.titulo);
    texto('.artista', cancion.artista);
    for (const imagen of todos('.portada')) imagen.src = cancion.portada;
    todos('#listaMusica button').forEach((boton, i) => boton.classList.toggle('actual', i === indice));
    actualizarProgreso();
    actualizarPlay();
    if (sonar) reproducir();
}

function armarLista() {
    porId('listaMusica').replaceChildren();
    canciones.forEach((cancion, i) => {
        const boton = document.createElement('button');
        const imagen = document.createElement('img');
        imagen.src = cancion.portada;
        imagen.alt = '';
        const nombre = document.createElement('span');
        nombre.textContent = cancion.titulo;
        boton.append(imagen, nombre);
        boton.onclick = () => cambiarCancion(i);
        porId('listaMusica').append(boton);
    });
}
porId('archivo').onchange = evento => {
    const archivos = evento.target.files;
    if (!archivos.length) return;
    const primero = canciones.length;
    for (const archivo of archivos) {
        canciones.push({
            titulo: archivo.name.replace(/\.[^.]+$/, ''),
            artista: 'Mi música',
            audio: URL.createObjectURL(archivo),
            portada: canciones[canciones.length % 3].portada
        });
    }
    armarLista();
    cambiarCancion(primero);
    evento.target.value = '';
};

for (const boton of todos('.play')) boton.onclick = pausaPlay;
for (const boton of todos('.anterior')) boton.onclick = () => cambiarCancion(indice - 1);
for (const boton of todos('.siguiente')) boton.onclick = () => cambiarCancion(indice + 1);
audio.onended = () => cambiarCancion(indice + 1);
armarLista();
cambiarCancion(0, false);

// 6. Reloj y calendario. Usan la fecha local del navegador.
function dos(numero) {
    return String(numero).padStart(2, '0');
}

function nombreFecha(fecha, opciones) {
    const nombre = fecha.toLocaleDateString('es-AR', opciones);
    return nombre.charAt(0).toUpperCase() + nombre.slice(1);
}

function fechaLarga(fecha) {
    return nombreFecha(fecha, { weekday:'long', day:'numeric', month:'long' });
}

function actualizarHora() {
    const ahora = new Date();
    const horas = ahora.getHours();
    const minutos = ahora.getMinutes();
    const segundos = ahora.getSeconds();
    texto('.hora', dos(horas) + ':' + dos(minutos));
    texto('#fecha, #fechaReloj', fechaLarga(ahora));
    texto('#dia, #diaGrande', ahora.getDate());
    porId('semana').textContent = nombreFecha(ahora, { weekday:'long' });
    porId('diaCorto').textContent = porId('semana').textContent.slice(0,3);
    porId('mesActual').textContent = nombreFecha(ahora, { month:'long' });
    for (const reloj of ['aguja', 'grande']) {
        porId(reloj + 'Hora').style.transform = 'rotate(' + (horas * 30 + minutos / 2) + 'deg)';
        porId(reloj + 'Minuto').style.transform = 'rotate(' + minutos * 6 + 'deg)';
        porId(reloj + 'Segundo').style.transform = 'rotate(' + segundos * 6 + 'deg)';
    }
}
actualizarHora();
setInterval(actualizarHora, 1000);

let elegido = new Date();
function calendario() {
    const hoy = new Date();
    const mes = elegido.getMonth();
    const anio = elegido.getFullYear();
    const primero = new Date(anio, mes, 1);
    const cantidad = new Date(anio, mes + 1, 0).getDate();
    porId('mes').textContent = nombreFecha(elegido, { month:'long', year:'numeric' });
    porId('fechaElegida').textContent = fechaLarga(elegido);
    const dias = porId('dias');
    dias.replaceChildren();
    for (const letra of ['L','M','M','J','V','S','D']) {
        const nombre = document.createElement('span');
        nombre.textContent = letra;
        dias.append(nombre);
    }
    for (let i = 1; i <= cantidad; i++) {
        const boton = document.createElement('button');
        const fecha = new Date(anio, mes, i);
        boton.textContent = i;
        if (i === 1) boton.style.gridColumn = primero.getDay() || 7;
        if (fecha.toDateString() === hoy.toDateString()) boton.classList.add('actual');
        if (i === elegido.getDate()) boton.classList.add('seleccion');
        boton.onclick = () => {
            elegido = fecha;
            calendario();
        };
        dias.append(boton);
    }
}
function irAHoy() {
    elegido = new Date();
    calendario();
}
function moverMes(salto) {
    elegido = new Date(elegido.getFullYear(), elegido.getMonth() + salto, 1);
    calendario();
}
porId('hoy').onclick = irAHoy;
porId('anteriorMes').onclick = () => moverMes(-1);
porId('siguienteMes').onclick = () => moverMes(1);

for (const boton of todos('[data-reloj]')) {
    boton.onclick = () => {
        for (const modo of todos('.modoReloj')) modo.hidden = modo.id !== boton.dataset.reloj;
        for (const opcion of todos('[data-reloj]')) opcion.classList.toggle('elegida', opcion === boton);
    };
}

// Cronómetro con vueltas
let iniciado = 0;
let acumulado = 0;
let intervaloCrono;
function tiempoCrono() {
    let tiempo = acumulado;
    if (iniciado) tiempo += Date.now() - iniciado;
    return dos(Math.floor(tiempo / 60000)) + ':' + dos(Math.floor(tiempo / 1000) % 60) + ',' + dos(Math.floor(tiempo / 10) % 100);
}
porId('iniciar').onclick = () => {
    if (iniciado) {
        clearInterval(intervaloCrono);
        acumulado += Date.now() - iniciado;
        iniciado = 0;
        porId('tiempoCrono').textContent = tiempoCrono();
    } else {
        iniciado = Date.now();
        intervaloCrono = setInterval(() => porId('tiempoCrono').textContent = tiempoCrono(), 33);
    }
    porId('iniciar').classList.toggle('pausar', iniciado > 0);
    porId('iniciar').textContent = iniciado ? 'Pausar' : 'Iniciar';
    porId('reiniciar').textContent = iniciado ? 'Vuelta' : 'Reiniciar';
};
porId('reiniciar').onclick = () => {
    const vueltas = porId('vueltas');
    if (iniciado) {
        const linea = document.createElement('p');
        linea.textContent = 'Vuelta ' + (vueltas.children.length + 1) + ' · ' + tiempoCrono();
        vueltas.prepend(linea);
    } else {
        vueltas.replaceChildren();
        acumulado = 0;
        porId('tiempoCrono').textContent = tiempoCrono();
    }
};

// Temporizador: guardar el instante final evita que se atrase al cambiar de app.
let fin = 0;
let segundosPendientes = 0;
let intervaloTimer;

function detenerTimer() {
    clearInterval(intervaloTimer);
    fin = 0;
    segundosPendientes = 0;
    porId('duracionTimer').hidden = false;
    porId('restante').hidden = true;
    porId('iniciarTimer').textContent = 'Iniciar';
    porId('iniciarTimer').classList.remove('pausar');
}
function contar() {
    segundosPendientes = Math.max(0, Math.ceil((fin - Date.now()) / 1000));
    porId('restante').textContent = minutosSegundos(segundosPendientes);
    if (!segundosPendientes) {
        detenerTimer();
        notificar('Temporizador', 'Se terminó el tiempo.');
    }
}
porId('cancelarTimer').onclick = detenerTimer;
porId('iniciarTimer').onclick = () => {
    if (fin) {
        clearInterval(intervaloTimer);
        fin = 0;
        porId('iniciarTimer').textContent = 'Reanudar';
        porId('iniciarTimer').classList.remove('pausar');
        return;
    }
    if (!segundosPendientes) {
        const min = porId('minutos');
        const seg = porId('segundos');
        if (!min.reportValidity() || !seg.reportValidity()) return;
        segundosPendientes = Number(min.value) * 60 + Number(seg.value);
    }
    if (!segundosPendientes) return notificar('Temporizador', 'Elegí al menos un segundo.', false);
    fin = Date.now() + segundosPendientes * 1000;
    porId('restante').hidden = false;
    porId('duracionTimer').hidden = true;
    porId('iniciarTimer').textContent = 'Pausar';
    porId('iniciarTimer').classList.add('pausar');
    intervaloTimer = setInterval(contar, 180);
    contar();
};

// 7. Calculadora. Se opera de a dos números.
let numero = '0';
let anterior = 0;
let operacion = '';
let reemplazar = false;
const operaciones = ['+', '−', '×', '÷'];

function resolver(a, op, b) {
    if (op === '+') return a + b;
    if (op === '−') return a - b;
    if (op === '×') return a * b;
    if (op === '÷') return a / b;
    return b;
}

function formatearResultado(valor) {
    if (!Number.isFinite(valor)) return 'Error';
    const redondeado = Number(valor.toPrecision(10));
    if (String(redondeado).length > 11) return redondeado.toExponential(4);
    return String(redondeado);
}
function calcular(tecla) {
    if (tecla === 'AC' || numero === 'Error') {
        numero = '0';
        anterior = 0;
        operacion = '';
        reemplazar = false;
    }
    if (/^[0-9]$/.test(tecla)) {
        if (reemplazar || numero === '0') numero = '';
        if (numero.length < 10) numero += tecla;
        reemplazar = false;
    } else if (tecla === ',') {
        if (reemplazar) numero = '0';
        if (!numero.includes('.') && !numero.includes('e')) numero += '.';
        reemplazar = false;
    } else if (tecla === '±') {
        numero = String(-Number(numero));
    } else if (tecla === '%') {
        let base = 1;
        if (operacion === '+' || operacion === '−') base = anterior;
        numero = formatearResultado(base * Number(numero) / 100);
    } else if (tecla === 'Backspace' && !reemplazar) {
        numero = numero.slice(0, -1);
        if (!numero || numero === '-') numero = '0';
    } else if (operaciones.includes(tecla) || tecla === '=') {
        if (operacion && !reemplazar) numero = formatearResultado(resolver(anterior, operacion, Number(numero)));
        anterior = Number(numero);
        operacion = tecla === '=' ? '' : tecla;
        reemplazar = true;
    }
    const resultado = porId('resultado');
    resultado.textContent = numero.replace('.', ',');
    resultado.style.fontSize = Math.min(7.42, 49 / numero.length) + 'em';
    for (const boton of todos('#teclasCalc .operador')) {
        boton.classList.toggle('activo', boton.textContent === operacion && reemplazar);
    }
}
for (const tecla of ['AC','±','%','÷','7','8','9','×','4','5','6','−','1','2','3','+','0',',','=']) {
    const boton = document.createElement('button');
    boton.textContent = tecla;
    if (operaciones.includes(tecla) || tecla === '=') boton.className = 'operador';
    if (tecla === '0') boton.className = 'cero';
    boton.onclick = () => calcular(tecla);
    porId('teclasCalc').append(boton);
}

// 8. Notas. El navegador guarda el contenido en este dispositivo.
const notas = leer('notas', []);
let notaAbierta = -1;

function mostrarNotas() {
    const lista = porId('misNotas');
    lista.replaceChildren();
    const busqueda = porId('buscarNota').value.toLowerCase();
    notas.forEach((nota, i) => {
        if (!nota.toLowerCase().includes(busqueda)) return;
        const boton = document.createElement('button');
        boton.textContent = nota.trim().split('\n')[0];
        boton.onclick = () => abrirNota(i);
        lista.append(boton);
    });
    if (!lista.children.length) {
        const mensaje = document.createElement('p');
        mensaje.textContent = busqueda ? 'Sin resultados.' : 'Tocá Nueva para escribir tu primera nota.';
        lista.append(mensaje);
    }
}
function abrirNota(i) {
    notaAbierta = i;
    porId('listaNotas').hidden = true;
    porId('editor').hidden = false;
    porId('textoNota').value = notas[i] || '';
    porId('estadoNota').textContent = '';
    porId('eliminarNota').hidden = i === -1;
    porId('textoNota').focus();
}
function cerrarNota() {
    if (notaAbierta >= 0 && !notas[notaAbierta].trim()) {
        notas.splice(notaAbierta, 1);
        guardar('notas', notas);
    }
    notaAbierta = -1;
    porId('listaNotas').hidden = false;
    porId('editor').hidden = true;
    porId('buscarNota').value = '';
    mostrarNotas();
}
porId('textoNota').oninput = () => {
    if (notaAbierta === -1) {
        notas.unshift('');
        notaAbierta = 0;
        porId('eliminarNota').hidden = false;
    }
    notas[notaAbierta] = porId('textoNota').value;
    const guardada = guardar('notas', notas);
    porId('estadoNota').textContent = guardada ? 'Guardada en este navegador' : 'Disponible solo durante esta sesión';
};
porId('nuevaNota').onclick = () => abrirNota(-1);
porId('buscarNota').oninput = mostrarNotas;
porId('guardarNota').onclick = cerrarNota;
porId('volverNotas').onclick = cerrarNota;
porId('eliminarNota').onclick = () => {
    if (notaAbierta < 0 || !confirm('¿Eliminar esta nota?')) return;
    notas.splice(notaAbierta, 1);
    notaAbierta = -1;
    guardar('notas', notas);
    cerrarNota();
};

// 9. Cámara y fotos. Se puede probar la app sin dar acceso a la cámara real.
const fotos = canciones.slice(0,3).map(cancion => cancion.portada);
const video = porId('video');
const escena = porId('escena');
let fotosAlBloquear = fotos.length;
let paisaje = 0;
let frontal = false;
let origenFoto = 'fotos';
let solicitudCamara = 0;

function detenerCamara() {
    solicitudCamara++;
    if (video.srcObject) {
        for (const pista of video.srcObject.getTracks()) pista.stop();
        video.srcObject = null;
    }
    video.hidden = true;
    escena.hidden = false;
    porId('tipoCamara').textContent = 'FOTO · DEMO';
    porId('usarCamara').textContent = 'Usar mi cámara';
}

async function usarCamara() {
    detenerCamara();
    const solicitud = solicitudCamara;
    try {
        const flujo = await navigator.mediaDevices.getUserMedia({
            video: { facingMode: frontal ? 'user' : 'environment' }
        });
        if (vista !== 'camara' || solicitud !== solicitudCamara) {
            for (const pista of flujo.getTracks()) pista.stop();
            return;
        }
        video.srcObject = flujo;
        video.hidden = false;
        escena.hidden = true;
        porId('usarCamara').textContent = 'Volver a demo';
        porId('tipoCamara').textContent = 'FOTO';
    } catch (error) {
        if (vista === 'camara') notificar('Cámara', 'Cámara no disponible. Podés usar los paisajes de prueba.', false);
    }
}
porId('usarCamara').onclick = () => {
    if (video.srcObject) detenerCamara();
    else usarCamara();
};
porId('girarCamara').onclick = () => {
    if (video.srcObject) {
        frontal = !frontal;
        usarCamara();
    } else {
        paisaje = (paisaje + 1) % 3;
        escena.src = canciones[paisaje].portada;
    }
};
porId('salirCamara').onclick = volver;
porId('capturar').onclick = () => {
    let foto = canciones[paisaje].portada;
    if (video.srcObject) {
        if (!video.videoWidth) return;
        const lienzo = document.createElement('canvas');
        lienzo.width = video.videoWidth;
        lienzo.height = video.videoHeight;
        lienzo.getContext('2d').drawImage(video, 0, 0);
        foto = lienzo.toDataURL('image/jpeg', .87);
    }
    fotos.unshift(foto);
    porId('ultimaFoto').disabled = false;
    document.querySelector('#ultimaFoto img').src = foto;
    porId('flash').classList.add('activo');
    setTimeout(() => porId('flash').classList.remove('activo'), 370);
};
function abrirFoto(foto) {
    origenFoto = vista;
    cambiarVista('detalleFoto');
    porId('fotoGrande').src = foto;
    porId('descargarFoto').href = foto;
    porId('descargarFoto').download = foto.startsWith('data:') ? 'foto.jpg' : 'paisaje.svg';
}
porId('ultimaFoto').onclick = () => abrirFoto(fotos[0]);
porId('volverFoto').onclick = () => cambiarVista(origenFoto);

function mostrarFotos() {
    porId('galeria').replaceChildren();
    fotos.forEach((foto, indiceFoto) => {
        const boton = document.createElement('button');
        const imagen = document.createElement('img');
        imagen.src = foto;
        imagen.alt = 'Foto ' + (indiceFoto + 1);
        boton.append(imagen);
        boton.onclick = () => abrirFoto(foto);
        porId('galeria').append(boton);
    });
}
document.addEventListener('visibilitychange', () => {
    if (document.hidden) detenerCamara();
    else actualizarHora();
});

// 10. Deslizar con mouse o dedo y atajos de teclado
pantalla.addEventListener('dragstart', evento => evento.preventDefault());
let gesto = null;
let omitirClic = false;
pantalla.addEventListener('pointerdown', evento => {
    gesto = null;
    if (apagado || evento.target.closest('input, textarea, .scroll')) return;
    const limites = pantalla.getBoundingClientRect();
    gesto = {
        x: evento.clientX,
        y: evento.clientY,
        arriba: evento.clientY < limites.top + limites.height * .17,
        abajo: evento.clientY > limites.bottom - limites.height * .16
    };
});
pantalla.addEventListener('pointercancel', () => gesto = null);
document.addEventListener('pointerup', evento => {
    if (!gesto) return;
    const distancia = evento.clientY - gesto.y;
    const vertical = Math.abs(distancia) > Math.abs(evento.clientX - gesto.x);
    if (vertical && Math.abs(distancia) > 35) {
        if (distancia < 0 && (!panel.hidden || vista === 'bloqueo' || gesto.abajo)) volver();
        else if (distancia > 0 && gesto.arriba) abrirPanel();
        else if (distancia > 0 && vista === 'clave') cambiarVista('bloqueo');
        omitirClic = true;
        setTimeout(() => omitirClic = false, 120);
    }
    gesto = null;
});
pantalla.addEventListener('click', evento => {
    if (omitirClic) evento.stopPropagation();
}, true);

document.addEventListener('keydown', evento => {
    const tecla = evento.key;
    if (guia.open) return;
    if (evento.ctrlKey || evento.altKey || evento.metaKey) return;
    if (evento.target.matches('textarea, input:not([type=range])') && tecla !== 'Escape') return;
    if (evento.target.matches('input[type=range]') && tecla.startsWith('Arrow')) return;
    if (tecla.toLowerCase() === 'p') return bloquear();
    if (apagado) return;
    if (tecla === 'Escape') {
        if (!porId('notificacion').hidden) porId('notificacion').hidden = true;
        else if (vista !== 'bloqueo' || !panel.hidden || isla.classList.contains('abierta')) volver();
        return;
    }
    if (tecla.toLowerCase() === 'c') return panel.hidden ? abrirPanel() : cerrarPanel();
    if (tecla.toLowerCase() === 'm') return alternar('silencio');
    if (tecla === 'ArrowUp' || tecla === 'ArrowDown') {
        evento.preventDefault();
        cambiarVolumen(volumen + (tecla === 'ArrowUp' ? 5 : -5), true);
        return;
    }
    if (tecla === ' ' && (!evento.target.matches('button:focus-visible') || evento.target.matches('.play'))) {
        evento.preventDefault();
        return pausaPlay();
    }
    if (!panel.hidden || isla.classList.contains('abierta')) return;
    if (vista === 'bloqueo' && /^[0-9]$/.test(tecla)) cambiarVista('clave');
    if (vista === 'clave') {
        if (/^[0-9]$/.test(tecla)) marcar(tecla);
        if (tecla === 'Backspace') porId('cancelarPin').click();
    }
    if (vista === 'calculadora') {
        const atajos = { Enter:'=', '/':'÷', '*':'×', '-':'−', '.':',' };
        const valor = atajos[tecla] || tecla;
        if (/^[0-9+−×÷=,%]$/.test(valor) || valor === 'Backspace') {
            evento.preventDefault();
            calcular(valor);
        }
    }
});
