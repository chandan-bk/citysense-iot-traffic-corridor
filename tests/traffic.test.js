// Tests: Traffic Simulation, Signal State Transitions, Vehicle Stopping & Queuing

import test from 'node:test';
import assert from 'node:assert/strict';
import { TrafficEngine } from '../server/src/simulation/TrafficEngine.js';
import { Intersection } from '../server/src/models/Intersection.js';
import { Vehicle } from '../server/src/models/Vehicle.js';
import { SIGNAL_PHASES } from '../shared/constants.js';

test('1. Traffic Signal State Machine transitions properly through all 6 phases', () => {
  const intObj = new Intersection({ id: 'INT_TEST', name: 'Test Intersection', code: 'T', x: 200, y: 200 });

  assert.equal(intObj.signal.currentPhase, SIGNAL_PHASES.NS_GREEN);

  // Advance past NS green time (25s)
  intObj.updateSignal(26.0);
  assert.equal(intObj.signal.currentPhase, SIGNAL_PHASES.NS_YELLOW);

  // Advance past yellow (4s)
  intObj.updateSignal(5.0);
  assert.equal(intObj.signal.currentPhase, SIGNAL_PHASES.ALL_RED_1);

  // Advance past all-red clearance (1s)
  intObj.updateSignal(2.0);
  assert.equal(intObj.signal.currentPhase, SIGNAL_PHASES.EW_GREEN);

  // Advance past EW green (25s)
  intObj.updateSignal(26.0);
  assert.equal(intObj.signal.currentPhase, SIGNAL_PHASES.EW_YELLOW);

  // Advance past yellow
  intObj.updateSignal(5.0);
  assert.equal(intObj.signal.currentPhase, SIGNAL_PHASES.ALL_RED_2);

  // Complete cycle back to NS_GREEN
  intObj.updateSignal(2.0);
  assert.equal(intObj.signal.currentPhase, SIGNAL_PHASES.NS_GREEN);
});

test('2. Vehicle stops smoothly at red signal and does not overshoot stop-line', () => {
  const signalStates = {
    INT_A: { currentPhase: SIGNAL_PHASES.EW_GREEN } // NS approach faces RED
  };
  const intersectionBoxes = {
    INT_A: { x: 280, y: 220, size: 74 } // Stop line for Southbound traffic is at y = 220 - 37 = 183
  };

  // Create Southbound vehicle approaching INT_A from y = 80
  const veh = new Vehicle('V_TEST', 'R_A_SOUTH', 268, 80, 'S', ['INT_A']);
  const initialSpeed = veh.speed;
  assert.ok(initialSpeed > 30, 'Vehicle starts with forward velocity');

  // Simulate multiple steps
  for (let i = 0; i < 40; i++) {
    veh.update(0.1, null, signalStates, intersectionBoxes);
  }

  // Vehicle must stop before entering the intersection box (y < 183)
  assert.ok(veh.y <= 183, `Vehicle position y=${veh.y} must not overshoot stop line 183`);
  assert.equal(veh.speed, 0, 'Vehicle comes to a complete standstill at red light');
  assert.ok(veh.isIdling, 'Vehicle flags isIdling = true when stopped');
});

test('3. Vehicle maintains safe following distance behind lead vehicle', () => {
  const signalStates = { INT_A: { currentPhase: SIGNAL_PHASES.NS_GREEN } };
  const intersectionBoxes = { INT_A: { x: 280, y: 220, size: 74 } };

  // Lead vehicle stopped at y = 150
  const lead = new Vehicle('V_LEAD', 'R_A_SOUTH', 268, 150, 'S', ['INT_A']);
  lead.speed = 0;

  // Trailing vehicle at y = 80
  const trail = new Vehicle('V_TRAIL', 'R_A_SOUTH', 268, 80, 'S', ['INT_A']);

  for (let i = 0; i < 30; i++) {
    trail.update(0.1, lead, signalStates, intersectionBoxes);
  }

  const gap = (lead.y - lead.length / 2) - (trail.y + trail.length / 2);
  assert.ok(gap >= 18, `Safe distance preserved (gap=${gap}px >= 18px)`);
  assert.equal(trail.speed, 0, 'Trailing vehicle stops safely behind lead without collision');
});

test('4. Full TrafficEngine spawns and updates vehicles in 4-intersection arterial grid', () => {
  const engine = new TrafficEngine();
  assert.equal(engine.getAllIntersections().length, 4);

  // Run 50 simulation steps (5 seconds)
  for (let i = 0; i < 50; i++) {
    engine.update(0.1);
  }

  const state = engine.getState();
  assert.ok(state.totalActiveVehicles > 0, 'Active vehicles generated and travelling');
  assert.ok(state.totalGenerated > 0, 'Total vehicles generated tracked');
});
