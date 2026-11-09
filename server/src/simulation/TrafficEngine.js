// CitySense - 2D Continuous Traffic Simulation Engine
// Implements 4-intersection arterial grid, kinematics, car-following, and stop-line queuing

import { INTERSECTIONS } from '../../../shared/constants.js';
import { Intersection } from '../models/Intersection.js';
import { Vehicle } from '../models/Vehicle.js';

export class TrafficEngine {
  constructor() {
    this.intersections = new Map();
    this.vehicles = [];
    this.nextVehicleId = 1;
    this.spawnTimers = {};
    this.totalVehiclesGenerated = 0;
    this.totalVehiclesExited = 0;

    // Simulation parameters
    this.targetInflowRate = 18; // vehicles / min baseline per route
    this.inflowThrottle = {
      INT_A: 1.0,
      INT_B: 1.0,
      INT_C: 1.0,
      INT_D: 1.0
    };

    this.routeConfigs = this._initRoutes();
    this._initIntersections();
  }

  _initIntersections() {
    const coords = {
      INT_A: { x: 280, y: 220 },
      INT_B: { x: 720, y: 220 },
      INT_C: { x: 280, y: 580 },
      INT_D: { x: 720, y: 580 }
    };

    for (const item of INTERSECTIONS) {
      const coord = coords[item.id] || { x: 300, y: 300 };
      const intObj = new Intersection({
        ...item,
        x: coord.x,
        y: coord.y,
        size: 74
      });
      this.intersections.set(item.id, intObj);
    }
  }

  _initRoutes() {
    return [
      // North-South Corridor 1 (A -> C)
      { id: 'R_A_SOUTH', dir: 'S', startX: 268, startY: -20, targets: ['INT_A', 'INT_C'], baseRate: 14 },
      // South-North Corridor 1 (C -> A)
      { id: 'R_C_NORTH', dir: 'N', startX: 292, startY: 820, targets: ['INT_C', 'INT_A'], baseRate: 14 },

      // North-South Corridor 2 (B -> D)
      { id: 'R_B_SOUTH', dir: 'S', startX: 708, startY: -20, targets: ['INT_B', 'INT_D'], baseRate: 13 },
      // South-North Corridor 2 (D -> B)
      { id: 'R_D_NORTH', dir: 'N', startX: 732, startY: 820, targets: ['INT_D', 'INT_B'], baseRate: 13 },

      // East-West Corridor 1 (A -> B)
      { id: 'R_A_EAST', dir: 'E', startX: -20, startY: 232, targets: ['INT_A', 'INT_B'], baseRate: 15 },
      // West-East Corridor 1 (B -> A)
      { id: 'R_B_WEST', dir: 'W', startX: 1020, startY: 208, targets: ['INT_B', 'INT_A'], baseRate: 15 },

      // East-West Corridor 2 (C -> D)
      { id: 'R_C_EAST', dir: 'E', startX: -20, startY: 592, targets: ['INT_C', 'INT_D'], baseRate: 12 },
      // West-East Corridor 2 (D -> C)
      { id: 'R_D_WEST', dir: 'W', startX: 1020, startY: 568, targets: ['INT_D', 'INT_C'], baseRate: 12 }
    ];
  }

  update(dtSec, currentTime = Date.now()) {
    // 1. Update Traffic Signals
    for (const intersection of this.intersections.values()) {
      intersection.updateSignal(dtSec, currentTime);
    }

    // 2. Spawn Vehicles
    this._spawnVehicles(dtSec);

    // 3. Prepare signal state lookup & intersection bounding boxes
    const signalStates = {};
    const intersectionBoxes = {};
    for (const [id, intObj] of this.intersections.entries()) {
      signalStates[id] = intObj.signal;
      intersectionBoxes[id] = { x: intObj.x, y: intObj.y, size: intObj.size };
    }

    // 4. Group vehicles by route to find lead vehicles
    const vehiclesByRoute = {};
    for (const v of this.vehicles) {
      if (!vehiclesByRoute[v.routeId]) vehiclesByRoute[v.routeId] = [];
      vehiclesByRoute[v.routeId].push(v);
    }

    // Sort along direction of travel:
    // S: higher y is ahead; N: lower y is ahead; E: higher x is ahead; W: lower x is ahead.
    for (const routeId in vehiclesByRoute) {
      const list = vehiclesByRoute[routeId];
      const dir = list[0].dir;
      if (dir === 'S') list.sort((a, b) => b.y - a.y);
      else if (dir === 'N') list.sort((a, b) => a.y - b.y);
      else if (dir === 'E') list.sort((a, b) => b.x - a.x);
      else if (dir === 'W') list.sort((a, b) => a.x - b.x);

      for (let i = 0; i < list.length; i++) {
        const lead = i > 0 ? list[i - 1] : null;
        list[i].update(dtSec, lead, signalStates, intersectionBoxes);
      }
    }

    // 5. Cull exited vehicles
    this.vehicles = this.vehicles.filter(v => {
      const inBounds = v.x >= -60 && v.x <= 1060 && v.y >= -60 && v.y <= 860;
      if (!inBounds) {
        this.totalVehiclesExited++;
      }
      return inBounds;
    });

    // 6. Aggregate Ground Truth Intersection Metrics
    this._computeIntersectionMetrics();
  }

