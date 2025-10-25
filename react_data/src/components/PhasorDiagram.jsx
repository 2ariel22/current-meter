import React from 'react';
import {
  Chart as ChartJS,
  RadialLinearScale,
  PointElement,
  LineElement,
  Filler,
  Tooltip,
  Legend,
} from 'chart.js';
import { Radar } from 'react-chartjs-2';

ChartJS.register(
  RadialLinearScale,
  PointElement,
  LineElement,
  Filler,
  Tooltip,
  Legend
);

const PhasorDiagram = ({ sensorData, sensorNumber }) => {
  // Calcular coordenadas del fasor de voltaje y corriente
  const calculatePhasorData = () => {
    if (!sensorData.voltage || !sensorData.current) {
      return { voltage: [], current: [] };
    }

    const voltage = sensorData.voltage;
    const current = sensorData.current;
    const phaseAngle = sensorData.phase_angle || 0;

    // Voltaje en el eje real (0°)
    const voltageX = voltage;
    const voltageY = 0;

    // Corriente con desfase
    const currentX = current * Math.cos((phaseAngle * Math.PI) / 180);
    const currentY = current * Math.sin((phaseAngle * Math.PI) / 180);

    return {
      voltage: [voltageX, voltageY],
      current: [currentX, currentY]
    };
  };

  const phasorData = calculatePhasorData();

  // Crear datos para el radar chart (simulando un diagrama fasorial)
  const data = {
    labels: ['0°', '30°', '60°', '90°', '120°', '150°', '180°', '210°', '240°', '270°', '300°', '330°'],
    datasets: [
      {
        label: 'Voltaje',
        data: [
          sensorData.voltage || 0, // 0°
          0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0 // Otros ángulos
        ],
        borderColor: 'rgb(59, 130, 246)',
        backgroundColor: 'rgba(59, 130, 246, 0.2)',
        borderWidth: 3,
        pointRadius: 8,
        pointBackgroundColor: 'rgb(59, 130, 246)'
      },
      {
        label: 'Corriente',
        data: [
          phasorData.current[0] || 0, // Componente real
          0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0 // Otros ángulos
        ],
        borderColor: 'rgb(239, 68, 68)',
        backgroundColor: 'rgba(239, 68, 68, 0.2)',
        borderWidth: 3,
        pointRadius: 8,
        pointBackgroundColor: 'rgb(239, 68, 68)'
      }
    ]
  };

  const options = {
    responsive: true,
    plugins: {
      title: {
        display: true,
        text: `Sensor ${sensorNumber} - Diagrama Fasorial`,
        font: {
          size: 14,
          weight: 'bold'
        }
      },
      legend: {
        position: 'top',
      },
    },
    scales: {
      r: {
        angleLines: {
          display: true,
          color: 'rgba(0, 0, 0, 0.1)'
        },
        suggestedMin: 0,
        suggestedMax: Math.max(sensorData.voltage || 0, sensorData.current || 0) * 1.2,
        grid: {
          color: 'rgba(0, 0, 0, 0.1)'
        },
        pointLabels: {
          font: {
            size: 10
          }
        }
      }
    }
  };

  return (
    <div className="phasor-diagram">
      <Radar data={data} options={options} />
      <div className="phasor-info">
        <div className="info-box voltage">
          <strong>V = {sensorData.voltage?.toFixed(1)} V</strong>
        </div>
        <div className="info-box current">
          <strong>I = {sensorData.current?.toFixed(2)} A</strong>
        </div>
        <div className="info-box phase">
          <strong>φ = {sensorData.phase_angle?.toFixed(1)}°</strong>
        </div>
      </div>
    </div>
  );
};

export default PhasorDiagram;
