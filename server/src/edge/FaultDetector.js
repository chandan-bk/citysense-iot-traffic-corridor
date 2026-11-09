// CitySense - Sensor Fault Detection & Anomaly Classification Engine
// Evaluates 6 physical fault modes with cross-sensor correlation validation

import { FAULT_MODES, SENSOR_HEALTH } from '../../../shared/constants.js';

export class FaultDetector {
  constructor() {
    this.consecutiveFaultCounter = new Map(); // sensorId -> count
  }

  /**
   * Run multi-criteria diagnosis on sensor
   * @param {Sensor} sensor 
   * @param {Intersection} intersection - For cross-sensor physical correlation
   * @returns {Object} diagnosis { health, detectedMode, confidence, reason }
   */
  diagnose(sensor, intersection) {
    const val = sensor.reportedValue;
    const history = sensor.history;
    const def = sensor.def;
    const sensorId = sensor.id;

    let faultScore = 0;
    let detectedMode = null;
    let diagnosisReason = 'Nominal sensor operating conditions';

    // Check 1: OPEN_CKT (Disconnected / null / NaN / missing telemetry)
    if (val === null || val === undefined || Number.isNaN(val)) {
      detectedMode = FAULT_MODES.OPEN_CKT;
      diagnosisReason = 'Hardware Open Circuit / Disconnected Telemetry: zero signal received';
      sensor.health = SENSOR_HEALTH.DISCONNECTED;
      return { health: SENSOR_HEALTH.DISCONNECTED, detectedMode, confidence: 1.0, diagnosisReason };
    }

    // Check 2: SATURATION (Stuck at physical rail max or min)
    const isSaturatedHigh = (val >= def.thresholdCritical * 1.35 && def.type !== 'diag_battery') || (def.type === 'aq_pm25' && val >= 500);
    const isSaturatedLow = val <= 0 && def.minNormal > 5 && def.type !== 'traffic_speed_avg';
    if (isSaturatedHigh || isSaturatedLow) {
      // Check history: has it remained at rail for multiple ticks?
      const recentVals = history.slice(-5).map(h => h.v);
      const railHold = recentVals.length >= 4 && recentVals.every(v => v !== null && Math.abs(v - val) < 0.05);
      if (railHold) {
        detectedMode = FAULT_MODES.SATURATION;
        diagnosisReason = `ADC Saturation Fault: output clamped at hardware rail (${val} ${def.unit})`;
        sensor.health = SENSOR_HEALTH.CRITICAL;
        return { health: SENSOR_HEALTH.CRITICAL, detectedMode, confidence: 0.95, diagnosisReason };
      }
    }

    // Check 3: ADC_FROZEN (Zero variance over dynamic window)
    if (history.length >= 10) {
      const validPoints = history.slice(-10).map(h => h.v).filter(v => v !== null);
      if (validPoints.length >= 8) {
        const mean = validPoints.reduce((s, x) => s + x, 0) / validPoints.length;
        const variance = validPoints.reduce((s, x) => s + Math.pow(x - mean, 2), 0) / validPoints.length;
        const stdDev = Math.sqrt(variance);

        // In a live city simulation, true physical readings fluctuate with traffic
        // Zero variance over 10 consecutive ticks indicates SAR ADC register stall
        if (stdDev < 0.0001 && validPoints.length >= 8) {
          detectedMode = FAULT_MODES.ADC_FROZEN;
          diagnosisReason = `ADC Register Frozen: absolute 0.00 variance across ${validPoints.length} successive cycles`;
          sensor.health = SENSOR_HEALTH.CRITICAL;
          return { health: SENSOR_HEALTH.CRITICAL, detectedMode, confidence: 0.92, diagnosisReason };
        }
      }
    }

    // Check 4: EMI_NOISE (High-frequency erratic swings / gradient violation)
    if (history.length >= 3) {
      const p1 = history[history.length - 1]?.v;
      const p2 = history[history.length - 2]?.v;
      if (p1 !== null && p2 !== null) {
        const delta = Math.abs(p1 - p2);
        const maxExpectedDelta = (def.maxNormal - def.minNormal || 50) * 0.45;

        if (delta > maxExpectedDelta) {
          // Cross-sensor validation to differentiate EMI noise from true pollution surge!
          const isTrueSpike = this._validatePhysicalEvent(sensor, intersection);
          if (!isTrueSpike) {
            detectedMode = FAULT_MODES.EMI_NOISE;
            diagnosisReason = `EMI Noise Spike Detected: instantaneous delta ${delta.toFixed(1)} violates gradient bound`;
            sensor.health = SENSOR_HEALTH.WARNING;
            return { health: SENSOR_HEALTH.WARNING, detectedMode, confidence: 0.85, diagnosisReason };
          }
        }
      }
    }

    // Check 5: INTERMITTENT (Frequent null toggle cycles)
    if (history.length >= 12) {
      const nullTransitions = history.slice(-12).reduce((cnt, h, idx, arr) => {
        if (idx === 0) return cnt;
        const prevIsNull = arr[idx - 1].v === null;
        const currIsNull = h.v === null;
        return (prevIsNull !== currIsNull) ? cnt + 1 : cnt;
      }, 0);

      if (nullTransitions >= 3) {
        detectedMode = FAULT_MODES.INTERMITTENT;
        diagnosisReason = `Intermittent Contact Flapping: ${nullTransitions} connect/disconnect transitions in window`;
        sensor.health = SENSOR_HEALTH.WARNING;
        return { health: SENSOR_HEALTH.WARNING, detectedMode, confidence: 0.88, diagnosisReason };
      }
    }

    // Check 6: Normal range evaluation
    if (val > def.thresholdCritical) {
      // Is it a verified environmental alert or sensor warning?
      const isTruePhysical = this._validatePhysicalEvent(sensor, intersection);
      if (isTruePhysical) {
        sensor.health = SENSOR_HEALTH.ONLINE; // Sensor is functioning accurately, environment is high!
        diagnosisReason = `High environmental measurement verified by multi-pollutant correlation`;
      } else {
        sensor.health = SENSOR_HEALTH.WARNING;
        diagnosisReason = `Reading exceeds critical threshold without corroborating sensor data`;
      }
    } else if (val > def.thresholdWarning) {
      sensor.health = SENSOR_HEALTH.ONLINE;
      diagnosisReason = `Sensor operating in warning environmental zone`;
    } else {
      sensor.health = SENSOR_HEALTH.ONLINE;
      diagnosisReason = `Nominal operation (${val} ${def.unit})`;
    }

    return {
      health: sensor.health,
      detectedMode,
      confidence: 1.0,
      diagnosisReason
    };
  }

  /**
   * Distinguishes between genuine physical event vs sensor malfunction
   * Genuine environmental pollution causes simultaneous rises in PM10 and CO2!
   */
  _validatePhysicalEvent(sensor, intersection) {
    if (sensor.def.category === 'AIR_QUALITY') {
      const pm10Sensor = intersection.getSensor('aq_pm10');
      const co2Sensor = intersection.getSensor('aq_co2');
      const queueTotal = intersection.metrics.queueLenNS + intersection.metrics.queueLenEW;

      const pm10Elevated = pm10Sensor && pm10Sensor.reportedValue > 65;
      const co2Elevated = co2Sensor && co2Sensor.reportedValue > 500;
      const trafficCongested = queueTotal >= 4;

      // If at least two corroborating factors exist, this is a genuine physical surge
      return (pm10Elevated && co2Elevated) || (trafficCongested && (pm10Elevated || co2Elevated));
    }

    if (sensor.def.category === 'TRAFFIC') {
      const activeVehicles = intersection.metrics.activeVehiclesCount;
      // High vehicle flow jump requires corroborated high traffic density
      return activeVehicles >= 8;
    }

    return true;
  }
}
