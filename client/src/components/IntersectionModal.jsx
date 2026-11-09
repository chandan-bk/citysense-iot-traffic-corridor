// CitySense Client - Intersection Inspection Modal & Actuation Drawer

import React, { useState } from 'react';
import { useCity } from '../context/CityContext.jsx';
import { X, Activity, Wind, Sliders, Shield, AlertTriangle, CheckCircle, RefreshCw } from 'lucide-react';
import { FAULT_MODES } from '../../../shared/constants.js';

export function IntersectionModal() {
  const {
    selectedIntersection,
    setSelectedIntersection,
    forcePhase,
    setSignalTiming,
    injectFault,
    recoverSensor,
    restoreNominal
  } = useCity();

  const [timingInputs, setTimingInputs] = useState({ greenNS: 25, greenEW: 25 });
  const [activeFaultSelect, setActiveFaultSelect] = useState('ADC_FROZEN');

  if (!selectedIntersection) return null;

  const intObj = selectedIntersection;
  const isAdaptive = intObj.signal?.mode === 'AQASC_ADAPTIVE';
  const sensors = intObj.sensors || [];

  const handleTimingSubmit = (e) => {
    e.preventDefault();
    setSignalTiming(intObj.id, Number(timingInputs.greenNS), Number(timingInputs.greenEW));
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-in fade-in duration-150">
      <div className="bg-[#0e1628] border border-cyan-500/40 rounded-xl shadow-2xl w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden">
        {/* Modal Header */}
        <div className="flex items-center justify-between px-5 py-3 border-b border-slate-800 bg-slate-900/60">
          <div className="flex items-center space-x-3">
            <div className="w-8 h-8 rounded-lg bg-cyan-950 border border-cyan-700/60 flex items-center justify-center font-bold text-cyan-400 font-mono">
              {intObj.code}
            </div>
            <div>
              <h2 className="text-base font-bold text-white flex items-center">
                {intObj.name}
                {intObj.sensitiveZone && (
                  <span className="ml-2 text-[10px] px-2 py-0.5 rounded bg-rose-950 text-rose-300 border border-rose-800 flex items-center font-semibold">
                    <Shield className="w-3 h-3 mr-1 text-rose-400" />
                    {intObj.sensitiveType}
                  </span>
                )}
              </h2>
              <p className="text-xs text-slate-400">{intObj.desc}</p>
            </div>
          </div>
          <button
            onClick={() => setSelectedIntersection(null)}
            className="p-1 rounded-md text-slate-400 hover:text-white hover:bg-slate-800 transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Scrollable Body */}
        <div className="p-5 overflow-y-auto space-y-5 text-xs">
          {/* Row 1: Signal State & Live Environmental Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Signal Controller Card */}
            <div className="scada-card p-4 border border-slate-700/70">
              <div className="flex items-center justify-between pb-2 mb-3 border-b border-slate-800">
                <span className="font-semibold uppercase tracking-wider text-cyan-400 flex items-center">
                  <Activity className="w-4 h-4 mr-1.5" />
                  Traffic Signal Controller
                </span>
                <span className={`px-2 py-0.5 rounded font-mono font-bold text-[10px] ${
                  isAdaptive ? 'bg-emerald-950 text-emerald-300 border border-emerald-800' :
                  intObj.signal?.isManualOverride ? 'bg-amber-950 text-amber-300 border border-amber-800' :
                  'bg-slate-800 text-slate-300 border border-slate-700'
                }`}>
                  {intObj.signal?.mode}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3 mb-3">
                <div className="p-2.5 rounded bg-slate-900/80 border border-slate-800">
                  <div className="text-slate-400 text-[11px]">Active Phase</div>
                  <div className="text-sm font-bold font-mono text-cyan-300 mt-0.5">
                    {intObj.signal?.currentPhase}
                  </div>
                  <div className="text-xs font-mono text-emerald-400 mt-1 font-semibold">
                    {intObj.signal?.timeRemainingSec}s remaining
                  </div>
                </div>

                <div className="p-2.5 rounded bg-slate-900/80 border border-slate-800">
                  <div className="text-slate-400 text-[11px]">Configured Splits</div>
                  <div className="font-mono text-slate-200 mt-0.5">
                    NS Green: <span className="text-white font-bold">{intObj.signal?.greenTimeNS}s</span>
                  </div>
                  <div className="font-mono text-slate-200">
                    EW Green: <span className="text-white font-bold">{intObj.signal?.greenTimeEW}s</span>
                  </div>
                </div>
              </div>

              {/* AQASC Adaptive Decisions */}
              {intObj.signal?.aqascModifications?.active && (
                <div className="p-2.5 rounded bg-emerald-950/40 border border-emerald-800/70 text-emerald-200 text-[11px] mb-3">
                  <div className="font-semibold text-emerald-300 flex items-center mb-0.5">
                    <Wind className="w-3.5 h-3.5 mr-1" />
                    AQASC Corridor Optimization Active
                  </div>
                  <div>{intObj.signal.aqascModifications.reason}</div>
                  <div className="mt-1 font-mono text-[10px] text-emerald-400">
                    Dynamic Delta: NS {intObj.signal.aqascModifications.nsDeltaSec > 0 ? `+${intObj.signal.aqascModifications.nsDeltaSec}s` : `${intObj.signal.aqascModifications.nsDeltaSec}s`} | 
                    EW {intObj.signal.aqascModifications.ewDeltaSec > 0 ? `+${intObj.signal.aqascModifications.ewDeltaSec}s` : `${intObj.signal.aqascModifications.ewDeltaSec}s`}
                  </div>
                </div>
              )}

              {/* Manual Actuation Action Buttons */}
              <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-800">
                <button
                  onClick={() => forcePhase(intObj.id, 'NS_GREEN', 15)}
                  className="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 font-medium transition cursor-pointer"
                >
                  Force NS Green (15s)
                </button>
                <button
                  onClick={() => forcePhase(intObj.id, 'EW_GREEN', 15)}
                  className="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 font-medium transition cursor-pointer"
                >
                  Force EW Green (15s)
                </button>
                <button
                  onClick={() => restoreNominal(intObj.id)}
                  className="px-2.5 py-1 rounded bg-cyan-950 hover:bg-cyan-900 text-cyan-300 border border-cyan-800 font-medium transition flex items-center cursor-pointer"
                >
                  <RefreshCw className="w-3 h-3 mr-1" />
                  Restore Nominal
                </button>
              </div>
            </div>

            {/* Environmental & Multi-Pollutant Card */}
            <div className="scada-card p-4 border border-slate-700/70">
              <div className="flex items-center justify-between pb-2 mb-3 border-b border-slate-800">
                <span className="font-semibold uppercase tracking-wider text-purple-400 flex items-center">
                  <Wind className="w-4 h-4 mr-1.5" />
                  Air Quality & Atmospheric Readings
                </span>
                <span className={`px-2 py-0.5 rounded font-mono font-bold text-[10px] ${
                  intObj.airQuality?.aqi > 150 ? 'bg-rose-950 text-rose-300 border border-rose-800' :
                  intObj.airQuality?.aqi > 100 ? 'bg-amber-950 text-amber-300 border border-amber-800' :
                  'bg-emerald-950 text-emerald-300 border border-emerald-800'
                }`}>
                  AQI: {intObj.airQuality?.aqi}
                </span>
              </div>

              <div className="grid grid-cols-3 gap-2.5 mb-3">
                <EnvMetric title="PM2.5" val={`${intObj.airQuality?.pm25} µg/m³`} alert={intObj.airQuality?.pm25 > 55} />
                <EnvMetric title="PM10" val={`${intObj.airQuality?.pm10} µg/m³`} alert={intObj.airQuality?.pm10 > 100} />
                <EnvMetric title="NO2" val={`${intObj.airQuality?.no2} ppb`} alert={intObj.airQuality?.no2 > 80} />
                <EnvMetric title="CO2" val={`${intObj.airQuality?.co2} ppm`} alert={intObj.airQuality?.co2 > 750} />
                <EnvMetric title="VOC" val={`${intObj.airQuality?.voc} ppb`} alert={intObj.airQuality?.voc > 350} />
                <EnvMetric title="Wind" val={`${intObj.environment?.windSpeed} m/s @ ${intObj.environment?.windDirection}°`} />
              </div>

              <div className="p-2 rounded bg-slate-900/60 border border-slate-800 text-[11px] text-slate-400 flex justify-between items-center">
                <span>Temp: <strong className="text-white">{intObj.environment?.temperature}°C</strong></span>
                <span>Humidity: <strong className="text-white">{intObj.environment?.humidity}%</strong></span>
                <span>Noise: <strong className="text-white">{intObj.environment?.noiseLevel} dBA</strong></span>
              </div>
            </div>
          </div>

          {/* Row 2: Virtual Sensor Grid Table for this Node */}
          <div className="scada-card p-4 border border-slate-700/70">
            <div className="flex items-center justify-between pb-2 mb-3 border-b border-slate-800">
              <h3 className="font-semibold text-slate-200 uppercase tracking-wider text-xs">
                Virtual Sensor Health & Telemetry Grid (Node {intObj.code})
              </h3>
              <span className="text-slate-400 text-[11px] font-mono">{sensors.length} Connected Probes</span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-800 text-slate-400 text-[11px]">
                    <th className="pb-2">Sensor / Probe</th>
                    <th className="pb-2">Category</th>
                    <th className="pb-2">Current Output</th>
                    <th className="pb-2">Health State</th>
                    <th className="pb-2">Active Fault</th>
                    <th className="pb-2 text-right">Fault Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60 text-[11px]">
                  {sensors.map(s => {
                    const isFaulty = s.health !== 'ONLINE';
                    return (
                      <tr key={s.id} className="hover:bg-slate-850/40">
                        <td className="py-2 font-medium text-slate-200">
                          <div>{s.name}</div>
                          <div className="text-[10px] text-slate-400 font-mono">{s.type}</div>
                        </td>
                        <td className="py-2 text-slate-400">{s.category}</td>
                        <td className="py-2 font-mono font-bold text-white">
                          {s.reportedValue !== null ? `${s.reportedValue} ${s.unit}` : <span className="text-rose-400">NULL / OPEN</span>}
                        </td>
                        <td className="py-2">
                          <span className={`px-2 py-0.5 rounded font-mono text-[10px] font-bold ${
                            s.health === 'ONLINE' ? 'badge-online' :
                            s.health === 'WARNING' ? 'badge-warning' :
                            s.health === 'CRITICAL' ? 'badge-critical' :
                            'badge-disconnected'
                          }`}>
                            {s.health}
                          </span>
                        </td>
                        <td className="py-2 font-mono text-amber-300">
                          {s.activeFault || '—'}
                        </td>
                        <td className="py-2 text-right space-x-1.5 whitespace-nowrap">
                          {isFaulty ? (
                            <button
                              onClick={() => recoverSensor(intObj.id, s.type)}
                              className="px-2 py-1 rounded bg-emerald-950 text-emerald-300 border border-emerald-800 hover:bg-emerald-900 transition font-medium cursor-pointer"
                            >
                              Recover
                            </button>
                          ) : (
                            <button
                              onClick={() => injectFault(intObj.id, s.type, 'ADC_FROZEN')}
                              className="px-2 py-1 rounded bg-slate-800 hover:bg-rose-950 text-slate-300 hover:text-rose-300 border border-slate-700 hover:border-rose-800 transition font-medium cursor-pointer"
                              title="Inject Freeze Fault"
                            >
                              Inject Fault
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function EnvMetric({ title, val, alert = false }) {
  return (
    <div className={`p-2 rounded border ${alert ? 'bg-rose-950/30 border-rose-800 text-rose-200' : 'bg-slate-900/70 border-slate-800 text-slate-300'}`}>
      <div className="text-slate-400 text-[10px] uppercase font-mono">{title}</div>
      <div className="font-mono font-bold text-xs mt-0.5">{val}</div>
    </div>
  );
}
