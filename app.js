const videoCamara = document.getElementById("videoCamara");
const imagenPrevia = document.getElementById("imagenPrevia");
const veredictoTexto = document.getElementById("veredictoTexto");
const botonCambiarCamara = document.getElementById("botonCambiarCamara");
const botonReanudar = document.getElementById("botonReanudar");
const entradaFoto = document.getElementById("entradaFoto");
const contenedorBarras = document.getElementById("contenedorBarras");

const TAMANO_MODELO = 128;
const UMBRAL_CONFIANZA = 0.45;
const UMBRAL_HUMANO = 0.40;
const VENTANA_SUAVIZADO = 4;

// Solo estas 8 categorías se dibujan como barras en pantalla (índices 0..7)
const CLASES_ANIMALES = [
  { nombre: "Perro", emoji: "🐶", etiqueta: "Es un PERRO" },
  { nombre: "Gato", emoji: "🐱", etiqueta: "Es un GATO" },
  { nombre: "Ave", emoji: "🐦", etiqueta: "Es un AVE" },
  { nombre: "Pez", emoji: "🐠", etiqueta: "Es un PEZ" },
  { nombre: "Reptil", emoji: "🦎", etiqueta: "Es un REPTIL" },
  { nombre: "Roedor / Conejo", emoji: "🐰", etiqueta: "Es un ROEDOR / CONEJO" },
  { nombre: "Mamífero grande", emoji: "🐴", etiqueta: "Es un MAMÍFERO GRANDE" },
  { nombre: "Insecto / Arácnido", emoji: "🦋", etiqueta: "Es un INSECTO / ARÁCNIDO" }
];

// La 9.ª neurona (índice 8) detecta personas sin aparecer en la lista de animales
const INDICE_HUMANO = 8;
const TOTAL_SALIDAS = 9;

const FRASES_HUMANO = [
  "🙈 ¡No hagas el tonto, que sé que es un humano!",
  "🧑 Buen intento, pero eso es una persona, no un bicho...",
  "🕵️‍♂️ Detector anti-troleos: ¡eso es un humano!",
  "🚫 Animal no encontrado... ¡deja de enfocar a gente!"
];

const lienzoCaptura = document.createElement("canvas");
lienzoCaptura.width = TAMANO_MODELO;
lienzoCaptura.height = TAMANO_MODELO;
const contextoCaptura = lienzoCaptura.getContext("2d", { willReadFrequently: true });

let modeloNeuronal = null;
let streamActual = null;
let usarCamaraTrasera = true;
let modoCamaraActivo = true;
let historialPredicciones = [];
let urlImagenActual = null;
let fraseHumanaActiva = null;
const elementosBarras = [];

function construirPanelBarras() {
  contenedorBarras.innerHTML = "";
  CLASES_ANIMALES.forEach((clase) => {
    const fila = document.createElement("div");
    fila.className = "filaClase";

    const cabecera = document.createElement("div");
    cabecera.className = "etiquetaClase";

    const spanNombre = document.createElement("span");
    spanNombre.textContent = `${clase.emoji} ${clase.nombre}`;

    const spanPorcentaje = document.createElement("span");
    spanPorcentaje.textContent = "0.0%";

    cabecera.append(spanNombre, spanPorcentaje);

    const pista = document.createElement("div");
    pista.className = "pistaBarra";

    const relleno = document.createElement("div");
    relleno.className = "rellenoBarra";

    pista.appendChild(relleno);
    fila.append(cabecera, pista);
    contenedorBarras.appendChild(fila);

    elementosBarras.push({ fila, relleno, spanPorcentaje });
  });
}

async function iniciarAplicacion() {
  construirPanelBarras();

  if (typeof tf === "undefined") {
    veredictoTexto.textContent = "Error: TensorFlow.js no ha cargado";
    return;
  }

  try {
    modeloNeuronal = await tf.loadLayersModel("./modelo_web/model.json?v=4");
  } catch (error) {
    veredictoTexto.textContent = "Error al cargar ./modelo_web/model.json";
    console.error(error);
    return;
  }

  try {
    veredictoTexto.textContent = "Iniciando cámara...";
    await encenderCamara();
    buclePrediccion();
  } catch (error) {
    veredictoTexto.textContent = "Sin cámara detectada (usa 'Probar foto')";
    console.warn(error);
  }
}

async function encenderCamara() {
  detenerStreamActual();
  historialPredicciones = [];
  fraseHumanaActiva = null;

  const restricciones = {
    video: { facingMode: usarCamaraTrasera ? "environment" : "user" },
    audio: false
  };

  try {
    streamActual = await navigator.mediaDevices.getUserMedia(restricciones);
  } catch {
    streamActual = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
  }

  videoCamara.srcObject = streamActual;
  await videoCamara.play();
}

function detenerStreamActual() {
  if (!streamActual) return;
  streamActual.getTracks().forEach((pista) => pista.stop());
  streamActual = null;
  videoCamara.srcObject = null;
}

