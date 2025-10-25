const express = require('express');
const http = require('http');
const socketIo = require('socket.io');
const cors = require('cors');

const app = express();
const server = http.createServer(app);
const io = socketIo(server, {
  cors: {
    origin: ["http://localhost:5173", "http://localhost:5174", "http://127.0.0.1:5173"],
    methods: ["GET", "POST"]
  }
});

app.use(cors());
app.use(express.json({ limit: '10mb' }));

// Variables para almacenar datos de sensores
let sensorData = {
  sensor1: null,
  sensor2: null,
  lastUpdate: null,
  deviceInfo: null
};

let datosRecibidos = 0;
let ultimaActualizacion = Date.now();

// Endpoint para recibir datos del Arduino por WiFi
app.post('/api/sensor-data', (req, res) => {
  try {
    const data = req.body;
    console.log('📊 Datos recibidos del ESP32:', JSON.stringify(data, null, 2));
    
    // Validar estructura básica del JSON
    if (!data.sensors || !Array.isArray(data.sensors)) {
      return res.status(400).json({ 
        error: 'Formato de datos inválido',
        expected: 'Debe contener un array "sensors"'
      });
    }
    
    // Procesar datos de cada sensor
    data.sensors.forEach(sensor => {
      if (sensor.sensor === 1) {
        sensorData.sensor1 = {
          ...sensor,
          timestamp: data.timestamp,
          device_id: data.device_id,
          device_ip: data.device_ip
        };
      } else if (sensor.sensor === 2) {
        sensorData.sensor2 = {
          ...sensor,
          timestamp: data.timestamp,
          device_id: data.device_id,
          device_ip: data.device_ip
        };
      }
    });
    
    // Actualizar información del dispositivo
    sensorData.deviceInfo = {
      device_id: data.device_id,
      device_ip: data.device_ip,
      timestamp: data.timestamp
    };
    
    sensorData.lastUpdate = Date.now();
    datosRecibidos++;
    ultimaActualizacion = Date.now();
    
    // Enviar datos a todos los clientes conectados por WebSocket
    io.emit('datosSensor', sensorData);
    
    // Log cada 10 datos recibidos
    if (datosRecibidos % 10 === 0) {
      console.log(`📊 Datos recibidos: ${datosRecibidos}`);
      if (sensorData.sensor1 && sensorData.sensor1.status === 'OK') {
        console.log(`   Sensor 1: V=${sensorData.sensor1.voltage?.toFixed(1)}V, I=${sensorData.sensor1.current?.toFixed(2)}A`);
      }
      if (sensorData.sensor2 && sensorData.sensor2.status === 'OK') {
        console.log(`   Sensor 2: V=${sensorData.sensor2.voltage?.toFixed(1)}V, I=${sensorData.sensor2.current?.toFixed(2)}A`);
      }
    }
    
    // Respuesta exitosa
    res.json({ 
      status: 'success', 
      message: 'Datos recibidos correctamente',
      timestamp: Date.now(),
      sensors_received: data.sensors.length
    });
    
  } catch (error) {
    console.error('❌ Error procesando datos:', error.message);
    res.status(500).json({ 
      error: 'Error interno del servidor',
      message: error.message 
    });
  }
});

// Endpoint para obtener datos actuales
app.get('/api/sensor-data', (req, res) => {
  res.json({
    ...sensorData,
    datosRecibidos: datosRecibidos,
    ultimaActualizacion: ultimaActualizacion,
    tiempoSinDatos: Date.now() - ultimaActualizacion
  });
});

// Endpoint para obtener estado del servidor
app.get('/api/status', (req, res) => {
  res.json({
    status: 'running',
    mode: 'WiFi',
    datosRecibidos: datosRecibidos,
    ultimaActualizacion: ultimaActualizacion,
    tiempoSinDatos: Date.now() - ultimaActualizacion,
    deviceInfo: sensorData.deviceInfo,
    sensors: {
      sensor1: sensorData.sensor1 ? 'connected' : 'disconnected',
      sensor2: sensorData.sensor2 ? 'connected' : 'disconnected'
    }
  });
});

// Manejar conexiones WebSocket
io.on('connection', (socket) => {
  console.log(`✅ Cliente conectado: ${socket.id}`);
  
  // Enviar datos actuales al cliente recién conectado
  if (sensorData.lastUpdate) {
    socket.emit('datosSensor', sensorData);
  }
  
  // Enviar estado actual del servidor
  socket.emit('estadoServidor', {
    conectado: true,
    modo: 'WiFi',
    datosRecibidos: datosRecibidos,
    ultimaActualizacion: ultimaActualizacion,
    deviceInfo: sensorData.deviceInfo
  });
  
  socket.on('disconnect', () => {
    console.log(`❌ Cliente desconectado: ${socket.id}`);
  });
});

const PORT = process.env.PORT || 3001;
server.listen(PORT, () => {
  console.log('🚀 Servidor WebSocket iniciado');
  console.log(`📡 Escuchando en puerto ${PORT}`);
  console.log(`🌐 Modo: WiFi (HTTP POST)`);
  console.log(`📊 Endpoint: http://localhost:${PORT}/api/sensor-data`);
  console.log('📱 Esperando datos del ESP32...\n');
});
