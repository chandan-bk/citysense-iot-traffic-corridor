# Innovation 2: Sensor-Fault-Tolerant Control (SFTC)

## 1. Problem Definition
Outdoor smart city IoT sensing grids suffer frequent hardware, electrical, and communication anomalies:
- Vandalism, lightning surges, cable severance.
- Photo-detector degradation in optical dust sensors.
- Register lockups in Successive Approximation Register (SAR) ADCs.
- Electromagnetic interference from high-voltage buslines or induction motors.

If edge traffic and environmental control systems rely naively on corrupted sensor streams, signal timing degrades, leading to gridlock or safety violations.

---

## 2. Six Physical Fault Modes

| Fault Mode | Physical Phenomenon | Injected Signature | Edge Detection Criterion |
|---|---|---|---|
| **OPEN_CKT** | Cable disconnection, pin pull-down | Returns `null` / `NaN` / 0 V | Immediate null check or packet timeout |
| **ADC_FROZEN** | Bit-lock in microcontroller SAR ADC | Value stuck at historical snapshot | Rolling variance $\sigma^2 < 0.0001$ over 10 consecutive ticks |
| **EMI_NOISE** | High-frequency electromagnetic jitter | Spikes exceeding $\pm 150\%$ of range | Instantaneous gradient $|\Delta V| > 3\times$ max normal gradient without corroborating sensors |
| **SATURATION** | Clamped at ADC minimum or maximum rail | Value holds at hardware rail | Value $\ge 1.35\times$ threshold for $\ge 4$ ticks |
| **CAN_LAG** | Buffer queuing bottleneck on bus | Multi-second delayed packet emission | Timestamp delta $(t_{\text{current}} - t_{\text{sample}} > 2000\,\text{ms})$ |
| **INTERMITTENT** | Loose wiring terminal vibration | Rapid alternating between valid & null | Frequency of null transitions $\ge 3$ within sliding window |

---

## 3. Health State Machine

```
      Nominal readings
   ┌────────────────────┐
   │       ONLINE       │ ◄──────────────────────┐
   └─────────┬──────────┘                        │
             │ Anomaly detected                  │
             ▼                                   │
   ┌────────────────────┐                        │ Manual / Automatic
   │      WARNING       │                        │ Recovery Action
   └─────────┬──────────┘                        │
             │ Persistent anomaly                │
             ▼                                   │
   ┌────────────────────┐                        │
   │      CRITICAL      │ ───────────────────────┤
   └─────────┬──────────┘                        │
             │ Complete signal loss / null       │
             ▼                                   │
   ┌────────────────────┐                        │
   │    DISCONNECTED    │ ───────────────────────┘
   └────────────────────┘
```

---

## 4. Synthetic Fallback Estimation Matrix

When a sensor transitions to `WARNING`, `CRITICAL`, or `DISCONNECTED`, the **SFTC Fallback Synthesizer** engages:

1. **Local Cross-Pollutant Regression ($PM_{2.5}$ from $PM_{10}$)**:
   $$PM_{2.5}^{\text{synth}} = 0.58 \times PM_{10}^{\text{reported}}$$
   - *Confidence Score:* $88\%$
   - *Basis:* Vehicle exhaust generates consistent fine-to-coarse particulate ratios.

2. **Spatial Neighbor Node Interpolation**:
   $$PM_{2.5}^{\text{synth}} = \frac{1}{\sum w_i} \sum_{i \in \text{neighbors}} w_i \cdot PM_{2.5}^{(i)}$$
   - *Confidence Score:* $80\%$
   - *Basis:* Atmospheric boundary layer continuity across adjacent arterial nodes (Node A, B, C, D).

3. **Upstream Kinematic Departure Flow (Traffic Queues & Flow)**:
   - Uses upstream departure rate and green split ratio to synthesize queue lengths with $82\%$ confidence.
   - Signal controllers run continuously in **Degraded Mode** without interruption or safety stalls.
