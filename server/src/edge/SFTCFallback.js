// CitySense - Sensor-Fault-Tolerant Control (SFTC) Fallback Synthesizer
// Provides spatial interpolation, cross-pollutant regression, and historical reconstruction

import { SENSOR_HEALTH } from '../../../shared/constants.js';

export class SFTCFallback {
  constructor() {
    this.fallbackHistory = [];
  }

  /**
   * Evaluate if fallback is needed and produce virtual synthetic reading
   * @param {Sensor} sensor
   * @param {Intersection} currentIntersection
   * @param {Map<string, Intersection>} allIntersections
   */
  resolveReading(sensor, currentIntersection, allIntersections) {
    const isDegraded = sensor.health === SENSOR_HEALTH.WARNING ||
                       sensor.health === SENSOR_HEALTH.CRITICAL ||
                       sensor.health === SENSOR_HEALTH.DISCONNECTED;

    if (!isDegraded) {
      return {
        value: sensor.reportedValue,
        isFallbackActive: false,
        source: 'DIRECT_HARDWARE_STREAM',
        confidence: 1.0
      };
    }

    // Degraded mode: compute synthetic fallback
    const fallback = this._synthesizeValue(sensor, currentIntersection, allIntersections);

    // Record fallback activation event
    if (sensor.health === SENSOR_HEALTH.CRITICAL || sensor.health === SENSOR_HEALTH.DISCONNECTED) {
      this._logFallbackEvent(sensor, fallback);
    }

    return {
      value: fallback.value,
      isFallbackActive: true,
      source: fallback.source,
      confidence: fallback.confidence,
      originalReported: sensor.reportedValue,
      originalHealth: sensor.health
    };
  }

  _synthesizeValue(sensor, currentInt, allIntersections) {
    const type = sensor.type;

    // --- Strategy A: Air Quality Fallbacks ---
    if (type === 'aq_pm25') {
      // 1. Try local PM10 cross-regression
      const localPM10 = currentInt.getSensor('aq_pm10');
      if (localPM10 && localPM10.health === SENSOR_HEALTH.ONLINE && localPM10.reportedValue !== null) {
        const estimatedPM25 = Number((localPM10.reportedValue * 0.58).toFixed(2));
        return {
          value: estimatedPM25,
          source: 'LOCAL_PM10_CROSS_REGRESSION',
          confidence: 0.88
        };
      }

      // 2. Spatial Neighbor Interpolation from adjacent nodes
      const neighborValues = this._getHealthyNeighborSensorValues('aq_pm25', currentInt.id, allIntersections);
      if (neighborValues.length > 0) {
        const avg = neighborValues.reduce((s, v) => s + v, 0) / neighborValues.length;
        return {
          value: Number(avg.toFixed(2)),
          source: `SPATIAL_NEIGHBOR_INTERPOLATION (${neighborValues.length} nodes)`,
          confidence: 0.80
        };
      }

      // 3. Fallback to historical baseline
      return {
        value: 28.0,
        source: 'HISTORICAL_CORRIDOR_BASELINE',
        confidence: 0.65
      };
    }

    if (type === 'aq_pm10') {
      const localPM25 = currentInt.getSensor('aq_pm25');
      if (localPM25 && localPM25.health === SENSOR_HEALTH.ONLINE && localPM25.reportedValue !== null) {
        return {
          value: Number((localPM25.reportedValue * 1.72).toFixed(2)),
          source: 'LOCAL_PM25_CROSS_REGRESSION',
          confidence: 0.86
        };
      }
      const neighborValues = this._getHealthyNeighborSensorValues('aq_pm10', currentInt.id, allIntersections);
      if (neighborValues.length > 0) {
        const avg = neighborValues.reduce((s, v) => s + v, 0) / neighborValues.length;
        return {
          value: Number(avg.toFixed(2)),
          source: 'SPATIAL_NEIGHBOR_INTERPOLATION',
          confidence: 0.78
        };
      }
      return { value: 50.0, source: 'HISTORICAL_BASELINE', confidence: 0.65 };
    }

    // --- Strategy B: Traffic Queue & Flow Fallbacks ---
    if (type.startsWith('traffic_queue')) {
      // Reconstruct queue using upstream flow rate and historical time-of-day profile
      const isNS = type.includes('ns');
      const upstreamArrivalRate = isNS ? currentInt.metrics.flowRateNS : currentInt.metrics.flowRateEW;
      // Synthesize based on arrival rate and green split ratio
      const estimatedQueue = Math.max(0, Math.round((upstreamArrivalRate / 60) * 18));
      return {
        value: estimatedQueue,
        source: 'UPSTREAM_KINEMATIC_FLOW_ESTIMATION',
        confidence: 0.82
      };
    }

    if (type.startsWith('traffic_veh')) {
      const isNS = type.includes('ns');
      // Use historical rolling average
      const healthyHistory = sensor.history.filter(h => h.v !== null && h.health === SENSOR_HEALTH.ONLINE);
      if (healthyHistory.length >= 3) {
        const recentAvg = healthyHistory.slice(-5).reduce((s, h) => s + h.v, 0) / Math.min(5, healthyHistory.length);
        return {
          value: Number(recentAvg.toFixed(1)),
          source: 'HISTORICAL_MOVING_AVERAGE',
          confidence: 0.79
        };
      }
      return { value: isNS ? 18 : 16, source: 'DEFAULT_ROAD_CAPACITY_MODEL', confidence: 0.70 };
    }

    // --- Strategy C: Meteorological & Diagnostics Fallbacks ---
    if (type.startsWith('env_') || type.startsWith('diag_')) {
      const neighborVals = this._getHealthyNeighborSensorValues(type, currentInt.id, allIntersections);
      if (neighborVals.length > 0) {
        const avg = neighborVals.reduce((s, v) => s + v, 0) / neighborVals.length;
        return {
          value: Number(avg.toFixed(1)),
          source: 'NEIGHBOR_NODE_SPATIAL_AVERAGE',
          confidence: 0.85
        };
      }
      return {
        value: (sensor.def.minNormal + sensor.def.maxNormal) / 2,
        source: 'CATALOGUE_NOMINAL_MIDPOINT',
        confidence: 0.60
      };
    }

    return {
      value: sensor.reportedValue !== null ? sensor.reportedValue : 0,
      source: 'UNRESOLVED_NOMINAL_FALLBACK',
      confidence: 0.50
    };
  }

  _getHealthyNeighborSensorValues(type, excludeIntId, allIntersections) {
    const values = [];
    for (const [id, intObj] of allIntersections.entries()) {
      if (id === excludeIntId) continue;
      const s = intObj.getSensor(type);
      if (s && s.health === SENSOR_HEALTH.ONLINE && s.reportedValue !== null) {
        values.push(s.reportedValue);
      }
    }
    return values;
  }

  _logFallbackEvent(sensor, fallback) {
    // Keep brief record of fallback transitions
    if (this.fallbackHistory.length > 50) this.fallbackHistory.shift();
    this.fallbackHistory.push({
      sensorId: sensor.id,
      faultMode: sensor.activeFault?.mode || 'UNKNOWN_ANOMALY',
      source: fallback.source,
      syntheticValue: fallback.value,
      confidence: fallback.confidence,
      timestamp: Date.now()
    });
  }

  getRecentFallbacks() {
    return [...this.fallbackHistory];
  }
}
