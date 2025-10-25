import React from 'react';
import { useSensorData } from './hooks/useSensorData';
import WaveformChart from './components/WaveformChart';
import PhasorDiagram from './components/PhasorDiagram';
import PowerFactorChart from './components/PowerFactorChart';
import HarmonicAnalysis from './components/HarmonicAnalysis';
import ConnectionDiagnostic from './components/ConnectionDiagnostic';
import './App.css';

function App() {
  const { sensor1Data, sensor2Data, isConnected, error } = useSensorData();

  return (
    <div className="app">
      <header className="app-header">
        <h1>Monitor PZEM004T - Análisis en Tiempo Real</h1>
        <div className="connection-status">
          <div className={`status-indicator ${isConnected ? 'connected' : 'disconnected'}`}>
            <div className="status-dot"></div>
            <span>{isConnected ? 'Conectado' : 'Desconectado'}</span>
          </div>
          {error && <div className="error-message">{error}</div>}
        </div>
      </header>

      <main className="app-main">
        {/* Sensor 1 */}
        <section className="sensor-section">
          <h2 className="sensor-title">Sensor 1</h2>
          <div className="sensor-grid">
            <div className="chart-container">
              <WaveformChart sensorData={sensor1Data} sensorNumber={1} />
            </div>
            <div className="chart-container">
              <PhasorDiagram sensorData={sensor1Data} sensorNumber={1} />
            </div>
            <div className="chart-container">
              <PowerFactorChart sensorData={sensor1Data} sensorNumber={1} />
            </div>
            <div className="chart-container">
              <HarmonicAnalysis sensorData={sensor1Data} sensorNumber={1} />
            </div>
          </div>
        </section>

        {/* Sensor 2 */}
        <section className="sensor-section">
          <h2 className="sensor-title">Sensor 2</h2>
          <div className="sensor-grid">
            <div className="chart-container">
              <WaveformChart sensorData={sensor2Data} sensorNumber={2} />
            </div>
            <div className="chart-container">
              <PhasorDiagram sensorData={sensor2Data} sensorNumber={2} />
            </div>
            <div className="chart-container">
              <PowerFactorChart sensorData={sensor2Data} sensorNumber={2} />
            </div>
            <div className="chart-container">
              <HarmonicAnalysis sensorData={sensor2Data} sensorNumber={2} />
            </div>
          </div>
        </section>

        {/* Diagnóstico de conexión */}
        <section className="diagnostic-section">
          <ConnectionDiagnostic />
        </section>

        {/* Resumen de datos */}
        <section className="summary-section">
          <h2>Resumen de Datos</h2>
          <div className="summary-grid">
            <div className="summary-card">
              <h3>Sensor 1</h3>
              <div className="summary-data">
                <div className="data-item">
                  <span className="label">Voltaje:</span>
                  <span className="value">{sensor1Data.voltage?.toFixed(1)} V</span>
                </div>
                <div className="data-item">
                  <span className="label">Corriente:</span>
                  <span className="value">{sensor1Data.current?.toFixed(2)} A</span>
                </div>
                <div className="data-item">
                  <span className="label">Potencia:</span>
                  <span className="value">{sensor1Data.power?.toFixed(1)} W</span>
                </div>
                <div className="data-item">
                  <span className="label">Factor de Potencia:</span>
                  <span className="value">{sensor1Data.power_factor?.toFixed(3)}</span>
                </div>
                <div className="data-item">
                  <span className="label">Frecuencia:</span>
                  <span className="value">{sensor1Data.frequency?.toFixed(1)} Hz</span>
                </div>
                <div className="data-item">
                  <span className="label">Ángulo de Fase:</span>
                  <span className="value">{sensor1Data.phase_angle?.toFixed(1)}°</span>
                </div>
              </div>
            </div>

            <div className="summary-card">
              <h3>Sensor 2</h3>
              <div className="summary-data">
                <div className="data-item">
                  <span className="label">Voltaje:</span>
                  <span className="value">{sensor2Data.voltage?.toFixed(1)} V</span>
                </div>
                <div className="data-item">
                  <span className="label">Corriente:</span>
                  <span className="value">{sensor2Data.current?.toFixed(2)} A</span>
                </div>
                <div className="data-item">
                  <span className="label">Potencia:</span>
                  <span className="value">{sensor2Data.power?.toFixed(1)} W</span>
                </div>
                <div className="data-item">
                  <span className="label">Factor de Potencia:</span>
                  <span className="value">{sensor2Data.power_factor?.toFixed(3)}</span>
                </div>
                <div className="data-item">
                  <span className="label">Frecuencia:</span>
                  <span className="value">{sensor2Data.frequency?.toFixed(1)} Hz</span>
                </div>
                <div className="data-item">
                  <span className="label">Ángulo de Fase:</span>
                  <span className="value">{sensor2Data.phase_angle?.toFixed(1)}°</span>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="app-footer">
        <p>Monitor PZEM004T - Análisis de Calidad de Energía en Tiempo Real</p>
      </footer>
    </div>
  );
}

export default App;