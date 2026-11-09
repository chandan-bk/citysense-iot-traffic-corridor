// CitySense Client - Master Application Component

import React from 'react';
import { CityProvider, useCity } from './context/CityContext.jsx';
import { Header } from './components/Header.jsx';
import { ScenarioBar } from './components/ScenarioBar.jsx';
import { MetricsBar } from './components/MetricsBar.jsx';
import { DashboardPage } from './pages/DashboardPage.jsx';
import { SensorExplorerPage } from './pages/SensorExplorerPage.jsx';
import { FaultCentrePage } from './pages/FaultCentrePage.jsx';
import { TrafficControlPage } from './pages/TrafficControlPage.jsx';
import { AnalyticsPage } from './pages/AnalyticsPage.jsx';
import { AcademicGuideModal } from './components/AcademicGuideModal.jsx';

function MainApp() {
  const { activeTab } = useCity();

  return (
    <div className="min-h-screen flex flex-col bg-[#080d19] text-slate-100">
      <Header />
      <ScenarioBar />

      <main className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-5 space-y-4">
        <MetricsBar />

        {/* Dynamic Navigation Tab Views */}
        {activeTab === 'monitor' && <DashboardPage />}
        {activeTab === 'sensors' && <SensorExplorerPage />}
        {activeTab === 'faults' && <FaultCentrePage />}
        {activeTab === 'control' && <TrafficControlPage />}
        {activeTab === 'analytics' && <AnalyticsPage />}
      </main>

      {/* Academic Guide & Viva Voce Modal */}
      <AcademicGuideModal />

      {/* Academic Footer */}
      <footer className="border-t border-slate-800/80 bg-[#070b14] py-3 text-center text-[11px] text-slate-400">
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-2">
          <div>
            <strong className="text-slate-300">CitySense IoT Corridor:</strong> Software-Only Digital Twin Simulation Testbed
          </div>
          <div className="font-mono text-[10px] text-slate-400">
            Node.js • Express • WebSocket (10Hz) • MQTT (Aedes) • React + Vite
          </div>
        </div>
      </footer>
    </div>
  );
}

export default function App() {
  return (
    <CityProvider>
      <MainApp />
    </CityProvider>
  );
}
