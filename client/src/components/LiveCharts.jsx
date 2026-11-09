// CitySense Client - Live Telemetry Performance Charts (Pure High-Performance SVG)

import React, { useState, useEffect } from 'react';
import { api } from '../services/api.js';
import { TrendingUp, Activity } from 'lucide-react';

export function LiveCharts() {
  const [historyData, setHistoryData] = useState([]);

  useEffect(() => {
    let isMounted = true;
    const fetchAnalytics = async () => {
      try {
        const res = await api.getAnalytics();
        if (res.success && res.data && isMounted) {
          setHistoryData(res.data.history || []);
        }
      } catch (err) {
        console.error(err);
      }
    };

    fetchAnalytics();
    const interval = setInterval(fetchAnalytics, 2000);
    return () => {
      isMounted = false;
      clearInterval(interval);
    };
  }, []);

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      {/* Chart 1: Air Quality PM2.5 & AQI Trend */}
      <div className="scada-card p-3 border border-slate-700/60">
        <div className="flex items-center justify-between pb-2 mb-2 border-b border-slate-800">
          <span className="font-semibold text-xs uppercase tracking-wider text-purple-400 flex items-center">
            <Activity className="w-4 h-4 mr-1.5" />
            Corridor PM2.5 & AQI Dynamics
          </span>
          <span className="text-[10px] font-mono text-slate-400">Live 2s Roll</span>
        </div>
        <SvgLineChart
          data={historyData}
          series={[
            { key: 'avgPM25', color: '#c084fc', name: 'PM2.5 (µg/m³)' },
            { key: 'avgAQI', color: '#38bdf8', name: 'Composite AQI' }
          ]}
          maxY={120}
        />
      </div>

      {/* Chart 2: Traffic Queue & Active Volume Trend */}
      <div className="scada-card p-3 border border-slate-700/60">
        <div className="flex items-center justify-between pb-2 mb-2 border-b border-slate-800">
          <span className="font-semibold text-xs uppercase tracking-wider text-cyan-400 flex items-center">
            <TrendingUp className="w-4 h-4 mr-1.5" />
            Queues vs Active Corridor Vehicles
          </span>
          <span className="text-[10px] font-mono text-slate-400">Throughput Watch</span>
        </div>
        <SvgLineChart
          data={historyData}
          series={[
            { key: 'totalActiveVehicles', color: '#06b6d4', name: 'Active Vehicles' },
            { key: 'totalQueue', color: '#f59e0b', name: 'Queued Vehicles' }
          ]}
          maxY={60}
        />
      </div>
    </div>
  );
}

function SvgLineChart({ data, series, maxY = 100 }) {
  if (!data || data.length < 2) {
    return (
      <div className="h-36 flex items-center justify-center text-xs text-slate-400 font-mono">
        Accumulating real-time telemetry stream...
      </div>
    );
  }

  const width = 460;
  const height = 140;
  const padL = 32;
  const padR = 12;
  const padT = 16;
  const padB = 22;

  const chartW = width - padL - padR;
  const chartH = height - padT - padB;

  const points = data.slice(-25);
  const n = points.length;

  const getX = (idx) => padL + (idx / (n - 1)) * chartW;
  const getY = (val) => padT + chartH - (Math.min(val, maxY) / maxY) * chartH;

  return (
    <div className="w-full">
      <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-36 overflow-visible">
        {/* Horizontal Grid lines */}
        {[0, 0.25, 0.5, 0.75, 1].map((ratio, i) => {
          const y = padT + chartH * (1 - ratio);
          const labelVal = Math.round(maxY * ratio);
          return (
            <g key={i}>
              <line x1={padL} y1={y} x2={width - padR} y2={y} stroke="rgba(51, 65, 85, 0.4)" strokeWidth="1" strokeDasharray="3 3" />
              <text x={padL - 6} y={y + 3} fill="#64748b" fontSize="9" textAnchor="end" fontFamily="monospace">
                {labelVal}
              </text>
            </g>
          );
        })}

        {/* Series Paths */}
        {series.map(s => {
          const pathD = points.reduce((acc, pt, idx) => {
            const x = getX(idx);
            const val = pt[s.key] !== undefined ? pt[s.key] : 0;
            const y = getY(val);
            return `${acc} ${idx === 0 ? 'M' : 'L'} ${x} ${y}`;
          }, '');

          return (
            <g key={s.key}>
              <path d={pathD} fill="none" stroke={s.color} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
            </g>
          );
        })}
      </svg>

      {/* Chart Legend */}
      <div className="flex items-center justify-end space-x-4 text-[10px] text-slate-400 mt-1 font-mono">
        {series.map(s => (
          <div key={s.key} className="flex items-center space-x-1.5">
            <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: s.color }}></span>
            <span>{s.name}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
