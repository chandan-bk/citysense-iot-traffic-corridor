// CitySense Client - Traffic Control Centre (Layer 5 Actuation)

import React, { useState } from 'react';
import { useCity } from '../context/CityContext.jsx';
import { Sliders, Wind, RefreshCw, Activity, Zap, Play, CheckCircle2 } from 'lucide-react';
import { INTERSECTIONS, SIGNAL_PHASES } from '../../../shared/constants.js';

export function TrafficControlPage() {
  const {
    intersections,
    aqascStats,
    toggleAQASC,
    setSignalTiming,
    forcePhase,
    restoreNominal,
    executeCommand,
    recentAcks
  } = useCity();

  const [selectedIntId, setSelectedIntId] = useState('INT_A');
  const [greenNS, setGreenNS] = useState(25);
  const [greenEW, setGreenEW] = useState(25);
  const [forcePhaseSelect, setForcePhaseSelect] = useState('NS_GREEN');
  const [forceDurationSec, setForceDurationSec] = useState(15);
  const [inflowSlider, setInflowSlider] = useState(18);

  const currentInt = intersections.find(i => i.id === selectedIntId);

  const handleTimingSubmit = (e) => {
    e.preventDefault();
    setSignalTiming(selectedIntId, Number(greenNS), Number(greenEW));
  };

  const handleForcePhase = (e) => {
    e.preventDefault();
    forcePhase(selectedIntId, forcePhaseSelect, Number(forceDurationSec));
  };

  const handleInflowChange = (e) => {
    const val = Number(e.target.value);
    setInflowSlider(val);
    executeCommand('THROTTLE_INFLOW', { inflowRate: val });
  };

  return (
    <div className="space-y-4">
      {/* Title Card */}
      <div className="scada-card p-4 border border-slate-700/60">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-white flex items-center">
              <Sliders className="w-5 h-5 text-cyan-400 mr-2" />
              Traffic Actuation & Arterial Signal Control Centre
            </h2>
            <p className="text-xs text-slate-400">
              Layer 5 Actuation: Webster Split Modulation, Force Override, Inflow Metering & AQASC Orchestration
            </p>
          </div>
          <button
            onClick={() => restoreNominal()}
            className="px-3 py-1.5 rounded-md bg-cyan-950 hover:bg-cyan-900 text-cyan-300 border border-cyan-700/80 text-xs font-medium transition cursor-pointer flex items-center space-x-1.5"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Reset All to Nominal Baseline</span>
          </button>
        </div>
      </div>

      {/* Control Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Card 1: Signal Timing Adjustments */}
        <div className="scada-card p-4 border border-slate-700/60 flex flex-col justify-between">
          <div>
            <h3 className="text-xs font-semibold text-cyan-400 uppercase tracking-wider pb-2 mb-3 border-b border-slate-800 flex items-center">
              <Activity className="w-4 h-4 mr-1.5" />
              1. Signal Timing & Green Splits
            </h3>

            {/* Select Target Intersection */}
            <div className="mb-3">
              <label className="block text-slate-400 text-[11px] mb-1 font-medium">Target Node</label>
              <div className="grid grid-cols-2 gap-2">
                {INTERSECTIONS.map(item => (
                  <button
                    key={item.id}
                    onClick={() => {
                      setSelectedIntId(item.id);
                      const target = intersections.find(i => i.id === item.id);
                      if (target?.signal) {
                        setGreenNS(target.signal.greenTimeNS || 25);
                        setGreenEW(target.signal.greenTimeEW || 25);
                      }
                    }}
                    className={`p-2 rounded text-left border transition cursor-pointer text-xs ${
                      selectedIntId === item.id
                        ? 'bg-cyan-500/20 text-cyan-300 border-cyan-500'
                        : 'bg-slate-900 text-slate-400 border-slate-800 hover:text-slate-200'
                    }`}
                  >
                    <span className="font-mono font-bold">Node {item.code}</span>
                  </button>
                ))}
              </div>
            </div>

            <form onSubmit={handleTimingSubmit} className="space-y-3 text-xs">
              <div>
                <div className="flex justify-between text-slate-300 mb-1">
                  <span>North-South Green Duration:</span>
                  <span className="font-mono font-bold text-white">{greenNS}s</span>
                </div>
                <input
                  type="range"
                  min="10"
                  max="45"
                  value={greenNS}
                  onChange={(e) => setGreenNS(e.target.value)}
                  className="w-full accent-cyan-400 cursor-pointer"
                />
              </div>

              <div>
                <div className="flex justify-between text-slate-300 mb-1">
                  <span>East-West Green Duration:</span>
                  <span className="font-mono font-bold text-white">{greenEW}s</span>
                </div>
                <input
                  type="range"
                  min="10"
                  max="45"
                  value={greenEW}
                  onChange={(e) => setGreenEW(e.target.value)}
                  className="w-full accent-cyan-400 cursor-pointer"
                />
              </div>

              <div className="p-2 rounded bg-slate-900 text-[11px] text-slate-400 font-mono">
                Computed Cycle Length: <strong className="text-white">{Number(greenNS) + Number(greenEW) + 10}s</strong>
              </div>

              <button
                type="submit"
                className="w-full py-2 rounded-md bg-cyan-600 hover:bg-cyan-500 text-white font-semibold transition shadow-md shadow-cyan-600/30 cursor-pointer"
              >
                Apply Timing via MQTT / Actuation
              </button>
            </form>
          </div>
        </div>

        {/* Card 2: Manual Phase Override */}
        <div className="scada-card p-4 border border-slate-700/60 flex flex-col justify-between">
          <div>
            <h3 className="text-xs font-semibold text-amber-400 uppercase tracking-wider pb-2 mb-3 border-b border-slate-800 flex items-center">
              <Zap className="w-4 h-4 mr-1.5" />
              2. Manual Phase Force (Emergency Lock)
            </h3>

            <p className="text-xs text-slate-400 mb-3 leading-relaxed">
              Forces the traffic signal state machine into a fixed phase for emergency vehicles or priority clearance.
            </p>

            <form onSubmit={handleForcePhase} className="space-y-3.5 text-xs">
              <div>
                <label className="block text-slate-400 text-[11px] mb-1 font-medium">Phase to Force</label>
                <select
                  value={forcePhaseSelect}
                  onChange={(e) => setForcePhaseSelect(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700 rounded-md p-2 text-xs text-white focus:outline-none focus:border-amber-500 font-mono"
                >
                  <option value="NS_GREEN">NS_GREEN (North-South Priority)</option>
                  <option value="EW_GREEN">EW_GREEN (East-West Priority)</option>
                  <option value="NS_YELLOW">NS_YELLOW</option>
                  <option value="EW_YELLOW">EW_YELLOW</option>
                </select>
              </div>

              <div>
                <label className="block text-slate-400 text-[11px] mb-1 font-medium">Hold Duration (Seconds)</label>
                <input
                  type="number"
                  min="5"
                  max="60"
                  value={forceDurationSec}
                  onChange={(e) => setForceDurationSec(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700 rounded-md p-2 text-xs text-white focus:outline-none focus:border-amber-500 font-mono"
                />
              </div>

              <button
                type="submit"
                className="w-full py-2 rounded-md bg-amber-600 hover:bg-amber-500 text-white font-semibold transition shadow-md shadow-amber-600/30 cursor-pointer"
              >
                Force Phase for {forceDurationSec}s
              </button>
            </form>
          </div>

          <div className="text-[11px] text-slate-400 pt-3 border-t border-slate-800 mt-3">
            Active Mode: <span className="font-mono text-amber-300 font-bold">{currentInt?.signal?.mode || 'NOMINAL'}</span>
          </div>
        </div>

        {/* Card 3: AQASC Innovation & Inflow Metering */}
        <div className="scada-card p-4 border border-slate-700/60 flex flex-col justify-between">
          <div>
            <h3 className="text-xs font-semibold text-emerald-400 uppercase tracking-wider pb-2 mb-3 border-b border-slate-800 flex items-center">
              <Wind className="w-4 h-4 mr-1.5" />
              3. Innovation 1: AQASC & Inflow Metering
            </h3>

            <div className="space-y-4 text-xs">
              {/* AQASC Master Toggle */}
              <div className="p-3 rounded-lg bg-slate-900 border border-slate-800 flex items-center justify-between">
                <div>
                  <div className="font-bold text-white text-xs">AQASC Engine</div>
                  <div className="text-[10px] text-slate-400">Air-Quality-Aware Signal Control</div>
                </div>

                <button
                  onClick={() => toggleAQASC(!aqascStats.enabled)}
                  className={`px-3 py-1.5 rounded-md font-bold text-xs transition cursor-pointer ${
                    aqascStats.enabled
                      ? 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-sm shadow-emerald-500/30'
                      : 'bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700'
                  }`}
                >
                  {aqascStats.enabled ? 'ENABLED' : 'DISABLED'}
                </button>
              </div>

              {/* Global Inflow Throttling Slider */}
              <div>
                <div className="flex justify-between text-slate-300 mb-1">
                  <span>Arterial Vehicle Arrival Rate:</span>
                  <span className="font-mono font-bold text-cyan-300">{inflowSlider} veh/min</span>
                </div>
                <input
                  type="range"
                  min="6"
                  max="40"
                  value={inflowSlider}
                  onChange={handleInflowChange}
                  className="w-full accent-cyan-400 cursor-pointer"
                />
                <div className="flex justify-between text-[10px] text-slate-400 font-mono mt-0.5">
                  <span>Light (6)</span>
                  <span>Normal (18)</span>
                  <span>Rush Surge (40)</span>
                </div>
              </div>

              {/* Operational Stats */}
              <div className="p-2.5 rounded bg-slate-950 border border-slate-800 font-mono text-[11px] text-slate-300 space-y-1">
                <div>Total Mitigations: <span className="text-white font-bold">{aqascStats.totalInterventions || 0}</span></div>
                <div>Queue Flushed: <span className="text-emerald-400 font-bold">{aqascStats.totalQueueFlushed || 0} veh</span></div>
                <div>Sensitive PM2.5 Threshold: <span className="text-cyan-400 font-bold">42.0 µg/m³</span></div>
              </div>
            </div>
          </div>

          <div className="text-[11px] text-slate-400 pt-3 border-t border-slate-800 mt-3 flex items-center">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 mr-1.5 shrink-0" />
            <span>Autonomous queue flushes prioritize hospital & school corridors downwind.</span>
          </div>
        </div>
      </div>

      {/* Layer 5 Execution Acknowledgements Feed */}
      <div className="scada-card p-4 border border-slate-700/60">
        <h3 className="text-xs font-semibold text-slate-300 uppercase tracking-wider pb-2 mb-3 border-b border-slate-800">
          Actuation Command Execution Acknowledgements (ACK Stream)
        </h3>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-800 text-slate-400 font-mono text-[11px]">
                <th className="pb-2">Command ID</th>
                <th className="pb-2">Type</th>
                <th className="pb-2">Execution Latency</th>
                <th className="pb-2">Status</th>
                <th className="pb-2">Execution Feedback Message</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 font-mono text-[11px]">
              {recentAcks.slice(0, 6).map((ack, i) => (
                <tr key={i} className="hover:bg-slate-850/40">
                  <td className="py-2 text-slate-400">{ack.commandId}</td>
                  <td className="py-2 text-cyan-300 font-bold">{ack.commandType}</td>
                  <td className="py-2 text-emerald-400">{ack.executionLatencyMs}ms</td>
                  <td className="py-2">
                    <span className="px-1.5 py-0.5 rounded text-[10px] bg-emerald-950 text-emerald-400 border border-emerald-800 font-bold">
                      {ack.status}
                    </span>
                  </td>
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
