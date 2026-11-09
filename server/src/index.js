// CitySense - Master IoT Backend Server Entrypoint
// Integrates Simulation Physics, Edge Computing, MQTT, WebSocket, and REST API

import express from 'express';
import cors from 'cors';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import { CONFIG } from './config.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const clientDist = path.resolve(__dirname, '../../client/dist');
import { TrafficEngine } from './simulation/TrafficEngine.js';
import { AirQualityEngine } from './simulation/AirQualityEngine.js';
import { ScenarioManager } from './simulation/ScenarioManager.js';
import { EdgeEngine } from './edge/EdgeEngine.js';
import { StorageService } from './storage/StorageService.js';
import { AedesBroker } from './transport/AedesBroker.js';
import { MqttManager } from './transport/MqttManager.js';
import { WebSocketManager } from './transport/WebSocketManager.js';
import { createApiRouter } from './routes/api.js';

async function bootstrap() {
  console.log('====================================================');
  console.log('  CitySense: IoT Smart City Traffic & AQ Corridor   ');
  console.log('  Fault-Tolerant Edge Computing & AQASC Simulator   ');
  console.log('====================================================');

  const app = express();
  app.use(cors());
  app.use(express.json());

  const httpServer = http.createServer(app);

  // 1. Initialize Simulation & Edge Engines
  const trafficEngine = new TrafficEngine();
  const airQualityEngine = new AirQualityEngine();
  const edgeEngine = new EdgeEngine(trafficEngine);
  const scenarioManager = new ScenarioManager(trafficEngine, edgeEngine, airQualityEngine);
  const storageService = new StorageService();

  // 2. Initialize Transport Layer (MQTT & WebSocket)
  const aedesBroker = new AedesBroker(CONFIG.MQTT_BROKER_PORT);
  await aedesBroker.start();

  const mqttManager = new MqttManager(CONFIG.MQTT_BROKER_URL, edgeEngine);
  mqttManager.connect();

  const wsManager = new WebSocketManager(httpServer, edgeEngine);

  // 3. Attach REST API Routes & Static Frontend
  app.use('/api', createApiRouter(
    trafficEngine,
    edgeEngine,
    scenarioManager,
    storageService,
    mqttManager,
    wsManager
  ));

  // Serve static production UI from client/dist
  app.use(express.static(clientDist));
  app.use((req, res, next) => {
    if (req.method === 'GET' && !req.path.startsWith('/api') && !req.path.startsWith('/ws')) {
      return res.sendFile(path.join(clientDist, 'index.html'), (err) => {
        if (err) res.status(200).send('CitySense IoT Corridor Server is Running.');
      });
    }
    next();
  });

  // 4. Start HTTP Server
  httpServer.listen(CONFIG.HTTP_PORT, () => {
    console.log(`[HTTP/REST] CitySense API server listening on http://localhost:${CONFIG.HTTP_PORT}`);
    console.log(`[WebSocket] Live telemetry streaming active on ws://localhost:${CONFIG.HTTP_PORT}/ws`);
  });

  // 5. Main Simulation Physics Loop (10 Hz / 100ms)
  let lastTick = Date.now();
  setInterval(() => {
    const now = Date.now();
    const dtSec = (now - lastTick) / 1000;
    lastTick = now;

    // A. Update vehicle kinematics and traffic signals
    trafficEngine.update(dtSec, now);

    // B. Update atmospheric emissions & dispersion
    const intersections = trafficEngine.getAllIntersections();
    airQualityEngine.update(intersections, dtSec);

    // C. Feed ground-truth measurements into virtual sensors
    for (const intObj of intersections) {
      _feedSensorGroundTruth(intObj, now);
    }

    // D. Run Edge Computing cycle (Fault detection, SFTC fallback, AQASC)
    const edgeReadings = edgeEngine.processEdgeCycle(trafficEngine.intersections);

  }, CONFIG.SIMULATION_STEP_MS);

  // 6. Real-time Telemetry Broadcast Loop (~6.6 Hz / 150ms)
  setInterval(() => {
    const now = Date.now();
    const intersections = trafficEngine.getAllIntersections();
    const trafficState = trafficEngine.getState();
    const edgeReadings = edgeEngine.resolvedEdgeState;
    const alerts = edgeEngine.getAlerts();
    const aqascStats = edgeEngine.aqascController.getStats();
    const activeScenario = scenarioManager.getCurrentScenario();

    const telemetryPayload = {
      type: 'TELEMETRY_UPDATE',
      timestamp: now,
      intersections: intersections.map(i => i.toJSON()),
      vehicles: trafficState.vehicles,
      trafficMetrics: {
        totalActiveVehicles: trafficState.totalActiveVehicles,
        totalGenerated: trafficState.totalGenerated,
        totalExited: trafficState.totalExited,
        inflowRate: trafficState.targetInflowRate
      },
      edgeState: edgeReadings,
      aqasc: aqascStats,
      alerts,
      scenario: activeScenario,
      transportStatus: {
        mqtt: mqttManager.getStatus(),
        websocket: wsManager.getStatus()
      }
    };

    // WebSocket broadcast
    wsManager.broadcast(telemetryPayload);

    // MQTT pub/sub transmission
    for (const intObj of intersections) {
      mqttManager.publishTelemetry(intObj.id, {
        signal: intObj.signal,
        metrics: intObj.metrics,
        airQuality: intObj.airQuality
      });
      mqttManager.publishSensorUpdate(intObj.id, edgeReadings[intObj.id] || {});
    }

    // Publish any newly triggered alerts over MQTT
    const recentAlert = alerts[0];
    if (recentAlert && (now - recentAlert.createdAt < CONFIG.TELEMETRY_BROADCAST_MS + 50)) {
      mqttManager.publishAlert(recentAlert);
    }
  }, CONFIG.TELEMETRY_BROADCAST_MS);

  // 7. Periodic Analytics Snapshot Logger (every 2s)
  setInterval(() => {
    const intersections = trafficEngine.getAllIntersections();
    const trafficState = trafficEngine.getState();
    storageService.recordSnapshot(
      intersections,
      trafficState,
      edgeEngine.aqascController.enabled,
      edgeEngine.resolvedEdgeState
    );
  }, CONFIG.ANALYTICS_SNAPSHOT_MS);
}

