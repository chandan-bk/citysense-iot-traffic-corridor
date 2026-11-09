# CitySense - Comprehensive Viva Voce Preparation Guide
## 15 Key Questions and Model Technical Answers for 2nd-Year CSE Students

### Q1: What is the main objective and motivation of CitySense?
**Answer:** Traditional smart city traffic signals prioritize only vehicle throughput (delay minimization), forcing vehicles to idle at red lights and create severe localized pollution hotspots. CitySense demonstrates a software-only IoT digital twin that solves this by combining two key innovations:
1. **Air-Quality-Aware Signal Control (AQASC):** Dynamically adjusts signal green splits to flush idling queues downwind and meters upstream traffic away from sensitive zones like hospitals and schools.
2. **Sensor-Fault-Tolerant Control (SFTC):** Detects hardware and sensor transmission failures locally at the edge and synthesizes fallback estimates to ensure continuous traffic control without interruption.

---

### Q2: Explain the five layers of the IoT architecture in CitySense.
**Answer:**
1. **Sensing Layer:** 76 virtual sensor probes (19 per node across 4 intersections) covering traffic loops, Doppler radar, optical particle counters ($PM_{2.5}, PM_{10}$), gas sensors ($NO_2, CO_2$), meteorological instruments (wind, temp), and network diagnostics.
2. **Edge Computing Layer:** Runs local anomaly detection rules (variance analysis, gradient limits), calculates fallback estimates, executes AQASC control logic, and acts without remote cloud dependence.
3. **Transport Layer:** Real pub/sub communication over MQTT (embedded Aedes broker on port 1883) and real-time full-duplex telemetry streaming over WebSocket (port 4000) with millisecond RTT latency tracking.
4. **Application Layer:** Modern dark SCADA web dashboard built with React and Vite featuring a 2D canvas corridor visualizer, live SVG charts, sensor catalogue explorer, and fault injection lab.
5. **Actuation Layer:** Dispatches verifiable physical commands (`SET_SIGNAL_TIMING`, `FORCE_PHASE`, `THROTTLE_INFLOW`) returning execution acknowledgements with microsecond timestamps.

---

### Q3: How do you distinguish between a genuine pollution event and a sensor malfunction?
**Answer:** Through multi-sensor physical cross-correlation. A genuine vehicular pollution event causes concurrent increases across multiple related parameters: $PM_{10}$, $NO_2$, and $CO_2$ all rise simultaneously, correlated with a high idling queue count. If $PM_{2.5}$ jumps instantly to the maximum rail while $PM_{10}$, $CO_2$, and traffic queues remain completely flat, the edge engine classifies it as an electrical or ADC fault (`SATURATION` or `EMI_NOISE`) rather than an environmental disaster.

---

### Q4: What are the 6 fault modes simulated in the SFTC engine?
**Answer:**
1. `OPEN_CKT`: Broken lead wire or transceiver loss (returns null or zero signal).
2. `ADC_FROZEN`: SAR ADC register lock (zero statistical variance over 10 consecutive ticks).
3. `EMI_NOISE`: Electromagnetic interference (spikes exceeding $\pm 150\%$ range, violating gradient limits).
4. `SATURATION`: Clamped at hardware rail for $\ge 4$ ticks.
5. `CAN_LAG`: Delayed packet transmission buffer (> 2000ms latency).
6. `INTERMITTENT`: Contact flapping (> 3 null/connect transitions within sliding window).

---

### Q5: How does the SFTC fallback mechanism reconstruct missing or corrupt data?
**Answer:** SFTC uses a hierarchical fallback matrix:
- **Local Cross-Pollutant Regression:** If $PM_{2.5}$ fails but local $PM_{10}$ is healthy, $PM_{2.5}$ is estimated as $0.58 \times PM_{10}$ with 88% confidence.
- **Spatial Neighbor Interpolation:** If all local air quality probes fail, the edge engine computes an inverse-distance weighted average of healthy readings from neighboring nodes (Nodes A, B, C, D) with 80% confidence.
- **Upstream Kinematic Flow Modeling:** If traffic induction loops fail, queues are estimated from upstream departure counts and signal splits.

---

### Q6: What MQTT topics are implemented in the project?
**Answer:**
- `citysense/telemetry/{intersectionId}`: Real-time signal phases, queues, and environmental summaries.
- `citysense/sensors/{intersectionId}`: Full probe readings and health states.
- `citysense/alerts`: System anomaly and critical threshold alarms.
- `citysense/commands`: Operator and edge actuation commands.
- `citysense/acknowledgements`: Microsecond execution acknowledgements.

