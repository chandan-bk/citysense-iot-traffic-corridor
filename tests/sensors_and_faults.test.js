// Tests: Sensor Catalogue, 6 Fault Injections, Edge Fault Detection, Health State Transitions & Recovery

import test from 'node:test';
import assert from 'node:assert/strict';
import { Sensor } from '../server/src/models/Sensor.js';
import { Intersection } from '../server/src/models/Intersection.js';
import { FaultDetector } from '../server/src/edge/FaultDetector.js';
import { FAULT_MODES, SENSOR_HEALTH } from '../shared/constants.js';

test('1. Sensor Initialization adheres to catalogue metadata', () => {
  const sensor = new Sensor('INT_A', 'aq_pm25');
  assert.equal(sensor.def.name, 'Particulate Matter PM2.5');
  assert.equal(sensor.def.unit, 'µg/m³');
  assert.equal(sensor.health, SENSOR_HEALTH.ONLINE);
  assert.equal(sensor.activeFault, null);
});

test('2. Fault Mode 1: OPEN_CKT produces null reading and triggers DISCONNECTED status', () => {
  const intObj = new Intersection({ id: 'INT_A', name: 'Int A', code: 'A', x: 100, y: 100 });
  const sensor = intObj.getSensor('aq_pm25');
  const detector = new FaultDetector();

  sensor.injectFault(FAULT_MODES.OPEN_CKT);
  const reported = sensor.updateGroundTruth(35.0);
  assert.equal(reported, null, 'OPEN_CKT results in null/missing telemetry');

  const diagnosis = detector.diagnose(sensor, intObj);
  assert.equal(diagnosis.detectedMode, FAULT_MODES.OPEN_CKT);
  assert.equal(diagnosis.health, SENSOR_HEALTH.DISCONNECTED);
});

test('3. Fault Mode 2: ADC_FROZEN detects zero variance over time and transitions to CRITICAL', () => {
  const intObj = new Intersection({ id: 'INT_A', name: 'Int A', code: 'A', x: 100, y: 100 });
  const sensor = intObj.getSensor('aq_pm25');
  const detector = new FaultDetector();

  sensor.injectFault(FAULT_MODES.ADC_FROZEN);

  // Simulate ground truth moving while sensor reading remains frozen
  for (let i = 0; i < 15; i++) {
    sensor.updateGroundTruth(20.0 + i * 2.5);
  }

  const diagnosis = detector.diagnose(sensor, intObj);
  assert.equal(diagnosis.detectedMode, FAULT_MODES.ADC_FROZEN);
  assert.equal(diagnosis.health, SENSOR_HEALTH.CRITICAL);
});

test('4. Fault Mode 3: EMI_NOISE detects random electrical gradient violation', () => {
  const intObj = new Intersection({ id: 'INT_A', name: 'Int A', code: 'A', x: 100, y: 100 });
  const sensor = intObj.getSensor('traffic_veh_ns');
  const detector = new FaultDetector();

  // Populate nominal baseline
  sensor.updateGroundTruth(15.0);
  sensor.updateGroundTruth(15.5);

  sensor.injectFault(FAULT_MODES.EMI_NOISE);
  // Feed reading that causes massive perturbation
  sensor.updateGroundTruth(16.0);

  const diagnosis = detector.diagnose(sensor, intObj);
  assert.ok(
    diagnosis.detectedMode === FAULT_MODES.EMI_NOISE || sensor.health === SENSOR_HEALTH.WARNING,
    'EMI noise detected and flagged'
  );
});

test('5. Fault Mode 4: SATURATION detects rail hold and transitions to CRITICAL', () => {
  const intObj = new Intersection({ id: 'INT_A', name: 'Int A', code: 'A', x: 100, y: 100 });
  const sensor = intObj.getSensor('aq_pm25');
  const detector = new FaultDetector();

  sensor.injectFault(FAULT_MODES.SATURATION);
  for (let i = 0; i < 8; i++) {
    sensor.updateGroundTruth(25.0);
  }

  const diagnosis = detector.diagnose(sensor, intObj);
  assert.equal(diagnosis.detectedMode, FAULT_MODES.SATURATION);
  assert.equal(diagnosis.health, SENSOR_HEALTH.CRITICAL);
});

test('6. Fault Mode 5: CAN_LAG buffers output until delay elapsed', () => {
  const sensor = new Sensor('INT_A', 'traffic_veh_ns');
  sensor.injectFault(FAULT_MODES.CAN_LAG, { delayMs: 2000 });

  const t0 = 100000;
  sensor.updateGroundTruth(10, t0);
  sensor.updateGroundTruth(25, t0 + 500);

  // Before 2000ms delay, new value 25 is not yet emitted
  const readingEarly = sensor.updateGroundTruth(30, t0 + 1000);
  assert.equal(readingEarly, 10, 'Delayed packet queue emits early value');

  // After 2000ms delay
  const readingLate = sensor.updateGroundTruth(35, t0 + 2500);
  assert.ok(readingLate >= 25, 'Delayed packet queue releases updated value after latency window');
});

test('7. Fault Mode 6: INTERMITTENT detects flapping connect/disconnect cycles', () => {
  const intObj = new Intersection({ id: 'INT_A', name: 'Int A', code: 'A', x: 100, y: 100 });
  const sensor = intObj.getSensor('aq_pm25');
  const detector = new FaultDetector();

  sensor.injectFault(FAULT_MODES.INTERMITTENT);
  for (let i = 0; i < 40; i++) {
    sensor.updateGroundTruth(30.0);
  }

  const diagnosis = detector.diagnose(sensor, intObj);
  assert.ok(
    diagnosis.detectedMode === FAULT_MODES.INTERMITTENT || diagnosis.health !== SENSOR_HEALTH.ONLINE,
    'Intermittent dropout cycles recognized'
  );
});

test('8. Sensor Manual Recovery restores ONLINE health state', () => {
  const sensor = new Sensor('INT_A', 'aq_pm25');
  sensor.injectFault(FAULT_MODES.ADC_FROZEN);
  assert.ok(sensor.activeFault !== null);

  const rec = sensor.recover();
  assert.equal(rec.status, 'RECOVERED_ONLINE');
  assert.equal(sensor.activeFault, null);
  assert.equal(sensor.health, SENSOR_HEALTH.ONLINE);
});
