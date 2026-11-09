// CitySense - MQTT Transport Manager (mqtt.js)
// Real pub/sub on structured topics with auto-reconnection and command dispatch

import mqtt from 'mqtt';
import { MQTT_TOPICS } from '../../../shared/constants.js';

export class MqttManager {
  constructor(brokerUrl = 'mqtt://localhost:1883', edgeEngine = null) {
    this.brokerUrl = brokerUrl;
    this.edgeEngine = edgeEngine;
    this.client = null;
    this.status = 'DISCONNECTED'; // 'CONNECTING' | 'CONNECTED' | 'DISCONNECTED' | 'ERROR'
    this.lastError = null;
    this.publishedCount = 0;
    this.receivedCount = 0;
    this.sequenceNum = 0;
    this.reconnectAttempts = 0;
  }

  setEdgeEngine(edgeEngine) {
    this.edgeEngine = edgeEngine;
  }

  connect(url = null) {
    if (url) this.brokerUrl = url;
    this.status = 'CONNECTING';

    try {
      this.client = mqtt.connect(this.brokerUrl, {
        reconnectPeriod: 3000,
        connectTimeout: 5000,
        clientId: `CitySense_Server_${Math.random().toString(16).substring(2, 8)}`,
        clean: true
      });

      this.client.on('connect', () => {
        this.status = 'CONNECTED';
        this.lastError = null;
        this.reconnectAttempts = 0;
        console.log(`[MQTT] Successfully connected to broker: ${this.brokerUrl}`);

        // Subscribe to commands topic
        this.client.subscribe('citysense/commands', { qos: 1 }, (err) => {
          if (err) console.error('[MQTT] Subscription error on commands topic:', err);
        });
      });

      this.client.on('message', (topic, payloadBuffer) => {
        this.receivedCount++;
        try {
          const payload = JSON.parse(payloadBuffer.toString());
          if (topic === 'citysense/commands' && this.edgeEngine) {
            const ack = this.edgeEngine.executeCommand(payload);
            this.publishAck(ack);
          }
        } catch (err) {
          console.error('[MQTT] Failed to parse message on', topic, err);
        }
      });

      this.client.on('error', (err) => {
        this.status = 'ERROR';
        this.lastError = err.message;
      });

      this.client.on('offline', () => {
        this.status = 'DISCONNECTED';
      });

      this.client.on('reconnect', () => {
        this.status = 'CONNECTING';
        this.reconnectAttempts++;
      });
    } catch (err) {
      this.status = 'ERROR';
      this.lastError = err.message;
    }
  }

  publishTelemetry(intersectionId, telemetryData) {
    if (this.status !== 'CONNECTED' || !this.client) return false;
    const topic = `citysense/telemetry/${intersectionId}`;
    const payload = JSON.stringify({
      seq: this.sequenceNum++,
      intersectionId,
      timestamp: Date.now(),
      data: telemetryData
    });
    this.client.publish(topic, payload, { qos: 0 });
    this.publishedCount++;
    return true;
  }

  publishSensorUpdate(intersectionId, sensorData) {
    if (this.status !== 'CONNECTED' || !this.client) return false;
    const topic = `citysense/sensors/${intersectionId}`;
    const payload = JSON.stringify({
      seq: this.sequenceNum++,
      intersectionId,
      timestamp: Date.now(),
      sensors: sensorData
    });
    this.client.publish(topic, payload, { qos: 0 });
    this.publishedCount++;
    return true;
  }

  publishAlert(alert) {
    if (this.status !== 'CONNECTED' || !this.client) return false;
    const topic = 'citysense/alerts';
    this.client.publish(topic, JSON.stringify(alert), { qos: 1 });
    this.publishedCount++;
    return true;
  }

  publishAck(ack) {
    if (this.status !== 'CONNECTED' || !this.client) return false;
    const topic = 'citysense/acknowledgements';
    this.client.publish(topic, JSON.stringify(ack), { qos: 1 });
    this.publishedCount++;
    return true;
  }

  getStatus() {
    return {
      status: this.status,
      brokerUrl: this.brokerUrl,
      lastError: this.lastError,
      publishedCount: this.publishedCount,
      receivedCount: this.receivedCount,
      reconnectAttempts: this.reconnectAttempts
    };
  }
}
