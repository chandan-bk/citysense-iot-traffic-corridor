// CitySense - Vehicle Entity Model with Kinematics and Car-Following Dynamics

export const VEHICLE_TYPES = {
  SEDAN: { type: 'sedan', length: 20, width: 10, maxSpeed: 95, accel: 65, decel: 110, emissionFactor: 1.0, color: '#38bdf8' },
  SUV: { type: 'suv', length: 23, width: 12, maxSpeed: 85, accel: 55, decel: 100, emissionFactor: 1.35, color: '#a855f7' },
  TRANSIT_BUS: { type: 'bus', length: 34, width: 14, maxSpeed: 60, accel: 40, decel: 85, emissionFactor: 2.8, color: '#f59e0b' },
  EV: { type: 'ev', length: 20, width: 10, maxSpeed: 100, accel: 75, decel: 115, emissionFactor: 0.05, color: '#10b981' },
  DELIVERY_VAN: { type: 'delivery', length: 26, width: 12, maxSpeed: 70, accel: 50, decel: 95, emissionFactor: 1.6, color: '#f97316' }
};

export class Vehicle {
  constructor(id, routeId, startX, startY, dir, targetIntersections = []) {
    this.id = id;
    this.routeId = routeId;
    this.x = startX;
    this.y = startY;
    this.dir = dir; // 'N', 'S', 'E', 'W'
    this.targetIntersections = targetIntersections; // Intersections vehicle will pass through

    // Assign randomized type with realistic distribution
    const rand = Math.random();
    let typeConfig = VEHICLE_TYPES.SEDAN;
    if (rand < 0.45) typeConfig = VEHICLE_TYPES.SEDAN;
    else if (rand < 0.70) typeConfig = VEHICLE_TYPES.SUV;
    else if (rand < 0.82) typeConfig = VEHICLE_TYPES.EV;
    else if (rand < 0.92) typeConfig = VEHICLE_TYPES.DELIVERY_VAN;
    else typeConfig = VEHICLE_TYPES.TRANSIT_BUS;

    this.type = typeConfig.type;
    this.length = typeConfig.length;
    this.width = typeConfig.width;
    this.maxSpeed = typeConfig.maxSpeed;
    this.accel = typeConfig.accel;
    this.decel = typeConfig.decel;
    this.emissionFactor = typeConfig.emissionFactor;
    this.color = typeConfig.color;

    this.speed = this.maxSpeed * (0.6 + Math.random() * 0.3); // Initial speed
    this.isIdling = false;
    this.idlingTimeSec = 0;
    this.totalWaitTimeSec = 0;
    this.distanceTraveled = 0;
    this.hasCrossedStopLine = {}; // Map of intersectionId -> boolean
    this.spawnTime = Date.now();
    this.active = true;
  }

