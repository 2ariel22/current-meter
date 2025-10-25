import serial
import json
import time
from datetime import datetime
import matplotlib.pyplot as plt
from matplotlib.animation import FuncAnimation
from collections import deque
import numpy as np
import threading
from queue import Queue

# Configuración del puerto serial
PUERTO = 'COM3'  # Cambia esto a tu puerto
BAUDRATE = 115200

# Configuración de datos
MAX_PUNTOS = 50

# Cola para comunicación entre hilos
cola_datos = Queue(maxsize=10)
ejecutando = threading.Event()
ejecutando.set()

# Clase para gestionar los datos
class DatosSensor:
    def __init__(self):
        self.voltaje_rms = deque(maxlen=MAX_PUNTOS)
        self.corriente_rms = deque(maxlen=MAX_PUNTOS)
        self.potencia_activa = deque(maxlen=MAX_PUNTOS)
        self.angulo = deque(maxlen=MAX_PUNTOS)
        self.fp = deque(maxlen=MAX_PUNTOS)
        self.frecuencia = deque(maxlen=MAX_PUNTOS)
        self.timestamps = deque(maxlen=MAX_PUNTOS)
        
        # Para mantener contador continuo después de MAX_PUNTOS
        self.contador_total = 0
        
        # Valores actuales
        self.voltaje_actual = 0
        self.corriente_actual = 0
        self.angulo_actual = 0
        self.frecuencia_actual = 60
        self.fp_actual = 0
        
        self.datos_recibidos = False
        self.lock = threading.Lock()  # Lock para thread-safety
    
    def actualizar(self, datos):
        """Actualiza con nuevos datos del sensor (thread-safe)"""
        with self.lock:
            if datos and 'voltage' in datos:
                self.voltaje_actual = datos.get('voltage', 0)
                self.corriente_actual = datos.get('current', 0)
                self.angulo_actual = datos.get('phase_angle', 0)
                self.frecuencia_actual = datos.get('frequency', 60)
                self.fp_actual = datos.get('power_factor', 0)
                
                # Agregar a histórico con contador continuo
                self.timestamps.append(self.contador_total)
                self.contador_total += 1
                
                self.voltaje_rms.append(self.voltaje_actual)
                self.corriente_rms.append(self.corriente_actual)
                self.potencia_activa.append(datos.get('power', 0))
                self.angulo.append(self.angulo_actual)
                self.fp.append(self.fp_actual)
                self.frecuencia.append(self.frecuencia_actual)
                
                self.datos_recibidos = True
                return True
            return False
    
    def obtener_snapshot(self):
        """Obtiene una copia segura de los datos actuales"""
        with self.lock:
            return {
                'voltaje': self.voltaje_actual,
                'corriente': self.corriente_actual,
                'angulo': self.angulo_actual,
                'frecuencia': self.frecuencia_actual,
                'fp': self.fp_actual,
                'voltaje_hist': list(self.voltaje_rms),
                'corriente_hist': list(self.corriente_rms),
                'potencia_hist': list(self.potencia_activa),
                'angulo_hist': list(self.angulo),
                'fp_hist': list(self.fp),
                'frecuencia_hist': list(self.frecuencia),
                'timestamps': list(self.timestamps),
                'datos_recibidos': self.datos_recibidos
            }

# Inicializar datos globales
datos_sensor = DatosSensor()

def conectar_serial():
    """Establece conexión con el dispositivo Arduino"""
    try:
        s = serial.Serial(PUERTO, BAUDRATE, timeout=1)
        time.sleep(2)
        print(f"✓ Conectado a {PUERTO}")
        return s
    except serial.SerialException as e:
        print(f"✗ Error al conectar: {e}")
        return None

