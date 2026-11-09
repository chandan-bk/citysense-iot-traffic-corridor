// CitySense Client - 2D Interactive Canvas Traffic & Air Quality Corridor Map

import React, { useRef, useEffect, useState } from 'react';
import { useCity } from '../context/CityContext.jsx';
import { Wind, Flame, Eye, ShieldAlert } from 'lucide-react';

export function CityMapCanvas() {
  const canvasRef = useRef(null);
  const {
    intersections,
    vehicles,
    selectedIntersection,
    setSelectedIntersection,
    showHeatmap,
    setShowHeatmap
  } = useCity();

  const [hoveredInt, setHoveredInt] = useState(null);

  // Render loop using requestAnimationFrame
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let animId;

    const render = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      // 1. Draw City Grid Background & Land Parcels
      _drawCityParcels(ctx, canvas.width, canvas.height);

      // 2. Draw Interconnecting Road Network & Markings
      _drawRoads(ctx);

      // 3. Draw Air Quality Heatmap Overlay (if enabled)
      if (showHeatmap && intersections.length > 0) {
        _drawAQHeatmap(ctx, intersections);
      }

      // 4. Draw Intersections, Stop Lines & Signals
      _drawIntersections(ctx, intersections, selectedIntersection, hoveredInt);

      // 5. Draw Animated Vehicles
      _drawVehicles(ctx, vehicles);

      animId = requestAnimationFrame(render);
    };

    animId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(animId);
  }, [intersections, vehicles, selectedIntersection, hoveredInt, showHeatmap]);

  const handleCanvasClick = (e) => {
    const rect = canvasRef.current.getBoundingClientRect();
    const scaleX = canvasRef.current.width / rect.width;
    const scaleY = canvasRef.current.height / rect.height;
    const clickX = (e.clientX - rect.left) * scaleX;
    const clickY = (e.clientY - rect.top) * scaleY;

    for (const intObj of intersections) {
      const dist = Math.hypot(clickX - intObj.x, clickY - intObj.y);
      if (dist < 65) {
        setSelectedIntersection(intObj);
        return;
      }
    }
  };

  const handleMouseMove = (e) => {
    const rect = canvasRef.current.getBoundingClientRect();
    const scaleX = canvasRef.current.width / rect.width;
    const scaleY = canvasRef.current.height / rect.height;
    const mouseX = (e.clientX - rect.left) * scaleX;
    const mouseY = (e.clientY - rect.top) * scaleY;

    let found = null;
    for (const intObj of intersections) {
      if (Math.hypot(mouseX - intObj.x, mouseY - intObj.y) < 65) {
        found = intObj.id;
        break;
      }
    }
    setHoveredInt(found);
  };

  return (
    <div className="relative scada-card overflow-hidden p-3 border border-slate-700/60 shadow-2xl">
      {/* Top Map Action Bar */}
      <div className="flex flex-wrap items-center justify-between pb-2 mb-2 border-b border-slate-800 text-xs">
        <div className="flex items-center space-x-3">
          <span className="font-semibold uppercase tracking-wider text-cyan-400 flex items-center">
            <span className="w-2 h-2 rounded-full bg-cyan-400 animate-ping mr-2"></span>
            2D Smart Corridor Live Visualizer
          </span>
          <span className="text-slate-400 hidden sm:inline">
            4-Intersection Arterial Grid (10 Hz Continuous Kinematics)
          </span>
        </div>

        <div className="flex items-center space-x-2">
          <button
            onClick={() => setShowHeatmap(!showHeatmap)}
            className={`px-2.5 py-1 rounded text-xs font-medium flex items-center space-x-1.5 transition ${
              showHeatmap
                ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40 shadow-sm shadow-amber-500/20'
                : 'bg-slate-800 text-slate-400 border border-slate-700 hover:text-slate-200'
            }`}
          >
            <Flame className="w-3.5 h-3.5" />
            <span>Pollution Heatmap {showHeatmap ? 'ON' : 'OFF'}</span>
          </button>
        </div>
      </div>

      {/* Main Simulation Canvas */}
      <div className="relative flex justify-center bg-[#070b14] rounded-lg overflow-hidden border border-slate-800/80">
        <canvas
          ref={canvasRef}
          width={1000}
          height={800}
          onClick={handleCanvasClick}
          onMouseMove={handleMouseMove}
          className="w-full max-w-[1000px] aspect-[5/4] cursor-pointer block"
        />

        {/* Legend Overlay */}
        <div className="absolute bottom-3 left-3 bg-slate-900/90 backdrop-blur-md px-3 py-2 rounded-md border border-slate-700/80 text-[11px] text-slate-300 pointer-events-none flex flex-wrap gap-4 shadow-xl">
          <div className="flex items-center space-x-1.5">
            <span className="w-3 h-3 rounded-full bg-emerald-500 inline-block shadow-sm shadow-emerald-500"></span>
            <span>NS Green</span>
          </div>
          <div className="flex items-center space-x-1.5">
            <span className="w-3 h-3 rounded-full bg-rose-500 inline-block shadow-sm shadow-rose-500"></span>
            <span>EW Stop</span>
          </div>
          <div className="flex items-center space-x-1.5">
            <span className="w-3 h-2 rounded bg-sky-400 inline-block"></span>
            <span>Sedan / SUV</span>
          </div>
          <div className="flex items-center space-x-1.5">
            <span className="w-4 h-2 rounded bg-amber-400 inline-block"></span>
            <span>Transit Bus</span>
          </div>
          <div className="flex items-center space-x-1.5">
            <span className="w-3 h-2 rounded bg-emerald-400 inline-block"></span>
            <span>EV</span>
          </div>
        </div>
      </div>
    </div>
  );
}

