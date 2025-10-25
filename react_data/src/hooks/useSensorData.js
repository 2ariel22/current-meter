import { useState, useEffect, useRef } from 'react';

const MAX_DATA_POINTS = 50;

export const useSensorData = () => {
  const [sensor1Data, setSensor1Data] = useState({
    voltage: 0,
    current: 0,
    power: 0,
    apparent_power: 0,
    reactive_power: 0,
    phase_angle: 0,
    energy: 0,
    frequency: 60,
    power_factor: 0,
    timestamp: 0,
    history: {
      voltage: [],
      current: [],
      power: [],
      power_factor: [],
      phase_angle: [],
      frequency: [],
      timestamps: []
    }
  });

  const [sensor2Data, setSensor2Data] = useState({
    voltage: 0,
    current: 0,
    power: 0,
    apparent_power: 0,
    reactive_power: 0,
    phase_angle: 0,
    energy: 0,
    frequency: 60,
    power_factor: 0,
    timestamp: 0,
    history: {
      voltage: [],
      current: [],
      power: [],
      power_factor: [],
      phase_angle: [],
      frequency: [],
      timestamps: []
    }
  });

  const [isConnected, setIsConnected] = useState(false);
  const [error, setError] = useState(null);
  const intervalRef = useRef(null);
  const counterRef = useRef(0);

  useEffect(() => {
    // Función para obtener datos de la API
    const fetchData = async () => {
      try {
        const response = await fetch('http://172.16.123.85:8000/api/data');
        if (response.ok) {
          const data = await response.json();
          
          if (data.sensor1) {
            updateSensorData(data.sensor1, setSensor1Data);
          }
          if (data.sensor2) {
            updateSensorData(data.sensor2, setSensor2Data);
          }
          
          setIsConnected(true);
          setError(null);
        } else {
          throw new Error(`HTTP ${response.status}`);
        }
      } catch (err) {
        console.error('Error obteniendo datos:', err);
        setIsConnected(false);
        setError(`Error de conexión: ${err.message}`);
      }
    };

    // Obtener datos inmediatamente
    fetchData();

    // Configurar polling cada 1 segundo
    intervalRef.current = setInterval(fetchData, 1000);

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, []);

  const updateSensorData = (newData, setSensorData) => {
    setSensorData(prevData => {
      const updatedHistory = { ...prevData.history };
      
      // Agregar nuevos datos al historial
      updatedHistory.voltage.push(newData.voltage);
      updatedHistory.current.push(newData.current);
      updatedHistory.power.push(newData.power);
      updatedHistory.power_factor.push(newData.power_factor);
      updatedHistory.phase_angle.push(newData.phase_angle);
      updatedHistory.frequency.push(newData.frequency);
      updatedHistory.timestamps.push(counterRef.current++);

      // Mantener solo los últimos MAX_DATA_POINTS
      Object.keys(updatedHistory).forEach(key => {
        if (updatedHistory[key].length > MAX_DATA_POINTS) {
          updatedHistory[key] = updatedHistory[key].slice(-MAX_DATA_POINTS);
        }
      });

      return {
        ...newData,
        history: updatedHistory
      };
    });
  };

  return {
    sensor1Data,
    sensor2Data,
    isConnected,
    error
  };
};