def hilo_lectura_serial(puerto_serial):
    """Hilo dedicado a leer datos del puerto serial"""
    print("✓ Hilo de lectura serial iniciado")
    contador_lecturas = 0
    
    while ejecutando.is_set():
        try:
            if puerto_serial and puerto_serial.in_waiting > 0:
                linea = puerto_serial.readline().decode('utf-8', errors='ignore').strip()
                
                if linea.startswith('{') and linea.endswith('}'):
                    try:
                        datos = json.loads(linea)
                        
                        # Actualizar datos del sensor
                        if datos_sensor.actualizar(datos):
                            contador_lecturas += 1
                            if contador_lecturas % 10 == 0:  # Mostrar cada 10 lecturas
                                print(f"✓ Lecturas: {contador_lecturas} | "
                                      f"V={datos_sensor.voltaje_actual:.1f}V | "
                                      f"I={datos_sensor.corriente_actual:.2f}A")
                        
                        # Enviar datos a la cola (no bloqueante)
                        if not cola_datos.full():
                            cola_datos.put(datos)
                            
                    except json.JSONDecodeError as e:
                        print(f"✗ Error JSON: {e}")
            else:
                time.sleep(0.01)  # Pequeña pausa si no hay datos
                
        except Exception as e:
            if ejecutando.is_set():
                print(f"✗ Error en lectura: {e}")
            time.sleep(0.1)
    
    print("✓ Hilo de lectura serial finalizado")

def generar_senoidal_voltaje(t, V_rms, f):
    """Genera forma de onda senoidal del voltaje"""
    if V_rms <= 0:
        return np.zeros_like(t)
    V_max = V_rms * np.sqrt(2)
    return V_max * np.sin(2 * np.pi * f * t)

def generar_senoidal_corriente(t, I_rms, f, phi):
    """Genera forma de onda senoidal de corriente con desfase"""
    if I_rms <= 0:
        return np.zeros_like(t)
    I_max = I_rms * np.sqrt(2)
    phi_rad = np.radians(phi)
    return I_max * np.sin(2 * np.pi * f * t - phi_rad)

def generar_corriente_no_lineal(t, I_rms, f, phi, distorsion=0.3):
    """Genera forma de onda distorsionada (carga no lineal)"""
    if I_rms <= 0:
        return np.zeros_like(t)
    I_max = I_rms * np.sqrt(2)
    phi_rad = np.radians(phi)
    
    fundamental = np.sin(2 * np.pi * f * t - phi_rad)
    tercer_armonico = distorsion * 0.3 * np.sin(3 * 2 * np.pi * f * t - phi_rad)
    quinto_armonico = distorsion * 0.2 * np.sin(5 * 2 * np.pi * f * t - phi_rad)
    septimo_armonico = distorsion * 0.1 * np.sin(7 * 2 * np.pi * f * t - phi_rad)
    
    onda_distorsionada = fundamental + tercer_armonico + quinto_armonico + septimo_armonico
    onda_distorsionada = onda_distorsionada / (np.max(np.abs(onda_distorsionada)) + 0.001)
    return I_max * onda_distorsionada

def analizar_linealidad(fp_hist):
    """Analiza si la carga es lineal o no lineal"""
    if len(fp_hist) < 5:
        return "RECOPILANDO DATOS", 0.2
    
    fp_promedio = np.mean(fp_hist)
    fp_std = np.std(fp_hist)
    
    if fp_promedio > 0.95 and fp_std < 0.05:
        return "LINEAL", 0
    elif fp_promedio > 0.85 and fp_std < 0.1:
        return "MAYORMENTE LINEAL", 0.1
    elif fp_promedio < 0.7 or fp_std > 0.15:
        return "NO LINEAL", 0.5
    else:
        return "PARCIALMENTE NO LINEAL", 0.3

