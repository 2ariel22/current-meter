#!/usr/bin/env node

// Script de prueba para verificar la configuración del Monitor PZEM004T

const config = require('./config');

console.log('🧪 Verificando configuración del Monitor PZEM004T...\n');

// Verificar Node.js
console.log('📋 Información del sistema:');
console.log(`   Node.js: ${process.version}`);
console.log(`   Plataforma: ${process.platform}`);
console.log(`   Arquitectura: ${process.arch}\n`);

// Verificar dependencias
console.log('📦 Verificando dependencias:');
const dependencies = [
  'express',
  'socket.io',
  'cors',
  'serialport',
  '@serialport/parser-readline',
  'chart.js',
  'react-chartjs-2',
  'socket.io-client',
  'concurrently'
];

let allDependenciesOk = true;

dependencies.forEach(dep => {
  try {
    require(dep);
    console.log(`   ✅ ${dep}`);
  } catch (error) {
    console.log(`   ❌ ${dep} - NO INSTALADO`);
    allDependenciesOk = false;
  }
});

if (!allDependenciesOk) {
  console.log('\n❌ Faltan dependencias. Ejecuta: npm install');
  process.exit(1);
}

console.log('\n✅ Todas las dependencias están instaladas');

// Verificar configuración
console.log('\n⚙️  Verificando configuración:');
console.log(`   Puerto Serial: ${config.PUERTO_SERIAL}`);
console.log(`   Velocidad: ${config.BAUDRATE} baudios`);
console.log(`   Puerto Servidor: ${config.PORT}`);
console.log(`   Entorno: ${config.NODE_ENV}`);

// Verificar archivos del proyecto
console.log('\n📁 Verificando archivos del proyecto:');
const fs = require('fs');
const path = require('path');

const requiredFiles = [
  'server.js',
  'start-server.js',
  'config.js',
  'package.json',
  'src/App.jsx',
  'src/hooks/useSensorData.js',
  'src/components/WaveformChart.jsx',
  'src/components/PhasorDiagram.jsx',
  'src/components/PowerFactorChart.jsx',
  'src/components/HarmonicAnalysis.jsx'
];

let allFilesOk = true;

requiredFiles.forEach(file => {
  if (fs.existsSync(path.join(__dirname, file))) {
    console.log(`   ✅ ${file}`);
  } else {
    console.log(`   ❌ ${file} - NO ENCONTRADO`);
    allFilesOk = false;
  }
});

if (!allFilesOk) {
  console.log('\n❌ Faltan archivos del proyecto');
  process.exit(1);
}

console.log('\n✅ Todos los archivos están presentes');

// Verificar puertos disponibles
console.log('\n🔌 Verificando puertos seriales disponibles:');
const SerialPort = require('serialport');

SerialPort.list().then(puertos => {
  if (puertos.length === 0) {
    console.log('   ⚠️  No se encontraron puertos seriales');
  } else {
    puertos.forEach(puerto => {
      const isTarget = puerto.path === config.PUERTO_SERIAL;
      const status = isTarget ? '🎯' : '📡';
      console.log(`   ${status} ${puerto.path} - ${puerto.manufacturer || 'Desconocido'}`);
    });
  }

  // Verificar si el puerto configurado está disponible
  const puertoConfigurado = puertos.find(p => p.path === config.PUERTO_SERIAL);
  if (!puertoConfigurado) {
    console.log(`\n⚠️  El puerto configurado (${config.PUERTO_SERIAL}) no está disponible`);
    console.log('   Considera cambiar la configuración en config.js');
  } else {
    console.log(`\n✅ Puerto configurado (${config.PUERTO_SERIAL}) está disponible`);
  }

  // Resumen final
  console.log('\n🎉 Verificación completada');
  console.log('\n📋 Próximos pasos:');
  console.log('   1. Conecta tu Arduino con los sensores PZEM004T');
  console.log('   2. Carga el código Arduino (ver ARDUINO_INSTRUCTIONS.md)');
  console.log('   3. Ejecuta: npm start');
  console.log('   4. Abre http://localhost:5173 en tu navegador');
  console.log('\n🚀 ¡Todo listo para el monitoreo en tiempo real!');

}).catch(error => {
  console.log('   ❌ Error al listar puertos:', error.message);
  console.log('\n⚠️  Verificación completada con advertencias');
});
