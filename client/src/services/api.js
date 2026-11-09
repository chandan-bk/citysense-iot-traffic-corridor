// CitySense Client - REST API Service

const API_BASE = '/api';

export const api = {
  async getStatus() {
    const res = await fetch(`${API_BASE}/status`);
    return res.json();
  },

  async getIntersections() {
    const res = await fetch(`${API_BASE}/intersections`);
    return res.json();
  },

  async getIntersection(id) {
    const res = await fetch(`${API_BASE}/intersections/${id}`);
    return res.json();
  },

  async getSensors(query = {}) {
    const params = new URLSearchParams(query).toString();
    const res = await fetch(`${API_BASE}/sensors${params ? '?' + params : ''}`);
    return res.json();
  },

  async getCatalogue() {
    const res = await fetch(`${API_BASE}/catalogue`);
    return res.json();
  },

  async injectFault(intersectionId, sensorType, faultMode, params = {}) {
    const res = await fetch(`${API_BASE}/faults/inject`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ intersectionId, sensorType, faultMode, params })
    });
    return res.json();
  },

  async recoverSensor(intersectionId, sensorType) {
    const res = await fetch(`${API_BASE}/faults/recover`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ intersectionId, sensorType })
    });
    return res.json();
  },

  async setSignalTiming(intersectionId, greenNS, greenEW) {
    const res = await fetch(`${API_BASE}/control/timing`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ intersectionId, greenNS, greenEW })
    });
    return res.json();
  },

  async forcePhase(intersectionId, phase, durationSec = 15) {
    const res = await fetch(`${API_BASE}/control/force-phase`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ intersectionId, phase, durationSec })
    });
    return res.json();
  },

  async toggleAQASC(enabled) {
    const res = await fetch(`${API_BASE}/control/aqasc`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ enabled })
    });
    return res.json();
  },

  async restoreNominal(intersectionId = null) {
    const res = await fetch(`${API_BASE}/control/restore`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ intersectionId })
    });
    return res.json();
  },

  async throttleInflow(intersectionId, throttleFactor, inflowRate) {
    const res = await fetch(`${API_BASE}/control/throttle`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ intersectionId, throttleFactor, inflowRate })
    });
    return res.json();
  },

  async applyScenario(scenarioType) {
    const res = await fetch(`${API_BASE}/scenarios/apply`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ scenarioType })
    });
    return res.json();
  },

  async getAlerts() {
    const res = await fetch(`${API_BASE}/alerts`);
    return res.json();
  },

  async acknowledgeAlert(id) {
    const res = await fetch(`${API_BASE}/alerts/${id}/acknowledge`, { method: 'POST' });
    return res.json();
  },

  async resolveAlert(id) {
    const res = await fetch(`${API_BASE}/alerts/${id}/resolve`, { method: 'POST' });
    return res.json();
  },

  async getAnalytics() {
    const res = await fetch(`${API_BASE}/analytics`);
    return res.json();
  },

  async getCommandAcks() {
    const res = await fetch(`${API_BASE}/command-acks`);
    return res.json();
  }
};