def actualizar_graficas(frame):
    """Actualiza las gráficas en tiempo real (ejecutado en el hilo principal)"""
    # Vaciar cola de datos (procesar solo el más reciente)
    while not cola_datos.empty():
        try:
            cola_datos.get_nowait()
        except:
            break
    
    # Obtener snapshot thread-safe de los datos
    snapshot = datos_sensor.obtener_snapshot()
    
    # Si no hay datos aún, mostrar mensaje de espera
    if not snapshot['datos_recibidos']:
        for ax in axs.flat:
            ax.clear()
            ax.text(0.5, 0.5, 'Esperando datos del sensor...', 
                   ha='center', va='center', fontsize=12, color='blue')
        fig.suptitle('Conectado - Esperando datos del PZEM...', fontsize=12, fontweight='bold')
        plt.tight_layout()
        return
    
    # Limpiar gráficas
    for ax in axs.flat:
        ax.clear()
    
    # Generar tiempo para ondas (2 ciclos)
    if snapshot['frecuencia'] > 0:
        periodo = 1 / snapshot['frecuencia']
        t_onda = np.linspace(0, 2 * periodo, 1000)
    else:
        t_onda = np.linspace(0, 0.033, 1000)
    
    t_ms = t_onda * 1000
    
    # Determinar tipo de carga
    tipo_carga, nivel_distorsion = analizar_linealidad(snapshot['fp_hist'])
    
    # Generar formas de onda
    v_onda = generar_senoidal_voltaje(t_onda, snapshot['voltaje'], snapshot['frecuencia'])
    
    if nivel_distorsion > 0.2:
        i_onda = generar_corriente_no_lineal(t_onda, snapshot['corriente'],
                                            snapshot['frecuencia'],
                                            snapshot['angulo'], nivel_distorsion)
        color_corriente = 'r'
    else:
        i_onda = generar_senoidal_corriente(t_onda, snapshot['corriente'],
                                           snapshot['frecuencia'],
                                           snapshot['angulo'])
        color_corriente = 'g'
    
    # Gráfica 1: Voltaje y Corriente superpuestas (SUPERIOR IZQUIERDA)
    ax1 = axs[0, 0]
    
    # Limpiar ejes secundarios antiguos si existen
    for ax_twin in fig.axes:
        if ax_twin != ax1 and hasattr(ax_twin, '_sharex') and ax_twin._sharex == ax1:
            ax_twin.remove()
    
    ax1_2 = ax1.twinx()
    
    if len(t_ms) > 0 and len(v_onda) > 0 and len(i_onda) > 0:
        line1 = ax1.plot(t_ms, v_onda, 'b-', linewidth=2, label='Voltaje')
        line2 = ax1_2.plot(t_ms, i_onda, color_corriente, linewidth=2, label='Corriente')
        ax1.axhline(y=0, color='k', linestyle='--', alpha=0.3)
        ax1.set_xlim([0, max(t_ms)])
        
        # Ajustar límites del eje Y para voltaje
        if snapshot['voltaje'] > 0:
            v_max = snapshot['voltaje'] * np.sqrt(2) * 1.1
            ax1.set_ylim([-v_max, v_max])
        
        # Ajustar límites del eje Y para corriente
        if snapshot['corriente'] > 0:
            i_max = snapshot['corriente'] * np.sqrt(2) * 1.1
            ax1_2.set_ylim([-i_max, i_max])
        
        lines = line1 + line2
        labels = [l.get_label() for l in lines]
        ax1.legend(lines, labels, loc='upper right')
    
    ax1.set_title(f'V y I Superpuestas | φ = {snapshot["angulo"]:.1f}°', 
                 fontweight='bold', fontsize=11)
    ax1.set_xlabel('Tiempo (ms)')
    ax1.set_ylabel('Voltaje (V)', color='b')
    ax1_2.set_ylabel('Corriente (A)', color=color_corriente)
    ax1.tick_params(axis='y', labelcolor='b')
    ax1_2.tick_params(axis='y', labelcolor=color_corriente)
    ax1.grid(True, alpha=0.3)
    
    # Gráfica 2: Diagrama Fasorial (SUPERIOR DERECHA - MÁS GRANDE)
    ax2 = axs[0, 1]
    ax2.set_aspect('equal')
    
    # Dibujar círculo de referencia
    if snapshot['voltaje'] > 0:
        escala_diagrama = 1.5
        v_display = snapshot['voltaje'] * escala_diagrama
        circulo = plt.Circle((0, 0), v_display*1.1, color='lightblue', 
                             fill=False, linestyle='--', linewidth=1.5, alpha=0.4)
        ax2.add_patch(circulo)
    
    if snapshot['voltaje'] > 0:
        # Factor de escala para hacer el diagrama más grande
        escala_diagrama = 1.5
        v_display = snapshot['voltaje'] * escala_diagrama
        
        # Fasor de voltaje
        ax2.arrow(0, 0, v_display, 0, 
                 head_width=v_display*0.08,
                 head_length=v_display*0.08, 
                 fc='blue', ec='blue', linewidth=2.5)
        
        # Fasor de corriente
        if snapshot['corriente'] > 0:
            escala = v_display / snapshot['corriente']
            i_x = snapshot['corriente'] * np.cos(np.radians(-snapshot['angulo'])) * escala
            i_y = snapshot['corriente'] * np.sin(np.radians(-snapshot['angulo'])) * escala
            
            ax2.arrow(0, 0, i_x, i_y, 
                     head_width=v_display*0.08,
                     head_length=v_display*0.08,
                     fc='red', ec='red', linewidth=2.5)
            
            # Posicionar texto de corriente evitando el ángulo
            # Si el ángulo es pequeño, mover el texto hacia abajo/lejos del ángulo
            if abs(snapshot['angulo']) < 45:
                texto_i_x = i_x * 0.7
                texto_i_y = i_y - v_display*0.25  # Mover hacia abajo
            else:
                texto_i_x = i_x/2
                texto_i_y = i_y/2 - v_display*0.15  # Desplazar ligeramente
            
            # Ángulo
            if abs(snapshot['angulo']) > 1:
                angulo_arc = np.linspace(0, np.radians(-snapshot['angulo']), 50)
                r_arc = v_display * 0.35
                ax2.plot(r_arc * np.cos(angulo_arc), r_arc * np.sin(angulo_arc),
                        'g--', linewidth=2)
        
        # Cuadro de información en esquina superior derecha con colores
        info_text = (f'V = {snapshot["voltaje"]:.1f} V\n'
                    f'I = {snapshot["corriente"]:.2f} A\n'
                    f'φ = {snapshot["angulo"]:.1f}°')
        
        # Crear texto con colores individuales
        ax2.text(0.98, 0.98, f'V = {snapshot["voltaje"]:.1f} V', 
                transform=ax2.transAxes,
                fontsize=11, fontweight='bold', color='blue',
                verticalalignment='top', horizontalalignment='right',
                bbox=dict(boxstyle='round', facecolor='white', 
                         edgecolor='blue', alpha=0.9, linewidth=2))
        
        ax2.text(0.98, 0.85, f'I = {snapshot["corriente"]:.2f} A', 
                transform=ax2.transAxes,
                fontsize=11, fontweight='bold', color='red',
                verticalalignment='top', horizontalalignment='right',
                bbox=dict(boxstyle='round', facecolor='white', 
                         edgecolor='red', alpha=0.9, linewidth=2))
        
        ax2.text(0.98, 0.72, f'φ = {snapshot["angulo"]:.1f}°', 
                transform=ax2.transAxes,
                fontsize=11, fontweight='bold', color='green',
                verticalalignment='top', horizontalalignment='right',
                bbox=dict(boxstyle='round', facecolor='white', 
                         edgecolor='green', alpha=0.9, linewidth=2))
        
        ax2.set_xlim([-v_display*1.3, v_display*1.3])
        ax2.set_ylim([-v_display*1.3, v_display*1.3])
    
    # Hacer el diagrama circular (remover bordes cuadrados)
    ax2.spines['top'].set_visible(False)
    ax2.spines['right'].set_visible(False)
    ax2.spines['bottom'].set_visible(False)
    ax2.spines['left'].set_visible(False)
    ax2.axhline(y=0, color='k', linestyle='-', alpha=0.2, linewidth=1.5)
    ax2.axvline(x=0, color='k', linestyle='-', alpha=0.2, linewidth=1.5)
    ax2.set_title('Diagrama Fasorial', fontweight='bold', fontsize=11)
    ax2.grid(True, alpha=0.3)
    
    # Gráfica 3: Factor de Potencia (INFERIOR IZQUIERDA)
    if len(snapshot['timestamps']) > 0:
        axs[1, 0].plot(snapshot['timestamps'], snapshot['fp_hist'], 
                      'm-', linewidth=2, marker='o', markersize=3)
        axs[1, 0].axhline(y=0.9, color='g', linestyle='--', alpha=0.5, label='FP ideal')
        axs[1, 0].axhline(y=0.7, color='orange', linestyle='--', alpha=0.5, label='FP bajo')
        axs[1, 0].set_title(f'Factor de Potencia | FP = {snapshot["fp"]:.3f}',
                           fontweight='bold', fontsize=11)
        axs[1, 0].set_xlabel('Muestra')
        axs[1, 0].set_ylabel('Factor de Potencia')
        axs[1, 0].set_ylim([0, 1.1])
        axs[1, 0].grid(True, alpha=0.3)
        axs[1, 0].legend(loc='lower right', fontsize=9)
    
    # Gráfica 4: Análisis FFT con BARRAS (INFERIOR DERECHA)
    ax4 = axs[1, 1]
    
    if len(i_onda) > 0 and snapshot['corriente'] > 0:
        fft_corriente = np.fft.fft(i_onda)
        freqs = np.fft.fftfreq(len(i_onda), t_onda[1] - t_onda[0])
        
        idx_pos = freqs > 0
        freqs_pos = freqs[idx_pos]
        fft_mag = np.abs(fft_corriente[idx_pos])
        
        if len(fft_mag) > 0 and np.max(fft_mag) > 0:
            fft_mag = fft_mag / np.max(fft_mag) * 100
            
            # Extraer armónicos principales (fundamental, 3°, 5°, 7°, 9°)
            armonicos_freq = []
            armonicos_mag = []
            armonicos_labels = []
            
            for n in [1, 3, 5, 7, 9]:
                freq_objetivo = snapshot['frecuencia'] * n
                idx_cercano = np.argmin(np.abs(freqs_pos - freq_objetivo))
                if idx_cercano < len(fft_mag):
                    armonicos_freq.append(freq_objetivo)
                    armonicos_mag.append(fft_mag[idx_cercano])
                    if n == 1:
                        armonicos_labels.append('Fund.')
                    else:
                        armonicos_labels.append(f'{n}°')
            
            # Crear gráfica de barras más delgadas (50% del ancho anterior)
            colores = ['#2E86AB' if i == 0 else '#A23B72' for i in range(len(armonicos_mag))]
            bars = ax4.bar(armonicos_labels, armonicos_mag, color=colores, 
                          edgecolor='black', linewidth=1.5, width=0.175)
            
            # Agregar valores sobre cada barra
            for i, (bar, mag) in enumerate(zip(bars, armonicos_mag)):
                height = bar.get_height()
                ax4.text(bar.get_x() + bar.get_width()/2., height + 2,
                        f'{mag:.1f}%',
                        ha='center', va='bottom', fontweight='bold', fontsize=10)
            
            ax4.set_ylim([0, max(armonicos_mag) * 1.15])
    
    ax4.set_title(f'Análisis de Armónicos | {tipo_carga}', 
                 fontweight='bold', fontsize=11)
    ax4.set_xlabel('Armónico', fontsize=10)
    ax4.set_ylabel('Magnitud (%)', fontsize=10)
    ax4.grid(True, alpha=0.3, axis='y')
    
    # Título principal
    fig.suptitle(f'Análisis de Formas de Onda | Carga: {tipo_carga}\n' +
                f'V={snapshot["voltaje"]:.1f}V | I={snapshot["corriente"]:.2f}A | ' +
                f'FP={snapshot["fp"]:.3f} | f={snapshot["frecuencia"]:.1f}Hz',
                fontsize=12, fontweight='bold')
    
    plt.tight_layout()

