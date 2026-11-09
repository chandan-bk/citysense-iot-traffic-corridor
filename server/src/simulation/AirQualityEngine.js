// CitySense - Educational Air Quality Mathematical Simulation Engine
// Illustrative multi-pollutant dispersion and queuing emission model

export class AirQualityEngine {
  constructor() {
    this.modelSmoothingFactor = 0.06; // Exponential smoothing alpha (prevents step changes)
    this.disclaimer = 'Educational illustrative simulation model. Not a certified atmospheric dispersion or regulatory model.';

    // Base atmospheric background parameters
    this.ambientBaseline = {
      pm25: 18.0,  // µg/m³
      pm10: 38.0,  // µg/m³
      no2: 24.0,   // ppb
      co2: 415.0,  // ppm
      voc: 85.0    // ppb
    };

    // Empirical simulation emission coefficients
    this.coeffs = {
      k_veh_pm25: 0.95,      // PM2.5 per active vehicle
      k_idle_pm25: 2.40,     // Heavy PM2.5 penalty per idling queued vehicle
      k_wind_disp_pm25: 1.85,// Wind speed dispersion factor
      k_veh_no2: 1.40,
      k_idle_no2: 3.20,
      k_veh_co2: 7.5,
      k_idle_co2: 18.0
    };
  }

  update(intersections, dtSec) {
    // 1. Calculate emissions and dispersion for each intersection
    for (const intObj of intersections) {
      const qNS = intObj.metrics.queueLenNS;
      const qEW = intObj.metrics.queueLenEW;
      const totalQueue = qNS + qEW;
      const activeVehicles = intObj.metrics.activeVehiclesCount;
      const windSpeed = intObj.environment.windSpeed;

      // Mathematical Target Steady-State Calculation
      // PM2.5 target = baseline + k1*density + k2*idling - k3*wind
      const targetPM25 = Math.max(
        8.0,
        this.ambientBaseline.pm25 +
        this.coeffs.k_veh_pm25 * activeVehicles +
        this.coeffs.k_idle_pm25 * totalQueue -
        this.coeffs.k_wind_disp_pm25 * (windSpeed - 2.0)
      );

      // Smooth step transition (exponential lag model)
      const alpha = this.modelSmoothingFactor * (dtSec / 0.1);
      intObj.airQuality.pm25 += alpha * (targetPM25 - intObj.airQuality.pm25);

      // Realistic cross-pollutant physical correlation
      const targetPM10 = intObj.airQuality.pm25 * 1.72 + (activeVehicles * 0.8) + 6.0;
      intObj.airQuality.pm10 += alpha * (targetPM10 - intObj.airQuality.pm10);

      const targetNO2 = Math.max(
        12.0,
        this.ambientBaseline.no2 +
        this.coeffs.k_veh_no2 * activeVehicles +
        this.coeffs.k_idle_no2 * totalQueue -
        1.2 * windSpeed
      );
      intObj.airQuality.no2 += alpha * (targetNO2 - intObj.airQuality.no2);

      const targetCO2 = Math.max(
        390.0,
        this.ambientBaseline.co2 +
        this.coeffs.k_veh_co2 * activeVehicles +
        this.coeffs.k_idle_co2 * totalQueue -
        4.0 * windSpeed
      );
      intObj.airQuality.co2 += alpha * (targetCO2 - intObj.airQuality.co2);

      const targetVOC = Math.max(
        50.0,
        this.ambientBaseline.voc + (2.5 * activeVehicles) + (5.5 * totalQueue) - (1.5 * windSpeed)
      );
      intObj.airQuality.voc += alpha * (targetVOC - intObj.airQuality.voc);

      // Compute Multi-Pollutant Standard Composite AQI
      intObj.airQuality.aqi = this.calculateCompositeAQI(
        intObj.airQuality.pm25,
        intObj.airQuality.pm10,
        intObj.airQuality.no2
      );

      // Noise responds to active traffic & queues
      intObj.environment.noiseLevel = Math.min(88, Math.max(48, 52 + activeVehicles * 1.1 + totalQueue * 1.4));
    }
  }

  /**
   * EPA Standard Linear Breakpoint Sub-Index Formula:
   * Ip = [ (Ihi - Ilo) / (BPhi - BPlo) ] * (Cp - BPlo) + Ilo
   */
  calculateCompositeAQI(pm25, pm10, no2) {
    const subPM25 = this._subIndex(pm25, [
      { bpLo: 0, bpHi: 12.0, iLo: 0, iHi: 50 },
      { bpLo: 12.1, bpHi: 35.4, iLo: 51, iHi: 100 },
      { bpLo: 35.5, bpHi: 55.4, iLo: 101, iHi: 150 },
      { bpLo: 55.5, bpHi: 150.4, iLo: 151, iHi: 200 },
      { bpLo: 150.5, bpHi: 250.4, iLo: 201, iHi: 300 },
      { bpLo: 250.5, bpHi: 500.0, iLo: 301, iHi: 500 }
    ]);

    const subPM10 = this._subIndex(pm10, [
      { bpLo: 0, bpHi: 54, iLo: 0, iHi: 50 },
      { bpLo: 55, bpHi: 154, iLo: 51, iHi: 100 },
      { bpLo: 155, bpHi: 254, iLo: 101, iHi: 150 },
      { bpLo: 255, bpHi: 354, iLo: 151, iHi: 200 },
      { bpLo: 355, bpHi: 424, iLo: 201, iHi: 300 },
      { bpLo: 425, bpHi: 604, iLo: 301, iHi: 500 }
    ]);

    const subNO2 = this._subIndex(no2, [
      { bpLo: 0, bpHi: 53, iLo: 0, iHi: 50 },
      { bpLo: 54, bpHi: 100, iLo: 51, iHi: 100 },
      { bpLo: 101, bpHi: 360, iLo: 101, iHi: 150 },
      { bpLo: 361, bpHi: 649, iLo: 151, iHi: 200 }
    ]);

    // Composite AQI is driven by the maximum critical sub-index
    return Math.round(Math.max(subPM25, subPM10, subNO2));
  }

  _subIndex(c, table) {
    for (const b of table) {
      if (c >= b.bpLo && c <= b.bpHi) {
        return ((b.iHi - b.iLo) / (b.bpHi - b.bpLo)) * (c - b.bpLo) + b.iLo;
      }
    }
    if (c > table[table.length - 1].bpHi) return 500;
    return 0;
  }
}
