// CitySense - Virtual Sensor Instance Model with Fault Perturbation Engine

import { getSensorDefinition } from './SensorCatalogue.js';
import { FAULT_MODES, SENSOR_HEALTH } from '../../../shared/constants.js';

export class Sensor {
  constructor(intersectionId, type) {
    this.intersectionId = intersectionId;
    this.type = type;
    this.id = `${intersectionId}_${type}`;
    this.def = getSensorDefinition(type) || {
      name: type,
      category: 'MISC',
      unit: '',
      minNormal: 0,
      maxNormal: 100,
      thresholdWarning: 80,
      thresholdCritical: 90,
      samplingRateHz: 1,
      supportedFaults: Object.values(FAULT_MODES)
    };

    // State
    this.groundTruthValue = (this.def.minNormal + this.def.maxNormal) / 2;
    this.reportedValue = this.groundTruthValue;
    this.health = SENSOR_HEALTH.ONLINE;
    this.activeFault = null; // null or { mode, injectedAt, params }
    this.lastUpdated = Date.now();
    this.sequenceNum = 0;

    // Fault state accumulators
    this.frozenFrozenValue = null;
    this.intermittentCounter = 0;
    this.lagQueue = []; // For CAN_LAG simulated delays

    // Sliding history buffer for statistical analysis (e.g., rolling variance, slope)
    this.history = [];
    this.maxHistory = 40;
  }

  injectFault(mode, params = {}) {
    if (!FAULT_MODES[mode]) {
      throw new Error(`Unsupported fault mode: ${mode}`);
    }
    this.activeFault = {
      mode,
      injectedAt: Date.now(),
      params: { ...params }
    };
    if (mode === FAULT_MODES.ADC_FROZEN) {
      this.frozenFrozenValue = this.reportedValue;
    }
    return {
      sensorId: this.id,
      mode,
      status: 'FAULT_INJECTED',
      timestamp: Date.now()
    };
  }

  recover() {
    const prevFault = this.activeFault;
    this.activeFault = null;
    this.frozenFrozenValue = null;
    this.lagQueue = [];
    this.health = SENSOR_HEALTH.ONLINE;
    return {
      sensorId: this.id,
      recoveredFrom: prevFault ? prevFault.mode : null,
      status: 'RECOVERED_ONLINE',
      timestamp: Date.now()
    };
  }

  updateGroundTruth(newGroundTruth, currentTime = Date.now()) {
    this.groundTruthValue = Number(newGroundTruth.toFixed(2));
    this.lastUpdated = currentTime;
    this.sequenceNum++;

    // Apply active fault perturbation
    const output = this._computeReportedValue(this.groundTruthValue, currentTime);
    this.reportedValue = output;

    // Update history
    this.history.push({
      t: currentTime,
      v: this.reportedValue,
      raw: this.groundTruthValue,
      health: this.health
    });
    if (this.history.length > this.maxHistory) {
      this.history.shift();
    }

    return this.reportedValue;
  }

  _computeReportedValue(trueVal, currentTime) {
    if (!this.activeFault) {
      // Nominal operation with realistic minute measurement jitter (Gaussian-like noise +-1.5%)
      const normalJitter = (Math.random() - 0.5) * 0.03 * (this.def.maxNormal - this.def.minNormal || 10);
      const floorVal = this.def.minNormal < 0 ? -120 : 0;
      return Math.max(floorVal, Number((trueVal + normalJitter).toFixed(2)));
    }

    const { mode, params } = this.activeFault;

    switch (mode) {
      case FAULT_MODES.OPEN_CKT:
        // Broken wire / pin pull-down to 0 or null reading
        return null;

      case FAULT_MODES.ADC_FROZEN:
        // Bit-lock / ADC SAR stall at historical snapshot value
        return this.frozenFrozenValue !== null ? this.frozenFrozenValue : trueVal;

      case FAULT_MODES.EMI_NOISE:
        // Electromagnetic interference: massive high-frequency inductive voltage spikes
        const noiseAmplitude = (this.def.maxNormal - this.def.minNormal || 50) * 1.5;
        const noise = (0.75 + Math.random() * 0.75) * noiseAmplitude;
        return Number((trueVal + noise).toFixed(2));

      case FAULT_MODES.SATURATION:
        // Pinned to maximum rail (or minimum if specified)
        const saturateHigh = params.saturateLow ? this.def.minNormal : (this.def.thresholdCritical * 1.5 || 999);
        return Number(saturateHigh.toFixed(2));

      case FAULT_MODES.CAN_LAG:
        // High communication delay: buffer values and emit only after delayMs (e.g. 3000ms)
        const delayMs = params.delayMs || 3000;
        this.lagQueue.push({ val: trueVal, time: currentTime });
        const readyItems = this.lagQueue.filter(item => currentTime - item.time >= delayMs);
        if (readyItems.length > 0) {
          const item = readyItems[readyItems.length - 1];
          // Prune older items
          this.lagQueue = this.lagQueue.filter(i => i.time > item.time);
          return item.val;
        }
        // If nothing ready yet, keep emitting the oldest available or freeze temporarily
        return this.lagQueue[0]?.val || trueVal;

      case FAULT_MODES.INTERMITTENT:
        // Flaps between normal and disconnected every 15 ticks (~1.5s)
        this.intermittentCounter++;
        if ((this.intermittentCounter % 30) < 15) {
          return null; // Dropout
        }
        return Number((trueVal + (Math.random() - 0.5) * 2).toFixed(2));

      default:
        return trueVal;
    }
  }

  toJSON() {
    return {
      id: this.id,
      intersectionId: this.intersectionId,
      type: this.type,
      name: this.def.name,
      category: this.def.category,
      unit: this.def.unit,
      groundTruthValue: this.groundTruthValue,
      reportedValue: this.reportedValue,
      health: this.health,
      activeFault: this.activeFault ? this.activeFault.mode : null,
      lastUpdated: this.lastUpdated,
      thresholdWarning: this.def.thresholdWarning,
      thresholdCritical: this.def.thresholdCritical,
      minNormal: this.def.minNormal,
      maxNormal: this.def.maxNormal,
      samplingRateHz: this.def.samplingRateHz,
      hardwareType: this.def.hardwareType,
      supportedFaults: this.def.supportedFaults,
      description: this.def.description
    };
  }
}