// Canvas Drawing Helper Functions
function _drawCityParcels(ctx, w, h) {
  ctx.fillStyle = '#070b14';
  ctx.fillRect(0, 0, w, h);

  // Urban block zones
  ctx.fillStyle = 'rgba(15, 23, 42, 0.45)';
  ctx.fillRect(40, 40, 200, 140);
  ctx.fillRect(330, 40, 340, 140);
  ctx.fillRect(770, 40, 190, 140);

  ctx.fillRect(40, 270, 200, 260);
  ctx.fillRect(330, 270, 340, 260);
  ctx.fillRect(770, 270, 190, 260);

  ctx.fillRect(40, 630, 200, 130);
  ctx.fillRect(330, 630, 340, 130);
  ctx.fillRect(770, 630, 190, 130);

  // Subtle parcel boundary outlines
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.05)';
  ctx.lineWidth = 1;
  ctx.strokeRect(40, 40, 200, 140);
  ctx.strokeRect(330, 40, 340, 140);
  ctx.strokeRect(770, 40, 190, 140);
  ctx.strokeRect(40, 270, 200, 260);
  ctx.strokeRect(330, 270, 340, 260);
  ctx.strokeRect(770, 270, 190, 260);
}

function _drawRoads(ctx) {
  const roadWidth = 56;
  const halfRoad = roadWidth / 2;

  ctx.fillStyle = '#111827'; // Asphalt dark slate

  // North-South Corridors
  ctx.fillRect(280 - halfRoad, 0, roadWidth, 800);
  ctx.fillRect(720 - halfRoad, 0, roadWidth, 800);

  // East-West Corridors
  ctx.fillRect(0, 220 - halfRoad, 1000, roadWidth);
  ctx.fillRect(0, 580 - halfRoad, 1000, roadWidth);

  // Road Curbs / Edges
  ctx.strokeStyle = 'rgba(71, 85, 105, 0.6)';
  ctx.lineWidth = 1.5;

  // Outer road curb lines
  const drawVLine = (x) => { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, 800); ctx.stroke(); };
  const drawHLine = (y) => { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(1000, y); ctx.stroke(); };

  drawVLine(280 - halfRoad);
  drawVLine(280 + halfRoad);
  drawVLine(720 - halfRoad);
  drawVLine(720 + halfRoad);

  drawHLine(220 - halfRoad);
  drawHLine(220 + halfRoad);
  drawHLine(580 - halfRoad);
  drawHLine(580 + halfRoad);

  // Center Lane Dividers (Dashed Yellow)
  ctx.strokeStyle = 'rgba(234, 179, 8, 0.45)';
  ctx.lineWidth = 1.5;
  ctx.setLineDash([8, 8]);

  // NS 1
  ctx.beginPath(); ctx.moveTo(280, 0); ctx.lineTo(280, 175); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(280, 265); ctx.lineTo(280, 535); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(280, 625); ctx.lineTo(280, 800); ctx.stroke();

  // NS 2
  ctx.beginPath(); ctx.moveTo(720, 0); ctx.lineTo(720, 175); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(720, 265); ctx.lineTo(720, 535); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(720, 625); ctx.lineTo(720, 800); ctx.stroke();

  // EW 1
  ctx.beginPath(); ctx.moveTo(0, 220); ctx.lineTo(235, 220); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(325, 220); ctx.lineTo(675, 220); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(765, 220); ctx.lineTo(1000, 220); ctx.stroke();

  // EW 2
  ctx.beginPath(); ctx.moveTo(0, 580); ctx.lineTo(235, 580); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(325, 580); ctx.lineTo(675, 580); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(765, 580); ctx.lineTo(1000, 580); ctx.stroke();

  ctx.setLineDash([]); // Reset line dash
}

