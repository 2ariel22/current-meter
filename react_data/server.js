const express = require('express');
const http = require('http');
const socketIo = require('socket.io');
const cors = require('cors');
const SerialPort = require('serialport');
const Readline = require('@serialport/parser-readline');

const app = express();
const server = http.createServer(app);
const io = socketIo(server, {
  cors: {
    origin: ["http://localhost:5173", "http://127.0.0.1:5173"],
    methods: ["GET", "POST"]
  }
});

app.use(cors());

// Configuración del puerto serial (ajusta según tu configuración)
const PUERTO_SERIAL = process.env.PUERTO_SERIAL || 'COM3';
const BAUDRATE = parseInt(process.env.BAUDRATE) || 115200;

let puertoSerial = null;
let parser = null;
let datosRecibidos = 0;
let ultimaActualizacion = Date.now();

// Función para conectar al puerto serial
function conectarSerial() {
  try {
    console.log(`🔌 Intentando conectar al puerto ${PUERTO_SERIAL} a ${BAUDRATE} baudios...`);
    
    puertoSerial = new SerialPort(PUERTO_SERIAL, { 
      baudRate: BAUDRATE,
      autoOpen: false
    });
    
    puertoSerial.open((err) => {
      if (err) {
        console.error(`❌ Error al abrir puerto serial: ${err.message}`);
        console.log('💡 Sugerencias:');
        console.log('   - Verifica que el Arduino esté conectado');
        console.log('   - Comprueba que el puerto COM sea correcto');
        console.log('   - Cierra otras aplicaciones que usen el puerto');
        return;
      }
      
      console.log(`✅ Conectado exitosamente al puerto ${PUERTO_SERIAL}`);
      
      parser = puertoSerial.pipe(new Readline({ delimiter: '\n' }));
      
      // Escuchar datos del Arduino
      parser.on('data', (data) => {
        try {
          // Limpiar la línea de datos
          const linea = data.trim();
          
          // Verificar si es un JSON válido
          if (linea.startsWith('{') && linea.endsWith('}')) {
            const datosSensor = JSON.parse(linea);
            
            // Validar estructura básica del JSON
            if (datosSensor.sensor && typeof datosSensor.voltage === 'number') {
              // Enviar datos a todos los clientes conectados
              io.emit('datosSensor', datosSensor);
              
              datosRecibidos++;
              ultimaActualizacion = Date.now();
              
              if (datosRecibidos % 10 === 0) {
                console.log(`📊 Datos recibidos: ${datosRecibidos} | Sensor ${datosSensor.sensor}: V=${datosSensor.voltage?.toFixed(1)}V, I=${datosSensor.current?.toFixed(2)}A`);
              }
            } else {
              console.warn('⚠️  JSON recibido no tiene la estructura esperada:', linea);
            }
          }
        } catch (error) {
          console.error('❌ Error al procesar datos:', error.message);
          console.log('📝 Datos recibidos:', data);
        }
      });
    });
    
    puertoSerial.on('error', (err) => {
      console.error('❌ Error en puerto serial:', err.message);
    });
    
    puertoSerial.on('close', () => {
      console.log('🔌 Puerto serial cerrado');
    });
    
  } catch (error) {
    console.error('❌ Error al crear conexión serial:', error.message);
  }
}

// Función para reconectar automáticamente
function reconectarSerial() {
  if (puertoSerial && puertoSerial.isOpen) {
    puertoSerial.close();
  }
  
  setTimeout(() => {
    console.log('🔄 Intentando reconectar...');
    conectarSerial();
  }, 5000);
}

// Verificar conexión periódicamente
setInterval(() => {
  const tiempoSinDatos = Date.now() - ultimaActualizacion;
  
  if (tiempoSinDatos > 30000) { // 30 segundos sin datos
    console.log('⚠️  No se han recibido datos en los últimos 30 segundos');
    if (!puertoSerial || !puertoSerial.isOpen) {
      reconectarSerial();
    }
  }
}, 10000); // Verificar cada 10 segundos

// Manejar conexiones WebSocket
io.on('connection', (socket) => {
  console.log(`✅ Cliente conectado: ${socket.id}`);
  
  // Enviar estado actual al cliente recién conectado
  socket.emit('estadoServidor', {
    conectado: puertoSerial ? puertoSerial.isOpen : false,
    puertoSerial: PUERTO_SERIAL,
    datosRecibidos: datosRecibidos,
    ultimaActualizacion: ultimaActualizacion
  });
  
  socket.on('disconnect', () => {
    console.log(`❌ Cliente desconectado: ${socket.id}`);
  });
  
  socket.on('solicitarEstado', () => {
    socket.emit('estadoServidor', {
      conectado: puertoSerial ? puertoSerial.isOpen : false,
      puertoSerial: PUERTO_SERIAL,
      datosRecibidos: datosRecibidos,
      ultimaActualizacion: ultimaActualizacion
    });
  });
});

// Endpoint para obtener estado del servidor
app.get('/api/status', (req, res) => {
  res.json({
    status: 'running',
    puertoSerial: PUERTO_SERIAL,
    baudRate: BAUDRATE,
    conectado: puertoSerial ? puertoSerial.isOpen : false,
    datosRecibidos: datosRecibidos,
    ultimaActualizacion: ultimaActualizacion,
    tiempoSinDatos: Date.now() - ultimaActualizacion
  });
});

// Endpoint para obtener lista de puertos disponibles
app.get('/api/puertos', async (req, res) => {
  try {
    const puertos = await SerialPort.list();
    res.json(puertos.map(puerto => ({
      path: puerto.path,
      manufacturer: puerto.manufacturer,
      serialNumber: puerto.serialNumber
    })));
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Conectar al puerto serial al iniciar
conectarSerial();

const PORT = process.env.PORT || 3001;
server.listen(PORT, () => {
  console.log('🚀 Servidor WebSocket iniciado');
  console.log(`📡 Escuchando en puerto ${PORT}`);
  console.log(`🔌 Puerto serial configurado: ${PUERTO_SERIAL}`);
  console.log(`⚡ Velocidad: ${BAUDRATE} baudios`);
  console.log('📊 Esperando datos del Arduino...\n');
});

// Manejo de cierre graceful
process.on('SIGINT', () => {
  console.log('\n🛑 Cerrando servidor...');
  
  if (puertoSerial && puertoSerial.isOpen) {
    puertoSerial.close();
  }
  
  server.close(() => {
    console.log('✅ Servidor cerrado correctamente');
    process.exit(0);
  });
});

// Manejo de errores no capturados
process.on('uncaughtException', (error) => {
  console.error('❌ Error no capturado:', error);
});

process.on('unhandledRejection', (reason, promise) => {
  console.error('❌ Promesa rechazada no manejada:', reason);
});