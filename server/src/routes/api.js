// CitySense - Express REST API Controller Routes

import { Router } from 'express';
import { SENSOR_DEFINITIONS } from '../models/SensorCatalogue.js';
import { COMMAND_TYPES, SCENARIO_TYPES } from '../../../shared/constants.js';

export function createApiRouter(trafficEngine, edgeEngine, scenarioManager, storageService, mqttManager, wsManager) {
  const router = Router();

  // 1. Overall System Status
  router.get('/status', (req, res) => {
    const intersections = trafficEngine.getAllIntersections();
    const trafficState = trafficEngine.getState();
    res.json({
      success: true,
      data: {
        simulationTime: Date.now(),
        totalIntersections: intersections.length,
        totalActiveVehicles: trafficState.totalActiveVehicles,
        totalVehiclesGenerated: trafficState.totalGenerated,
        totalVehiclesExited: trafficState.totalExited,
        aqascEnabled: edgeEngine.aqascController.enabled,
        activeScenario: scenarioManager.getCurrentScenario(),
        mqtt: mqttManager.getStatus(),
        websocket: wsManager.getStatus(),
        disclaimer: 'Software-only educational simulation testbed. Readings are synthetic.'
      }
    });
  });

  // 2. Intersections
  router.get('/intersections', (req, res) => {
    const list = trafficEngine.getAllIntersections().map(intObj => intObj.toJSON());
    res.json({ success: true, data: list });
  });

  router.get('/intersections/:id', (req, res) => {
    const intObj = trafficEngine.getIntersection(req.params.id);
    if (!intObj) {
      return res.status(404).json({ success: false, error: 'Intersection not found' });
    }
    res.json({ success: true, data: intObj.toJSON() });
  });

  // 3. Sensor Catalogue
  router.get('/catalogue', (req, res) => {
    res.json({ success: true, data: SENSOR_DEFINITIONS });
  });

  // 4. Sensors List (all or filtered by intersection)
  router.get('/sensors', (req, res) => {
    const { intersectionId, category } = req.query;
    let sensors = [];
    const intersections = trafficEngine.getAllIntersections();

    for (const intObj of intersections) {
      if (!intersectionId || intObj.id === intersectionId) {
        for (const s of intObj.getAllSensors()) {
          const sJson = s.toJSON();
          if (!category || sJson.category === category) {
            sensors.push(sJson);
          }
        }
      }
    }
    res.json({ success: true, count: sensors.length, data: sensors });
  });

  // 5. Fault Injection (SFTC Testing)
  router.post('/faults/inject', (req, res) => {
    const { intersectionId, sensorType, faultMode, params } = req.body;
    const ack = edgeEngine.executeCommand({
      type: COMMAND_TYPES.INJECT_SENSOR_FAULT,
      payload: { intersectionId, sensorType, faultMode, params }
    });
    mqttManager.publishAck(ack);
    res.json({ success: ack.status === 'SUCCESS', data: ack });
  });

  router.post('/faults/recover', (req, res) => {
    const { intersectionId, sensorType } = req.body;
    const ack = edgeEngine.executeCommand({
      type: COMMAND_TYPES.RECOVER_SENSOR,
      payload: { intersectionId, sensorType }
    });
    mqttManager.publishAck(ack);
    res.json({ success: ack.status === 'SUCCESS', data: ack });
  });

  // 6. Actuation / Traffic Control Commands
  router.post('/control/timing', (req, res) => {
    const { intersectionId, greenNS, greenEW } = req.body;
    const ack = edgeEngine.executeCommand({
      type: COMMAND_TYPES.SET_SIGNAL_TIMING,
      payload: { intersectionId, greenNS, greenEW }
    });
    mqttManager.publishAck(ack);
    res.json({ success: ack.status === 'SUCCESS', data: ack });
  });

  router.post('/control/force-phase', (req, res) => {
    const { intersectionId, phase, durationSec } = req.body;
    const ack = edgeEngine.executeCommand({
      type: COMMAND_TYPES.FORCE_PHASE,
      payload: { intersectionId, phase, durationSec }
    });
    mqttManager.publishAck(ack);
    res.json({ success: ack.status === 'SUCCESS', data: ack });
  });

  router.post('/control/aqasc', (req, res) => {
    const { enabled } = req.body;
    const ack = edgeEngine.executeCommand({
      type: enabled ? COMMAND_TYPES.ACTIVATE_AQ_MODE : COMMAND_TYPES.DISABLE_AQ_MODE,
      payload: { enabled }
    });
    mqttManager.publishAck(ack);
    res.json({ success: ack.status === 'SUCCESS', data: ack });
  });

  router.post('/control/restore', (req, res) => {
    const { intersectionId } = req.body;
    const ack = edgeEngine.executeCommand({
      type: COMMAND_TYPES.RESTORE_NOMINAL,
      payload: { intersectionId }
    });
    mqttManager.publishAck(ack);
    res.json({ success: ack.status === 'SUCCESS', data: ack });
  });

  router.post('/control/throttle', (req, res) => {
    const { intersectionId, throttleFactor, inflowRate } = req.body;
    const ack = edgeEngine.executeCommand({
      type: COMMAND_TYPES.THROTTLE_INFLOW,
      payload: { intersectionId, throttleFactor, inflowRate }
    });
    mqttManager.publishAck(ack);
    res.json({ success: ack.status === 'SUCCESS', data: ack });
  });

  // 7. Scenarios
  router.post('/scenarios/apply', (req, res) => {
    const { scenarioType } = req.body;
    const result = scenarioManager.applyScenario(scenarioType);
    res.json({ success: true, data: result });
  });

  router.get('/scenarios/current', (req, res) => {
    res.json({ success: true, data: scenarioManager.getCurrentScenario() });
  });

  // 8. Alerts
  router.get('/alerts', (req, res) => {
    res.json({ success: true, data: edgeEngine.getAlerts() });
  });

  router.post('/alerts/:id/acknowledge', (req, res) => {
    const ok = edgeEngine.acknowledgeAlert(req.params.id);
    res.json({ success: ok });
  });

  router.post('/alerts/:id/resolve', (req, res) => {
    const ok = edgeEngine.resolveAlert(req.params.id);
    res.json({ success: ok });
  });

  // 9. Analytics & AQASC Comparison
  router.get('/analytics', (req, res) => {
    const data = storageService.getAnalyticsSummary();
    const aqascStats = edgeEngine.aqascController.getStats();
    res.json({ success: true, data: { ...data, aqascStats } });
  });

  // 10. Execution Acknowledgements Log
  router.get('/command-acks', (req, res) => {
    res.json({ success: true, data: edgeEngine.getRecentAcks() });
  });

  return router;
}
