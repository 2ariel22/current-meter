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
} from 'chart.js';
import { Line } from 'react-chartjs-2';

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend
);

const PowerFactorChart = ({ sensorData, sensorNumber }) => {
  const data = {
    labels: sensorData.history.timestamps || [],
    datasets: [
      {
        label: 'Factor de Potencia',
        data: sensorData.history.power_factor || [],
        borderColor: 'rgb(168, 85, 247)',
        backgroundColor: 'rgba(168, 85, 247, 0.1)',
        borderWidth: 2,
        fill: true,
        tension: 0.1,
        pointRadius: 3,
        pointBackgroundColor: 'rgb(168, 85, 247)'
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
        text: `Sensor ${sensorNumber} - Factor de Potencia | FP = ${sensorData.power_factor?.toFixed(3)}`,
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
          text: 'Muestra'
        },
        grid: {
          color: 'rgba(0, 0, 0, 0.1)'
        }
      },
      y: {
        display: true,
        title: {
          display: true,
          text: 'Factor de Potencia'
        },
        min: 0,
        max: 1.1,
        grid: {
          color: 'rgba(0, 0, 0, 0.1)'
        },
        ticks: {
          callback: function(value) {
            return value.toFixed(2);
          }
        }
      }
    },
    elements: {
      point: {
        radius: 3
      }
    }
  };

  // Agregar líneas de referencia
  const plugins = [
    {
      id: 'referenceLines',
      afterDraw: (chart) => {
        const { ctx, chartArea: { top, bottom, left, right } } = chart;
        
        // Línea de FP ideal (0.9)
        const y90 = chart.scales.y.getPixelForValue(0.9);
        ctx.strokeStyle = 'rgba(34, 197, 94, 0.5)';
        ctx.lineWidth = 2;
        ctx.setLineDash([5, 5]);
        ctx.beginPath();
        ctx.moveTo(left, y90);
        ctx.lineTo(right, y90);
        ctx.stroke();
        
        // Línea de FP bajo (0.7)
        const y70 = chart.scales.y.getPixelForValue(0.7);
        ctx.strokeStyle = 'rgba(249, 115, 22, 0.5)';
        ctx.beginPath();
        ctx.moveTo(left, y70);
        ctx.lineTo(right, y70);
        ctx.stroke();
        
        ctx.setLineDash([]);
      }
    }
  ];

  return (
    <div className="power-factor-chart">
      <Line data={data} options={options} plugins={plugins} />
      <div className="power-factor-analysis">
        <div className="analysis-item">
          <span className="label">FP Actual:</span>
          <span className={`value ${sensorData.power_factor > 0.9 ? 'good' : sensorData.power_factor > 0.7 ? 'warning' : 'bad'}`}>
            {sensorData.power_factor?.toFixed(3)}
          </span>
        </div>
        <div className="analysis-item">
          <span className="label">Estado:</span>
          <span className={`value ${sensorData.power_factor > 0.9 ? 'good' : sensorData.power_factor > 0.7 ? 'warning' : 'bad'}`}>
            {sensorData.power_factor > 0.9 ? 'IDEAL' : sensorData.power_factor > 0.7 ? 'ACEPTABLE' : 'BAJO'}
          </span>
        </div>
      </div>
    </div>
  );
};

export default PowerFactorChart;
