// CitySense - WebSocket Real-Time Telemetry & Bidirectional Command Server

import { WebSocketServer, WebSocket } from 'ws';

export class WebSocketManager {
  constructor(httpServer, edgeEngine) {
    this.edgeEngine = edgeEngine;
    this.wss = new WebSocketServer({ server: httpServer, path: '/ws' });
    this.clients = new Set();
    this.broadcastCount = 0;
    this.lastLatencyStats = { avgRttMs: 4 };

    this._init();
  }

  _init() {
    this.wss.on('connection', (ws, req) => {
      this.clients.add(ws);

      // Send initial welcome & system state snapshot
      ws.send(JSON.stringify({
        type: 'CONNECTION_ESTABLISHED',
        timestamp: Date.now(),
        message: 'CitySense Edge Corridor WebSocket Connected'
      }));

      ws.on('message', (messageBuffer) => {
        try {
          const msg = JSON.parse(messageBuffer.toString());
          this._handleClientMessage(ws, msg);
        } catch (err) {
          console.error('[WebSocket] Malformed message received:', err);
        }
      });

      ws.on('close', () => {
        this.clients.delete(ws);
      });

      ws.on('error', (err) => {
        console.warn('[WebSocket] Client connection error:', err.message);
        this.clients.delete(ws);
      });
    });
  }

  _handleClientMessage(ws, msg) {
    const { type } = msg;

    // 1. Live Round-Trip-Time (RTT) Ping-Pong for actual network latency measurement
    if (type === 'PING') {
      ws.send(JSON.stringify({
        type: 'PONG',
        clientTimestamp: msg.clientTimestamp,
        serverTimestamp: Date.now()
      }));
      return;
    }

    // 2. Direct Operator Command execution
    if (type === 'EXECUTE_COMMAND' && this.edgeEngine) {
      const ack = this.edgeEngine.executeCommand(msg.command);
      ws.send(JSON.stringify({
        type: 'COMMAND_ACK',
        ack
      }));
      // Also broadcast ACK to all clients for synchronized UI state
      this.broadcast({
        type: 'BROADCAST_COMMAND_ACK',
        ack
      });
      return;
    }

    // 3. Alert Action (Acknowledge / Resolve)
    if (type === 'ACKNOWLEDGE_ALERT' && this.edgeEngine) {
      const ok = this.edgeEngine.acknowledgeAlert(msg.alertId);
      ws.send(JSON.stringify({ type: 'ALERT_UPDATED', alertId: msg.alertId, status: 'ACKNOWLEDGED', ok }));
      return;
    }
    if (type === 'RESOLVE_ALERT' && this.edgeEngine) {
      const ok = this.edgeEngine.resolveAlert(msg.alertId);
      ws.send(JSON.stringify({ type: 'ALERT_UPDATED', alertId: msg.alertId, status: 'RESOLVED', ok }));
      return;
    }
  }

  broadcast(payload) {
    if (this.clients.size === 0) return;
    const data = JSON.stringify(payload);
    for (const client of this.clients) {
      if (client.readyState === WebSocket.OPEN) {
        client.send(data);
      }
    }
    this.broadcastCount++;
  }

  getStatus() {
    return {
      connectedClients: this.clients.size,
      broadcastFramesSent: this.broadcastCount
    };
  }
}
