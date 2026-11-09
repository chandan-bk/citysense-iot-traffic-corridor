// CitySense Client - Overview KPI Metrics Bar

import React from 'react';
import { useCity } from '../context/CityContext.jsx';
import { Car, Clock, Wind, Radio, AlertTriangle, Zap } from 'lucide-react';

export function MetricsBar() {
  const { intersections, vehicles, alerts, aqascStats } = useCity();

  // Aggregate metrics
  const totalVehicles = vehicles.length;
  let totalQueue = 0;
  let pm25Sum = 0;
  let aqiSum = 0;
  let healthySensors = 0;
  let totalSensors = 0;

  for (const intObj of intersections) {
    totalQueue += (intObj.metrics?.queueLenNS || 0) + (intObj.metrics?.queueLenEW || 0);
    pm25Sum += (intObj.airQuality?.pm25 || 25);
    aqiSum += (intObj.airQuality?.aqi || 60);

    const sensors = intObj.sensors || [];
    for (const s of sensors) {
      totalSensors++;
      if (s.health === 'ONLINE') healthySensors++;
    }
  }

  const n = Math.max(1, intersections.length);
  const avgAQI = Math.round(aqiSum / n);
  const avgPM25 = (pm25Sum / n).toFixed(1);
  const healthPct = totalSensors > 0 ? Math.round((healthySensors / totalSensors) * 100) : 100;
  const activeAlertsCount = alerts.filter(a => a.status !== 'RESOLVED').length;

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 mb-4">
      {/* 1. Active Vehicles */}
      <MetricCard
        icon={<Car className="w-4 h-4 text-cyan-400" />}
        title="Active Vehicles"
        value={totalVehicles}
        unit="veh"
        sub="Corridor Volume"
        glow="cyan"
      />

      {/* 2. Total Queues */}
      <MetricCard
        icon={<Clock className="w-4 h-4 text-amber-400" />}
        title="Idling Queues"
        value={totalQueue}
        unit="veh"
        sub="Across 4 Approaches"
        glow={totalQueue > 15 ? 'amber' : 'normal'}
      />

      {/* 3. Overall AQI */}
      <MetricCard
        icon={<Wind className="w-4 h-4 text-purple-400" />}
        title="Composite AQI"
        value={avgAQI}
        unit="Index"
        sub={`PM2.5: ${avgPM25} µg/m³`}
        glow={avgAQI > 100 ? 'crimson' : avgAQI > 50 ? 'amber' : 'normal'}
        badge={avgAQI <= 50 ? 'GOOD' : avgAQI <= 100 ? 'MODERATE' : 'UNHEALTHY'}
      />

      {/* 4. Healthy Sensors */}
      <MetricCard
        icon={<Radio className="w-4 h-4 text-emerald-400" />}
        title="Sensor Health"
        value={`${healthPct}%`}
        unit={`${healthySensors}/${totalSensors}`}
        sub="Fault-Tolerant Grid"
        glow={healthPct < 90 ? 'amber' : 'normal'}
      />

      {/* 5. Active Alerts */}
      <MetricCard
        icon={<AlertTriangle className="w-4 h-4 text-rose-400" />}
        title="Active Alerts"
        value={activeAlertsCount}
        unit="alarms"
        sub="Edge Fault Watch"
        glow={activeAlertsCount > 0 ? 'crimson' : 'normal'}
      />

      {/* 6. AQASC Interventions */}
      <MetricCard
        icon={<Zap className="w-4 h-4 text-cyan-300" />}
        title="AQASC Action"
        value={aqascStats.totalInterventions || 0}
        unit="flushes"
        sub="Emission Mitigations"
        glow="cyan"
      />
    </div>
  );
}

function MetricCard({ icon, title, value, unit, sub, glow = 'normal', badge }) {
  const glowBorder =
    glow === 'cyan' ? 'border-cyan-500/30 shadow-cyan-500/5' :
    glow === 'amber' ? 'border-amber-500/40 shadow-amber-500/10' :
    glow === 'crimson' ? 'border-rose-500/40 shadow-rose-500/10' :
    'border-slate-800';

  return (
    <div className={`scada-card p-3 border ${glowBorder} flex flex-col justify-between`}>
      <div className="flex items-center justify-between text-slate-400 mb-1">
        <span className="text-[11px] font-medium uppercase tracking-wider">{title}</span>
        {icon}
      </div>

      <div className="flex items-baseline space-x-1.5 my-0.5">
        <span className="text-xl font-bold font-mono tracking-tight text-white">{value}</span>
        {unit && <span className="text-xs font-mono text-slate-400">{unit}</span>}
      </div>

      <div className="flex items-center justify-between text-[11px] text-slate-400 mt-1">
        <span className="truncate">{sub}</span>
        {badge && (
          <span className={`px-1.5 py-0.2 rounded text-[9px] font-mono font-bold ${
            badge === 'GOOD' ? 'bg-emerald-950 text-emerald-400 border border-emerald-800' :
            badge === 'MODERATE' ? 'bg-amber-950 text-amber-400 border border-amber-800' :
            'bg-rose-950 text-rose-400 border border-rose-800'
          }`}>
            {badge}
          </span>
        )}
      </div>
    </div>
  );
}