function _drawAQHeatmap(ctx, intersections) {
  for (const intObj of intersections) {
    const pm25 = intObj.airQuality.pm25;
    const aqi = intObj.airQuality.aqi;

    let r = 16, g = 185, b = 129; // Emerald
    if (aqi > 150 || pm25 > 65) {
      r = 239; g = 68; b = 68; // Crimson
    } else if (aqi > 100 || pm25 > 45) {
      r = 249; g = 115; b = 22; // Orange
    } else if (aqi > 50 || pm25 > 25) {
      r = 234; g = 179; b = 8; // Yellow
    }

    const radius = 110 + Math.min(60, (pm25 - 15) * 1.8);
    const grad = ctx.createRadialGradient(intObj.x, intObj.y, 10, intObj.x, intObj.y, radius);
    grad.addColorStop(0, `rgba(${r}, ${g}, ${b}, 0.38)`);
    grad.addColorStop(0.5, `rgba(${r}, ${g}, ${b}, 0.16)`);
    grad.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`);

    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(intObj.x, intObj.y, radius, 0, Math.PI * 2);
    ctx.fill();

    // Wind vector indicator
    const windAngleRad = ((intObj.environment.windDirection - 90) * Math.PI) / 180;
    const arrowLen = 32 + intObj.environment.windSpeed * 3;
    const endX = intObj.x + Math.cos(windAngleRad) * arrowLen;
    const endY = intObj.y + Math.sin(windAngleRad) * arrowLen;

    ctx.strokeStyle = 'rgba(56, 189, 248, 0.4)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(intObj.x, intObj.y);
    ctx.lineTo(endX, endY);
    ctx.stroke();
  }
}

function _drawIntersections(ctx, intersections, selected, hoveredId) {
  for (const intObj of intersections) {
    const isSel = selected && selected.id === intObj.id;
    const isHov = hoveredId === intObj.id;
    const boxSize = 74;
    const half = boxSize / 2;

    // Junction Box Area
    ctx.fillStyle = isSel ? 'rgba(6, 182, 212, 0.15)' : 'rgba(30, 41, 59, 0.6)';
    ctx.fillRect(intObj.x - half, intObj.y - half, boxSize, boxSize);

    // Stop Lines (White Thick Bands)
    ctx.fillStyle = '#f8fafc';
    // North Approach Stop Line (for Southbound traffic)
    ctx.fillRect(intObj.x - 26, intObj.y - half - 3, 24, 4);
    // South Approach Stop Line (for Northbound traffic)
    ctx.fillRect(intObj.x + 2, intObj.y + half - 1, 24, 4);
    // West Approach Stop Line (for Eastbound traffic)
    ctx.fillRect(intObj.x - half - 3, intObj.y + 2, 4, 24);
    // East Approach Stop Line (for Westbound traffic)
    ctx.fillRect(intObj.x + half - 1, intObj.y - 26, 4, 24);

    // Crosswalk Hatching Lines
    ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
    for (let c = -20; c <= 20; c += 8) {
      ctx.fillRect(intObj.x + c - 2, intObj.y - half - 14, 4, 8);
      ctx.fillRect(intObj.x + c - 2, intObj.y + half + 6, 4, 8);
    }

    // Traffic Signal Heads
    const phase = intObj.signal.currentPhase;
    const isNSGreen = phase === 'NS_GREEN';
    const isNSYellow = phase === 'NS_YELLOW';
    const isEWGreen = phase === 'EW_GREEN';
    const isEWYellow = phase === 'EW_YELLOW';

    // NS Signal Lamp
    _drawSignalLight(ctx, intObj.x - half - 16, intObj.y - half - 16, isNSGreen ? 'GREEN' : isNSYellow ? 'YELLOW' : 'RED');
    // EW Signal Lamp
    _drawSignalLight(ctx, intObj.x + half + 8, intObj.y + half + 4, isEWGreen ? 'GREEN' : isEWYellow ? 'YELLOW' : 'RED');

    // Selection Glow
    if (isSel || isHov) {
      ctx.strokeStyle = isSel ? '#06b6d4' : '#94a3b8';
      ctx.lineWidth = isSel ? 2.5 : 1.5;
      ctx.strokeRect(intObj.x - half - 2, intObj.y - half - 2, boxSize + 4, boxSize + 4);
    }

    // Node Badge Label
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 13px Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`Node ${intObj.code}`, intObj.x, intObj.y - 6);

    // Phase Countdown Badge
    ctx.fillStyle = isNSGreen || isEWGreen ? '#34d399' : '#f87171';
    ctx.font = '600 11px monospace';
    ctx.fillText(`${intObj.signal.timeRemainingSec}s [${intObj.signal.mode === 'AQASC_ADAPTIVE' ? 'AQ' : 'NOM'}]`, intObj.x, intObj.y + 12);

    // Sensitive Zone Tag Banner
    if (intObj.sensitiveZone) {
      ctx.fillStyle = intObj.id === 'INT_B' ? 'rgba(239, 68, 68, 0.85)' : 'rgba(245, 158, 11, 0.85)';
      ctx.fillRect(intObj.x - 52, intObj.y - half - 32, 104, 18);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 9px Inter, sans-serif';
      ctx.fillText(intObj.id === 'INT_B' ? '🏥 HOSPITAL CORRIDOR' : '🏫 SCHOOL ZONE', intObj.x, intObj.y - half - 20);
    }
  }
}

function _drawSignalLight(ctx, x, y, activeColor) {
  ctx.fillStyle = '#0f172a';
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 1;
  ctx.fillRect(x, y, 12, 28);
  ctx.strokeRect(x, y, 12, 28);

  // Red
  ctx.fillStyle = activeColor === 'RED' ? '#ef4444' : '#450a0a';
  ctx.beginPath(); ctx.arc(x + 6, y + 5, 3.5, 0, Math.PI * 2); ctx.fill();

  // Yellow
  ctx.fillStyle = activeColor === 'YELLOW' ? '#f59e0b' : '#451a03';
  ctx.beginPath(); ctx.arc(x + 6, y + 14, 3.5, 0, Math.PI * 2); ctx.fill();

  // Green
  ctx.fillStyle = activeColor === 'GREEN' ? '#10b981' : '#064e3b';
  ctx.beginPath(); ctx.arc(x + 6, y + 23, 3.5, 0, Math.PI * 2); ctx.fill();
}

function _drawVehicles(ctx, vehicles) {
  for (const v of vehicles) {
    ctx.save();
    ctx.translate(v.x, v.y);

    // Orientation angle based on travel direction
    let angle = 0;
    if (v.dir === 'S') angle = Math.PI / 2;
    else if (v.dir === 'N') angle = -Math.PI / 2;
    else if (v.dir === 'W') angle = Math.PI;
    else if (v.dir === 'E') angle = 0;

    ctx.rotate(angle);

    // Vehicle Body
    ctx.fillStyle = v.color || '#38bdf8';
    ctx.shadowColor = v.isIdling ? 'rgba(245, 158, 11, 0.6)' : 'rgba(0, 0, 0, 0.4)';
    ctx.shadowBlur = v.isIdling ? 8 : 4;

    const len = v.length || 20;
    const wid = v.width || 10;
    ctx.fillRect(-len / 2, -wid / 2, len, wid);

    // Windshield
    ctx.fillStyle = 'rgba(15, 23, 42, 0.8)';
    ctx.fillRect(0, -wid / 2 + 1, 4, wid - 2);

    // Headlights (Front is +x in rotated frame)
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(len / 2 - 2, -wid / 2 + 1, 2, 2.5);
    ctx.fillRect(len / 2 - 2, wid / 2 - 3.5, 2, 2.5);

    // Taillights / Brake Lights (Red)
    ctx.fillStyle = v.speed < 2 ? '#ef4444' : '#7f1d1d';
    ctx.fillRect(-len / 2, -wid / 2 + 1, 2, 2.5);
    ctx.fillRect(-len / 2, wid / 2 - 3.5, 2, 2.5);

    // Idling Emission Wave
    if (v.isIdling) {
      ctx.strokeStyle = 'rgba(239, 68, 68, 0.5)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(-len / 2 - 4, 0, 4, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.restore();
  }
}
