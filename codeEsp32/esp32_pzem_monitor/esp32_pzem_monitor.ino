#include <PZEM004Tv30.h>
#include <HardwareSerial.h>
#include <ArduinoJson.h>
#include <WiFi.h>
#include <HTTPClient.h>

// Pines para el PZEM 1 (usando UART2)
#define PZEM1_RX_PIN 16
#define PZEM1_TX_PIN 17

// Pines para el PZEM 2 (usando UART1)
#define PZEM2_RX_PIN 18
#define PZEM2_TX_PIN 19

// Configuración WiFi
const char* WIFI_SSID = "Audacia";
const char* WIFI_PASSWORD = "4ud4c14**?";

// Configuración API
const char* API_HOST = "172.16.123.85";
const int API_PORT = 8000;
const char* API_ENDPOINT = "/api/sensor-data";

// Variables de estado
bool wifiConnected = false;
unsigned long lastSendTime = 0;

// Instancias de HardwareSerial para cada PZEM
HardwareSerial pzemSerial1(2); // UART2 para el PZEM 1
HardwareSerial pzemSerial2(1); // UART1 para el PZEM 2

// Objetos PZEM004Tv30 para cada módulo
PZEM004Tv30 pzem1(pzemSerial1, PZEM1_RX_PIN, PZEM1_TX_PIN);
PZEM004Tv30 pzem2(pzemSerial2, PZEM2_RX_PIN, PZEM2_TX_PIN);

void setup() {
    Serial.begin(115200);
    
    // CRÍTICO: Inicializar los puertos seriales ANTES de usarlos
    pzemSerial1.begin(9600, SERIAL_8N1, PZEM1_RX_PIN, PZEM1_TX_PIN);
    pzemSerial2.begin(9600, SERIAL_8N1, PZEM2_RX_PIN, PZEM2_TX_PIN);
    
    Serial.println("Iniciando lectura de dos PZEMs...");
    delay(1000); // Dar tiempo a los sensores para estabilizarse
    
    // Conectar a WiFi
    connectToWiFi();
}

