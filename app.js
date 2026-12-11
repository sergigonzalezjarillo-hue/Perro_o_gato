const videoCamara = document.getElementById("videoCamara");
const imagenPrevia = document.getElementById("imagenPrevia");
const veredictoTexto = document.getElementById("veredictoTexto");
const botonCambiarCamara = document.getElementById("botonCambiarCamara");
const botonReanudar = document.getElementById("botonReanudar");
const entradaFoto = document.getElementById("entradaFoto");

const barraGato = document.getElementById("barraGato");
const porcentajeGato = document.getElementById("porcentajeGato");
const barraPerro = document.getElementById("barraPerro");
const porcentajePerro = document.getElementById("porcentajePerro");

const TAMANO_MODELO = 128;

const lienzoCaptura = document.createElement("canvas");
lienzoCaptura.width = TAMANO_MODELO;
lienzoCaptura.height = TAMANO_MODELO;
const contextoCaptura = lienzoCaptura.getContext("2d");

let modeloNeuronal = null;
let streamActual = null;
let usarCamaraTrasera = true;
let modoCamaraActivo = true;

async function iniciarAplicacion() {
  try {
    modeloNeuronal = await tf.loadLayersModel("./modelo_web/model.json");
    veredictoTexto.textContent = "Iniciando cámara...";
    await encenderCamara();
    buclePrediccion();
  } catch (error) {
    veredictoTexto.textContent = "Error al cargar el modelo de IA";
    console.error(error);
  }
}

async function encenderCamara() {
  detenerStreamActual();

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
}

function actualizarInterfaz(probPerro) {
  const probGato = 1 - probPerro;
  const pctGato = (probGato * 100).toFixed(1);
  const pctPerro = (probPerro * 100).toFixed(1);

  barraGato.style.width = `${pctGato}%`;
  porcentajeGato.textContent = `${pctGato}%`;

  barraPerro.style.width = `${pctPerro}%`;
  porcentajePerro.textContent = `${pctPerro}%`;

  const confianzaMaxima = Math.max(probGato, probPerro);
  if (confianzaMaxima < 0.65) {
    veredictoTexto.textContent = "🤔 No lo tengo claro...";
  } else if (probPerro >= 0.5) {
    veredictoTexto.textContent = `🐶 Es un PERRO (${pctPerro}%)`;
  } else {
    veredictoTexto.textContent = `🐱 Es un GATO (${pctGato}%)`;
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

  actualizarInterfaz(datos[0]);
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
  detenerStreamActual();
  videoCamara.hidden = true;
  imagenPrevia.hidden = false;
  botonReanudar.hidden = false;

  const urlTemporal = URL.createObjectURL(archivo);
  imagenPrevia.onload = async () => {
    const lado = Math.min(imagenPrevia.naturalWidth, imagenPrevia.naturalHeight);
    const origenX = (imagenPrevia.naturalWidth - lado) / 2;
    const origenY = (imagenPrevia.naturalHeight - lado) / 2;

    contextoCaptura.drawImage(imagenPrevia, origenX, origenY, lado, lado, 0, 0, TAMANO_MODELO, TAMANO_MODELO);
    await predecirDesdeLienzo();
    URL.revokeObjectURL(urlTemporal);
  };
  imagenPrevia.src = urlTemporal;
});

botonReanudar.addEventListener("click", async () => {
  entradaFoto.value = "";
  imagenPrevia.hidden = true;
  botonReanudar.hidden = true;
  videoCamara.hidden = false;
  modoCamaraActivo = true;
  await encenderCamara();
});

iniciarAplicacion();