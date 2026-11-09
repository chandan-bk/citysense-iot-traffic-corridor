// CitySense Client - Sensor Explorer & Catalogue Inspection Page

import React, { useState } from 'react';
import { useCity } from '../context/CityContext.jsx';
import { Radio, Search, Filter, RefreshCw, AlertTriangle, CheckCircle, ShieldAlert } from 'lucide-react';
import { FAULT_MODES } from '../../../shared/constants.js';

export function SensorExplorerPage() {
  const { intersections, edgeState, injectFault, recoverSensor } = useCity();
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('ALL');
  const [selectedNode, setSelectedNode] = useState('ALL');
  const [faultModeSelect, setFaultModeSelect] = useState('ADC_FROZEN');

  // Collect all sensors across all intersections
  const allSensors = [];
  for (const intObj of intersections) {
    for (const s of (intObj.sensors || [])) {
      const edgeInfo = edgeState[intObj.id]?.[s.type] || {};
      allSensors.push({
        ...s,
        nodeCode: intObj.code,
        nodeName: intObj.name,
        edgeInfo
      });
    }
  }

  // Filter sensors
  const filtered = allSensors.filter(s => {
    const matchesSearch =
      s.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      s.id.toLowerCase().includes(searchTerm.toLowerCase()) ||
      s.type.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesCat = selectedCategory === 'ALL' || s.category === selectedCategory;
    const matchesNode = selectedNode === 'ALL' || s.intersectionId === selectedNode;

    return matchesSearch && matchesCat && matchesNode;
  });

  return (
    <div className="space-y-4">
      {/* Top Filter & Search Controls */}
      <div className="scada-card p-4 border border-slate-700/60">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-white flex items-center">
              <Radio className="w-5 h-5 text-cyan-400 mr-2" />
              Sensor Grid Explorer & Catalogue
            </h2>
            <p className="text-xs text-slate-400">
              Live inspection of 76 virtual sensor probes across 4 arterial intersections
            </p>
          </div>

          {/* Search Box */}
          <div className="relative w-full md:w-64">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search sensors by name or ID..."
              className="w-full pl-9 pr-3 py-1.5 bg-slate-900 border border-slate-700 rounded-md text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500"
            />
          </div>
        </div>

        {/* Filter Pills */}
        <div className="flex flex-wrap items-center justify-between gap-2 mt-3 pt-3 border-t border-slate-800 text-xs">
          <div className="flex items-center space-x-1.5 overflow-x-auto">
            <span className="text-slate-400 font-mono text-[11px] mr-1">Category:</span>
            {['ALL', 'TRAFFIC', 'AIR_QUALITY', 'ENVIRONMENT', 'DIAGNOSTICS'].map(cat => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`px-2.5 py-1 rounded text-[11px] font-medium transition cursor-pointer ${
                  selectedCategory === cat
                    ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/50'
                    : 'bg-slate-900 text-slate-400 hover:text-white border border-slate-800'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="flex items-center space-x-1.5">
            <span className="text-slate-400 font-mono text-[11px] mr-1">Node:</span>
            {['ALL', 'INT_A', 'INT_B', 'INT_C', 'INT_D'].map(node => (
              <button
                key={node}
                onClick={() => setSelectedNode(node)}
                className={`px-2.5 py-1 rounded text-[11px] font-mono font-medium transition cursor-pointer ${
                  selectedNode === node
                    ? 'bg-purple-500/20 text-purple-300 border border-purple-500/50'
                    : 'bg-slate-900 text-slate-400 hover:text-white border border-slate-800'
                }`}
              >
                {node}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Sensor Table */}
      <div className="scada-card border border-slate-700/60 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-900/80 border-b border-slate-800 text-slate-400 font-mono text-[11px]">
                <th className="py-2.5 px-3">Node</th>
                <th className="py-2.5 px-3">Sensor Identifier & Hardware</th>
                <th className="py-2.5 px-3">Category</th>
                <th className="py-2.5 px-3">Reported Output</th>
                <th className="py-2.5 px-3">Edge Synthetic Value</th>
                <th className="py-2.5 px-3">Health State</th>
                <th className="py-2.5 px-3">Active Fault</th>
                <th className="py-2.5 px-3 text-right">Quick Lab Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {filtered.map(s => {
                const isDegraded = s.health !== 'ONLINE';
                const edge = s.edgeInfo || {};
                return (
                  <tr key={s.id} className="hover:bg-slate-850/50 transition">
                    <td className="py-2.5 px-3 font-mono font-bold text-cyan-400">
                      Node {s.nodeCode}
                    </td>

                    <td className="py-2.5 px-3">
                      <div className="font-semibold text-slate-100">{s.name}</div>
                      <div className="text-[10px] text-slate-400 font-mono">{s.hardwareType || s.type}</div>
                    </td>

                    <td className="py-2.5 px-3 text-slate-400 font-mono text-[11px]">
                      {s.category}
                    </td>

                    <td className="py-2.5 px-3 font-mono font-bold text-white">
                      {s.reportedValue !== null ? (
                        `${s.reportedValue} ${s.unit}`
                      ) : (
                        <span className="text-rose-400">NULL / OPEN</span>
                      )}
                    </td>

                    <td className="py-2.5 px-3 font-mono">
                      {edge.isFallbackActive ? (
                        <div>
                          <span className="text-amber-300 font-bold">{edge.value} {s.unit}</span>
                          <div className="text-[9px] text-amber-400 truncate max-w-[140px]" title={edge.fallbackSource}>
                            {edge.fallbackSource} ({(edge.confidence * 100).toFixed(0)}%)
                          </div>
                        </div>
                      ) : (
                        <span className="text-slate-400">—</span>
                      )}
                    </td>

                    <td className="py-2.5 px-3">
                      <span className={`px-2 py-0.5 rounded font-mono text-[10px] font-bold ${
                        s.health === 'ONLINE' ? 'badge-online' :
                        s.health === 'WARNING' ? 'badge-warning' :
                        s.health === 'CRITICAL' ? 'badge-critical' :
                        'badge-disconnected'
                      }`}>
                        {s.health}
                      </span>
                    </td>

                    <td className="py-2.5 px-3 font-mono text-amber-300 text-[11px]">
                      {s.activeFault || 'Nominal'}
                    </td>

                    <td className="py-2.5 px-3 text-right space-x-1.5 whitespace-nowrap">
                      {isDegraded ? (
                        <button
                          onClick={() => recoverSensor(s.intersectionId, s.type)}
                          className="px-2.5 py-1 rounded bg-emerald-950 hover:bg-emerald-900 text-emerald-300 border border-emerald-800 transition font-medium cursor-pointer"
                        >
                          Recover
                        </button>
                      ) : (
                        <div className="inline-flex items-center space-x-1">
                          <select
                            value={faultModeSelect}
                            onChange={(e) => setFaultModeSelect(e.target.value)}
                            className="bg-slate-900 border border-slate-700 rounded px-1.5 py-0.5 text-[10px] font-mono text-slate-300"
                          >
                            {Object.keys(FAULT_MODES).map(m => (
                              <option key={m} value={m}>{m}</option>
                            ))}
                          </select>
                          <button
                            onClick={() => injectFault(s.intersectionId, s.type, faultModeSelect)}
                            className="px-2 py-1 rounded bg-slate-800 hover:bg-rose-950 text-slate-300 hover:text-rose-300 border border-slate-700 hover:border-rose-800 transition text-[10px] cursor-pointer"
                          >
                            Inject
                          </button>
                        </div>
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
  );
}
