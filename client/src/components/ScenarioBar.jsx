// CitySense Client - One-Click Scenario Presets Bar

import React from 'react';
import { useCity } from '../context/CityContext.jsx';
import { Play, Sparkles, AlertOctagon, CloudRain, Shield, Activity } from 'lucide-react';

export function ScenarioBar() {
  const { scenario, applyScenario } = useCity();

  const scenarios = [
    {
      id: 'NORMAL_CITY',
      label: 'Normal City',
      icon: <Sparkles className="w-3.5 h-3.5 text-cyan-400 mr-1.5" />,
      desc: 'Moderate traffic (16 veh/min), nominal AQI, 100% sensor grid operational.'
    },
    {
      id: 'MORNING_RUSH',
      label: 'Morning Rush',
      icon: <Activity className="w-3.5 h-3.5 text-amber-400 mr-1.5" />,
      desc: 'Heavy traffic surge (32 veh/min). Queues accumulating, higher emissions.'
    },
    {
      id: 'SCHOOL_PICKUP',
      label: 'School Pickup',
      icon: <Shield className="w-3.5 h-3.5 text-emerald-400 mr-1.5" />,
      desc: 'High congestion at Node C (School Zone). Stricter threshold protects children.'
    },
    {
      id: 'SENSOR_FAILURE',
      label: 'Sensor Failure (SFTC)',
      icon: <AlertOctagon className="w-3.5 h-3.5 text-rose-400 mr-1.5" />,
      desc: 'Hardware faults injected (ADC Frozen & Open Ckt). Demonstrates SFTC fallback.'
    },
    {
      id: 'AIR_POLLUTION_EVENT',
      label: 'Pollution Surge (AQASC)',
      icon: <CloudRain className="w-3.5 h-3.5 text-purple-400 mr-1.5" />,
      desc: 'PM2.5 surges at Node B (Hospital). AQASC flushes queue and throttles upstream.'
    },
    {
      id: 'NETWORK_FAILURE',
      label: 'Network Degradation',
      icon: <AlertOctagon className="w-3.5 h-3.5 text-amber-500 mr-1.5" />,
      desc: 'Simulated 18% packet drop and 4000ms CAN lag. Edge engine acts locally.'
    }
  ];

  return (
    <div className="bg-[#0e1628]/80 border-y border-slate-800/80 px-4 py-2 text-xs">
      <div className="max-w-7xl mx-auto flex flex-col lg:flex-row lg:items-center justify-between gap-2">
        <div className="flex items-center space-x-2">
          <span className="font-semibold text-slate-300 uppercase tracking-wider text-[11px] flex items-center">
            <Play className="w-3 h-3 text-cyan-400 mr-1 fill-cyan-400" />
            Scenarios:
          </span>
          <div className="flex items-center space-x-1.5 overflow-x-auto py-0.5">
            {scenarios.map(s => {
              const isActive = scenario?.scenario === s.id;
              return (
                <button
                  key={s.id}
                  onClick={() => applyScenario(s.id)}
                  className={`px-2.5 py-1 rounded text-[11px] font-medium flex items-center whitespace-nowrap transition cursor-pointer border ${
                    isActive
                      ? 'bg-cyan-500/20 text-cyan-200 border-cyan-500/50 shadow-sm shadow-cyan-500/20'
                      : 'bg-slate-900/90 text-slate-400 border-slate-700/60 hover:text-slate-200 hover:border-slate-600'
                  }`}
                  title={s.desc}
                >
                  {s.icon}
                  <span>{s.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Live Scenario Description Bar */}
        <div className="text-[11px] text-slate-400 truncate max-w-xl">
          <span className="text-cyan-400 font-mono font-medium">Active:</span> {scenario?.description}
        </div>
      </div>
    </div>
  );
}
