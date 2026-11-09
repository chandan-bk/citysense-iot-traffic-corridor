// CitySense - Master Edge Computing Layer Engine
// Orchestrates local sensor diagnosis, fault tolerance (SFTC), and adaptive signal control (AQASC)

import { FaultDetector } from './FaultDetector.js';
import { SFTCFallback } from './SFTCFallback.js';
import { AQASCController } from './AQASCController.js';
import { COMMAND_TYPES, SENSOR_HEALTH } from '../../../shared/constants.js';

export class EdgeEngine {
  constructor(trafficEngine) {
    this.trafficEngine = trafficEngine;
    this.faultDetector = new FaultDetector();
    this.sftcFallback = new SFTCFallback();
    this.aqascController = new AQASCController();

    this.alerts = [];
    this.nextAlertId = 1;
    this.commandAckLog = [];
    this.lastProcessedTime = Date.now();

    // Cache of resolved sensor states { intersectionId: { sensorType: resolvedData } }
    this.resolvedEdgeState = {};
  }

  processEdgeCycle(allIntersections) {
    const edgeReadings = {};

    for (const intObj of allIntersections.values()) {
      edgeReadings[intObj.id] = {};

      for (const sensor of intObj.getAllSensors()) {
        // Step 1: Diagnose sensor health & detect fault modes
        const diagnosis = this.faultDetector.diagnose(sensor, intObj);

        // Step 2: SFTC Fallback synthesis if degraded
        const resolved = this.sftcFallback.resolveReading(sensor, intObj, allIntersections);
        edgeReadings[intObj.id][sensor.type] = {
          sensorId: sensor.id,
          reportedValue: sensor.reportedValue,
          value: resolved.value,
          isFallbackActive: resolved.isFallbackActive,
          fallbackSource: resolved.source,
          confidence: resolved.confidence,
          health: sensor.health,
          detectedFault: diagnosis.detectedMode,
          reason: diagnosis.diagnosisReason
        };

        // Step 3: Trigger Alert if fault is severe
        if (sensor.health === SENSOR_HEALTH.CRITICAL || sensor.health === SENSOR_HEALTH.DISCONNECTED) {
          this._checkAndRaiseAlert(intObj, sensor, diagnosis);
        }
      }
    }

    this.resolvedEdgeState = edgeReadings;

    // Step 4: Run AQASC Environmental Optimization
    this.aqascController.evaluate(allIntersections, this.trafficEngine, edgeReadings);
    this.lastProcessedTime = Date.now();

    return edgeReadings;
  }

  _checkAndRaiseAlert(intObj, sensor, diagnosis) {
    const existing = this.alerts.find(a =>
      a.sensorId === sensor.id && a.status !== 'RESOLVED'
    );

    if (!existing) {
      const alert = {
        id: `ALT_${this.nextAlertId++}`,
        severity: sensor.health === SENSOR_HEALTH.DISCONNECTED ? 'CRITICAL' : 'WARNING',
        intersectionId: intObj.id,
        intersectionName: intObj.name,
        sensorId: sensor.id,
        sensorName: sensor.def.name,
        category: sensor.def.category,
        faultMode: diagnosis.detectedMode || 'SIGNAL_ABNORMALITY',
        description: diagnosis.diagnosisReason,
        status: 'ACTIVE', // 'ACTIVE', 'ACKNOWLEDGED', 'RESOLVED'
        createdAt: Date.now()
      };
      this.alerts.unshift(alert);
      if (this.alerts.length > 50) this.alerts.pop();
    }
  }

  acknowledgeAlert(alertId) {
    const alert = this.alerts.find(a => a.id === alertId);
    if (alert) {
      alert.status = 'ACKNOWLEDGED';
      alert.acknowledgedAt = Date.now();
      return true;
    }
    return false;
  }

  resolveAlert(alertId) {
    const alert = this.alerts.find(a => a.id === alertId);
    if (alert) {
      alert.status = 'RESOLVED';
      alert.resolvedAt = Date.now();
      return true;
    }
    return false;
  }