function _feedSensorGroundTruth(intObj, now) {
  const m = intObj.metrics;
  const aq = intObj.airQuality;
  const env = intObj.environment;
  const diag = intObj.diagnostics;

  // Traffic Sensors
  intObj.getSensor('traffic_veh_ns')?.updateGroundTruth(m.flowRateNS, now);
  intObj.getSensor('traffic_veh_ew')?.updateGroundTruth(m.flowRateEW, now);
  intObj.getSensor('traffic_queue_ns')?.updateGroundTruth(m.queueLenNS, now);
  intObj.getSensor('traffic_queue_ew')?.updateGroundTruth(m.queueLenEW, now);
  intObj.getSensor('traffic_speed_avg')?.updateGroundTruth(m.avgSpeed, now);
  intObj.getSensor('traffic_lane_occ')?.updateGroundTruth(m.laneOccupancy, now);

  // Air Quality Sensors
  intObj.getSensor('aq_pm25')?.updateGroundTruth(aq.pm25, now);
  intObj.getSensor('aq_pm10')?.updateGroundTruth(aq.pm10, now);
  intObj.getSensor('aq_no2')?.updateGroundTruth(aq.no2, now);
  intObj.getSensor('aq_co2')?.updateGroundTruth(aq.co2, now);
  intObj.getSensor('aq_voc')?.updateGroundTruth(aq.voc, now);
  intObj.getSensor('aq_aqi')?.updateGroundTruth(aq.aqi, now);

  // Meteorological Sensors
  intObj.getSensor('env_temp')?.updateGroundTruth(env.temperature, now);
  intObj.getSensor('env_humidity')?.updateGroundTruth(env.humidity, now);
  intObj.getSensor('env_wind_spd')?.updateGroundTruth(env.windSpeed, now);
  intObj.getSensor('env_wind_dir')?.updateGroundTruth(env.windDirection, now);
  intObj.getSensor('env_noise')?.updateGroundTruth(env.noiseLevel, now);

  // Diagnostic Sensors
  intObj.getSensor('diag_rssi')?.updateGroundTruth(diag.rssi, now);
  intObj.getSensor('diag_packet_loss')?.updateGroundTruth(diag.packetLoss, now);
  intObj.getSensor('diag_battery')?.updateGroundTruth(diag.batteryLevel, now);
}

bootstrap().catch(err => {
  console.error('[Fatal Bootstrap Error]', err);
});
