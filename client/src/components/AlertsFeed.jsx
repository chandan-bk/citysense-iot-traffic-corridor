// CitySense Client - Active Alerts & Fault Incident Feed

import React from 'react';
import { useCity } from '../context/CityContext.jsx';
import { AlertTriangle, AlertOctagon, CheckCircle2, ShieldAlert } from 'lucide-react';

export function AlertsFeed() {
  const { alerts, acknowledgeAlert, resolveAlert } = useCity();

  const activeAlerts = alerts.filter(a => a.status !== 'RESOLVED');

  return (
    <div className="scada-card p-3 border border-slate-700/60 flex flex-col h-full">
      <div className="flex items-center justify-between pb-2 mb-2 border-b border-slate-800">
        <span className="font-semibold text-xs uppercase tracking-wider text-slate-300 flex items-center">
          <ShieldAlert className="w-4 h-4 mr-1.5 text-rose-400" />
          Active Edge Alerts & Incidents
        </span>
        <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-slate-900 text-slate-400 border border-slate-800">
          {activeAlerts.length} Unresolved
        </span>
      </div>

      <div className="flex-1 overflow-y-auto space-y-2 max-h-[320px] pr-1">
        {activeAlerts.length === 0 ? (
          <div className="p-6 text-center text-slate-400 text-xs flex flex-col items-center justify-center h-full">
            <CheckCircle2 className="w-6 h-6 text-emerald-400 mb-1.5 opacity-80" />
            <p className="font-medium text-slate-300">All Corridors Nominal</p>
            <p className="text-[11px] text-slate-400">Zero active critical alarms or unresolved faults.</p>
          </div>
        ) : (
          activeAlerts.map(alert => {
            const isCrit = alert.severity === 'CRITICAL';
            return (
              <div
                key={alert.id}
                className={`p-2.5 rounded-lg border text-xs transition ${
                  isCrit
                    ? 'bg-rose-950/30 border-rose-800/80 text-rose-200'
                    : 'bg-amber-950/20 border-amber-800/60 text-amber-200'
                }`}
              >
                <div className="flex items-center justify-between font-mono text-[10px] mb-1">
                  <div className="flex items-center space-x-1.5 font-bold">
                    {isCrit ? (
                      <AlertOctagon className="w-3.5 h-3.5 text-rose-400 animate-pulse" />
                    ) : (
                      <AlertTriangle className="w-3.5 h-3.5 text-amber-400" />
                    )}
                    <span>{alert.severity}</span>
                    <span className="text-slate-400">•</span>
                    <span className="text-white">{alert.intersectionId}</span>
                  </div>
                  <span className="text-slate-400">
                    {new Date(alert.createdAt).toLocaleTimeString()}
                  </span>
                </div>

                <div className="font-semibold text-slate-100 text-[11px] mb-0.5">
                  {alert.sensorName} ({alert.faultMode})
                </div>
                <div className="text-[11px] text-slate-300/90 leading-relaxed mb-2">
                  {alert.description}
                </div>

                <div className="flex items-center justify-between pt-1 border-t border-slate-800/60 text-[10px]">
                  <span className="font-mono text-slate-400">Status: {alert.status}</span>
                  <div className="space-x-1.5">
                    {alert.status === 'ACTIVE' && (
                      <button
                        onClick={() => acknowledgeAlert(alert.id)}
                        className="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition cursor-pointer font-medium"
                      >
                        Acknowledge
                      </button>
                    )}
                    <button
                      onClick={() => resolveAlert(alert.id)}
                      className="px-2 py-0.5 rounded bg-emerald-950 hover:bg-emerald-900 text-emerald-300 border border-emerald-800 transition cursor-pointer font-medium"
                    >
                      Resolve
                    </button>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
