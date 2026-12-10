---

### 2. `README.md` para el Detector en Tiempo Real de Perros y Gatos

*(Nota: en el enlace de abajo he puesto `Detector_Perros_Gatos` como nombre del repo; si le pusiste otro nombre al subirlo a GitHub, cambia solo esa última palabra en la URL).*

```markdown
# 🐶🐱 Detector IA en Tiempo Real: Perro o Gato

![Python](https://img.shields.io/badge/Python-3776AB?style=for-the-badge&logo=python&logoColor=white)
![TensorFlow](https://img.shields.io/badge/TensorFlow-FF6F00?style=for-the-badge&logo=tensorflow&logoColor=white)
![TensorFlow.js](https://img.shields.io/badge/TensorFlow.js-FF6F00?style=for-the-badge&logo=tensorflow&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black)
![WebRTC](https://img.shields.io/badge/Camera_API-333333?style=for-the-badge&logo=webrtc&logoColor=white)

Aplicación web de visión artificial que analiza en tiempo real el vídeo de la cámara del móvil (o fotografías estáticas) para clasificar si lo que está enfocando es un **perro** o un **gato**. La red neuronal corre íntegramente en el dispositivo del usuario mediante TensorFlow.js.

🚀 **[Probar aplicación en vivo](https://sergigonzalezjarillo-hue.github.io/Detector_Perros_Gatos/)**

---

## ✨ Características principales

- **Detección en vivo por cámara:** Captura continua fotograma a fotograma utilizando la cámara trasera o frontal del teléfono.
- **Modo fotografía:** Opción para analizar imágenes almacenadas en galería sin necesidad de cámara activa.
- **Medidor de confianza dinámico:** Barras de porcentaje en tiempo real con umbral de incertidumbre cuando la red no tiene una predicción clara.
- **100 % Privado y sin Backend:** El vídeo de la cámara nunca sale del navegador; todo el cálculo ocurre en local.

---

## 🧠 Arquitectura y funcionamiento técnico

1. **Entrenamiento del modelo (Python + TensorFlow/Keras):**
   - Red Neuronal Convolucional de **4 bloques convolucionales** (`Conv2D` + `MaxPooling2D`), regularización `Dropout(0.5)` y capa de salida binaria con activación `sigmoid`.
   - Entrenada en Google Colab con **~25.000 imágenes reales a color (`100×100×3` RGB)** aplicando *Data Augmentation* (volteo horizontal aleatorio y variación de brillo) para mejorar la generalización frente a distintas condiciones de luz.

2. **Captura de vídeo y preprocesado (JavaScript):**
   - Acceso al hardware de cámara mediante `navigator.mediaDevices.getUserMedia` (`facingMode: "environment"` / `"user"`).
   - Recorte cuadrado centrado de cada fotograma a `100×100` px para evitar deformaciones de aspecto antes de construir el tensor `[1, 100, 100, 3]`.

3. **Bucle de inferencia optimizado:**
   - Ejecución sincronizada con el refresco de pantalla mediante `requestAnimationFrame` y limpieza automática de memoria WebGL con `tf.tidy()`.

---

## 📂 Estructura del proyecto

```text
Detector_Perros_Gatos/
├── modelo_web/
│   ├── model.json              # Arquitectura CNN exportada
│   └── group1-shard1of1.bin    # Pesos binarios del modelo
├── index.html                  # Visor de cámara y controles
├── styles.css                  # Diseño mobile-first y guía de encuadre
├── app.js                      # Gestión de cámara, preprocesado e inferencia
└── README.md
