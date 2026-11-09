// CitySense Client - Top Navigation Header & Status Telemetry Bar

import React from 'react';
import { useCity } from '../context/CityContext.jsx';
import {
  Activity,
  Radio,
  Wifi,
  Wind,
  ShieldCheck,
  BookOpen,
  MapPin,
  Sliders,
  AlertTriangle,
  BarChart3
} from 'lucide-react';

export function Header() {
  const {
    wsStatus,
    wsRttMs,
    transportStatus,
    aqascStats,
    toggleAQASC,
    activeTab,
    setActiveTab,
    setShowAcademicModal
  } = useCity();

  const isMqttConnected = transportStatus?.mqtt?.status === 'CONNECTED';

  return (
    <header className="bg-[#0b101d]/90 backdrop-blur-md border-b border-slate-800 sticky top-0 z-40 px-4 py-2.5 shadow-xl">
      <div className="max-w-7xl mx-auto flex flex-col md:flex-row md:items-center justify-between gap-3">
        {/* Brand & Academic Meta */}
        <div className="flex items-center space-x-3">
          <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-cyan-500 to-blue-600 flex items-center justify-center shadow-lg shadow-cyan-500/20">
            <Radio className="w-5 h-5 text-white" />
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <h1 className="text-base font-bold tracking-tight text-white flex items-center">
                CitySense
                <span className="ml-2 text-[10px] font-mono px-1.5 py-0.5 rounded bg-cyan-950 text-cyan-300 border border-cyan-800">
                  IoT EDGE v2.4
                </span>
              </h1>
            </div>
            <p className="text-[11px] text-slate-400 hidden sm:block">
              Smart City Traffic & Air Quality Monitoring with Fault-Tolerant Edge Control (SFTC & AQASC)
            </p>
          </div>
        </div>

        {/* Live Network & Subsystem Telemetry Badges */}
        <div className="flex flex-wrap items-center gap-2 text-xs">
          {/* WebSocket & Measured Latency RTT */}
          <div className="flex items-center space-x-1.5 px-2.5 py-1 rounded bg-slate-900 border border-slate-800">
            <Wifi className={`w-3.5 h-3.5 ${wsStatus === 'CONNECTED' ? 'text-emerald-400' : 'text-rose-400 animate-pulse'}`} />
            <span className="text-slate-400">WS:</span>
            <span className={`font-mono font-medium ${wsStatus === 'CONNECTED' ? 'text-emerald-400' : 'text-rose-400'}`}>
              {wsStatus === 'CONNECTED' ? `${wsRttMs}ms RTT` : 'Offline'}
            </span>
          </div>

          {/* MQTT Pub/Sub Status */}
          <div className="flex items-center space-x-1.5 px-2.5 py-1 rounded bg-slate-900 border border-slate-800">
            <Activity className={`w-3.5 h-3.5 ${isMqttConnected ? 'text-cyan-400' : 'text-amber-400'}`} />
            <span className="text-slate-400">MQTT:</span>
            <span className={`font-mono font-medium ${isMqttConnected ? 'text-cyan-400' : 'text-amber-400'}`}>
              {isMqttConnected ? 'tcp://1883 [Active]' : 'Connecting...'}
            </span>
          </div>

          {/* AQASC Innovation Pill Toggle */}
          <button
            onClick={() => toggleAQASC(!aqascStats.enabled)}
            className={`flex items-center space-x-1.5 px-3 py-1 rounded font-medium transition cursor-pointer border ${
              aqascStats.enabled
                ? 'bg-emerald-950/60 text-emerald-300 border-emerald-700/60 shadow-sm shadow-emerald-500/20'
                : 'bg-slate-900 text-slate-400 border-slate-700 hover:text-slate-200'
            }`}
            title="Click to toggle Innovation 1: Air-Quality-Aware Signal Control"
          >
            <Wind className={`w-3.5 h-3.5 ${aqascStats.enabled ? 'text-emerald-400 animate-spin' : 'text-slate-400'}`} style={{ animationDuration: '6s' }} />
            <span>AQASC: {aqascStats.enabled ? 'ACTIVE' : 'OFF'}</span>
          </button>

          {/* Academic Info & Viva Preparation Button */}
          <button
            onClick={() => setShowAcademicModal(true)}
            className="flex items-center space-x-1.5 px-3 py-1 rounded bg-gradient-to-r from-blue-600 to-indigo-600 text-white font-medium text-xs hover:from-blue-500 hover:to-indigo-500 transition shadow-sm shadow-indigo-500/30 cursor-pointer"
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Academic Guide & Viva</span>
            <span className="sm:hidden">Guide</span>
          </button>
        </div>
      </div>

      {/* Main Tab Navigation Bar */}
      <div className="max-w-7xl mx-auto mt-2 pt-2 border-t border-slate-800/80 flex items-center space-x-1 overflow-x-auto">
        <NavTab
          id="monitor"
          active={activeTab === 'monitor'}
          label="Live City Monitor"
          icon={<MapPin className="w-3.5 h-3.5 mr-1.5" />}
          onClick={() => setActiveTab('monitor')}
        />
        <NavTab
          id="sensors"
          active={activeTab === 'sensors'}
          label="Sensor Explorer"
          icon={<Radio className="w-3.5 h-3.5 mr-1.5" />}
          onClick={() => setActiveTab('sensors')}
        />
        <NavTab
          id="faults"
          active={activeTab === 'faults'}
          label="Fault Injection Lab (SFTC)"
          icon={<AlertTriangle className="w-3.5 h-3.5 mr-1.5 text-amber-400" />}
          onClick={() => setActiveTab('faults')}
        />
        <NavTab
          id="control"
          active={activeTab === 'control'}
          label="Traffic Control Centre"
          icon={<Sliders className="w-3.5 h-3.5 mr-1.5" />}
          onClick={() => setActiveTab('control')}
        />
        <NavTab
          id="analytics"
          active={activeTab === 'analytics'}
          label="Analytics & AQASC Metrics"
          icon={<BarChart3 className="w-3.5 h-3.5 mr-1.5 text-cyan-400" />}
          onClick={() => setActiveTab('analytics')}
        />
      </div>
    </header>
  );
}

function NavTab({ active, label, icon, onClick }) {
  return (
    <button
      onClick={onClick}
      className={`px-3.5 py-1.5 rounded-md text-xs font-medium flex items-center transition whitespace-nowrap cursor-pointer ${
        active
          ? 'bg-cyan-500/15 text-cyan-300 border border-cyan-500/40 shadow-sm shadow-cyan-500/10'
          : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50 border border-transparent'
      }`}
    >
      {icon}
      <span>{label}</span>
    </button>
  );
}