function calcularPromedioSuavizado(probabilidadesActuales) {
  if (!modoCamaraActivo) {
    return Array.from(probabilidadesActuales);
  }

  historialPredicciones.push(Array.from(probabilidadesActuales));
  if (historialPredicciones.length > VENTANA_SUAVIZADO) {
    historialPredicciones.shift();
  }

  const promedios = new Array(TOTAL_SALIDAS).fill(0);
  for (const muestra of historialPredicciones) {
    for (let i = 0; i < TOTAL_SALIDAS; i++) {
      promedios[i] += muestra[i];
    }
  }
  return promedios.map((suma) => suma / historialPredicciones.length);
}

function actualizarInterfaz(probabilidadesRaw) {
  const probabilidades = calcularPromedioSuavizado(probabilidadesRaw);

  let indiceGanador = 0;
  for (let i = 1; i < probabilidades.length; i++) {
    if (probabilidades[i] > probabilidades[indiceGanador]) {
      indiceGanador = i;
    }
  }

  const probMaxima = probabilidades[indiceGanador];
  const esHumano = indiceGanador === INDICE_HUMANO && probMaxima >= UMBRAL_HUMANO;
  const hayAnimalClaro = !esHumano && probMaxima >= UMBRAL_CONFIANZA;

  // Actualizamos solo las 8 barras visibles de animales
  CLASES_ANIMALES.forEach((_, i) => {
    const pct = (probabilidades[i] * 100).toFixed(1);
    const { fila, relleno, spanPorcentaje } = elementosBarras[i];
    relleno.style.width = `${pct}%`;
    spanPorcentaje.textContent = `${pct}%`;
    fila.classList.toggle("ganadora", hayAnimalClaro && i === indiceGanador);
  });

  if (esHumano) {
    if (!fraseHumanaActiva) {
      const indiceAleatorio = Math.floor(Math.random() * FRASES_HUMANO.length);
      fraseHumanaActiva = FRASES_HUMANO[indiceAleatorio];
    }
    veredictoTexto.textContent = fraseHumanaActiva;
    return;
  }

  fraseHumanaActiva = null;

  if (!hayAnimalClaro) {
    veredictoTexto.textContent = "🤔 No lo tengo claro...";
  } else {
    const ganadora = CLASES_ANIMALES[indiceGanador];
    const pctGanador = (probMaxima * 100).toFixed(1);
    veredictoTexto.textContent = `${ganadora.emoji} ${ganadora.etiqueta} (${pctGanador}%)`;
  }
}

async function predecirDesdeLienzo() {
  if (!modeloNeuronal) return;

  const tensorEntrada = tf.tidy(() => {
    return tf.browser.fromPixels(lienzoCaptura)
      .toFloat()
      .div(127.5)
      .sub(1.0)
      .expandDims(0);
  });

  const prediccion = modeloNeuronal.predict(tensorEntrada);
  const datos = await prediccion.data();

  tensorEntrada.dispose();
  prediccion.dispose();

  actualizarInterfaz(datos);
}

async function buclePrediccion() {
  if (modoCamaraActivo && videoCamara.readyState >= 2) {
    const ancho = videoCamara.videoWidth;
    const alto = videoCamara.videoHeight;
    const lado = Math.min(ancho, alto);
    const origenX = (ancho - lado) / 2;
    const origenY = (alto - lado) / 2;

    contextoCaptura.drawImage(videoCamara, origenX, origenY, lado, lado, 0, 0, TAMANO_MODELO, TAMANO_MODELO);
    await predecirDesdeLienzo();
  }

  requestAnimationFrame(buclePrediccion);
}

botonCambiarCamara.addEventListener("click", async () => {
  usarCamaraTrasera = !usarCamaraTrasera;
  if (modoCamaraActivo) {
    await encenderCamara();
  }
});

entradaFoto.addEventListener("change", (evento) => {
  const archivo = evento.target.files[0];
  if (!archivo) return;

  modoCamaraActivo = false;
  historialPredicciones = [];
  fraseHumanaActiva = null;
  detenerStreamActual();

  videoCamara.hidden = true;
  videoCamara.style.display = "none";

  imagenPrevia.hidden = false;
  imagenPrevia.style.display = "block";

  botonReanudar.hidden = false;
  botonReanudar.style.display = "flex";

  if (urlImagenActual) {
    URL.revokeObjectURL(urlImagenActual);
  }
  urlImagenActual = URL.createObjectURL(archivo);

  imagenPrevia.onload = async () => {
    const lado = Math.min(imagenPrevia.naturalWidth, imagenPrevia.naturalHeight);
    const origenX = (imagenPrevia.naturalWidth - lado) / 2;
    const origenY = (imagenPrevia.naturalHeight - lado) / 2;

    contextoCaptura.drawImage(imagenPrevia, origenX, origenY, lado, lado, 0, 0, TAMANO_MODELO, TAMANO_MODELO);
    await predecirDesdeLienzo();
  };

  imagenPrevia.src = urlImagenActual;
});

botonReanudar.addEventListener("click", async () => {
  entradaFoto.value = "";

  if (urlImagenActual) {
    URL.revokeObjectURL(urlImagenActual);
    urlImagenActual = null;
  }

  imagenPrevia.removeAttribute("src");
  imagenPrevia.hidden = true;
  imagenPrevia.style.display = "none";

  botonReanudar.hidden = true;
  botonReanudar.style.display = "none";

  videoCamara.hidden = false;
  videoCamara.style.display = "block";

  modoCamaraActivo = true;
  await encenderCamara();
});

iniciarAplicacion();