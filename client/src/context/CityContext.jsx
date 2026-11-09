// CitySense Client - Central React State Context

import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { socketService } from '../services/socket.js';
import { api } from '../services/api.js';

const CityContext = createContext(null);

export function CityProvider({ children }) {
  const [telemetry, setTelemetry] = useState(null);
  const [intersections, setIntersections] = useState([]);
  const [vehicles, setVehicles] = useState([]);
  const [edgeState, setEdgeState] = useState({});
  const [alerts, setAlerts] = useState([]);
  const [aqascStats, setAqascStats] = useState({ enabled: true, totalInterventions: 0, recentDecisions: [] });
  const [scenario, setScenario] = useState({ scenario: 'NORMAL_CITY', description: 'Initializing simulation corridor...' });
  const [transportStatus, setTransportStatus] = useState({ mqtt: { status: 'CONNECTING' }, websocket: { connectedClients: 0 } });

  const [wsStatus, setWsStatus] = useState('DISCONNECTED');
  const [wsRttMs, setWsRttMs] = useState(0);

  const [selectedIntersection, setSelectedIntersection] = useState(null);
  const [activeTab, setActiveTab] = useState('monitor'); // 'monitor' | 'sensors' | 'faults' | 'control' | 'analytics'
  const [showAcademicModal, setShowAcademicModal] = useState(false);
  const [showHeatmap, setShowHeatmap] = useState(true);
  const [recentAcks, setRecentAcks] = useState([]);

  // Connect WebSocket & subscribe to live telemetry stream
  useEffect(() => {
    socketService.connect();

    const unsubStatus = socketService.onStatusChange(setWsStatus);
    const unsubLatency = socketService.onLatencyChange(setWsRttMs);

    const unsubTelemetry = socketService.subscribe((msg) => {
      if (msg.type === 'TELEMETRY_UPDATE') {
        setTelemetry(msg);
        if (msg.intersections) setIntersections(msg.intersections);
        if (msg.vehicles) setVehicles(msg.vehicles);
        if (msg.edgeState) setEdgeState(msg.edgeState);
        if (msg.alerts) setAlerts(msg.alerts);
        if (msg.aqasc) setAqascStats(msg.aqasc);
        if (msg.scenario) setScenario(msg.scenario);
        if (msg.transportStatus) setTransportStatus(msg.transportStatus);
      } else if (msg.type === 'COMMAND_ACK' || msg.type === 'BROADCAST_COMMAND_ACK') {
        setRecentAcks(prev => [msg.ack, ...prev.slice(0, 25)]);
      }
    });

    // Initial HTTP data fetch
    api.getIntersections().then(res => {
      if (res.success) setIntersections(res.data);
    }).catch(console.error);

    api.getAlerts().then(res => {
      if (res.success) setAlerts(res.data);
    }).catch(console.error);

    api.getCommandAcks().then(res => {
      if (res.success) setRecentAcks(res.data);
    }).catch(console.error);

    return () => {
      unsubStatus();
      unsubLatency();
      unsubTelemetry();
    };
  }, []);

  // Update selected intersection reference when telemetry refreshes
  useEffect(() => {
    if (selectedIntersection) {
      const updated = intersections.find(i => i.id === selectedIntersection.id);
      if (updated) setSelectedIntersection(updated);
    }
  }, [intersections]);

  // Actions
  const executeCommand = useCallback(async (type, payload) => {
    // Attempt WebSocket execution first, fallback to REST
    const cmd = {
      commandId: `CMD_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
      type,
      payload
    };
    const sentWs = socketService.sendCommand(cmd);
    if (!sentWs) {
      if (type === 'INJECT_SENSOR_FAULT') {
        return api.injectFault(payload.intersectionId, payload.sensorType, payload.faultMode, payload.params);
      }
      if (type === 'RECOVER_SENSOR') {
        return api.recoverSensor(payload.intersectionId, payload.sensorType);
      }
      if (type === 'SET_SIGNAL_TIMING') {
        return api.setSignalTiming(payload.intersectionId, payload.greenNS, payload.greenEW);
      }
      if (type === 'FORCE_PHASE') {
        return api.forcePhase(payload.intersectionId, payload.phase, payload.durationSec);
      }
      if (type === 'ACTIVATE_AQ_MODE' || type === 'DISABLE_AQ_MODE') {
        return api.toggleAQASC(type === 'ACTIVATE_AQ_MODE');
      }
    }
  }, []);

  const injectFault = useCallback(async (intersectionId, sensorType, faultMode, params = {}) => {
    return executeCommand('INJECT_SENSOR_FAULT', { intersectionId, sensorType, faultMode, params });
  }, [executeCommand]);

  const recoverSensor = useCallback(async (intersectionId, sensorType) => {
    return executeCommand('RECOVER_SENSOR', { intersectionId, sensorType });
  }, [executeCommand]);

  const applyScenario = useCallback(async (scenarioType) => {
    const res = await api.applyScenario(scenarioType);
    if (res.success) {
      setScenario(res.data);
    }
    return res;
  }, []);

  const toggleAQASC = useCallback(async (enabled) => {
    return executeCommand(enabled ? 'ACTIVATE_AQ_MODE' : 'DISABLE_AQ_MODE', { enabled });
  }, [executeCommand]);

  const forcePhase = useCallback(async (intersectionId, phase, durationSec = 15) => {
    return executeCommand('FORCE_PHASE', { intersectionId, phase, durationSec });
  }, [executeCommand]);

  const setSignalTiming = useCallback(async (intersectionId, greenNS, greenEW) => {
    return executeCommand('SET_SIGNAL_TIMING', { intersectionId, greenNS, greenEW });
  }, [executeCommand]);

  const acknowledgeAlert = useCallback(async (id) => {
    const res = await api.acknowledgeAlert(id);
    if (res.success) {
      setAlerts(prev => prev.map(a => a.id === id ? { ...a, status: 'ACKNOWLEDGED' } : a));
    }
  }, []);

  const resolveAlert = useCallback(async (id) => {
    const res = await api.resolveAlert(id);
    if (res.success) {
      setAlerts(prev => prev.map(a => a.id === id ? { ...a, status: 'RESOLVED' } : a));
    }
  }, []);

  const value = {
    telemetry,
    intersections,
    vehicles,
    edgeState,
    alerts,
    aqascStats,
    scenario,
    transportStatus,
    wsStatus,
    wsRttMs,
    selectedIntersection,
    setSelectedIntersection,
    activeTab,
    setActiveTab,
    showAcademicModal,
    setShowAcademicModal,
    showHeatmap,
    setShowHeatmap,
    recentAcks,
    executeCommand,
    injectFault,
    recoverSensor,
    applyScenario,
    toggleAQASC,
    forcePhase,
    setSignalTiming,
    acknowledgeAlert,
    resolveAlert
  };

  return <CityContext.Provider value={value}>{children}</CityContext.Provider>;
}

export function useCity() {
  const ctx = useContext(CityContext);
  if (!ctx) throw new Error('useCity must be used within CityProvider');
  return ctx;
}
