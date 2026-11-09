// CitySense Client - Fault Injection Centre & SFTC Laboratory

import React, { useState } from 'react';
import { useCity } from '../context/CityContext.jsx';
import { AlertTriangle, ShieldCheck, Zap, RefreshCw, Activity, CheckCircle, ArrowRight } from 'lucide-react';
import { FAULT_MODES, INTERSECTIONS } from '../../../shared/constants.js';

export function FaultCentrePage() {
  const { intersections, edgeState, injectFault, recoverSensor, recentAcks } = useCity();

  const [selectedIntId, setSelectedIntId] = useState('INT_B');
  const [selectedSensorType, setSelectedSensorType] = useState('aq_pm25');
  const [selectedFaultMode, setSelectedFaultMode] = useState('ADC_FROZEN');
  const [customParams, setCustomParams] = useState({ delayMs: 3000 });

  const currentInt = intersections.find(i => i.id === selectedIntId);
  const currentSensor = currentInt?.sensors?.find(s => s.type === selectedSensorType);
  const currentEdgeInfo = edgeState[selectedIntId]?.[selectedSensorType] || {};

  const handleInject = () => {
    injectFault(selectedIntId, selectedSensorType, selectedFaultMode, customParams);
  };

  const handleRecover = () => {
    recoverSensor(selectedIntId, selectedSensorType);
  };

  const faultDescriptions = {
    OPEN_CKT: 'Hardware disconnect / open circuit. Sensor stops transmitting and returns null or zero signal.',
    ADC_FROZEN: 'SAR ADC register lock. Output gets locked at current value with zero statistical variance.',
    EMI_NOISE: 'High-frequency electromagnetic interference causing severe random gradient-violating spikes.',
    SATURATION: 'Clamped continuously at physical maximum or minimum ADC rail for multiple cycles.',
    CAN_LAG: 'Communication bottleneck introducing multi-second delayed packet queues and stale timestamps.',
    INTERMITTENT: 'Loose wire contact causing rapid flapping between operational data and dropouts.'
  };

  return (
    <div className="space-y-4">
      {/* Page Title Card */}
      <div className="scada-card p-4 border border-slate-700/60">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-white flex items-center">
              <AlertTriangle className="w-5 h-5 text-amber-400 mr-2" />
              Sensor-Fault-Tolerant Control (SFTC) Testing Centre
            </h2>
            <p className="text-xs text-slate-400">
              Interactive Hardware Fault Injection, Anomaly Diagnosis, and Edge Synthetic Fallback Verification
            </p>
          </div>
          <span className="px-2.5 py-1 rounded bg-amber-500/15 text-amber-300 border border-amber-500/40 text-[11px] font-mono font-bold">
            Innovation 2 Lab
          </span>
        </div>
      </div>

      {/* Main Lab Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Left: Step-by-Step Injection Controller */}
        <div className="scada-card p-4 border border-slate-700/60 flex flex-col justify-between">
          <div>
            <h3 className="text-xs font-semibold text-cyan-400 uppercase tracking-wider pb-2 mb-3 border-b border-slate-800 flex items-center">
              <Zap className="w-4 h-4 mr-1.5" />
              1. Fault Injection Parameters
            </h3>

            <div className="space-y-3.5 text-xs">
              {/* Step 1: Target Node */}
              <div>
                <label className="block text-slate-400 text-[11px] font-medium mb-1">
                  Step 1: Select Intersection Node
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {INTERSECTIONS.map(item => (
                    <button
                      key={item.id}
                      onClick={() => setSelectedIntId(item.id)}
                      className={`p-2 rounded border text-left transition cursor-pointer ${
                        selectedIntId === item.id
                          ? 'bg-cyan-500/20 text-cyan-300 border-cyan-500'
                          : 'bg-slate-900 text-slate-300 border-slate-800 hover:border-slate-700'
                      }`}
                    >
                      <div className="font-bold font-mono">Node {item.code}</div>
                      <div className="text-[10px] text-slate-400 truncate">{item.name.split('(')[1]?.replace(')', '') || item.code}</div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Step 2: Target Sensor */}
              <div>
                <label className="block text-slate-400 text-[11px] font-medium mb-1">
                  Step 2: Select Sensor Probe
                </label>
                <select
                  value={selectedSensorType}
                  onChange={(e) => setSelectedSensorType(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700 rounded-md p-2 text-xs text-white focus:outline-none focus:border-cyan-500 font-mono"
                >
                  <optgroup label="Air Quality Probes">
                    <option value="aq_pm25">PM2.5 Optical Particle Counter (aq_pm25)</option>
                    <option value="aq_pm10">PM10 Particle Counter (aq_pm10)</option>
                    <option value="aq_no2">NO2 Electrochemical Gas Sensor (aq_no2)</option>
                    <option value="aq_co2">CO2 NDIR Optical Sensor (aq_co2)</option>
                  </optgroup>
                  <optgroup label="Traffic Flow & Queue Probes">
                    <option value="traffic_queue_ns">NS Queue Detector (traffic_queue_ns)</option>
                    <option value="traffic_queue_ew">EW Queue Detector (traffic_queue_ew)</option>
                    <option value="traffic_veh_ns">NS Induction Loop Counter (traffic_veh_ns)</option>
                    <option value="traffic_veh_ew">EW Induction Loop Counter (traffic_veh_ew)</option>
                    <option value="traffic_speed_avg">Doppler Radar Speed Meter (traffic_speed_avg)</option>
                  </optgroup>
                  <optgroup label="Environmental & Diagnostic Probes">
                    <option value="env_wind_spd">Ultrasonic Wind Anemometer (env_wind_spd)</option>
                    <option value="diag_packet_loss">Packet Drop Rate Diagnostic (diag_packet_loss)</option>
                  </optgroup>
                </select>
              </div>

              {/* Step 3: Fault Mode */}
              <div>
                <label className="block text-slate-400 text-[11px] font-medium mb-1">
                  Step 3: Select Physical Fault Mode
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {Object.keys(FAULT_MODES).map(mode => (
                    <button
                      key={mode}
                      onClick={() => setSelectedFaultMode(mode)}
                      className={`p-2 rounded border text-left transition cursor-pointer ${
                        selectedFaultMode === mode
                          ? 'bg-amber-500/20 text-amber-300 border-amber-500 shadow-sm shadow-amber-500/20'
                          : 'bg-slate-900 text-slate-400 border-slate-800 hover:text-slate-200'
                      }`}
                    >
                      <div className="font-mono font-bold text-[11px]">{mode}</div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Fault Mode Explanation Box */}
              <div className="p-2.5 rounded bg-slate-950 border border-slate-800 text-[11px] text-slate-300">
                <span className="font-bold text-amber-400 font-mono">{selectedFaultMode}: </span>
                {faultDescriptions[selectedFaultMode]}
              </div>
            </div>
          </div>

          {/* Action Trigger Buttons */}
          <div className="flex items-center space-x-3 mt-4 pt-3 border-t border-slate-800">
            <button
              onClick={handleInject}
              className="flex-1 py-2 px-4 rounded-md bg-rose-600 hover:bg-rose-500 text-white font-semibold text-xs transition shadow-lg shadow-rose-600/30 cursor-pointer flex items-center justify-center space-x-1.5"
            >
              <Zap className="w-4 h-4" />
              <span>Inject Fault into {currentSensor?.name || selectedSensorType}</span>
            </button>

            <button
              onClick={handleRecover}
              className="py-2 px-4 rounded-md bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs transition shadow-lg shadow-emerald-600/30 cursor-pointer flex items-center justify-center space-x-1.5"
            >
              <RefreshCw className="w-4 h-4" />
              <span>Restore</span>
            </button>
          </div>
        </div>

        {/* Right: Real-time SFTC Edge Response & Fallback Synthesis Card */}
        <div className="scada-card p-4 border border-slate-700/60 flex flex-col justify-between">
          <div>
            <h3 className="text-xs font-semibold text-purple-400 uppercase tracking-wider pb-2 mb-3 border-b border-slate-800 flex items-center">
              <ShieldCheck className="w-4 h-4 mr-1.5 text-purple-400" />
              2. Live Edge Diagnosis & SFTC Fallback Monitor
            </h3>

            {currentSensor ? (
              <div className="space-y-3.5 text-xs">
                {/* Target Sensor Header */}
                <div className="flex items-center justify-between p-2.5 rounded bg-slate-900 border border-slate-800">
                  <div>
                    <div className="font-bold text-white text-sm">{currentSensor.name}</div>
                    <div className="text-[10px] text-slate-400 font-mono">
                      Target: Node {currentInt?.code} ({selectedIntId}) • {currentSensor.type}
                    </div>
                  </div>
                  <span className={`px-2.5 py-1 rounded font-mono text-xs font-bold ${
                    currentSensor.health === 'ONLINE' ? 'badge-online' :
                    currentSensor.health === 'WARNING' ? 'badge-warning' :
                    currentSensor.health === 'CRITICAL' ? 'badge-critical' :
                    'badge-disconnected'
                  }`}>
                    {currentSensor.health}
                  </span>
                </div>

                {/* Values Comparison: Ground Truth vs Raw Reported vs Edge Synthetic */}
                <div className="grid grid-cols-3 gap-2.5 text-center">
                  <div className="p-2.5 rounded bg-slate-900/80 border border-slate-800">
                    <div className="text-slate-400 text-[10px] uppercase font-mono">True Ground Physical</div>
                    <div className="text-base font-bold font-mono text-cyan-300 mt-1">
                      {currentSensor.groundTruthValue} {currentSensor.unit}
                    </div>
                  </div>

                  <div className="p-2.5 rounded bg-slate-900/80 border border-slate-800">
                    <div className="text-slate-400 text-[10px] uppercase font-mono">Raw Perturbed Stream</div>
                    <div className="text-base font-bold font-mono text-rose-300 mt-1">
                      {currentSensor.reportedValue !== null ? `${currentSensor.reportedValue} ${currentSensor.unit}` : 'NULL / NaN'}
                    </div>
                  </div>

                  <div className="p-2.5 rounded bg-slate-900/80 border border-slate-800">
                    <div className="text-slate-400 text-[10px] uppercase font-mono">Edge Resolved (SFTC)</div>
                    <div className="text-base font-bold font-mono text-emerald-300 mt-1">
                      {currentEdgeInfo.value} {currentSensor.unit}
                    </div>
                  </div>
                </div>

                {/* SFTC Fallback Resolution Banner */}
                {currentEdgeInfo.isFallbackActive ? (
                  <div className="p-3 rounded-lg bg-amber-950/30 border border-amber-800/80 text-amber-200 space-y-1.5">
                    <div className="font-bold flex items-center text-amber-300 text-xs">
                      <AlertTriangle className="w-4 h-4 mr-1.5" />
                      SFTC Degraded Mode Active — Hardware Fallback Engaged
                    </div>
                    <p className="text-[11px] leading-relaxed">
                      Edge detected abnormal sensor condition ({currentEdgeInfo.detectedFault || currentSensor.activeFault}). Reading has been replaced with synthetic estimation.
                    </p>
                    <div className="p-2 rounded bg-black/40 font-mono text-[10px] text-amber-300 mt-1">
                      <div>Fallback Source: <strong>{currentEdgeInfo.fallbackSource}</strong></div>
                      <div>Synthetic Confidence Score: <strong>{(currentEdgeInfo.confidence * 100).toFixed(0)}%</strong></div>
                      <div>Diagnosis Reason: <strong>{currentEdgeInfo.reason}</strong></div>
                    </div>
                  </div>
                ) : (
                  <div className="p-3 rounded-lg bg-emerald-950/20 border border-emerald-800/50 text-emerald-200 text-[11px] flex items-center space-x-2">
                    <CheckCircle className="w-4 h-4 text-emerald-400 shrink-0" />
                    <span>Sensor is operating within nominal statistical tolerances. Direct hardware telemetry stream is active.</span>
                  </div>
                )}
              </div>
            ) : (
              <div className="text-slate-400 p-6 text-center">Loading sensor probe diagnostics...</div>
            )}
          </div>

          <div className="text-[11px] text-slate-400 border-t border-slate-800 pt-3 mt-3">
            <span className="font-mono text-cyan-400 font-semibold">Fault-Tolerance Guarantee:</span> Signal controllers operate autonomously using fallback values without interruption or stalling.
          </div>
        </div>
      </div>

      {/* Chronological Command & Fault Acknowledgement Feed */}
      <div className="scada-card p-4 border border-slate-700/60">
        <h3 className="text-xs font-semibold text-slate-300 uppercase tracking-wider pb-2 mb-3 border-b border-slate-800 flex items-center">
          <Activity className="w-4 h-4 mr-1.5 text-cyan-400" />
          Chronological SFTC Event Log & Execution ACKs
        </h3>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-800 text-slate-400 font-mono text-[11px]">
                <th className="pb-2">Timestamp</th>
                <th className="pb-2">Command / Action</th>
                <th className="pb-2">Execution Status</th>
                <th className="pb-2">Edge Execution Latency</th>
                <th className="pb-2">Message / Result</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 font-mono text-[11px]">
              {recentAcks.slice(0, 8).map((ack, i) => (
                <tr key={i} className="hover:bg-slate-850/40">
                  <td className="py-2 text-slate-400">{new Date(ack.timestamp).toLocaleTimeString()}</td>
                  <td className="py-2 text-white font-bold">{ack.commandType}</td>
                  <td className="py-2">
                    <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                      ack.status === 'SUCCESS' ? 'bg-emerald-950 text-emerald-400 border border-emerald-800' : 'bg-rose-950 text-rose-400'
                    }`}>
                      {ack.status}
                    </span>
                  </td>
                  <td className="py-2 text-cyan-300">{ack.executionLatencyMs}ms</td>
                  <td className="py-2 text-slate-300 font-sans text-xs">{ack.message}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
