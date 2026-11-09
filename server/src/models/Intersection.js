// CitySense - Intersection Traffic Node Model & Signal Controller State Machine

import { SIGNAL_PHASES } from '../../../shared/constants.js';
import { Sensor } from './Sensor.js';
import { SENSOR_DEFINITIONS } from './SensorCatalogue.js';

export class Intersection {
  constructor(config) {
    this.id = config.id;
    this.name = config.name;
    this.code = config.code;
    this.x = config.x;
    this.y = config.y;
    this.size = config.size || 72;
    this.sensitiveZone = !!config.sensitiveZone;
    this.sensitiveType = config.sensitiveType || 'Standard Urban';
    this.desc = config.desc || '';

    // Signal Controller Parameters
    this.signal = {
      currentPhase: SIGNAL_PHASES.NS_GREEN,
      phaseElapsedSec: 0,
      phaseDurationSec: 25, // Current active phase duration target
      cycleLength: 60,
      greenTimeNS: 25,
      yellowTimeNS: 4,
      allRedTime1: 1,
      greenTimeEW: 25,
      yellowTimeEW: 4,
      allRedTime2: 1,
      mode: 'NOMINAL', // 'NOMINAL' | 'AQASC_ADAPTIVE' | 'MANUAL_OVERRIDE'
      isManualOverride: false,
      manualHoldUntil: 0,
      aqascModifications: {
        active: false,
        nsDeltaSec: 0,
        ewDeltaSec: 0,
        reason: 'Operating under nominal Webster cycle splits'
      }
    };

    // Real-time Traffic Counters (Ground Truth)
    this.metrics = {
      queueLenNS: 0,
      queueLenEW: 0,
      activeVehiclesCount: 0,
      totalCrossedNS: 0,
      totalCrossedEW: 0,
      flowRateNS: 18, // veh/min
      flowRateEW: 16,
      avgSpeed: 42.0, // km/h
      laneOccupancy: 35.0 // %
    };

    // Environmental Ground Truth
    this.airQuality = {
      pm25: 28.5,
      pm10: 52.0,
      no2: 32.0,
      co2: 430.0,
      voc: 110.0,
      aqi: 68
    };

    this.environment = {
      temperature: 26.5,
      humidity: 58.0,
      windSpeed: 3.2,
      windDirection: 220, // South-West breeze
      noiseLevel: 62.0
    };

    // Diagnostics Ground Truth
    this.diagnostics = {
      rssi: -58,
      packetLoss: 0.2,
      batteryLevel: 98,
      gatewayCpu: 24,
      uptime: 1200
    };

    // Virtual Sensors Map
    this.sensors = new Map();
    this._initializeSensors();
  }

  _initializeSensors() {
    for (const def of SENSOR_DEFINITIONS) {
      const sensor = new Sensor(this.id, def.type);
      this.sensors.set(def.type, sensor);
    }
  }

  getSensor(type) {
    return this.sensors.get(type);
  }

  getAllSensors() {
    return Array.from(this.sensors.values());
  }

  updateSignal(dtSec, currentTime = Date.now()) {
    // Check manual override expiry
    if (this.signal.isManualOverride && currentTime >= this.signal.manualHoldUntil) {
      this.signal.isManualOverride = false;
      this.signal.mode = this.signal.aqascModifications.active ? 'AQASC_ADAPTIVE' : 'NOMINAL';
    }

    if (this.signal.isManualOverride) {
      // Phase is locked during manual override
      this.signal.phaseElapsedSec += dtSec;
      return;
    }

    this.signal.phaseElapsedSec += dtSec;

    // Transition State Machine
    if (this.signal.phaseElapsedSec >= this.signal.phaseDurationSec) {
      this._transitionToNextPhase();
    }
  }

  _transitionToNextPhase() {
    this.signal.phaseElapsedSec = 0;
    const { currentPhase } = this.signal;

    // Active durations including any AQASC dynamic tuning
    const effectiveGreenNS = Math.max(10, Math.min(50, this.signal.greenTimeNS + this.signal.aqascModifications.nsDeltaSec));
    const effectiveGreenEW = Math.max(10, Math.min(50, this.signal.greenTimeEW + this.signal.aqascModifications.ewDeltaSec));

    switch (currentPhase) {
      case SIGNAL_PHASES.NS_GREEN:
        this.signal.currentPhase = SIGNAL_PHASES.NS_YELLOW;
        this.signal.phaseDurationSec = this.signal.yellowTimeNS;
        break;

      case SIGNAL_PHASES.NS_YELLOW:
        this.signal.currentPhase = SIGNAL_PHASES.ALL_RED_1;
        this.signal.phaseDurationSec = this.signal.allRedTime1;
        break;

      case SIGNAL_PHASES.ALL_RED_1:
        this.signal.currentPhase = SIGNAL_PHASES.EW_GREEN;
        this.signal.phaseDurationSec = effectiveGreenEW;
        break;

      case SIGNAL_PHASES.EW_GREEN:
        this.signal.currentPhase = SIGNAL_PHASES.EW_YELLOW;
        this.signal.phaseDurationSec = this.signal.yellowTimeEW;
        break;

      case SIGNAL_PHASES.EW_YELLOW:
        this.signal.currentPhase = SIGNAL_PHASES.ALL_RED_2;
        this.signal.phaseDurationSec = this.signal.allRedTime2;
        break;

      case SIGNAL_PHASES.ALL_RED_2:
      default:
        this.signal.currentPhase = SIGNAL_PHASES.NS_GREEN;
        this.signal.phaseDurationSec = effectiveGreenNS;
        break;
    }
  }