  update(dtSec, leadVehicle, signalStates, intersectionBoxes) {
    if (!this.active) return;

    let targetSpeed = this.maxSpeed;
    let stoppingForSignal = false;
    let stoppingForLead = false;

    // 1. Check upcoming traffic signals
    for (const intId of this.targetIntersections) {
      const box = intersectionBoxes[intId];
      if (!box) continue;

      const approaching = this._isApproachingIntersection(box);
      if (approaching) {
        const signal = signalStates[intId];
        const isRed = this._isRedForDirection(signal);

        if (isRed && !this.hasCrossedStopLine[intId]) {
          const distToStop = this._getDistanceToStopLine(box);
          // If within deceleration buffer (120 px)
          if (distToStop > 4 && distToStop < 130) {
            targetSpeed = Math.min(targetSpeed, Math.max(0, (distToStop - 10) * 1.5));
            stoppingForSignal = true;
          } else if (distToStop <= 4 && distToStop >= -10) {
            targetSpeed = 0;
            stoppingForSignal = true;
          }
        }

        // Mark crossed when past intersection center
        if (this._hasPassedCenter(box)) {
          this.hasCrossedStopLine[intId] = true;
        }
      }
    }

    // 2. Check lead vehicle (safe following distance)
    if (leadVehicle && leadVehicle.active) {
      const distToLead = this._getDistanceToLead(leadVehicle);
      const safeBuffer = 30; // Safe stopping gap in pixels
      if (distToLead > 0 && distToLead < 140) {
        if (distToLead <= safeBuffer + 8) {
          targetSpeed = 0;
          stoppingForLead = true;
        } else {
          // Proportionally decelerate towards safe buffer
          const speedRatio = Math.max(0, (distToLead - safeBuffer) / 80);
          targetSpeed = Math.min(targetSpeed, leadVehicle.speed * speedRatio);
          stoppingForLead = true;
        }
      }
    }

    // 3. Kinematic acceleration / deceleration
    if (this.speed < targetSpeed) {
      this.speed = Math.min(targetSpeed, this.speed + this.accel * dtSec);
    } else if (this.speed > targetSpeed) {
      // Apply higher emergency deceleration when stopping for close lead or red line
      const effectiveDecel = (stoppingForLead || stoppingForSignal) ? this.decel * 1.8 : this.decel;
      this.speed = Math.max(targetSpeed, this.speed - effectiveDecel * dtSec);
    }

    // Prevent negative creep
    if (this.speed < 1.0) {
      this.speed = 0;
    }

    // 4. Update idle statistics
    if (this.speed < 2.0 && (stoppingForSignal || stoppingForLead)) {
      this.isIdling = true;
      this.idlingTimeSec += dtSec;
      this.totalWaitTimeSec += dtSec;
    } else {
      this.isIdling = false;
      this.idlingTimeSec = 0;
    }

    // 5. Update coordinate position
    const step = this.speed * dtSec;
    this.distanceTraveled += step;

    if (this.dir === 'S') {
      this.y += step;
    } else if (this.dir === 'N') {
      this.y -= step;
    } else if (this.dir === 'E') {
      this.x += step;
    } else if (this.dir === 'W') {
      this.x -= step;
    }
  }

  _isApproachingIntersection(box) {
    if (this.dir === 'S') return this.y < box.y && Math.abs(this.x - box.x) < 40;
    if (this.dir === 'N') return this.y > box.y && Math.abs(this.x - box.x) < 40;
    if (this.dir === 'E') return this.x < box.x && Math.abs(this.y - box.y) < 40;
    if (this.dir === 'W') return this.x > box.x && Math.abs(this.y - box.y) < 40;
    return false;
  }

  _getDistanceToStopLine(box) {
    const halfBox = box.size / 2;
    if (this.dir === 'S') return (box.y - halfBox) - this.y;
    if (this.dir === 'N') return this.y - (box.y + halfBox);
    if (this.dir === 'E') return (box.x - halfBox) - this.x;
    if (this.dir === 'W') return this.x - (box.x + halfBox);
    return 999;
  }

  _hasPassedCenter(box) {
    if (this.dir === 'S') return this.y >= box.y;
    if (this.dir === 'N') return this.y <= box.y;
    if (this.dir === 'E') return this.x >= box.x;
    if (this.dir === 'W') return this.x <= box.x;
    return false;
  }

  _isRedForDirection(signal) {
    if (!signal) return false;
    const phase = signal.currentPhase;
    // North and South approach share NS phase; East and West share EW phase
    if (this.dir === 'N' || this.dir === 'S') {
      return phase !== 'NS_GREEN';
    } else {
      return phase !== 'EW_GREEN';
    }
  }

  _getDistanceToLead(lead) {
    if (this.dir === 'S') return (lead.y - lead.length / 2) - (this.y + this.length / 2);
    if (this.dir === 'N') return (this.y - this.length / 2) - (lead.y + lead.length / 2);
    if (this.dir === 'E') return (lead.x - lead.length / 2) - (this.x + this.length / 2);
    if (this.dir === 'W') return (this.x - this.length / 2) - (lead.x + lead.length / 2);
    return 999;
  }

  toJSON() {
    return {
      id: this.id,
      routeId: this.routeId,
      x: Math.round(this.x * 10) / 10,
      y: Math.round(this.y * 10) / 10,
      dir: this.dir,
      type: this.type,
      speed: Math.round(this.speed * 10) / 10,
      isIdling: this.isIdling,
      idlingTimeSec: Math.round(this.idlingTimeSec * 10) / 10,
      color: this.color,
      length: this.length,
      width: this.width
    };
  }
}
