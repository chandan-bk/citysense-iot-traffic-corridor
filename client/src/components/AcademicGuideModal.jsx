// CitySense Client - Academic Presentation, Architecture & Viva Guide Modal

import React, { useState } from 'react';
import { useCity } from '../context/CityContext.jsx';
import { X, Layers, Cpu, Radio, Wind, AlertTriangle, ShieldCheck, Terminal, HelpCircle } from 'lucide-react';

export function AcademicGuideModal() {
  const { showAcademicModal, setShowAcademicModal } = useCity();
  const [activeSection, setActiveSection] = useState('architecture'); // 'architecture' | 'aqasc' | 'sftc' | 'viva' | 'demo'

  if (!showAcademicModal) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/80 backdrop-blur-md animate-in fade-in duration-150">
      <div className="bg-[#0b101e] border border-cyan-500/50 rounded-xl shadow-2xl w-full max-w-5xl h-[88vh] flex flex-col overflow-hidden">
        {/* Modal Top Bar */}
        <div className="flex items-center justify-between px-6 py-3.5 border-b border-slate-800 bg-[#0e1529]">
          <div className="flex items-center space-x-3">
            <div className="p-1.5 rounded-lg bg-cyan-950 border border-cyan-700/60 text-cyan-400">
              <Layers className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white tracking-wide">
                CitySense Academic Presentation & Viva Reference
              </h2>
              <p className="text-[11px] text-slate-400">
                CSE 2nd Year IoT Project • 5-Layer IoT Architecture • AQASC & SFTC Innovations
              </p>
            </div>
          </div>

          <button
            onClick={() => setShowAcademicModal(false)}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Sub-Nav Pills */}
        <div className="px-6 py-2 bg-slate-900/60 border-b border-slate-800 flex space-x-2 overflow-x-auto text-xs">
          <TabButton active={activeSection === 'architecture'} label="5-Layer IoT Architecture" icon={<Layers className="w-3.5 h-3.5 mr-1" />} onClick={() => setActiveSection('architecture')} />
          <TabButton active={activeSection === 'aqasc'} label="Innovation 1: AQASC" icon={<Wind className="w-3.5 h-3.5 mr-1 text-emerald-400" />} onClick={() => setActiveSection('aqasc')} />
          <TabButton active={activeSection === 'sftc'} label="Innovation 2: SFTC & 6 Faults" icon={<AlertTriangle className="w-3.5 h-3.5 mr-1 text-amber-400" />} onClick={() => setActiveSection('sftc')} />
          <TabButton active={activeSection === 'demo'} label="Live Demo Script" icon={<Terminal className="w-3.5 h-3.5 mr-1 text-cyan-400" />} onClick={() => setActiveSection('demo')} />
          <TabButton active={activeSection === 'viva'} label="Faculty Viva Q&A" icon={<HelpCircle className="w-3.5 h-3.5 mr-1 text-purple-400" />} onClick={() => setActiveSection('viva')} />
        </div>

        {/* Modal Scroll Content */}
        <div className="p-6 overflow-y-auto space-y-6 text-xs text-slate-300 leading-relaxed font-sans">
          {/* Section 1: 5-Layer Architecture */}
          {activeSection === 'architecture' && (
            <div className="space-y-4">
              <h3 className="text-sm font-bold text-white uppercase tracking-wider text-cyan-400 border-b border-slate-800 pb-2">
                Five-Layer IoT System Architecture
              </h3>

              <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
                <LayerCard
                  num="Layer 1"
                  name="Sensing Layer"
                  color="cyan"
                  items={[
                    '19 Virtual Sensor Types across 4 Intersections',
                    'Traffic Induction Loops, Video Queue, Doppler Radar',
                    'PM2.5, PM10, NO2, CO2, VOC, AQI OPC Probes',
                    'Ultrasonic Anemometer & Temperature/Humidity'
                  ]}
                />
                <LayerCard
                  num="Layer 2"
                  name="Edge Computing"
                  color="purple"
                  items={[
                    'In-node Statistical Fault Detection (Variance, Jitter)',
                    'Sensor-Fault-Tolerant Control (SFTC) Fallbacks',
                    'Air-Quality-Aware Signal Control (AQASC) Engine',
                    'Autonomous Local Actuation without Cloud Dependency'
                  ]}
                />
                <LayerCard
                  num="Layer 3"
                  name="Transport Layer"
                  color="blue"
                  items={[
                    'Embedded In-Process Aedes MQTT Broker',
                    'MQTT Pub/Sub: citysense/telemetry, citysense/alerts',
                    'WebSocket 10 Hz Real-Time Telemetry Streaming',
                    'Live Millisecond Round-Trip-Time (RTT) Measurement'
                  ]}
                />
                <LayerCard
                  num="Layer 4"
                  name="Application Layer"
                  color="emerald"
                  items={[
                    'React & Vite SCADA Dark Dashboard',
                    '2D Canvas City Simulation with Continuous Kinematics',
                    'Sensor Explorer & Fault Injection Laboratory',
                    'Before/After AQASC Performance Analytics'
                  ]}
                />
                <LayerCard
                  num="Layer 5"
                  name="Actuation Layer"
                  color="amber"
                  items={[
                    'SET_SIGNAL_TIMING & Dynamic Green Flush Splits',
                    'FORCE_PHASE & Manual Emergency Override',
                    'Upstream Arterial Inflow Throttling',
                    'Microsecond Execution Acknowledgements (ACKs)'
                  ]}
                />
              </div>

              {/* Architecture Data Flow Diagram */}
              <div className="p-4 rounded-lg bg-slate-900/80 border border-slate-800 font-mono text-[11px] text-slate-300">
                <div className="text-slate-400 font-bold mb-2">END-TO-END TELEMETRY & CONTROL FLOW:</div>
                <pre className="text-cyan-300 overflow-x-auto whitespace-pre">
{`[Virtual Road & Atmosphere] 
   └── Ground Truth (Speed, Queues, PM2.5, Wind)
         │
[Layer 1: Virtual Sensors] ──(Fault Perturbation: ADC_FROZEN, OPEN_CKT, EMI)──> Raw Streams
         │
[Layer 2: Edge Computing Engine]
   ├── FaultDetector (Rolling variance, gradient bounds, cross-sensor validation)
   ├── SFTCFallback (Spatial neighbor interpolation + cross-pollutant regression)
   └── AQASC Controller (Queue flush green splits + upstream inflow throttling)
         │
[Layer 3: Transport Layer]
   ├── MQTT (citysense/telemetry, citysense/sensors, citysense/alerts, citysense/commands)
   └── WebSocket (10 Hz live JSON streaming + Ping/Pong RTT calculation)
         │
[Layer 4 & 5: SCADA Application & Actuation]
   └── Operator Dashboard ──(Commands: SET_TIMING, INJECT_FAULT)──> Execution ACKs`}
                </pre>
              </div>
            </div>
          )}

          {/* Section 2: AQASC */}
          {activeSection === 'aqasc' && (
            <div className="space-y-4">
              <h3 className="text-sm font-bold text-white uppercase tracking-wider text-emerald-400 border-b border-slate-800 pb-2">
                Innovation 1: Air-Quality-Aware Signal Control (AQASC)
              </h3>

              <div className="p-4 rounded-lg bg-emerald-950/20 border border-emerald-800/60 space-y-2">
                <div className="font-bold text-emerald-300 text-sm">Problem Statement & Objective:</div>
                <p>
                  Traditional SCADA and traffic controllers optimize purely for vehicular delay (Webster’s formula), ignoring localized pollution stagnation. Vehicles trapped idling at red signals produce concentrated particulate matter (PM2.5) and nitrogen oxides (NO2). When this occurs adjacent to sensitive zones (Hospitals, Schools), human inhalation exposure surges.
                </p>
                <p>
                  <strong>CitySense AQASC</strong> introduces dynamic environmental awareness into the signal state machine. It evaluates multi-pollutant levels in real time, prioritizes flushing heavily idling vehicle queues downwind, and commands upstream gateways to throttle vehicle inflow to prevent feeding congested pollution pockets.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-3.5 rounded-lg bg-slate-900 border border-slate-800 space-y-2">
                  <div className="font-semibold text-slate-200">Mathematical Emission & Dispersion Model:</div>
                  <div className="p-2 rounded bg-black/60 font-mono text-cyan-300 text-[11px]">
                    PM2.5(t) = PM2.5(t-1) + α · [ PM2.5_target - PM2.5(t-1) ]<br/>
                    PM2.5_target = Baseline + k1·Vehicles + k2·IdlingQueue - k3·WindSpeed
                  </div>
                  <ul className="list-disc pl-4 space-y-1 text-slate-400 text-[11px]">
                    <li><strong>Idling Penalty:</strong> Idling vehicles emit 2.4× more fine particulates per second than cruising vehicles due to incomplete combustion.</li>
                    <li><strong>Wind Advection:</strong> Wind speed disperses pollutants away from the intersection center.</li>
                  </ul>
                </div>

                <div className="p-3.5 rounded-lg bg-slate-900 border border-slate-800 space-y-2">
                  <div className="font-semibold text-slate-200">AQASC Decision Logic:</div>
                  <ul className="list-disc pl-4 space-y-1.5 text-slate-300 text-[11px]">
                    <li><strong>Sensitive Receptor Thresholds:</strong> Node B (Hospital) triggers at 42 µg/m³; standard nodes trigger at 55 µg/m³.</li>
                    <li><strong>Directional Flush:</strong> If NS queue &gt; EW queue, NS Green is dynamically boosted by +6s to +14s to clear queued vehicles.</li>
                    <li><strong>Upstream Metering:</strong> Node A throttles Eastbound inflow by 35% to prevent overloading Node B.</li>
                    <li><strong>Transparent Justification:</strong> Every control action publishes a structured decision string explaining the threshold, idling queue count, and split delta.</li>
                  </ul>
                </div>
              </div>
            </div>
          )}

          {/* Section 3: SFTC */}
          {activeSection === 'sftc' && (
            <div className="space-y-4">
              <h3 className="text-sm font-bold text-white uppercase tracking-wider text-amber-400 border-b border-slate-800 pb-2">
                Innovation 2: Sensor-Fault-Tolerant Control (SFTC)
              </h3>

              <p>
                In smart city IoT deployments, harsh outdoor environments cause sensor malfunctions. If a traffic controller blindly trusts corrupted sensor telemetry, signal timings fail catastrophically. SFTC implements multi-criteria edge anomaly detection and synthetic fallback reconstruction.
              </p>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <FaultCard title="1. OPEN_CKT" sub="Sensor Disconnected" desc="Broken lead wire or transceiver loss. Produces null/NaN values. Edge detects immediately and transitions probe to DISCONNECTED." />
                <FaultCard title="2. ADC_FROZEN" sub="Register Bit-Lock" desc="SAR ADC register locks at a snapshot value. Edge computes sliding variance; zero variance over 10 cycles triggers CRITICAL state." />
                <FaultCard title="3. EMI_NOISE" sub="Electromagnetic Jitter" desc="Inductive voltage spike from heavy electrical motors. Gradient bound violation |ΔV| > threshold triggers WARNING state." />
                <FaultCard title="4. SATURATION" sub="Rail Clamping" desc="Probe output pinned to physical maximum/minimum rail. Edge detects rail hold over 5 ticks and triggers CRITICAL state." />
                <FaultCard title="5. CAN_LAG" sub="Delayed Packets" desc="Network congestion causes multi-second transmission latency. Edge timestamp discrepancy triggers WARNING state." />
                <FaultCard title="6. INTERMITTENT" sub="Loose Contact Flapping" desc="Rapid alternating between valid reading and null dropouts. Transition frequency trigger flags unstable connection." />
              </div>

              <div className="p-4 rounded-lg bg-slate-900 border border-slate-800 space-y-2">
                <div className="font-bold text-cyan-300">SFTC Synthetic Fallback Matrix:</div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-[11px]">
                  <div className="p-2.5 rounded bg-slate-950 border border-slate-800">
                    <span className="font-bold text-white">Air Quality Fallback:</span>
                    <p className="text-slate-400 mt-1">
                      If local PM2.5 fails, Edge uses <strong>Local PM10 Cross-Regression</strong> (PM2.5 = 0.58 × PM10, Confidence: 88%). If PM10 is also corrupted, it applies <strong>Spatial Neighbor Interpolation</strong> averaging healthy readings from adjacent corridor nodes.
                    </p>
                  </div>
                  <div className="p-2.5 rounded bg-slate-950 border border-slate-800">
                    <span className="font-bold text-white">Traffic Queue Fallback:</span>
                    <p className="text-slate-400 mt-1">
                      If an induction loop or queue detector fails, Edge reconstructs queues using <strong>Upstream Kinematic Departure Flow</strong> and historical moving averages, enabling uninterrupted signal control in degraded mode.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Section 4: Live Demo Script */}
          {activeSection === 'demo' && (
            <div className="space-y-4">
              <h3 className="text-sm font-bold text-white uppercase tracking-wider text-cyan-400 border-b border-slate-800 pb-2">
                Academic Demonstration Script (5-Minute Viva Flow)
              </h3>

              <div className="space-y-3">
                <DemoStep
                  step="1"
                  title="Architecture Overview (1 min)"
                  content="Point to the top telemetry badges showing WebSocket live RTT (4ms) and genuine MQTT pub/sub on tcp://1883. Explain the 4-intersection arterial grid (A, B, C, D) with 19 virtual sensors per node."
                />
                <DemoStep
                  step="2"
                  title="Demonstrate Traffic & Kinematics (1 min)"
                  content="Show cars, buses, and EVs stopping smoothly at the red stop lines, queuing without overlapping, and accelerating when the signal turns green. Point to the countdown timer."
                />
                <DemoStep
                  step="3"
                  title="Demonstrate Innovation 1: AQASC (1.5 min)"
                  content="Click 'Air Pollution Surge' scenario preset. Watch PM2.5 surge at Node B (Hospital). Point to the AQASC controller kicking in: it allocates +12s green split to flush the idling queue downwind and throttles upstream Node A inflow. Show the transparent decision log."
                />
                <DemoStep
                  step="4"
                  title="Demonstrate Innovation 2: SFTC Fault Injection (1.5 min)"
                  content="Click 'Sensor Failure' scenario or go to Fault Injection Lab. Inject ADC_FROZEN into Node B PM2.5. Show the edge engine detecting zero variance, flagging CRITICAL, and instantly activating SFTC Fallback (Spatial Interpolation from Node A & C). Click 'Recover' to show seamless restoration."
                />
              </div>
            </div>
          )}

          {/* Section 5: Viva Questions & Answers */}
          {activeSection === 'viva' && (
            <div className="space-y-4">
              <h3 className="text-sm font-bold text-white uppercase tracking-wider text-purple-400 border-b border-slate-800 pb-2">
                Faculty Viva Voce Examination Questions & Model Answers
              </h3>

              <div className="space-y-3">
                <VivaItem
                  q="Q1: Why is an edge computing layer necessary in an IoT smart city system instead of sending everything directly to the cloud?"
                  a="Edge computing provides real-time deterministic latency (< 100ms) necessary for traffic safety. If cloud network connectivity drops, local edge controllers continue autonomous signal actuation and fault detection without safety interruption. It also drastically reduces bandwidth requirements by filtering raw high-frequency telemetry locally."
                />
                <VivaItem
                  q="Q2: How does CitySense differentiate between a genuine environmental pollution event and a sensor malfunction?"
                  a="Through multi-sensor physical cross-correlation. A genuine pollution spike from vehicle idling causes simultaneous rises in PM10, NO2, and CO2, and correlates with queued vehicles. If PM2.5 spikes instantly to the rail while PM10, CO2, and queue counts remain baseline, the Edge Engine identifies it as an electrical or ADC fault rather than an environmental event."
                />
                <VivaItem
                  q="Q3: What MQTT topics are used, and what is the difference between WebSocket and MQTT in this architecture?"
                  a="We use structured MQTT topics: citysense/telemetry/{id}, citysense/sensors/{id}, citysense/alerts, citysense/commands, and citysense/acknowledgements. MQTT is an asynchronous broker-mediated publish/subscribe protocol optimal for decoupled IoT edge-to-broker communication. WebSocket is a persistent full-duplex TCP stream between the gateway server and web dashboard for 60fps telemetry visualization."
                />
                <VivaItem
                  q="Q4: How does SFTC reconstruct failed sensor data?"
                  a="SFTC implements a hierarchical fallback matrix: 1) Local cross-pollutant linear regression (PM2.5 ≈ 0.58 × PM10), 2) Spatial neighbor interpolation (averaging operational readings from adjacent nodes), and 3) Historical kinematic flow modeling for traffic detectors."
                />
                <VivaItem
                  q="Q5: What are the 6 sensor fault modes implemented?"
                  a="1. OPEN_CKT (hardware disconnection), 2. ADC_FROZEN (zero-variance SAR register lock), 3. EMI_NOISE (electromagnetic spike gradient violation), 4. SATURATION (clamped to ADC maximum/minimum rail), 5. CAN_LAG (multi-second communication delay), and 6. INTERMITTENT (flapping connect/disconnect transitions)."
                />
              </div>
            </div>
          )}

          {/* Mandatory Academic Disclaimer Banner */}
          <div className="p-3.5 rounded-lg bg-slate-900 border border-slate-800 text-[11px] text-slate-400">
            <span className="font-bold text-cyan-400">Academic Project Disclaimer:</span> All sensor readings and environmental measurements are generated by a software-based simulation. CitySense is an educational IoT digital-twin testbed and does not represent measurements from a real city.
          </div>
        </div>
      </div>
    </div>
  );
}

