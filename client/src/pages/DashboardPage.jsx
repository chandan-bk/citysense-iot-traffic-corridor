// CitySense Client - Main Command & Control Dashboard Page

import React from 'react';
import { useCity } from '../context/CityContext.jsx';
import { CityMapCanvas } from '../components/CityMapCanvas.jsx';
import { LiveCharts } from '../components/LiveCharts.jsx';
import { AlertsFeed } from '../components/AlertsFeed.jsx';
import { IntersectionModal } from '../components/IntersectionModal.jsx';
import { Wind, Activity, ArrowRight, ShieldCheck } from 'lucide-react';

export function DashboardPage() {
  const { aqascStats, selectedIntersection, setSelectedIntersection, intersections } = useCity();

  return (
    <div className="space-y-4">
      {/* City Map & Alerts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Map Visualizer (2 Cols) */}
        <div className="lg:col-span-2">
          <CityMapCanvas />
        </div>

        {/* Right Column: Alerts & AQASC Decision Stream */}
        <div className="flex flex-col gap-4">
          <AlertsFeed />

          {/* AQASC Live Decision Stream Card */}
          <div className="scada-card p-3 border border-slate-700/60 flex flex-col flex-1">
            <div className="flex items-center justify-between pb-2 mb-2 border-b border-slate-800">
              <span className="font-semibold text-xs uppercase tracking-wider text-emerald-400 flex items-center">
                <Wind className="w-4 h-4 mr-1.5" />
                AQASC Real-Time Decision Stream
              </span>
              <span className="text-[10px] font-mono text-slate-400">Innovation 1</span>
            </div>

            <div className="space-y-2 overflow-y-auto max-h-[220px] text-xs pr-1">
              {(!aqascStats.recentDecisions || aqascStats.recentDecisions.length === 0) ? (
                <div className="p-4 text-center text-slate-400 text-xs">
                  <ShieldCheck className="w-5 h-5 text-emerald-400 mx-auto mb-1 opacity-70" />
                  Corridor air quality nominal. Monitoring queues...
                </div>
              ) : (
                aqascStats.recentDecisions.slice(-4).reverse().map((dec, i) => (
                  <div key={i} className="p-2 rounded bg-slate-900/80 border border-slate-800/80 text-[11px]">
                    <div className="flex items-center justify-between font-mono text-[10px] text-slate-400 mb-0.5">
                      <span className="font-bold text-emerald-400">{dec.intersectionId}</span>
                      <span>{new Date(dec.timestamp).toLocaleTimeString()}</span>
                    </div>
                    <p className="text-slate-200">{dec.reason}</p>
                    <div className="mt-1 font-mono text-[10px] text-slate-400">
                      PM2.5: <span className="text-white font-bold">{dec.pm25} µg/m³</span> • 
                      Splits: <span className="text-emerald-400">NS {dec.adjustedGreen?.ns}s / EW {dec.adjustedGreen?.ew}s</span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Live Charts Section */}
      <LiveCharts />

      {/* Intersection Inspection Modal */}
      {selectedIntersection && <IntersectionModal />}
    </div>
  );
}