  _spawnVehicles(dtSec) {
    for (const route of this.routeConfigs) {
      if (!this.spawnTimers[route.id]) this.spawnTimers[route.id] = 0;
      this.spawnTimers[route.id] += dtSec;

      // Determine inflow throttling for target entrance intersection
      const firstTarget = route.targets[0];
      const throttle = this.inflowThrottle[firstTarget] !== undefined ? this.inflowThrottle[firstTarget] : 1.0;
      const effectiveRate = (route.baseRate * (this.targetInflowRate / 15)) * throttle; // veh / min
      const spawnInterval = effectiveRate > 0 ? 60 / effectiveRate : 999;

      if (this.spawnTimers[route.id] >= spawnInterval) {
        this.spawnTimers[route.id] = 0;

        // Check if spawn entry is blocked
        const entryClear = !this.vehicles.some(v => {
          return v.routeId === route.id &&
            Math.hypot(v.x - route.startX, v.y - route.startY) < 35;
        });

        if (entryClear && this.vehicles.length < 120) {
          const veh = new Vehicle(
            `V_${this.nextVehicleId++}`,
            route.id,
            route.startX,
            route.startY,
            route.dir,
            route.targets
          );
          this.vehicles.push(veh);
          this.totalVehiclesGenerated++;
        }
      }
    }
  }

  _computeIntersectionMetrics() {
    for (const intObj of this.intersections.values()) {
      let queueNS = 0;
      let queueEW = 0;
      let nearbyVehicles = 0;
      let speedSum = 0;

      for (const v of this.vehicles) {
        const dist = Math.hypot(v.x - intObj.x, v.y - intObj.y);
        if (dist < 150) {
          nearbyVehicles++;
          speedSum += v.speed;

          if (v.isIdling) {
            if (v.dir === 'N' || v.dir === 'S') {
              queueNS++;
            } else {
              queueEW++;
            }
          }
        }
      }

      intObj.metrics.queueLenNS = queueNS;
      intObj.metrics.queueLenEW = queueEW;
      intObj.metrics.activeVehiclesCount = nearbyVehicles;
      intObj.metrics.avgSpeed = nearbyVehicles > 0 ? (speedSum / nearbyVehicles) * 0.75 : 45.0; // scale to realistic km/h
      intObj.metrics.laneOccupancy = Math.min(100, (nearbyVehicles / 14) * 100);
      intObj.metrics.flowRateNS = Math.max(2, Math.round(nearbyVehicles * 2.2));
      intObj.metrics.flowRateEW = Math.max(2, Math.round(nearbyVehicles * 2.0));
    }
  }

  setInflowRate(rate) {
    this.targetInflowRate = Math.max(5, Math.min(45, rate));
  }

  setIntersectionThrottle(intId, factor) {
    if (this.inflowThrottle[intId] !== undefined) {
      this.inflowThrottle[intId] = Math.max(0.1, Math.min(1.5, factor));
    }
  }

  resetAllThrottles() {
    for (const k in this.inflowThrottle) {
      this.inflowThrottle[k] = 1.0;
    }
    this.targetInflowRate = 18;
  }

  getIntersection(id) {
    return this.intersections.get(id);
  }

  getAllIntersections() {
    return Array.from(this.intersections.values());
  }

  getState() {
    return {
      vehicles: this.vehicles.map(v => v.toJSON()),
      totalActiveVehicles: this.vehicles.length,
      totalGenerated: this.totalVehiclesGenerated,
      totalExited: this.totalVehiclesExited,
      targetInflowRate: this.targetInflowRate,
      throttles: { ...this.inflowThrottle }
    };
  }
}
