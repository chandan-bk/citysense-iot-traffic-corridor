// CitySense - Embedded In-Process Aedes MQTT Broker
// Provides 100% genuine local MQTT 3.1.1 / 5.0 broker capability out-of-the-box

import { createServer } from 'net';
import { Aedes } from 'aedes';

export class AedesBroker {
  constructor(port = 1883) {
    this.port = port;
    this.server = null;
    this.aedesInstance = null;
    this.isRunning = false;
    this.clientCount = 0;
  }

  async start() {
    try {
      this.aedesInstance = await Aedes.createBroker();
      this.server = createServer(this.aedesInstance.handle);

      this.aedesInstance.on('client', () => {
        this.clientCount++;
      });

      this.aedesInstance.on('clientDisconnect', () => {
        this.clientCount = Math.max(0, this.clientCount - 1);
      });

      return new Promise((resolve) => {
        this.server.on('error', (err) => {
          console.warn(`[AedesBroker] Port ${this.port} unavailable: ${err.message}.`);
          this.isRunning = false;
          resolve(false);
        });

        this.server.listen(this.port, () => {
          this.isRunning = true;
          console.log(`[AedesBroker] Local embedded MQTT broker running on tcp://localhost:${this.port}`);
          resolve(true);
        });
      });
    } catch (err) {
      console.warn(`[AedesBroker] Could not start local broker: ${err.message}`);
      this.isRunning = false;
      return false;
    }
  }

  stop() {
    if (this.server) {
      this.server.close();
      this.isRunning = false;
    }
    if (this.aedesInstance) {
      this.aedesInstance.close();
    }
  }

  getStatus() {
    return {
      running: this.isRunning,
      port: this.port,
      connectedClients: this.clientCount
    };
  }
}
