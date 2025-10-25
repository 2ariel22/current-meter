import React, { useState, useEffect } from 'react';

const ConnectionDiagnostic = () => {
  const [diagnostic, setDiagnostic] = useState({
    apiStatus: 'checking',
    lastCheck: null
  });

  const runDiagnostic = async () => {
    setDiagnostic(prev => ({ ...prev, lastCheck: new Date() }));

    // Probar API REST
    try {
      const response = await fetch('http://localhost:8000/api/status');
      if (response.ok) {
        const data = await response.json();
        setDiagnostic(prev => ({ 
          ...prev, 
          apiStatus: 'connected',
          apiData: data 
        }));
      } else {
        setDiagnostic(prev => ({ 
          ...prev, 
          apiStatus: 'error',
          apiError: `HTTP ${response.status}` 
        }));
      }
    } catch (error) {
      setDiagnostic(prev => ({ 
        ...prev, 
        apiStatus: 'error',
        apiError: error.message 
      }));
    }
  };

  useEffect(() => {
    runDiagnostic();
    const interval = setInterval(runDiagnostic, 10000); // Cada 10 segundos
    return () => clearInterval(interval);
  }, []);

  const getStatusColor = (status) => {
    switch (status) {
      case 'connected': return 'text-green-600';
      case 'error': return 'text-red-600';
      default: return 'text-gray-600';
    }
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'connected': return '✅';
      case 'error': return '❌';
      default: return '🔄';
    }
  };

  return (
    <div className="connection-diagnostic bg-gray-100 p-4 rounded-lg">
      <h3 className="text-lg font-semibold mb-3">🔍 Diagnóstico de Conexión HTTP</h3>
      
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <span>API REST:</span>
          <span className={`font-medium ${getStatusColor(diagnostic.apiStatus)}`}>
            {getStatusIcon(diagnostic.apiStatus)} {diagnostic.apiStatus}
          </span>
        </div>
        
        {diagnostic.apiData && (
          <div className="text-sm text-gray-600">
            <div>Datos recibidos: {diagnostic.apiData.data_received}</div>
            <div>Sensor 1: {diagnostic.apiData.sensor1_data ? '✅' : '❌'}</div>
            <div>Sensor 2: {diagnostic.apiData.sensor2_data ? '✅' : '❌'}</div>
          </div>
        )}
        
        {diagnostic.apiError && (
          <div className="text-sm text-red-600">
            Error API: {diagnostic.apiError}
          </div>
        )}
        
        <button 
          onClick={runDiagnostic}
          className="mt-2 px-3 py-1 bg-blue-500 text-white rounded text-sm hover:bg-blue-600"
        >
          🔄 Verificar Ahora
        </button>
        
        {diagnostic.lastCheck && (
          <div className="text-xs text-gray-500">
            Última verificación: {diagnostic.lastCheck.toLocaleTimeString()}
          </div>
        )}
      </div>
    </div>
  );
};

export default ConnectionDiagnostic;