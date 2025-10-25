// Configuración del servidor WebSocket para Monitor PZEM004T
const config = {
  // Puerto serial del Arduino (ajusta según tu configuración)
  PUERTO_SERIAL: 'COM3',
  
  // Velocidad de baudios del puerto serial
  BAUDRATE: 115200,
  
  // Puerto del servidor WebSocket
  PORT: 3001,
  
  // Entorno de desarrollo
  NODE_ENV: 'development',
  
  // Configuración de reconexión
  RECONNECT_DELAY: 5000, // 5 segundos
  DATA_TIMEOUT: 30000,   // 30 segundos
  
  // Configuración de logging
  LOG_INTERVAL: 10,      // Mostrar log cada 10 datos recibidos
};

module.exports = config;
