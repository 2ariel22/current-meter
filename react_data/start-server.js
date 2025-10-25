#!/usr/bin/env node

const config = require('./config');

console.log('🚀 Iniciando Monitor PZEM004T...\n');

// Mostrar configuración
console.log('📋 Configuración:');
console.log(`   Puerto Serial: ${config.PUERTO_SERIAL}`);
console.log(`   Velocidad: ${config.BAUDRATE} baudios`);
console.log(`   Puerto Servidor: ${config.PORT}`);
console.log(`   Entorno: ${config.NODE_ENV}\n`);

// Verificar dependencias
try {
  require('serialport');
  require('socket.io');
  require('express');
  require('cors');
  console.log('✅ Todas las dependencias están instaladas\n');
} catch (error) {
  console.error('❌ Error: Faltan dependencias. Ejecuta: npm install');
  process.exit(1);
}

// Iniciar servidor
require('./server');
