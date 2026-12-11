# 🐶🐱 Detector IA en Tiempo Real: Perro o Gato

![Python](https://img.shields.io/badge/Python-3776AB?style=for-the-badge&logo=python&logoColor=white)
![TensorFlow](https://img.shields.io/badge/TensorFlow-FF6F00?style=for-the-badge&logo=tensorflow&logoColor=white)
![TensorFlow.js](https://img.shields.io/badge/TensorFlow.js-FF6F00?style=for-the-badge&logo=tensorflow&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black)
![HTML5](https://img.shields.io/badge/HTML5-E34F26?style=for-the-badge&logo=html5&logoColor=white)
![CSS3](https://img.shields.io/badge/CSS3-1572B6?style=for-the-badge&logo=css3&logoColor=white)

Aplicación web de visión artificial que analiza en tiempo real el vídeo de la cámara del móvil (o fotografías subidas) para clasificar si lo que está enfocando es un **perro** o un **gato**. Toda la red neuronal se ejecuta **100 % en el navegador del usuario** mediante TensorFlow.js, sin servidores backend ni APIs externas.

🚀 **[Probar aplicación en vivo](https://sergigonzalezjarillo-hue.github.io/Detector_Perros_Gatos/)**

---

## ✨ Funcionalidades principales

- **Detección en vivo por cámara:** Análisis continuo fotograma a fotograma utilizando la cámara trasera o frontal del teléfono con botón de cambio rápido.
- **Modo fotografía:** Permite subir imágenes desde la galería o el ordenador para analizarlas sin necesidad de cámara activa.
- **Medidor de confianza en tiempo real:** Barras de porcentaje dinámicas para cada clase y aviso automático cuando la predicción no supera el umbral de seguridad.
- **Privacidad total (100 % Client-Side):** El flujo de vídeo nunca sale del dispositivo; toda la inferencia ocurre en local acelerada por WebGL.

---

## 🧠 Arquitectura y funcionamiento técnico

1. **Entrenamiento mediante Transfer Learning (Python + TensorFlow/Keras):**
   - Base convolucional **MobileNetV2** preentrenada con ImageNet (congelada como extractor de características), seguida de `GlobalAveragePooling2D`, regularización `Dropout(0.3)` y capa final binaria con activación `sigmoid` (`0` = Gato, `1` = Perro).
   - Entrenada en Google Colab con el dataset **Oxford-IIIT Pets** (**7.390 imágenes de 37 razas** de perros y gatos a `128×128×3` RGB) aplicando *Data Augmentation* (volteo horizontal aleatorio y variación de brillo).

2. **Captura de vídeo y preprocesado en cliente (JavaScript):**
   - Acceso al hardware de cámara mediante `navigator.mediaDevices.getUserMedia` (`facingMode: "environment"` / `"user"`).
   - Recorte cuadrado centrado de cada fotograma a `128×128` px y normalización de píxeles al rango `[-1, 1]` antes de construir el tensor `[1, 128, 128, 3]`.

3. **Bucle de inferencia y gestión de memoria (TensorFlow.js):**
   - Ejecución sincronizada con el refresco de pantalla mediante `requestAnimationFrame` y liberación automática de tensores en GPU con `tf.tidy()` en cada fotograma.

---

## 📂 Estructura del proyecto

```text
Detector_Perros_Gatos/
├── modelo_web/
│   ├── model.json              # Arquitectura MobileNetV2 exportada
│   └── group1-shard1of1.bin    # Pesos binarios en float32
├── index.html                  # Visor de cámara, controles y barras de resultado
├── styles.css                  # Diseño mobile-first y guía visual de encuadre
├── app.js                      # Gestión de cámara, preprocesado e inferencia
└── README.md
```

---

## 💻 Requisitos de ejecución

- **En producción:** Necesita servirse bajo **HTTPS** (como GitHub Pages) para que los navegadores móviles concedan permiso de acceso a la cámara.
- **En local:** Ejecutar mediante un servidor web local (como **Live Server** en Visual Studio Code) en `localhost`.