void loop() {
    // ---- LECTURAS DEL PZEM 1 ----
    Serial.println("--- Lectura del PZEM 1 ---");
    
    float voltage1 = pzem1.voltage();
    float current1 = pzem1.current();
    float power1   = pzem1.power();
    float energy1  = pzem1.energy();
    float frequency1 = pzem1.frequency();
    float pf1 = pzem1.pf();

    if(isnan(voltage1) || isnan(current1) || isnan(power1) || isnan(energy1) || isnan(frequency1) || isnan(pf1)) {
        Serial.println("{\"sensor\":1,\"error\":\"Error leyendo datos del PZEM 1\"}");
    } else {
        // Cálculos de potencias para PZEM 1
        float S1 = voltage1 * current1; // Potencia aparente (VA)
        float Q1 = S1 * sqrt(1 - pow(pf1, 2)); // Potencia reactiva (VAR)
        float phi1 = acos(pf1) * 180.0 / PI; // Ángulo en grados

        // Crear documento JSON para PZEM 1
        StaticJsonDocument<256> doc1;
        doc1["sensor"] = 1;
        doc1["voltage"] = round(voltage1 * 100) / 100.0;
        doc1["current"] = round(current1 * 100) / 100.0;
        doc1["power"] = round(power1 * 100) / 100.0;
        doc1["apparent_power"] = round(S1 * 100) / 100.0;
        doc1["reactive_power"] = round(Q1 * 100) / 100.0;
        doc1["phase_angle"] = round(phi1 * 100) / 100.0;
        doc1["energy"] = round(energy1 * 1000) / 1000.0;
        doc1["frequency"] = round(frequency1 * 10) / 10.0;
        doc1["power_factor"] = round(pf1 * 100) / 100.0;
        doc1["timestamp"] = millis();

        // Enviar a la API si WiFi está conectado
        if (wifiConnected) {
            sendToAPI(doc1);
        }
        
        // También mostrar por Serial para debug
        serializeJson(doc1, Serial);
        Serial.println();

        // Formato legible
        Serial.print("Voltaje: ");   Serial.print(voltage1);   Serial.println(" V");
        Serial.print("Corriente: "); Serial.print(current1);   Serial.println(" A");
        Serial.print("Potencia activa (P): "); Serial.print(power1); Serial.println(" W");
        Serial.print("Potencia aparente (S): "); Serial.print(S1); Serial.println(" VA");
        Serial.print("Potencia reactiva (Q): "); Serial.print(Q1); Serial.println(" VAR");
        Serial.print("Ángulo de fase (φ): "); Serial.print(phi1); Serial.println(" °");
        Serial.print("Energía: ");  Serial.print(energy1, 3); Serial.println(" kWh");
        Serial.print("Frecuencia: "); Serial.print(frequency1, 1); Serial.println(" Hz");
        Serial.print("Factor de potencia: "); Serial.println(pf1);
    }
    Serial.println();

    delay(50); // Pequeña pausa entre lecturas

    // ---- LECTURAS DEL PZEM 2 ----
    Serial.println("--- Lectura del PZEM 2 ---");
    
    float voltage2 = pzem2.voltage();
    float current2 = pzem2.current();
    float power2   = pzem2.power();
    float energy2  = pzem2.energy();
    float frequency2 = pzem2.frequency();
    float pf2 = pzem2.pf();

    if(isnan(voltage2) || isnan(current2) || isnan(power2) || isnan(energy2) || isnan(frequency2) || isnan(pf2)) {
        Serial.println("{\"sensor\":2,\"error\":\"Error leyendo datos del PZEM 2\"}");
    } else {
        // Cálculos de potencias para PZEM 2
        float S2 = voltage2 * current2; // Potencia aparente (VA)
        float Q2 = S2 * sqrt(1 - pow(pf2, 2)); // Potencia reactiva (VAR)
        float phi2 = acos(pf2) * 180.0 / PI; // Ángulo en grados

        // Crear documento JSON para PZEM 2
        StaticJsonDocument<256> doc2;
        doc2["sensor"] = 2;
        doc2["voltage"] = round(voltage2 * 100) / 100.0;
        doc2["current"] = round(current2 * 100) / 100.0;
        doc2["power"] = round(power2 * 100) / 100.0;
        doc2["apparent_power"] = round(S2 * 100) / 100.0;
        doc2["reactive_power"] = round(Q2 * 100) / 100.0;
        doc2["phase_angle"] = round(phi2 * 100) / 100.0;
        doc2["energy"] = round(energy2 * 1000) / 1000.0;
        doc2["frequency"] = round(frequency2 * 10) / 10.0;
        doc2["power_factor"] = round(pf2 * 100) / 100.0;
        doc2["timestamp"] = millis();

        // Enviar a la API si WiFi está conectado
        if (wifiConnected) {
            sendToAPI(doc2);
        }
        
        // También mostrar por Serial para debug
        serializeJson(doc2, Serial);
        Serial.println();

        // Formato legible
        Serial.print("Voltaje: ");   Serial.print(voltage2);   Serial.println(" V");
        Serial.print("Corriente: "); Serial.print(current2);   Serial.println(" A");
        Serial.print("Potencia activa (P): "); Serial.print(power2); Serial.println(" W");
        Serial.print("Potencia aparente (S): "); Serial.print(S2); Serial.println(" VA");
        Serial.print("Potencia reactiva (Q): "); Serial.print(Q2); Serial.println(" VAR");
        Serial.print("Ángulo de fase (φ): "); Serial.print(phi2); Serial.println(" °");
        Serial.print("Energía: ");  Serial.print(energy2, 3); Serial.println(" kWh");
        Serial.print("Frecuencia: "); Serial.print(frequency2, 1); Serial.println(" Hz");
        Serial.print("Factor de potencia: "); Serial.println(pf2);
    }
    Serial.println("----------------------------\n");

    delay(100); // Pausa antes de la siguiente ronda de lecturas
}

void connectToWiFi() {
    Serial.print("Conectando a WiFi: ");
    Serial.println(WIFI_SSID);
    
    WiFi.begin(WIFI_SSID, WIFI_PASSWORD);
    
    int attempts = 0;
    while (WiFi.status() != WL_CONNECTED && attempts < 20) {
        delay(500);
        Serial.print(".");
        attempts++;
    }
    
    if (WiFi.status() == WL_CONNECTED) {
        wifiConnected = true;
        Serial.println();
        Serial.println("WiFi conectado!");
        Serial.print("IP: ");
        Serial.println(WiFi.localIP());
        Serial.print("API: http://");
        Serial.print(API_HOST);
        Serial.print(":");
        Serial.print(API_PORT);
        Serial.println(API_ENDPOINT);
    } else {
        Serial.println();
        Serial.println("Error conectando a WiFi");
        wifiConnected = false;
    }
}

void sendToAPI(StaticJsonDocument<256>& doc) {
    HTTPClient http;
    
    String url = "http://" + String(API_HOST) + ":" + String(API_PORT) + API_ENDPOINT;
    http.begin(url);
    http.addHeader("Content-Type", "application/json");
    
    String jsonString;
    serializeJson(doc, jsonString);
    
    int httpResponseCode = http.POST(jsonString);
    
    if (httpResponseCode > 0) {
        Serial.print("Sensor ");
        Serial.print(doc["sensor"].as<int>());
        Serial.print(": Datos enviados (HTTP ");
        Serial.print(httpResponseCode);
        Serial.println(")");
    } else {
        Serial.print("Error enviando datos del sensor ");
        Serial.print(doc["sensor"].as<int>());
        Serial.print(": HTTP ");
        Serial.println(httpResponseCode);
        
        // Si hay error de conexión, marcar WiFi como desconectado
        if (httpResponseCode == -1) {
            wifiConnected = false;
        }
    }
    
    http.end();
}