  // --- Layer 5: Actuation & Command Execution ---
  executeCommand(command) {
    const startTime = Date.now();
    const { type, payload } = command;
    let result = null;
    let status = 'SUCCESS';
    let message = '';

    try {
      switch (type) {
        case COMMAND_TYPES.SET_SIGNAL_TIMING: {
          const { intersectionId, greenNS, greenEW } = payload;
          const intObj = this.trafficEngine.getIntersection(intersectionId);
          if (!intObj) throw new Error(`Intersection not found: ${intersectionId}`);
          result = intObj.applySignalTiming(greenNS, greenEW);
          message = `Signal timing updated: NS=${greenNS}s, EW=${greenEW}s`;
          break;
        }

        case COMMAND_TYPES.FORCE_PHASE: {
          const { intersectionId, phase, durationSec } = payload;
          const intObj = this.trafficEngine.getIntersection(intersectionId);
          if (!intObj) throw new Error(`Intersection not found: ${intersectionId}`);
          result = intObj.forcePhase(phase, durationSec || 15);
          message = `Manual override phase forced: ${phase} for ${durationSec || 15}s`;
          break;
        }

        case COMMAND_TYPES.THROTTLE_INFLOW: {
          const { intersectionId, throttleFactor, inflowRate } = payload;
          if (intersectionId) {
            this.trafficEngine.setIntersectionThrottle(intersectionId, throttleFactor);
            message = `Inflow throttle set to ${throttleFactor} for ${intersectionId}`;
          } else if (inflowRate !== undefined) {
            this.trafficEngine.setInflowRate(inflowRate);
            message = `Global inflow rate set to ${inflowRate} veh/min`;
          }
          result = { throttleFactor, inflowRate };
          break;
        }

        case COMMAND_TYPES.ACTIVATE_AQ_MODE: {
          this.aqascController.setEnabled(true);
          message = 'AQASC air-quality-aware signal control activated';
          result = { aqascEnabled: true };
          break;
        }

        case COMMAND_TYPES.DISABLE_AQ_MODE: {
          this.aqascController.setEnabled(false);
          message = 'AQASC deactivated: returned to nominal splits';
          result = { aqascEnabled: false };
          break;
        }

        case COMMAND_TYPES.RESTORE_NOMINAL: {
          const { intersectionId } = payload || {};
          if (intersectionId) {
            const intObj = this.trafficEngine.getIntersection(intersectionId);
            if (intObj) intObj.restoreNominal();
          } else {
            for (const intObj of this.trafficEngine.getAllIntersections()) {
              intObj.restoreNominal();
            }
            this.trafficEngine.resetAllThrottles();
          }
          message = 'Nominal baseline traffic configuration restored';
          result = { restored: true };
          break;
        }

        case COMMAND_TYPES.INJECT_SENSOR_FAULT: {
          const { intersectionId, sensorType, faultMode, params } = payload;
          const intObj = this.trafficEngine.getIntersection(intersectionId);
          if (!intObj) throw new Error(`Intersection not found: ${intersectionId}`);
          const sensor = intObj.getSensor(sensorType);
          if (!sensor) throw new Error(`Sensor ${sensorType} not found in ${intersectionId}`);
          result = sensor.injectFault(faultMode, params || {});
          message = `Fault ${faultMode} injected into ${sensor.id}`;
          break;
        }

        case COMMAND_TYPES.RECOVER_SENSOR: {
          const { intersectionId, sensorType } = payload;
          const intObj = this.trafficEngine.getIntersection(intersectionId);
          if (!intObj) throw new Error(`Intersection not found: ${intersectionId}`);
          const sensor = intObj.getSensor(sensorType);
          if (!sensor) throw new Error(`Sensor ${sensorType} not found in ${intersectionId}`);
          result = sensor.recover();
          // Also resolve any alerts for this sensor
          this.alerts
            .filter(a => a.sensorId === sensor.id && a.status !== 'RESOLVED')
            .forEach(a => {
              a.status = 'RESOLVED';
              a.resolvedAt = Date.now();
            });
          message = `Sensor ${sensor.id} restored to nominal online state`;
          break;
        }

        default:
          throw new Error(`Unknown command type: ${type}`);
      }
    } catch (err) {
      status = 'ERROR';
      message = err.message;
    }

    const ack = {
      commandId: command.commandId || `CMD_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
      commandType: type,
      status,
      message,
      payload,
      result,
      executionLatencyMs: Date.now() - startTime,
      timestamp: Date.now()
    };

    this.commandAckLog.unshift(ack);
    if (this.commandAckLog.length > 50) this.commandAckLog.pop();

    return ack;
  }

  getAlerts() {
    return [...this.alerts];
  }

  getRecentAcks() {
    return [...this.commandAckLog];
  }
}