function TabButton({ active, label, icon, onClick }) {
  return (
    <button
      onClick={onClick}
      className={`px-3 py-1 rounded text-xs font-medium flex items-center transition cursor-pointer whitespace-nowrap ${
        active
          ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 shadow-sm shadow-cyan-500/20'
          : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800'
      }`}
    >
      {icon}
      <span>{label}</span>
    </button>
  );
}

function LayerCard({ num, name, color, items }) {
  return (
    <div className="p-3 rounded-lg bg-slate-900/90 border border-slate-800 flex flex-col justify-between">
      <div>
        <div className="text-[10px] font-mono text-cyan-400 font-bold">{num}</div>
        <div className="font-bold text-white text-xs mb-2">{name}</div>
        <ul className="space-y-1 text-[11px] text-slate-400">
          {items.map((it, i) => (
            <li key={i} className="flex items-start">
              <span className="text-cyan-500 mr-1.5">•</span>
              <span>{it}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

function FaultCard({ title, sub, desc }) {
  return (
    <div className="p-3 rounded-lg bg-slate-900/80 border border-slate-800">
      <div className="font-bold text-amber-300 font-mono text-xs">{title}</div>
      <div className="text-[10px] text-slate-400 mb-1">{sub}</div>
      <div className="text-[11px] text-slate-300/90">{desc}</div>
    </div>
  );
}

function DemoStep({ step, title, content }) {
  return (
    <div className="p-3 rounded-lg bg-slate-900/80 border border-slate-800 flex items-start space-x-3">
      <div className="w-6 h-6 rounded-full bg-cyan-950 border border-cyan-700/60 text-cyan-400 font-mono font-bold flex items-center justify-center shrink-0 text-xs">
        {step}
      </div>
      <div>
        <div className="font-bold text-white text-xs mb-0.5">{title}</div>
        <div className="text-slate-300 text-[11px]">{content}</div>
      </div>
    </div>
  );
}

function VivaItem({ q, a }) {
  return (
    <div className="p-3.5 rounded-lg bg-slate-900/80 border border-slate-800 space-y-1.5">
      <div className="font-bold text-cyan-300 text-xs">{q}</div>
      <div className="text-slate-300 text-[11px] leading-relaxed pl-2 border-l-2 border-cyan-500/40">{a}</div>
    </div>
  );
}
