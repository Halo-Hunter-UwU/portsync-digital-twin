import React, { useEffect, useRef } from 'react';
import { PortState } from '../types/port';

interface PortCanvasProps {
  state: PortState;
  selectedEntityId: string | null;
  onSelectEntity: (id: string, label: string, details: string) => void;
}

export const PortCanvas: React.FC<PortCanvasProps> = ({
  state,
  selectedEntityId,
  onSelectEntity,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const W = 840;
    const H = 440;
    ctx.clearRect(0, 0, W, H);

    // 1. Water Channel (Left)
    const waterGrad = ctx.createLinearGradient(0, 0, 185, 0);
    waterGrad.addColorStop(0, '#07192E');
    waterGrad.addColorStop(1, '#0C2D4D');
    ctx.fillStyle = waterGrad;
    ctx.fillRect(0, 0, 185, H);

    // Subtle water wave lines
    ctx.strokeStyle = 'rgba(14, 165, 233, 0.14)';
    ctx.lineWidth = 1;
    for (let y = 24; y < H; y += 36) {
      ctx.beginPath();
      ctx.moveTo(12, y);
      ctx.lineTo(165, y);
      ctx.stroke();
    }

    // 2. Terminal Concrete Apron & Yard (Right)
    ctx.fillStyle = '#0E1B2E';
    ctx.fillRect(185, 0, W - 185, H);

    // Quay Wall Border
    ctx.fillStyle = '#1E3A5F';
    ctx.fillRect(182, 0, 6, H);

    // Zone Headers
    ctx.font = 'bold 10px Inter, sans-serif';
    ctx.fillStyle = '#38BDF8';
    ctx.fillText('HARBOR CHANNEL', 18, 22);
    ctx.fillStyle = '#2DD4BF';
    ctx.fillText('BERTHS & QUAY CRANES', 198, 22);
    ctx.fillStyle = '#94A3B8';
    ctx.fillText('CONTAINER YARD BLOCKS', 475, 22);
    ctx.fillStyle = '#FBBF24';
    ctx.fillText('RAIL & ROAD DISPATCH', 690, 22);

    // 3. Yard Container Stacks (Visual Grid)
    const blockColors = ['#0EA5E9', '#00A896', '#6366F1', '#F59E0B'];
    for (let row = 0; row < 3; row++) {
      const by = 65 + row * 120;
      ctx.strokeStyle = '#1E293B';
      ctx.strokeRect(470, by, 175, 92);
      ctx.fillStyle = '#112240';
      ctx.fillRect(470, by, 175, 92);

      ctx.fillStyle = '#64748B';
      ctx.font = 'bold 9px Inter, sans-serif';
      ctx.fillText(`YARD BLOCK Y${row + 1}`, 478, by + 13);

      // Draw stacked container slots
      for (let c = 0; c < 6; c++) {
        for (let r = 0; r < 3; r++) {
          const filled = (row * 7 + c * 3 + r + Math.floor(state.metrics.yardOccupancyPct / 15)) % 4 !== 0;
          ctx.fillStyle = filled ? blockColors[(c + row + r) % blockColors.length] : '#1E293B';
          ctx.globalAlpha = filled ? 0.78 : 0.4;
          ctx.fillRect(480 + c * 26, by + 22 + r * 20, 22, 15);
          ctx.globalAlpha = 1.0;
        }
      }
    }

    // 4. Hinterland Rail Siding & Highway Gate (Far Right)
    // Rail Siding (Top Right)
    ctx.fillStyle = '#13263E';
    ctx.strokeStyle = '#38BDF8';
    ctx.lineWidth = 1.2;
    ctx.fillRect(685, 65, 135, 145);
    ctx.strokeRect(685, 65, 135, 145);
    ctx.fillStyle = '#38BDF8';
    ctx.font = 'bold 10px Inter, sans-serif';
    ctx.fillText('EXPRESS RAIL TERMINAL', 694, 84);
    ctx.fillStyle = '#CBD5E1';
    ctx.font = '11px Inter, sans-serif';
    ctx.fillText(`Slot Load: ${state.metrics.railSlotUtilizationPct}%`, 694, 108);
    // Rail tracks graphic
    ctx.strokeStyle = '#64748B';
    ctx.beginPath();
    ctx.moveTo(695, 135);
    ctx.lineTo(808, 135);
    ctx.moveTo(695, 145);
    ctx.lineTo(808, 145);
    ctx.stroke();
    ctx.fillStyle = '#00A896';
    ctx.fillRect(702, 128, 42, 12);
    ctx.fillRect(752, 128, 42, 12);

    // Road Gate (Bottom Right)
    const gateCongested = state.metrics.roadGateQueue > 12;
    ctx.fillStyle = gateCongested ? 'rgba(239, 68, 68, 0.14)' : '#13263E';
    ctx.strokeStyle = gateCongested ? '#EF4444' : '#F59E0B';
    ctx.fillRect(685, 245, 135, 145);
    ctx.strokeRect(685, 245, 135, 145);
    ctx.fillStyle = gateCongested ? '#FCA5A5' : '#FBBF24';
    ctx.font = 'bold 10px Inter, sans-serif';
    ctx.fillText('HIGHWAY TRUCK GATE', 694, 264);
    ctx.fillStyle = '#CBD5E1';
    ctx.font = '11px Inter, sans-serif';
    ctx.fillText(`Gate Queue: ${state.metrics.roadGateQueue} trucks`, 694, 288);
    ctx.fillStyle = gateCongested ? '#EF4444' : '#10B981';
    ctx.fillText(gateCongested ? 'STATUS: BACKLOG' : 'STATUS: FLOWING', 694, 310);

    // 5. Berths & Quay Cranes
    for (const berth of state.berths) {
      const isSelected = selectedEntityId === berth.id;
      ctx.fillStyle = berth.occupiedByVesselId ? 'rgba(0, 168, 150, 0.15)' : 'rgba(30, 41, 59, 0.6)';
      ctx.strokeStyle = isSelected ? '#38BDF8' : berth.occupiedByVesselId ? '#00A896' : '#334155';
      ctx.lineWidth = isSelected ? 2.2 : 1.3;
      ctx.fillRect(berth.x, berth.y, berth.width, berth.height);
      ctx.strokeRect(berth.x, berth.y, berth.width, berth.height);

      ctx.fillStyle = '#E2E8F0';
      ctx.font = 'bold 11px Inter, sans-serif';
      ctx.fillText(`${berth.name} (${berth.assignedCraneIds.length} Cranes)`, berth.x + 10, berth.y - 7);
    }

    for (const crane of state.cranes) {
      const isDegraded = crane.status === 'DEGRADED';
      ctx.fillStyle = isDegraded ? '#EF4444' : crane.status === 'ACTIVE' ? '#F59E0B' : '#64748B';
      ctx.fillRect(crane.x - 10, crane.y, 20, 34);
      // Crane boom extending over water
      ctx.strokeStyle = isDegraded ? '#FCA5A5' : '#FCD34D';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(crane.x, crane.y + 17);
      ctx.lineTo(crane.x - 52, crane.y + 17);
      ctx.stroke();

      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 9px Inter, sans-serif';
      ctx.fillText(crane.id, crane.x - 7, crane.y + 20);
    }

    // 6. Vessels in Harbor & at Berth
    for (const v of state.vessels) {
      const isVip = v.priority === 'VIP';
      const hullColor = isVip ? '#0EA5E9' : v.priority === 'STANDARD' ? '#10B981' : '#8B5CF6';

      // Ship hull polygon
      ctx.fillStyle = hullColor;
      ctx.beginPath();
      ctx.moveTo(v.x - 42, v.y - 14);
      ctx.lineTo(v.x + 34, v.y - 14);
      ctx.lineTo(v.x + 48, v.y);
      ctx.lineTo(v.x + 34, v.y + 14);
      ctx.lineTo(v.x - 42, v.y + 14);
      ctx.closePath();
      ctx.fill();

      if (selectedEntityId === v.id) {
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 2;
        ctx.stroke();
      }

      // Cargo progress bar on ship
      const pct = Math.max(0, v.teuRemaining / v.teuTotal);
      ctx.fillStyle = '#0A1628';
      ctx.fillRect(v.x - 34, v.y - 6, 58, 12);
      ctx.fillStyle = '#F8FAFC';
      ctx.fillRect(v.x - 33, v.y - 5, Math.round(56 * pct), 10);

      // Ship Label
      ctx.fillStyle = '#F8FAFC';
      ctx.font = 'bold 10px Inter, sans-serif';
      ctx.fillText(`${v.name} [${v.priority}]`, v.x - 44, v.y - 20);
      ctx.fillStyle = '#94A3B8';
      ctx.font = '9px Inter, sans-serif';
      ctx.fillText(`${v.teuRemaining}/${v.teuTotal} TEU`, v.x - 44, v.y + 25);
    }

    // 7. Internal Yard Tractors
    for (const t of state.trucks) {
      ctx.fillStyle = t.priorityCargo ? '#38BDF8' : '#F59E0B';
      ctx.beginPath();
      ctx.arc(t.x, t.y, 5, 0, Math.PI * 2);
      ctx.fill();
      if (t.carryingContainer) {
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 1.2;
        ctx.stroke();
      }
    }
  }, [state, selectedEntityId]);

  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const scaleX = 840 / rect.width;
    const scaleY = 440 / rect.height;
    const clickX = (e.clientX - rect.left) * scaleX;
    const clickY = (e.clientY - rect.top) * scaleY;

    // Check vessel hit
    for (const v of state.vessels) {
      if (Math.abs(clickX - v.x) < 50 && Math.abs(clickY - v.y) < 22) {
        onSelectEntity(
          v.id,
          `${v.name} (${v.priority})`,
          `Status: ${v.status} • Remaining Cargo: ${v.teuRemaining}/${v.teuTotal} TEU • Target SLA: ${v.targetTurnaroundMin} min`
        );
        return;
      }
    }

    // Check berth hit
    for (const b of state.berths) {
      if (clickX >= b.x && clickX <= b.x + b.width && clickY >= b.y && clickY <= b.y + b.height) {
        const assignedNames = b.assignedCraneIds
          .map((cid) => {
            const c = state.cranes.find((item) => item.id === cid);
            return c ? `${c.name} (${Math.round(c.efficiency * 100)}%)` : cid;
          })
          .join(', ');
        onSelectEntity(
          b.id,
          `${b.name} Telemetry`,
          `Occupied: ${b.occupiedByVesselId ?? 'Available'} • Assigned Cranes: ${assignedNames || 'None'}`
        );
        return;
      }
    }
  };

  return (
    <div className="relative rounded-xl border border-slate-800 bg-navy-900/90 p-3 shadow-xl">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2 px-1">
        <div className="flex items-center gap-2">
          <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-emerald-400" />
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-300">
            Live GOES Terminal Digital Twin (Click any Ship or Berth to Inspect)
          </span>
        </div>
        <div className="flex items-center gap-4 text-[11px] text-slate-400">
          <span className="flex items-center gap-1.5">
            <span className="inline-block h-2.5 w-2.5 rounded-sm bg-sky-500" /> VIP Vessel
          </span>
          <span className="flex items-center gap-1.5">
            <span className="inline-block h-2.5 w-2.5 rounded-sm bg-emerald-500" /> Standard Vessel
          </span>
          <span className="flex items-center gap-1.5">
            <span className="inline-block h-2.5 w-2.5 rounded-full bg-amber-400" /> Yard Tractor
          </span>
        </div>
      </div>

      <canvas
        ref={canvasRef}
        width={840}
        height={440}
        onClick={handleCanvasClick}
        className="w-full cursor-pointer rounded-lg border border-slate-800/80 bg-navy-950"
      />
    </div>
  );
};