def main():
    """Función principal"""
    global fig, axs
    
    print("="*60)
    print("MONITOR PZEM004T - GRÁFICAS EN TIEMPO REAL (MEJORADO)")
    print("="*60)
    
    ser = conectar_serial()
    
    if ser is None:
        print("✗ No se pudo conectar. Verifica el puerto COM.")
        return
    
    # Iniciar hilo de lectura serial
    hilo_serial = threading.Thread(target=hilo_lectura_serial, args=(ser,), daemon=True)
    hilo_serial.start()
    
    print("Iniciando gráficas...")
    print("Presiona Ctrl+C o cierra la ventana para detener\n")
    
    # Crear figura con 2x2 grid
    fig, axs = plt.subplots(2, 2, figsize=(16, 10))
    fig.suptitle('Iniciando...', fontsize=14, fontweight='bold')
    
    # Animación (actualizar cada 500ms)
    ani = FuncAnimation(fig, actualizar_graficas, interval=500, cache_frame_data=False)
    
    try:
        plt.show()
    except KeyboardInterrupt:
        print("\n\n✗ Interrupción de teclado detectada")
    finally:
        print("\nFinalizando...")
        ejecutando.clear()  # Señal para detener hilos
        
        # Esperar a que termine el hilo de lectura
        if hilo_serial.is_alive():
            hilo_serial.join(timeout=2)
        
        # Cerrar puerto serial
        if ser and ser.is_open:
            ser.close()
            print("✓ Puerto serial cerrado")
        
        print("✓ Aplicación finalizada correctamente")

if __name__ == "__main__":
    main()