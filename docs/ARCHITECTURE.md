# CitySense Architecture Specification
## Five-Layer IoT Smart City Traffic & Air Quality Corridor

### 1. Architectural Overview

CitySense is an IoT Digital Twin testbed designed to simulate real-time traffic dynamics, atmospheric emission dispersion, statistical sensor fault detection, and edge-actuated signal optimization across a 4-intersection urban corridor.

```
+-------------------------------------------------------------------------+
|                       LAYER 4: APPLICATION LAYER                         |
|  - React + Vite SCADA Command & Control Center (Dark Industrial UI)     |
|  - 2D Canvas Corridor Visualizer with Smooth Kinematic Vehicle Renders  |
|  - Air Quality Heatmap Layer with Dynamic Wind Vector Representation    |
|  - Live Pure-SVG Telemetry Time-Series Graphs (PM2.5, AQI, Queues)      |
|  - Interactive SFTC Fault Injection Lab & Sensor Explorer (76 Probes)   |
+-------------------------------------------------------------------------+
                                    ▲ │  WebSocket (10 Hz Full-Duplex)
                                    │ ▼  REST API (Config & Overrides)
+-------------------------------------------------------------------------+
|                        LAYER 3: TRANSPORT LAYER                         |
|  - Embedded In-Process Aedes MQTT Broker (tcp://localhost:1883)         |
|  - MQTT Pub/Sub Topics:                                                 |
|      * citysense/telemetry/{intersectionId}                             |
|      * citysense/sensors/{intersectionId}                               |
|      * citysense/alerts                                                 |
|      * citysense/commands                                               |
|      * citysense/acknowledgements                                       |
|  - WebSocket Server (10 Hz JSON Streaming + Live RTT Latency Monitor)  |
+-------------------------------------------------------------------------+
                                    ▲ │
                                    │ ▼
+-------------------------------------------------------------------------+
|                      LAYER 2: EDGE COMPUTING LAYER                      |
|  - Real-Time Sensor Fault Detection Engine (Variance, Gradient Bounds)  |
|  - SFTC Fallback Logic (Cross-Pollutant Regression & Spatial Neighbor)  |
|  - Innovation 1: Air-Quality-Aware Signal Control (AQASC Engine)        |
|  - Autonomous Local Microcontroller Emulation (Zero Remote Dependency)  |
|  - Real-Time Execution Acknowledgements with Microsecond Latency Stats   |
+-------------------------------------------------------------------------+
                                    ▲ │
                                    │ ▼
+-------------------------------------------------------------------------+
|                       LAYER 1: SENSING LAYER                            |
|  - 19 Virtual Sensor Types per Intersection (76 System-Wide Probes):    |
|      * Traffic: Induction Loops, Video Queue Detectors, Doppler Radar   |
|      * Air Quality: OPC PM2.5, PM10, NO2, CO2, VOC, Composite EPA AQI   |
|      * Meteorological: Temperature, Humidity, Ultrasonic Wind Vane      |
|      * Diagnostics: Wireless RSSI, Packet Drop Rate, LiFePO4 Battery    |
|  - Hardware Perturbation Engine: OPEN_CKT, ADC_FROZEN, EMI, SATURATION  |
+-------------------------------------------------------------------------+
                                    ▲ │
                                    │ ▼
+-------------------------------------------------------------------------+
|                      LAYER 5: ACTUATION LAYER                           |
|  - SET_SIGNAL_TIMING: Dynamic Webster Split Recalibration               |
|  - FORCE_PHASE: Emergency Priority Vehicle Hold (15s Lock)              |
|  - THROTTLE_INFLOW: Upstream Arterial Gateway Metering                  |
|  - ACTIVATE_AQ_MODE / DISABLE_AQ_MODE: Environmental Corridor Control   |
|  - INJECT_SENSOR_FAULT / RECOVER_SENSOR: Hardware Fault Simulation     |
+-------------------------------------------------------------------------+
```

---

### 2. Data-Flow Diagram (DFD)

```
[Vehicles & Atmosphere Physics]
           │
           ▼
[Virtual Sensor Catalogue] ──(Fault Injected?)──► [Perturbed Value]
                                                           │
                                                           ▼
                                                [Edge Fault Detector]
                                                 ├── Nominal: Pass Direct
                                                 └── Corrupted: Transition State
                                                           │
                                                           ▼
                                                [SFTC Fallback Synthesizer]
                                                 ├── Local PM10 Regression
                                                 └── Spatial Neighbor Average
                                                           │
                                                           ▼
                                                [AQASC Decision Engine]
                                                 ├── PM2.5 > Threshold?
                                                 ├── Calculate Split Bonus (+12s)
                                                 └── Throttle Upstream Inflow
                                                           │
                                ┌──────────────────────────┴─────────────────────────┐
                                ▼                                                    ▼
                     [MQTT Pub/Sub Broker]                               [WebSocket Stream Server]
                        (Port 1883)                                              (Port 4000)
                                │                                                    │
                                └──────────────────────────┬─────────────────────────┘
                                                           ▼
                                                [React SCADA Dashboard]
```
