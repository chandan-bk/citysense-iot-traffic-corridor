// CitySense - Server Configuration Parameters

export const CONFIG = {
  HTTP_PORT: process.env.PORT || 4000,
  MQTT_BROKER_PORT: process.env.MQTT_BROKER_PORT || 1883,
  MQTT_BROKER_URL: process.env.MQTT_URL || 'mqtt://localhost:1883',
  SIMULATION_STEP_MS: 100, // 10 Hz physics step
  TELEMETRY_BROADCAST_MS: 150, // ~6.6 Hz live dashboard stream
  ANALYTICS_SNAPSHOT_MS: 2000 // 2s analytics history resolution
};
