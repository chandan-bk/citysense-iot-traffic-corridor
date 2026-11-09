# Innovation 1: Air-Quality-Aware Signal Control (AQASC)

## 1. Problem Definition
Conventional Urban Traffic Control (UTC) systems (e.g. SCATS, SCOOT, Webster-based fixed cycle controllers) optimize solely for vehicular delay and queue throughput. Consequently, vehicles trapped idling at red signals in heavily built-up urban corridors produce concentrated emissions:
- Fine particulate matter ($PM_{2.5} \le 2.5\,\mu m$) from unburnt fuel and brake wear.
- Nitrogen dioxide ($NO_2$) from high-temperature combustion.
- Carbon dioxide ($CO_2$) and Volatile Organic Compounds ($VOC$).

When queue idling occurs adjacent to vulnerable populations (e.g., Hospital Corridors at Node B or School Zones at Node C), acute respiratory exposure reaches dangerous peaks.

---

## 2. Mathematical Models

### A. Atmospheric Emission & Smoothed Dispersion
At each simulation timestep $\Delta t = 0.1\,\text{s}$:
$$PM_{2.5}(t) = (1 - \alpha) \cdot PM_{2.5}(t-1) + \alpha \cdot PM_{2.5}^{\text{target}}$$

Where:
$$PM_{2.5}^{\text{target}} = \text{Baseline} + k_{\text{veh}} \cdot N_{\text{active}} + k_{\text{idle}} \cdot Q_{\text{idling}} - k_{\text{wind}} \cdot (V_{\text{wind}} - 2.0)$$

- $\text{Baseline} = 18.0\,\mu g/m^3$ (ambient background)
- $k_{\text{veh}} = 0.95$ (cruising vehicle contribution)
- $k_{\text{idle}} = 2.40$ (heavy penalty for idling vehicles due to low combustion efficiency)
- $k_{\text{wind}} = 1.85$ (horizontal anemometer wind dispersion)
- $\alpha = 0.06$ (exponential smoothing factor preventing unphysical step jumps)

### B. Standard Multi-Pollutant EPA Composite AQI
Sub-indices are computed using the EPA linear breakpoint formula:
$$I_p = \frac{I_{\text{high}} - I_{\text{low}}}{BP_{\text{high}} - BP_{\text{low}}} (C_p - BP_{\text{low}}) + I_{\text{low}}$$
$$AQI = \max(I_{PM2.5},\, I_{PM10},\, I_{NO2})$$

---

## 3. AQASC Decision Algorithm Flowchart

```
                 [Edge Ingestion of Sensor Data]
                                │
                                ▼
               [Is AQASC Master Toggle Enabled?]
                                │
                 Yes ───────────┴─────────── No
                  │                          │
                  ▼                          ▼
     [Evaluate Node Readings]     [Revert to Nominal Webster Splits]
     - Node B (Hospital): 42 µg/m³
     - Node C (School):   42 µg/m³
     - Standard Nodes:    55 µg/m³
                  │
                  ▼
         [Is PM2.5 or AQI Elevated?]
                  │
           Yes ───┴─── No ──► [Maintain Nominal Timings (25s NS / 25s EW)]
            │
            ▼
   [Compare Approach Queues]
   - Q_NS vs Q_EW
            │
      ┌─────┴─────────────────────────┐
      ▼                               ▼
[Q_NS > Q_EW + 1]              [Q_EW > Q_NS + 1]
Extend NS Green by +6s to +14s  Extend EW Green by +6s to +14s
Compensate EW Green (-4s)       Compensate NS Green (-4s)
      │                               │
      └──────────────┬────────────────┘
                     ▼
      [Command Upstream Inflow Throttling]
      - Throttle Node A Eastbound inflow by 35%
      - Prevents feeding vehicle volume into polluted pocket
                     │
                     ▼
      [Publish Transparent Control Decision Log]
      - Record threshold, vehicle count, split delta, and justification
```
