// Tests: Air Quality Dispersion Calculations, Vehicle Emissions, EPA AQI Sub-Indices

import test from 'node:test';
import assert from 'node:assert/strict';
import { AirQualityEngine } from '../server/src/simulation/AirQualityEngine.js';
import { Intersection } from '../server/src/models/Intersection.js';

test('1. Air Quality Engine accurately responds to vehicle density and idling queues', () => {
  const engine = new AirQualityEngine();
  const intObj = new Intersection({ id: 'INT_TEST', name: 'Test Intersection', code: 'T', x: 200, y: 200 });

  const initialPM25 = intObj.airQuality.pm25;

  // Set high queue congestion: 12 vehicles idling
  intObj.metrics.queueLenNS = 6;
  intObj.metrics.queueLenEW = 6;
  intObj.metrics.activeVehiclesCount = 18;

  // Run 30 updates
  for (let i = 0; i < 30; i++) {
    engine.update([intObj], 0.1);
  }

  // PM2.5, NO2, and CO2 must increase
  assert.ok(intObj.airQuality.pm25 > initialPM25, 'PM2.5 rises due to vehicular congestion');
  assert.ok(intObj.airQuality.co2 > 430, 'CO2 concentration increases with idling vehicles');
  assert.ok(intObj.airQuality.aqi >= 50, 'Composite AQI reflects elevated pollution');
});

test('2. Composite EPA AQI Sub-Index breakpoints calculate accurately', () => {
  const engine = new AirQualityEngine();

  // Good range: PM2.5 = 10 -> AQI <= 50
  const aqiGood = engine.calculateCompositeAQI(10.0, 30.0, 20.0);
  assert.ok(aqiGood >= 0 && aqiGood <= 50, `Good AQI: expected <= 50, got ${aqiGood}`);

  // Moderate range: PM2.5 = 25 -> AQI between 51 and 100
  const aqiMod = engine.calculateCompositeAQI(25.0, 70.0, 45.0);
  assert.ok(aqiMod >= 51 && aqiMod <= 100, `Moderate AQI: expected 51-100, got ${aqiMod}`);

  // Unhealthy range: PM2.5 = 65 -> AQI between 151 and 200
  const aqiUnhealthy = engine.calculateCompositeAQI(65.0, 160.0, 110.0);
  assert.ok(aqiUnhealthy >= 151 && aqiUnhealthy <= 200, `Unhealthy AQI: expected 151-200, got ${aqiUnhealthy}`);
});
