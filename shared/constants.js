// CitySense - Shared System Constants & Enums

export const INTERSECTIONS = [
  { id: 'INT_A', name: 'Intersection A (North-West)', code: 'A', row: 0, col: 0, sensitiveZone: false, desc: 'Commercial Gateway Corridor' },
  { id: 'INT_B', name: 'Intersection B (North-East)', code: 'B', row: 0, col: 1, sensitiveZone: true, sensitiveType: 'Hospital & Healthcare Zone', desc: 'Medical Corridor - Sensitive PM2.5 Receptor' },
  { id: 'INT_C', name: 'Intersection C (South-West)', code: 'C', row: 1, col: 0, sensitiveZone: true, sensitiveType: 'School & University Zone', desc: 'Educational Zone - Children & Pedestrian Sensitive' },
  { id: 'INT_D', name: 'Intersection D (South-East)', code: 'D', row: 1, col: 1, sensitiveZone: false, desc: 'Industrial / Logistics Bypass' }
];

export const FAULT_MODES = {
  OPEN_CKT: 'OPEN_CKT',         // Sensor disconnected / open circuit (returns null/NaN, packet drop)
  ADC_FROZEN: 'ADC_FROZEN',     // Value stuck at previous reading regardless of true physical shift
  EMI_NOISE: 'EMI_NOISE',       // High-amplitude erratic random spikes / electromagnetic jitter
  SATURATION: 'SATURATION',     // Pinned continuously at ADC rail (scale maximum or minimum)
  CAN_LAG: 'CAN_LAG',           // High transmission delay / stale packets (e.g., 2000-4000ms latency)
  INTERMITTENT: 'INTERMITTENT'  // Intermittent connect/disconnect toggle cycles
};

export const SENSOR_HEALTH = {
  ONLINE: 'ONLINE',             // Operating within nominal bounds
  WARNING: 'WARNING',           // Transient anomaly detected (statistical noise, minor jitter)
  CRITICAL: 'CRITICAL',         // Persistent anomaly / fault verified, fallback estimation active
  DISCONNECTED: 'DISCONNECTED'  // Complete signal loss / open circuit
};

export const COMMAND_TYPES = {
  SET_SIGNAL_TIMING: 'SET_SIGNAL_TIMING',
  FORCE_PHASE: 'FORCE_PHASE',
  THROTTLE_INFLOW: 'THROTTLE_INFLOW',
  ACTIVATE_AQ_MODE: 'ACTIVATE_AQ_MODE',
  DISABLE_AQ_MODE: 'DISABLE_AQ_MODE',
  RESTORE_NOMINAL: 'RESTORE_NOMINAL',
  INJECT_SENSOR_FAULT: 'INJECT_SENSOR_FAULT',
  RECOVER_SENSOR: 'RECOVER_SENSOR'
};

export const SIGNAL_PHASES = {
  NS_GREEN: 'NS_GREEN',
  NS_YELLOW: 'NS_YELLOW',
  ALL_RED_1: 'ALL_RED_1',
  EW_GREEN: 'EW_GREEN',
  EW_YELLOW: 'EW_YELLOW',
  ALL_RED_2: 'ALL_RED_2'
};

export const SCENARIO_TYPES = {
  NORMAL_CITY: 'NORMAL_CITY',
  MORNING_RUSH: 'MORNING_RUSH',
  SCHOOL_PICKUP: 'SCHOOL_PICKUP',
  SENSOR_FAILURE: 'SENSOR_FAILURE',
  AIR_POLLUTION_EVENT: 'AIR_POLLUTION_EVENT',
  NETWORK_FAILURE: 'NETWORK_FAILURE'
};

export const MQTT_TOPICS = {
  TELEMETRY: 'citysense/telemetry/+',
  SENSORS: 'citysense/sensors/+',
  ALERTS: 'citysense/alerts',
  COMMANDS: 'citysense/commands',
  ACKS: 'citysense/acknowledgements'
};

export const SIMULATION_CONFIG = {
  TIMESTEP_MS: 100,           // 100ms simulation physics loop (10 Hz)
  TELEMETRY_INTERVAL_MS: 200, // 5 Hz telemetry stream for responsive UI
  CHART_HISTORY_POINTS: 30,
  SPEED_LIMIT_PX_PER_SEC: 90,
  SAFE_FOLLOWING_DISTANCE_PX: 26,
  VEHICLE_LENGTH_PX: 22,
  VEHICLE_WIDTH_PX: 12
};
