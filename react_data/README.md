# Monitor PZEM004T - Análisis en Tiempo Real

Esta aplicación React permite visualizar en tiempo real los datos de dos sensores PZEM004T conectados a un Arduino, mostrando análisis de calidad de energía similar al script de Python.

## Características

- **Visualización en tiempo real** de datos de dos sensores PZEM004T
- **Gráficas de formas de onda** de voltaje y corriente superpuestas
- **Diagramas fasoriales** para análisis de fase
- **Análisis del factor de potencia** con líneas de referencia
- **Análisis de armónicos** para detectar cargas no lineales
- **Interfaz web moderna** y responsiva
- **Comunicación WebSocket** para datos en tiempo real

## Requisitos

- Node.js (versión 16 o superior)
- Arduino con dos sensores PZEM004T
- Puerto serial disponible (COM3 por defecto)

## Instalación

1. Clona o descarga este proyecto
2. Instala las dependencias:
```bash
npm install
```

## Configuración del Arduino

Asegúrate de que tu código Arduino esté configurado para enviar datos JSON por el puerto serial:

```cpp
// Ejemplo de formato de datos esperado
{
  "sensor": 1,
  "voltage": 220.5,
  "current": 1.25,
  "power": 275.6,
  "apparent_power": 275.6,
  "reactive_power": 0.0,
  "phase_angle": 0.0,
  "energy": 0.123,
  "frequency": 60.0,
  "power_factor": 1.0,
  "timestamp": 12345
}
```

## Configuración del Puerto Serial

Edita el archivo `server.js` y modifica la configuración del puerto serial:

```javascript
const PUERTO_SERIAL = 'COM3'; // Cambia a tu puerto
const BAUDRATE = 115200; // Ajusta según tu configuración
```

## Uso

### Opción 1: Ejecutar servidor y cliente simultáneamente
```bash
npm start
```

### Opción 2: Ejecutar por separado

Terminal 1 (Servidor WebSocket):
```bash
npm run server
```

Terminal 2 (Cliente React):
```bash
npm run dev
```

## Acceso a la Aplicación

Una vez iniciada, la aplicación estará disponible en:
- **Frontend React**: http://localhost:5173
- **Servidor WebSocket**: http://localhost:3001

## Estructura del Proyecto

```
react_data/
├── src/
│   ├── components/
│   │   ├── WaveformChart.jsx      # Gráficas de formas de onda
│   │   ├── PhasorDiagram.jsx      # Diagramas fasoriales
│   │   ├── PowerFactorChart.jsx   # Análisis de factor de potencia
│   │   └── HarmonicAnalysis.jsx   # Análisis de armónicos
│   ├── hooks/
│   │   └── useSensorData.js       # Hook para manejo de datos
│   ├── App.jsx                    # Componente principal
│   ├── App.css                    # Estilos de la aplicación
│   └── main.jsx                   # Punto de entrada
├── server.js                      # Servidor WebSocket
└── package.json                   # Dependencias y scripts
```

## Funcionalidades

### 1. Gráficas de Formas de Onda
- Visualización de voltaje y corriente superpuestas
- Escalas independientes para cada magnitud
- Generación de formas de onda senoidales basadas en los datos reales

### 2. Diagramas Fasoriales
- Representación vectorial de voltaje y corriente
- Indicación del ángulo de fase
- Información numérica de valores instantáneos

### 3. Análisis de Factor de Potencia
- Gráfica temporal del factor de potencia
- Líneas de referencia (FP ideal: 0.9, FP bajo: 0.7)
- Clasificación automática del estado

### 4. Análisis de Armónicos
- Detección de distorsión armónica
- Clasificación del tipo de carga (Lineal/No Lineal)
- Visualización de armónicos principales (3°, 5°, 7°, 9°)

## Solución de Problemas

### Error de conexión al puerto serial
- Verifica que el puerto COM esté correctamente configurado
- Asegúrate de que el Arduino esté conectado y funcionando
- Cierra otras aplicaciones que puedan estar usando el puerto

### No se reciben datos
- Verifica que el Arduino esté enviando datos en formato JSON
- Comprueba la velocidad de baudios (115200 por defecto)
- Revisa la consola del servidor para mensajes de error

### Problemas de visualización
- Refresca la página web
- Verifica que el servidor WebSocket esté ejecutándose
- Revisa la consola del navegador para errores

## Personalización

### Modificar el número de puntos de datos
Edita `src/hooks/useSensorData.js`:
```javascript
const MAX_DATA_POINTS = 50; // Cambia este valor
```

### Ajustar la frecuencia de actualización
Modifica el intervalo en `src/hooks/useSensorData.js`:
```javascript
// Actualización cada 500ms por defecto
```

### Cambiar colores y estilos
Edita `src/App.css` para personalizar la apariencia.

## Contribuciones

Las contribuciones son bienvenidas. Por favor:
1. Fork el proyecto
2. Crea una rama para tu feature
3. Commit tus cambios
4. Push a la rama
5. Abre un Pull Request

## Licencia

Este proyecto está bajo la Licencia MIT.