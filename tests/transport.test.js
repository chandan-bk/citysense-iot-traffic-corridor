// Tests: Transport Layer (Aedes MQTT Broker, MQTT Pub/Sub, WebSocket & Latency RTT)

import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'http';
import mqtt from 'mqtt';
import { WebSocket } from 'ws';
import { AedesBroker } from '../server/src/transport/AedesBroker.js';
import { MqttManager } from '../server/src/transport/MqttManager.js';
import { WebSocketManager } from '../server/src/transport/WebSocketManager.js';
import { TrafficEngine } from '../server/src/simulation/TrafficEngine.js';
import { EdgeEngine } from '../server/src/edge/EdgeEngine.js';

test('1. Embedded Aedes MQTT Broker starts and accepts pub/sub connections', async () => {
  const testPort = 18835; // Distinct port for isolated unit test
  const broker = new AedesBroker(testPort);
  const ok = await broker.start();
  assert.equal(ok, true, 'Broker started successfully');

  const trafficEngine = new TrafficEngine();
  const edgeEngine = new EdgeEngine(trafficEngine);
  const mqttManager = new MqttManager(`mqtt://localhost:${testPort}`, edgeEngine);

  await new Promise((resolve) => {
    mqttManager.connect();
    // Allow connection handshake
    setTimeout(resolve, 800);
  });

  assert.equal(mqttManager.status, 'CONNECTED');

  // Test publishing telemetry
  const published = mqttManager.publishTelemetry('INT_A', { sample: 123 });
  assert.equal(published, true);

  mqttManager.client.end(true);
  broker.stop();
});

test('2. WebSocket Server handles telemetry connection and Ping/Pong RTT calculation', async () => {
  const testHttpPort = 4055;
  const server = http.createServer();
  const trafficEngine = new TrafficEngine();
  const edgeEngine = new EdgeEngine(trafficEngine);
  const wsManager = new WebSocketManager(server, edgeEngine);

  await new Promise(resolve => server.listen(testHttpPort, resolve));

  const clientWs = new WebSocket(`ws://localhost:${testHttpPort}/ws`);

  await new Promise((resolve) => {
    clientWs.on('open', () => {
      // Send PING with client timestamp
      clientWs.send(JSON.stringify({
        type: 'PING',
        clientTimestamp: Date.now()
      }));
    });

    clientWs.on('message', (msg) => {
      const data = JSON.parse(msg.toString());
      if (data.type === 'PONG') {
        const rtt = Date.now() - data.clientTimestamp;
        assert.ok(rtt >= 0 && rtt < 100, `Real RTT measured: ${rtt}ms`);
        resolve();
      }
    });
  });

  clientWs.close();
  wsManager.wss.close();
  server.close();
});
