import React from 'react';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
} from 'chart.js';
import { Bar } from 'react-chartjs-2';

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend
);

const HarmonicAnalysis = ({ sensorData, sensorNumber }) => {
  // Simular análisis de armónicos basado en el factor de potencia
  const calculateHarmonics = () => {
    const fp = sensorData.power_factor || 0;
    const frequency = sensorData.frequency || 60;
    
    // Si el FP es muy bajo, hay más distorsión armónica
    const distortionLevel = fp < 0.7 ? 0.5 : fp < 0.85 ? 0.3 : fp < 0.95 ? 0.1 : 0;
    
    const harmonics = {
      fundamental: 100, // Fundamental siempre al 100%
      third: distortionLevel * 30, // 3er armónico
      fifth: distortionLevel * 20, // 5to armónico
      seventh: distortionLevel * 10, // 7mo armónico
      ninth: distortionLevel * 5 // 9no armónico
    };
    
    return harmonics;
  };

  const harmonics = calculateHarmonics();
  
  const data = {
    labels: ['Fund.', '3°', '5°', '7°', '9°'],
    datasets: [
      {
        label: 'Magnitud (%)',
        data: [
          harmonics.fundamental,
          harmonics.third,
          harmonics.fifth,
          harmonics.seventh,
          harmonics.ninth
        ],
        backgroundColor: [
          'rgba(46, 134, 171, 0.8)', // Azul para fundamental
          'rgba(162, 59, 114, 0.8)', // Rosa para armónicos
          'rgba(162, 59, 114, 0.8)',
          'rgba(162, 59, 114, 0.8)',
          'rgba(162, 59, 114, 0.8)'
        ],
        borderColor: [
          'rgb(46, 134, 171)',
          'rgb(162, 59, 114)',
          'rgb(162, 59, 114)',
          'rgb(162, 59, 114)',
          'rgb(162, 59, 114)'
        ],
        borderWidth: 2,
        borderRadius: 4,
        borderSkipped: false,
      }
    ]
  };

  const options = {
    responsive: true,
    plugins: {
      title: {
        display: true,
        text: `Sensor ${sensorNumber} - Análisis de Armónicos`,
        font: {
          size: 14,
          weight: 'bold'
        }
      },
      legend: {
        position: 'top',
      },
      tooltip: {
        callbacks: {
          label: function(context) {
            return `${context.dataset.label}: ${context.parsed.y.toFixed(1)}%`;
          }
        }
      }
    },
    scales: {
      x: {
        display: true,
        title: {
          display: true,
          text: 'Armónico'
        },
        grid: {
          display: false
        }
      },
      y: {
        display: true,
        title: {
          display: true,
          text: 'Magnitud (%)'
        },
        min: 0,
        max: 110,
        grid: {
          color: 'rgba(0, 0, 0, 0.1)'
        },
        ticks: {
          callback: function(value) {
            return value + '%';
          }
        }
      }
    }
  };

  // Determinar tipo de carga basado en los armónicos
  const getLoadType = () => {
    const totalHarmonics = harmonics.third + harmonics.fifth + harmonics.seventh + harmonics.ninth;
    if (totalHarmonics < 5) return 'LINEAL';
    if (totalHarmonics < 15) return 'MAYORMENTE LINEAL';
    if (totalHarmonics < 30) return 'PARCIALMENTE NO LINEAL';
    return 'NO LINEAL';
  };

  const loadType = getLoadType();

  return (
    <div className="harmonic-analysis">
      <Bar data={data} options={options} />
      <div className="harmonic-info">
        <div className="load-type">
          <strong>Tipo de Carga: {loadType}</strong>
        </div>
        <div className="harmonic-details">
          <div className="detail-item">
            <span>Fundamental:</span>
            <span>{harmonics.fundamental.toFixed(1)}%</span>
          </div>
          <div className="detail-item">
            <span>3° Armónico:</span>
            <span>{harmonics.third.toFixed(1)}%</span>
          </div>
          <div className="detail-item">
            <span>5° Armónico:</span>
            <span>{harmonics.fifth.toFixed(1)}%</span>
          </div>
          <div className="detail-item">
            <span>7° Armónico:</span>
            <span>{harmonics.seventh.toFixed(1)}%</span>
          </div>
          <div className="detail-item">
            <span>9° Armónico:</span>
            <span>{harmonics.ninth.toFixed(1)}%</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default HarmonicAnalysis;
