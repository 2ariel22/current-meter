import React from 'react';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  Filler
} from 'chart.js';
import { Line } from 'react-chartjs-2';

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  Filler
);

const WaveformChart = ({ sensorData, sensorNumber }) => {
  // Generar datos para las formas de onda senoidales
  const generateWaveformData = () => {
    if (!sensorData.voltage || !sensorData.frequency) {
      return { voltage: [], current: [], time: [] };
    }

    const frequency = sensorData.frequency;
    const period = 1 / frequency;
    const timePoints = [];
    const voltageWave = [];
    const currentWave = [];

    // Generar 2 ciclos completos
    for (let i = 0; i <= 200; i++) {
      const t = (i / 200) * (2 * period);
      timePoints.push(t * 1000); // Convertir a milisegundos

      // Voltaje senoidal
      const V_max = sensorData.voltage * Math.sqrt(2);
      voltageWave.push(V_max * Math.sin(2 * Math.PI * frequency * t));

      // Corriente senoidal con desfase
      if (sensorData.current > 0) {
        const I_max = sensorData.current * Math.sqrt(2);
        const phi_rad = (sensorData.phase_angle * Math.PI) / 180;
        currentWave.push(I_max * Math.sin(2 * Math.PI * frequency * t - phi_rad));
      } else {
        currentWave.push(0);
      }
    }

    return { voltage: voltageWave, current: currentWave, time: timePoints };
  };

  const waveformData = generateWaveformData();

  const data = {
    labels: waveformData.time,
    datasets: [
      {
        label: 'Voltaje (V)',
        data: waveformData.voltage,
        borderColor: 'rgb(59, 130, 246)',
        backgroundColor: 'rgba(59, 130, 246, 0.1)',
        borderWidth: 2,
        fill: false,
        tension: 0.1,
        yAxisID: 'y'
      },
      {
        label: 'Corriente (A)',
        data: waveformData.current,
        borderColor: 'rgb(239, 68, 68)',
        backgroundColor: 'rgba(239, 68, 68, 0.1)',
        borderWidth: 2,
        fill: false,
        tension: 0.1,
        yAxisID: 'y1'
      }
    ]
  };

  const options = {
    responsive: true,
    interaction: {
      mode: 'index',
      intersect: false,
    },
    plugins: {
      title: {
        display: true,
        text: `Sensor ${sensorNumber} - Voltaje y Corriente | φ = ${sensorData.phase_angle?.toFixed(1)}°`,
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
      x: {
        display: true,
        title: {
          display: true,
          text: 'Tiempo (ms)'
        },
        grid: {
          color: 'rgba(0, 0, 0, 0.1)'
        }
      },
      y: {
        type: 'linear',
        display: true,
        position: 'left',
        title: {
          display: true,
          text: 'Voltaje (V)',
          color: 'rgb(59, 130, 246)'
        },
        grid: {
          color: 'rgba(59, 130, 246, 0.1)'
        },
        ticks: {
          color: 'rgb(59, 130, 246)'
        }
      },
      y1: {
        type: 'linear',
        display: true,
        position: 'right',
        title: {
          display: true,
          text: 'Corriente (A)',
          color: 'rgb(239, 68, 68)'
        },
        grid: {
          drawOnChartArea: false,
        },
        ticks: {
          color: 'rgb(239, 68, 68)'
        }
      }
    }
  };

  return (
    <div className="waveform-chart">
      <Line data={data} options={options} />
    </div>
  );
};

export default WaveformChart;
