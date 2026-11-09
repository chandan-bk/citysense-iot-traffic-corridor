// CitySense Client - WebSocket Telemetry & Latency RTT Monitor

class SocketService {
  constructor() {
    this.ws = null;
    this.listeners = new Set();
    this.statusListeners = new Set();
    this.latencyListeners = new Set();
    this.status = 'DISCONNECTED'; // 'CONNECTING' | 'CONNECTED' | 'DISCONNECTED'
    this.rttMs = 0;
    this.pingTimer = null;
    this.reconnectTimer = null;
  }

  connect() {
    if (this.ws && (this.ws.readyState === WebSocket.OPEN || this.ws.readyState === WebSocket.CONNECTING)) {
      return;
    }

    this._setStatus('CONNECTING');
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const host = window.location.port === '5173' ? `${window.location.hostname}:4000` : window.location.host;
    const url = `${protocol}//${host}/ws`;

    try {
      this.ws = new WebSocket(url);

      this.ws.onopen = () => {
        this._setStatus('CONNECTED');
        this._startHeartbeat();
      };

      this.ws.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          if (data.type === 'PONG') {
            this.rttMs = Date.now() - data.clientTimestamp;
            this.latencyListeners.forEach(fn => fn(this.rttMs));
            return;
          }
          this.listeners.forEach(fn => fn(data));
        } catch (err) {
          console.error('[WebSocket] Failed to parse message', err);
        }
      };

      this.ws.onclose = () => {
        this._setStatus('DISCONNECTED');
        this._stopHeartbeat();
        this._scheduleReconnect();
      };

      this.ws.onerror = () => {
        this._setStatus('DISCONNECTED');
      };
    } catch (err) {
      this._setStatus('DISCONNECTED');
      this._scheduleReconnect();
    }
  }

  _setStatus(st) {
    this.status = st;
    this.statusListeners.forEach(fn => fn(st));
  }

  _startHeartbeat() {
    this._stopHeartbeat();
    this.pingTimer = setInterval(() => {
      if (this.ws && this.ws.readyState === WebSocket.OPEN) {
        this.ws.send(JSON.stringify({
          type: 'PING',
          clientTimestamp: Date.now()
        }));
      }
    }, 2000);
  }

  _stopHeartbeat() {
    if (this.pingTimer) {
      clearInterval(this.pingTimer);
      this.pingTimer = null;
    }
  }

  _scheduleReconnect() {
    if (!this.reconnectTimer) {
      this.reconnectTimer = setTimeout(() => {
        this.reconnectTimer = null;
        this.connect();
      }, 2500);
    }
  }

  subscribe(listener) {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  onStatusChange(listener) {
    this.statusListeners.add(listener);
    listener(this.status);
    return () => this.statusListeners.delete(listener);
  }

  onLatencyChange(listener) {
    this.latencyListeners.add(listener);
    listener(this.rttMs);
    return () => this.latencyListeners.delete(listener);
  }

  sendCommand(command) {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify({
        type: 'EXECUTE_COMMAND',
        command
      }));
      return true;
    }
    return false;
  }
}

export const socketService = new SocketService();