  applySignalTiming(greenNS, greenEW) {
    this.signal.greenTimeNS = Number(greenNS);
    this.signal.greenTimeEW = Number(greenEW);
    this.signal.cycleLength = this.signal.greenTimeNS + this.signal.yellowTimeNS + this.signal.allRedTime1 +
                              this.signal.greenTimeEW + this.signal.yellowTimeEW + this.signal.allRedTime2;
    return {
      status: 'TIMING_APPLIED',
      intersectionId: this.id,
      greenTimeNS: this.signal.greenTimeNS,
      greenTimeEW: this.signal.greenTimeEW,
      cycleLength: this.signal.cycleLength
    };
  }

  forcePhase(phase, durationSec = 15) {
    if (!SIGNAL_PHASES[phase]) {
      throw new Error(`Invalid phase name: ${phase}`);
    }
    this.signal.currentPhase = phase;
    this.signal.phaseElapsedSec = 0;
    this.signal.phaseDurationSec = durationSec;
    this.signal.isManualOverride = true;
    this.signal.mode = 'MANUAL_OVERRIDE';
    this.signal.manualHoldUntil = Date.now() + durationSec * 1000;

    return {
      status: 'PHASE_FORCED',
      intersectionId: this.id,
      phase,
      holdDurationSec: durationSec
    };
  }

  restoreNominal() {
    this.signal.isManualOverride = false;
    this.signal.aqascModifications.active = false;
    this.signal.aqascModifications.nsDeltaSec = 0;
    this.signal.aqascModifications.ewDeltaSec = 0;
    this.signal.aqascModifications.reason = 'Nominal balanced split restored';
    this.signal.mode = 'NOMINAL';
    this.signal.greenTimeNS = 25;
    this.signal.greenTimeEW = 25;
    return {
      status: 'NOMINAL_RESTORED',
      intersectionId: this.id
    };
  }

  toJSON() {
    return {
      id: this.id,
      name: this.name,
      code: this.code,
      x: this.x,
      y: this.y,
      size: this.size,
      sensitiveZone: this.sensitiveZone,
      sensitiveType: this.sensitiveType,
      desc: this.desc,
      signal: {
        currentPhase: this.signal.currentPhase,
        phaseElapsedSec: Math.round(this.signal.phaseElapsedSec * 10) / 10,
        phaseDurationSec: this.signal.phaseDurationSec,
        timeRemainingSec: Math.max(0, Math.round((this.signal.phaseDurationSec - this.signal.phaseElapsedSec) * 10) / 10),
        cycleLength: this.signal.cycleLength,
        greenTimeNS: this.signal.greenTimeNS,
        greenTimeEW: this.signal.greenTimeEW,
        mode: this.signal.mode,
        isManualOverride: this.signal.isManualOverride,
        aqascModifications: this.signal.aqascModifications
      },
      metrics: {
        queueLenNS: this.metrics.queueLenNS,
        queueLenEW: this.metrics.queueLenEW,
        totalQueue: this.metrics.queueLenNS + this.metrics.queueLenEW,
        activeVehiclesCount: this.metrics.activeVehiclesCount,
        flowRateNS: Math.round(this.metrics.flowRateNS * 10) / 10,
        flowRateEW: Math.round(this.metrics.flowRateEW * 10) / 10,
        avgSpeed: Math.round(this.metrics.avgSpeed * 10) / 10,
        laneOccupancy: Math.round(this.metrics.laneOccupancy * 10) / 10
      },
      airQuality: {
        pm25: Math.round(this.airQuality.pm25 * 10) / 10,
        pm10: Math.round(this.airQuality.pm10 * 10) / 10,
        no2: Math.round(this.airQuality.no2 * 10) / 10,
        co2: Math.round(this.airQuality.co2 * 10) / 10,
        voc: Math.round(this.airQuality.voc * 10) / 10,
        aqi: Math.round(this.airQuality.aqi)
      },
      environment: {
        temperature: Math.round(this.environment.temperature * 10) / 10,
        humidity: Math.round(this.environment.humidity * 10) / 10,
        windSpeed: Math.round(this.environment.windSpeed * 10) / 10,
        windDirection: Math.round(this.environment.windDirection),
        noiseLevel: Math.round(this.environment.noiseLevel * 10) / 10
      },
      diagnostics: { ...this.diagnostics },
      sensors: this.getAllSensors().map(s => s.toJSON())
    };
  }
}
