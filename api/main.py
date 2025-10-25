from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
import json
import uvicorn
from datetime import datetime
import logging

# Configurar logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# Crear aplicación FastAPI
app = FastAPI(title="Monitor PZEM004T API", version="1.0.0")

# Configurar CORS para permitir conexiones desde React
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173", 
        "http://127.0.0.1:5173", 
        "http://172.16.123.85:5173",
        "http://[::1]:5173",
        "http://localhost:3000",
        "http://127.0.0.1:3000"
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Almacenar datos de los sensores
sensor_data = {
    "sensor1": None,
    "sensor2": None
}
data_count = 0

@app.get("/")
async def root():
    """Endpoint raíz con información de la API"""
    return {
        "message": "Monitor PZEM004T API",
        "version": "1.0.0",
        "endpoints": {
            "status": "/api/status",
            "data": "/api/data"
        }
    }

@app.get("/api/status")
async def get_status():
    """Obtener estado de la API"""
    return {
        "status": "running",
        "data_received": data_count,
        "sensor1_data": sensor_data["sensor1"] is not None,
        "sensor2_data": sensor_data["sensor2"] is not None,
        "timestamp": datetime.now().isoformat()
    }

@app.get("/api/data")
async def get_latest_data():
    """Obtener los últimos datos de ambos sensores"""
    return {
        "sensor1": sensor_data["sensor1"],
        "sensor2": sensor_data["sensor2"],
        "timestamp": datetime.now().isoformat()
    }

@app.post("/api/sensor-data")
async def receive_sensor_data(data: dict):
    """Endpoint para recibir datos del ESP32"""
    global data_count
    
    try:
        # Validar estructura básica del JSON
        if "sensor" not in data or "voltage" not in data:
            return {"error": "Estructura de datos inválida", "status": "error"}
        
        # Actualizar datos del sensor
        sensor_num = data.get("sensor")
        if sensor_num == 1:
            sensor_data["sensor1"] = data
        elif sensor_num == 2:
            sensor_data["sensor2"] = data
        
        data_count += 1
        
        # Log cada 10 datos recibidos
        if data_count % 10 == 0:
            logger.info(f"Datos recibidos: {data_count} | Sensor {sensor_num}: "
                      f"V={data.get('voltage', 0):.1f}V, I={data.get('current', 0):.2f}A")
        
        return {
            "status": "success",
            "message": f"Datos del sensor {sensor_num} recibidos",
            "data_count": data_count
        }
            
    except Exception as e:
        logger.error(f"Error en receive_sensor_data: {e}")
        return {"error": str(e), "status": "error"}

@app.get("/api/health")
async def health_check():
    """Health check endpoint"""
    return {
        "status": "healthy",
        "timestamp": datetime.now().isoformat(),
        "uptime": "running"
    }

# Función para iniciar el servidor
def start_server(host: str = "0.0.0.0", port: int = 8000):
    """Iniciar el servidor FastAPI"""
    logger.info(f"Iniciando Monitor PZEM004T API en {host}:{port}")
    logger.info("Endpoints disponibles:")
    logger.info("   - API REST: http://172.16.123.85:8000/api/")
    logger.info("   - Documentacion: http://172.16.123.85:8000/docs")
    
    uvicorn.run(app, host=host, port=port, log_level="info")

if __name__ == "__main__":
    start_server()