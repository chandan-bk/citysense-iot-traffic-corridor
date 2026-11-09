// CitySense - One-Click Scenario Simulation Manager

import { SCENARIO_TYPES, FAULT_MODES } from '../../../shared/constants.js';

export class ScenarioManager {
  constructor(trafficEngine, edgeEngine, airQualityEngine) {
    this.trafficEngine = trafficEngine;
    this.edgeEngine = edgeEngine;
    this.airQualityEngine = airQualityEngine;
    this.activeScenario = SCENARIO_TYPES.NORMAL_CITY;
    this.scenarioDescription = 'Moderate traffic flow, nominal atmospheric baseline, fully operational sensor grid.';
  }

  applyScenario(scenarioType) {
    this.activeScenario = scenarioType;

    // Reset all sensors and controllers to nominal state first
    for (const intObj of this.trafficEngine.getAllIntersections()) {
      intObj.restoreNominal();
      for (const s of intObj.getAllSensors()) {
        s.recover();
      }
    }
    this.trafficEngine.resetAllThrottles();
    this.edgeEngine.aqascController.setEnabled(true);

    switch (scenarioType) {
      case SCENARIO_TYPES.NORMAL_CITY:
        this.trafficEngine.setInflowRate(16);
        this.scenarioDescription = 'Normal City: Moderate traffic flow (16 veh/min), baseline AQI ~60, 100% sensor grid operational.';
        break;

      case SCENARIO_TYPES.MORNING_RUSH:
        this.trafficEngine.setInflowRate(32);
        this.scenarioDescription = 'Morning Rush: Heavy arterial commute (32 veh/min). Queues accumulating on NS and EW gateways; AQASC managing queue emissions.';
        break;

      case SCENARIO_TYPES.SCHOOL_PICKUP:
        this.trafficEngine.setInflowRate(22);
        this.trafficEngine.setIntersectionThrottle('INT_C', 1.4); // Local surge at school
        // Perturb air quality around school zone
        const intC = this.trafficEngine.getIntersection('INT_C');
        if (intC) {
          intC.airQuality.pm25 = 52.0;
          intC.airQuality.no2 = 58.0;
        }
        this.scenarioDescription = 'School Pickup: Concentrated vehicle queue around Intersection C (School Zone). Stricter AQASC threshold active to protect sensitive receptors.';
        break;

      case SCENARIO_TYPES.SENSOR_FAILURE:
        this.trafficEngine.setInflowRate(18);
        // Inject ADC_FROZEN into INT_B PM2.5 and OPEN_CKT into INT_A Queue detector
        this.edgeEngine.executeCommand({
          type: 'INJECT_SENSOR_FAULT',
          payload: {
            intersectionId: 'INT_B',
            sensorType: 'aq_pm25',
            faultMode: FAULT_MODES.ADC_FROZEN
          }
        });
        this.edgeEngine.executeCommand({
          type: 'INJECT_SENSOR_FAULT',
          payload: {
            intersectionId: 'INT_A',
            sensorType: 'traffic_queue_ns',
            faultMode: FAULT_MODES.OPEN_CKT
          }
        });
        this.scenarioDescription = 'Sensor Failure: Hardware faults injected into INT_B (ADC Frozen PM2.5) & INT_A (Open Circuit Loop). SFTC fallback maintains synthesized telemetry.';
        break;

      case SCENARIO_TYPES.AIR_POLLUTION_EVENT:
        this.trafficEngine.setInflowRate(26);
        const intB = this.trafficEngine.getIntersection('INT_B');
        if (intB) {
          intB.airQuality.pm25 = 86.0;
          intB.airQuality.no2 = 94.0;
          intB.airQuality.co2 = 820.0;
          intB.airQuality.aqi = 168;
        }
        this.scenarioDescription = 'Air Pollution Surge: Severe particulate spike at INT_B (Hospital Zone). AQASC initiates emergency green flush & throttles upstream INT_A inflow.';
        break;

      case SCENARIO_TYPES.NETWORK_FAILURE:
        this.trafficEngine.setInflowRate(18);
        // Inject latency and packet loss fault modes into diagnostics
        for (const intObj of this.trafficEngine.getAllIntersections()) {
          intObj.diagnostics.packetLoss = 18.5;
          intObj.diagnostics.rssi = -88;
        }
        this.edgeEngine.executeCommand({
          type: 'INJECT_SENSOR_FAULT',
          payload: {
            intersectionId: 'INT_D',
            sensorType: 'diag_packet_loss',
            faultMode: FAULT_MODES.CAN_LAG,
            params: { delayMs: 4000 }
          }
        });
        this.scenarioDescription = 'Network Link Degradation: 18% simulated packet loss and 4000ms CAN bus lag. Edge controllers continue local autonomous actuation.';
        break;

      default:
        this.scenarioDescription = 'Custom scenario mode.';
    }

    return {
      status: 'SCENARIO_APPLIED',
      scenario: this.activeScenario,
      description: this.scenarioDescription,
      timestamp: Date.now()
    };
  }

  getCurrentScenario() {
    return {
      scenario: this.activeScenario,
      description: this.scenarioDescription
    };
  }
}