---

### Q7: Why is an embedded MQTT broker (Aedes) included?
**Answer:** Including an embedded in-process Aedes MQTT broker running on TCP port 1883 ensures that the project runs 100% genuine MQTT pub/sub locally out of the box with zero external software installation (no separate Mosquitto install required), while remaining completely compatible with any external Mosquitto or cloud broker if configured.

---

### Q8: What is the difference between WebSocket and MQTT in CitySense?
**Answer:**
- **MQTT:** An asynchronous broker-mediated publish/subscribe protocol using compact binary headers, ideal for decoupled edge-to-broker telemetry and command delivery.
- **WebSocket:** A persistent full-duplex TCP connection between the server and the browser dashboard, used to stream 60fps canvas coordinates and compute live round-trip network latency (RTT ping/pong).

---

### Q9: What is the vehicle movement model used in the simulation?
**Answer:** A continuous kinematic model with car-following dynamics:
- Vehicles have target cruising speeds, acceleration rates ($40\text{--}75\,\text{px/s}^2$), and deceleration rates ($85\text{--}115\,\text{px/s}^2$).
- Vehicles smoothly decelerate before red stop lines and stop without overshooting.
- A safe stopping buffer ($30\,\text{px}$) is maintained behind lead vehicles to prevent collisions.
- Vehicles flag `isIdling = true` when speed falls below $2.0\,\text{px/s}$ at red lights.

---

### Q10: How does the AQASC controller calculate green split adjustments?
**Answer:** When $PM_{2.5}$ or AQI exceeds the corridor threshold:
1. It compares queue sizes on intersecting approaches ($Q_{NS}$ vs $Q_{EW}$).
2. The approach with the greater idling queue receives a green split bonus:
   $$\Delta t_{\text{green}} = \min(14, \max(6, \text{round}(Q / 3 \times 2)))$$
3. The opposing phase is trimmed proportionally to preserve safe cycle duration.
4. Upstream gateway intersections are commanded to throttle inflow by 35% to prevent vehicles from entering the polluted pocket.

---

### Q11: What is the EPA Composite AQI formula implemented?
**Answer:** We implement the US EPA linear breakpoint sub-index method:
$$I_p = \frac{I_{\text{high}} - I_{\text{low}}}{BP_{\text{high}} - BP_{\text{low}}} (C_p - BP_{\text{low}}) + I_{\text{low}}$$
The sub-index is calculated for $PM_{2.5}$, $PM_{10}$, and $NO_2$, and the composite AQI is the maximum of the individual sub-indices.

---

### Q12: What technologies are used in the backend and frontend?
**Answer:**
- **Backend:** Node.js 24, Express (REST API), `ws` (WebSocket), `mqtt.js` (MQTT client), `aedes` (embedded MQTT broker).
- **Frontend:** React 19, Vite, Lucide icons, Tailwind CSS, HTML5 Canvas 2D, Pure-SVG charts.
- **Testing:** Node.js native test runner (`node:test`, `node:assert`).

---

### Q13: How is network latency measured in the dashboard?
**Answer:** The frontend periodically sends a `{ type: 'PING', clientTimestamp: Date.now() }` frame over WebSocket. The server responds with `{ type: 'PONG', clientTimestamp }`, and the client computes the actual round-trip time (`Date.now() - clientTimestamp`), displaying real network latency in milliseconds.

---

### Q14: What one-click scenarios are implemented?
**Answer:**
1. `NORMAL_CITY`: Moderate traffic (16 veh/min), nominal AQI, 100% sensor health.
2. `MORNING_RUSH`: Heavy arterial rush (32 veh/min), high queues.
3. `SCHOOL_PICKUP`: Localized queue at Node C (School Zone) with stricter threshold.
4. `SENSOR_FAILURE`: Injects `ADC_FROZEN` and `OPEN_CKT` to demonstrate SFTC fallback.
5. `AIR_POLLUTION_EVENT`: Severe $PM_{2.5}$ surge at Node B (Hospital), demonstrating AQASC green flush.
6. `NETWORK_FAILURE`: 18% packet loss & 4000ms CAN lag, demonstrating local edge autonomy.

---

### Q15: What is the academic project disclaimer?
**Answer:** "All sensor readings and environmental measurements are generated by a software-based simulation. CitySense is an educational IoT digital-twin testbed and does not represent measurements from a real city."
