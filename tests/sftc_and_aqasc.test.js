// Tests: Innovation 1 (AQASC), Innovation 2 (SFTC Fallback), and Layer 5 Actuation

import test from 'node:test';
import assert from 'node:assert/strict';
import { TrafficEngine } from '../server/src/simulation/TrafficEngine.js';
import { EdgeEngine } from '../server/src/edge/EdgeEngine.js';
import { SFTCFallback } from '../server/src/edge/SFTCFallback.js';
import { AQASCController } from '../server/src/edge/AQASCController.js';
import { FAULT_MODES, SENSOR_HEALTH, COMMAND_TYPES } from '../shared/constants.js';

test('1. SFTC Fallback: Reconstructs failed PM2.5 using local PM10 cross-regression', () => {
  const trafficEngine = new TrafficEngine();
  const fallback = new SFTCFallback();
  const intA = trafficEngine.getIntersection('INT_A');

  const pm25Sensor = intA.getSensor('aq_pm25');
  const pm10Sensor = intA.getSensor('aq_pm10');
  pm10Sensor.reportedValue = 100.0; // Healthy PM10 reading

  // Force PM2.5 into CRITICAL state
  pm25Sensor.health = SENSOR_HEALTH.CRITICAL;
  pm25Sensor.reportedValue = null;

  const resolved = fallback.resolveReading(pm25Sensor, intA, trafficEngine.intersections);

  assert.equal(resolved.isFallbackActive, true);
  assert.equal(resolved.source, 'LOCAL_PM10_CROSS_REGRESSION');
  assert.equal(resolved.value, 58.0); // 100 * 0.58
  assert.ok(resolved.confidence >= 0.85);
});

test('2. SFTC Fallback: Reconstructs failed PM2.5 using Spatial Neighbor Interpolation when local PM10 also unavailable', () => {
  const trafficEngine = new TrafficEngine();
  const fallback = new SFTCFallback();
  const intA = trafficEngine.getIntersection('INT_A');
  const intB = trafficEngine.getIntersection('INT_B');
  const intC = trafficEngine.getIntersection('INT_C');

  // Both local PM2.5 and PM10 are unavailable at INT_A
  const pm25A = intA.getSensor('aq_pm25');
  const pm10A = intA.getSensor('aq_pm10');
  pm25A.health = SENSOR_HEALTH.DISCONNECTED;
  pm10A.health = SENSOR_HEALTH.CRITICAL;

  // Neighbors INT_B and INT_C have healthy PM2.5 sensors
  intB.getSensor('aq_pm25').health = SENSOR_HEALTH.ONLINE;
  intB.getSensor('aq_pm25').reportedValue = 30.0;

  intC.getSensor('aq_pm25').health = SENSOR_HEALTH.ONLINE;
  intC.getSensor('aq_pm25').reportedValue = 40.0;

  const resolved = fallback.resolveReading(pm25A, intA, trafficEngine.intersections);

  assert.equal(resolved.isFallbackActive, true);
  assert.ok(resolved.source.includes('SPATIAL_NEIGHBOR_INTERPOLATION'));
  assert.ok(resolved.value >= 30.0 && resolved.value <= 40.0, 'Interpolated within neighbor bounds');
});

test('3. AQASC Controller: Triggers green flush extension and throttles upstream inflow during high pollution', () => {
  const trafficEngine = new TrafficEngine();
  const controller = new AQASCController();
  const intB = trafficEngine.getIntersection('INT_B'); // Sensitive Hospital Zone

  // Simulate elevated PM2.5 and queue buildup on EW approach
  const edgeReadings = {
    INT_B: {
      aq_pm25: { value: 78.0 },
      aq_aqi: { value: 165 },
      traffic_queue_ns: { value: 2 },
      traffic_queue_ew: { value: 12 } // 12 vehicles idling EW
    }
  };

  controller.evaluate(trafficEngine.intersections, trafficEngine, edgeReadings);

  // Check that signal timing was dynamically modified
  assert.equal(intB.signal.aqascModifications.active, true);
  assert.ok(intB.signal.aqascModifications.ewDeltaSec > 0, 'Extended EW Green to flush idling queue');
  assert.ok(intB.signal.aqascModifications.reason.includes('AQASC ACTIVATED'));
  assert.ok(intB.signal.aqascModifications.reason.includes('Priority flush extended EW Green'));

  // Check upstream inflow throttling
  assert.ok(trafficEngine.inflowThrottle['INT_A'] < 1.0, 'Upstream entrance INT_A is throttled');

  // Check decision log record
  const log = controller.getDecisionLog();
  assert.ok(log.length > 0);
  assert.equal(log[log.length - 1].intersectionId, 'INT_B');
});

test('4. Layer 5 Actuation: Executes command and returns structured execution acknowledgement', () => {
  const trafficEngine = new TrafficEngine();
  const edgeEngine = new EdgeEngine(trafficEngine);

  const command = {
    commandId: 'TEST_CMD_101',
    type: COMMAND_TYPES.SET_SIGNAL_TIMING,
    payload: {
      intersectionId: 'INT_A',
      greenNS: 35,
      greenEW: 20
    }
  };

  const ack = edgeEngine.executeCommand(command);

  assert.equal(ack.commandId, 'TEST_CMD_101');
  assert.equal(ack.status, 'SUCCESS');
  assert.equal(ack.commandType, COMMAND_TYPES.SET_SIGNAL_TIMING);
  assert.ok(typeof ack.executionLatencyMs === 'number');

  const intA = trafficEngine.getIntersection('INT_A');
  assert.equal(intA.signal.greenTimeNS, 35);
  assert.equal(intA.signal.greenTimeEW, 20);
});
