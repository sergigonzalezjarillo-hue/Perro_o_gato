# 🐾 Detector IA de Animales en Tiempo Real (8 Categorías)

![Python](https://img.shields.io/badge/Python-3776AB?style=for-the-badge&logo=python&logoColor=white)
![TensorFlow](https://img.shields.io/badge/TensorFlow-FF6F00?style=for-the-badge&logo=tensorflow&logoColor=white)
![TensorFlow.js](https://img.shields.io/badge/TensorFlow.js-FF6F00?style=for-the-badge&logo=tensorflow&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black)
![HTML5](https://img.shields.io/badge/HTML5-E34F26?style=for-the-badge&logo=html5&logoColor=white)
![CSS3](https://img.shields.io/badge/CSS3-1572B6?style=for-the-badge&logo=css3&logoColor=white)

Aplicación web de visión artificial que analiza en tiempo real el vídeo de la cámara del móvil (o fotografías subidas) para clasificar **8 grupos distintos de animales**: 🐶 **Perro**, 🐱 **Gato**, 🐦 **Ave**, 🐠 **Pez**, 🦎 **Reptil**, 🐰 **Roedor / Conejo**, 🐴 **Mamífero grande** y 🦋 **Insecto / Arácnido**. Toda la red neuronal se ejecuta **100 % en el navegador del usuario** mediante TensorFlow.js, sin servidores backend ni APIs externas.

🚀 **[Probar aplicación en vivo](https://sergigonzalezjarillo-hue.github.io/Perro_o_gato/)**

---

## ✨ Funcionalidades principales

- **Clasificación multiclase en vivo:** Análisis continuo fotograma a fotograma con cámara trasera o frontal y botón de cambio rápido.
- **Modo fotografía:** Permite subir imágenes desde la galería o el ordenador para analizarlas sin necesidad de cámara activa.
- **Panel dinámico y suavizado temporal:** Genera las 8 barras de porcentaje en tiempo real aplicando una media móvil de los últimos 4 fotogramas para estabilizar las lecturas y destacar la categoría ganadora cuando supera el umbral de confianza.
- **Privacidad total (100 % Client-Side):** El flujo de vídeo nunca sale del dispositivo; toda la inferencia ocurre en local acelerada por WebGL.

---

## 🧠 Arquitectura y funcionamiento técnico

1. **Entrenamiento mediante Transfer Learning (Python + TensorFlow/Keras):**
   - Base convolucional **MobileNetV2** preentrenada con ImageNet (congelada como extractor de características), seguida de `GlobalAveragePooling2D`, regularización `Dropout(0.3)` y capa final multiclase de **8 neuronas con activación `softmax`** entrenada con `sparse_categorical_crossentropy`.
   - Entrenada en Google Colab con un dataset equilibrado de **~720 imágenes reales verificadas** (`128×128×3` RGB) recopiladas mediante la API de Wikimedia para las 8 categorías, aplicando *Data Augmentation* (volteo horizontal, brillo y contraste).

2. **Captura de vídeo y preprocesado en cliente (JavaScript):**
   - Acceso al hardware de cámara mediante `navigator.mediaDevices.getUserMedia` (`facingMode: "environment"` / `"user"`).
   - Recorte cuadrado centrado de cada fotograma a `128×128` px y normalización de píxeles al rango `[-1, 1]` antes de construir el tensor `[1, 128, 128, 3]`.

3. **Bucle de inferencia y gestión de memoria (TensorFlow.js):**
   - Ejecución sincronizada con el refresco de pantalla mediante `requestAnimationFrame` y liberación automática de tensores en GPU con `tf.tidy()` y `.dispose()` en cada fotograma.

---

## 📂 Estructura del proyecto

```text
Perro_o_gato/
├── modelo_web/
│   ├── model.json              # Arquitectura MobileNetV2 multiclase exportada
│   └── group1-shard1of1.bin    # Pesos binarios en float32
├── index.html                  # Visor de cámara, controles y contenedor dinámico
├── styles.css                  # Diseño mobile-first y guía visual de encuadre
├── app.js                      # Gestión de cámara, suavizado, preprocesado e inferencia
└── README.md
```

---

## 💻 Requisitos de ejecución

- **En producción:** Necesita servirse bajo **HTTPS** (como GitHub Pages) para que los navegadores móviles concedan permiso de acceso a la cámara.
- **En local:** Ejecutar mediante un servidor web local (como **Live Server** en Visual Studio Code) en `localhost`.
