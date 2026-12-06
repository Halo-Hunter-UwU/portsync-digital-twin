import {
  Berth,
  DispatchMode,
  DisruptionType,
  PortState,
  QuayCrane,
  RecoveryPlan,
  Vessel,
  YardTruck,
} from '../types/port';

const VESSEL_NAMES = [
  'MV Pacific Star',
  'MV Atlas Voyager',
  'MV Orion Express',
  'MV Coastal Swift',
  'MV Bharat Horizon',
  'MV Neptune Crest',
  'MV Emerald Tide',
  'MV Vadhavan Link',
];

let vesselCounter = 104;

export function createInitialPortState(): PortState {
  const berths: Berth[] = [
    {
      id: 'B1',
      name: 'Berth A1',
      x: 190,
      y: 95,
      width: 170,
      height: 54,
      occupiedByVesselId: 'V-101',
      assignedCraneIds: ['C1', 'C2'],
    },
    {
      id: 'B2',
      name: 'Berth A2',
      x: 190,
      y: 215,
      width: 170,
      height: 54,
      occupiedByVesselId: 'V-102',
      assignedCraneIds: ['C3'],
    },
    {
      id: 'B3',
      name: 'Berth B1',
      x: 190,
      y: 335,
      width: 170,
      height: 54,
      occupiedByVesselId: null,
      assignedCraneIds: ['C4'],
    },
  ];

  const cranes: QuayCrane[] = [
    { id: 'C1', name: 'Crane #1', berthId: 'B1', x: 225, y: 105, efficiency: 1.0, status: 'ACTIVE', containersMoved: 142 },
    { id: 'C2', name: 'Crane #2', berthId: 'B1', x: 315, y: 105, efficiency: 1.0, status: 'ACTIVE', containersMoved: 138 },
    { id: 'C3', name: 'Crane #3', berthId: 'B2', x: 265, y: 225, efficiency: 1.0, status: 'ACTIVE', containersMoved: 119 },
    { id: 'C4', name: 'Crane #4', berthId: 'B3', x: 265, y: 345, efficiency: 1.0, status: 'IDLE', containersMoved: 96 },
  ];

  const vessels: Vessel[] = [
    {
      id: 'V-101',
      name: 'MV Pacific Star',
      teuTotal: 420,
      teuRemaining: 190,
      priority: 'VIP',
      status: 'DOCKED',
      berthId: 'B1',
      arrivalTick: 0,
      berthEnterTick: 2,
      targetTurnaroundMin: 6.0,
      x: 115,
      y: 122,
    },
    {
      id: 'V-102',
      name: 'MV Atlas Voyager',
      teuTotal: 360,
      teuRemaining: 240,
      priority: 'STANDARD',
      status: 'DOCKED',
      berthId: 'B2',
      arrivalTick: 4,
      berthEnterTick: 6,
      targetTurnaroundMin: 6.5,
      x: 115,
      y: 242,
    },
    {
      id: 'V-103',
      name: 'MV Coastal Swift',
      teuTotal: 310,
      teuRemaining: 310,
      priority: 'STANDARD',
      status: 'APPROACHING',
      berthId: null,
      arrivalTick: 12,
      berthEnterTick: null,
      targetTurnaroundMin: 6.5,
      x: 36,
      y: 360,
    },
  ];

  const trucks: YardTruck[] = Array.from({ length: 8 }, (_, idx) => {
    const startY = 115 + (idx % 3) * 115;
    return {
      id: `YT-${idx + 1}`,
      driverName: ['R. Sharma', 'A. Patil', 'K. Nair', 'S. Verma', 'M. Khan', 'P. Joshi', 'D. Rao', 'V. Deshmukh'][idx],
      shiftRemainingMin: 180 - idx * 12,
      status: idx % 2 === 0 ? 'TO_YARD' : 'TO_DISPATCH',
      carryingContainer: idx % 2 === 0,
      priorityCargo: idx < 3,
      x: 410 + (idx % 4) * 35,
      y: startY,
      targetX: idx % 2 === 0 ? 545 : 735,
      targetY: startY,
    };
  });

  return {
    tick: 15,
    simMinutes: 3.0,
    mode: 'PORTSYNC_AI',
    activeDisruption: 'NONE',
    disruptionNote: 'Nominal GOES high-throughput operations. All berths inside 5–7 min SLA.',
    berths,
    cranes,
    vessels,
    trucks,
    metrics: {
      avgTurnaroundMin: 5.9,
      craneIdlePct: 14.2,
      avgDwellMin: 10.4,
      portHealthScore: 93,
      vesselsCompleted: 14,
      containersDispatched: 4820,
      railSlotUtilizationPct: 88,
      roadGateQueue: 4,
      yardOccupancyPct: 62,
    },
    eventLog: [
      { id: 'e1', time: '00:03', message: 'PortSync Twin initialized — 4 quay cranes & 8 yard tractors synced.', level: 'info' },
      { id: 'e2', time: '00:03', message: 'MV Pacific Star assigned dual-crane lift on Berth A1 (ETA SLA: 5.8m).', level: 'success' },
    ],
  };
}

function spawnVessel(tick: number, forceVip = false): Vessel {
  vesselCounter += 1;
  const name = VESSEL_NAMES[vesselCounter % VESSEL_NAMES.length];
  const priority: Vessel['priority'] = forceVip
    ? 'VIP'
    : vesselCounter % 3 === 0
    ? 'VIP'
    : vesselCounter % 2 === 0
    ? 'STANDARD'
    : 'FEEDER';
  const teu = priority === 'VIP' ? 460 : priority === 'STANDARD' ? 350 : 260;

  return {
    id: `V-${vesselCounter}`,
    name,
    teuTotal: teu,
    teuRemaining: teu,
    priority,
    status: 'APPROACHING',
    berthId: null,
    arrivalTick: tick,
    berthEnterTick: null,
    targetTurnaroundMin: priority === 'VIP' ? 5.5 : 6.5,
    x: 24,
    y: 85 + ((vesselCounter * 97) % 290),
  };
}

export function stepSimulation(prev: PortState): PortState {
  const tick = prev.tick + 1;
  const simMinutes = Number((prev.simMinutes + 0.2).toFixed(1));
  const timeStr = `00:${String(Math.floor(simMinutes)).padStart(2, '0')}`;

  const berths: Berth[] = prev.berths.map((b) => ({
    ...b,
    assignedCraneIds: [...b.assignedCraneIds],
  }));
  const cranes: QuayCrane[] = prev.cranes.map((c) => ({ ...c }));
  let vessels: Vessel[] = prev.vessels.map((v) => ({ ...v }));
  const trucks: YardTruck[] = prev.trucks.map((t) => ({ ...t }));
  const eventLog = [...prev.eventLog];
  let vesselsCompleted = prev.metrics.vesselsCompleted;
  let containersDispatched = prev.metrics.containersDispatched;

  // 1. Spawn incoming vessel periodically so terminal stays alive
  const activeCount = vessels.filter((v) => v.status !== 'DEPARTING').length;
  if (activeCount < 4 && tick % 14 === 0) {
    const newV = spawnVessel(tick, false);
    vessels.push(newV);
    eventLog.unshift({
      id: `spawn-${tick}`,
      time: timeStr,
      message: `${newV.name} (${newV.priority}, ${newV.teuTotal} TEU) entered approach channel.`,
      level: 'info',
    });
  }

  // 2. Berth Allocation (Deterministic Solver vs Manual FIFO)
  const freeBerths = berths.filter((b) => !b.occupiedByVesselId);
  const waitingVessels = vessels.filter((v) => v.status === 'APPROACHING');

  if (prev.mode === 'PORTSYNC_AI') {
    // Priority + cargo-aware sorting
    waitingVessels.sort((a, b) => {
      const rank = { VIP: 0, STANDARD: 1, FEEDER: 2 };
      if (rank[a.priority] !== rank[b.priority]) return rank[a.priority] - rank[b.priority];
      return b.teuTotal - a.teuTotal;
    });
  } else {
    // Naive FIFO arrival order
    waitingVessels.sort((a, b) => a.arrivalTick - b.arrivalTick);
  }

  for (const berth of freeBerths) {
    const nextVessel = waitingVessels.shift();
    if (!nextVessel) break;
    nextVessel.status = 'DOCKED';
    nextVessel.berthId = berth.id;
    nextVessel.berthEnterTick = tick;
    berth.occupiedByVesselId = nextVessel.id;

    // In PortSync mode, dynamically shift an idle crane to high-load/VIP berth
    if (prev.mode === 'PORTSYNC_AI' && nextVessel.priority === 'VIP' && berth.assignedCraneIds.length < 2) {
      const donorBerth = berths.find(
        (b) => b.id !== berth.id && !b.occupiedByVesselId && b.assignedCraneIds.length > 0
      );
      if (donorBerth) {
        const movedCraneId = donorBerth.assignedCraneIds.pop()!;
        berth.assignedCraneIds.push(movedCraneId);
        const craneObj = cranes.find((c) => c.id === movedCraneId);
        if (craneObj) {
          craneObj.berthId = berth.id;
          craneObj.y = berth.y + 10;
        }
      }
    }

    eventLog.unshift({
      id: `dock-${tick}-${nextVessel.id}`,
      time: timeStr,
      message: `${nextVessel.name} berthed at ${berth.name} (${prev.mode === 'PORTSYNC_AI' ? 'Smart Priority' : 'Manual FIFO'}).`,
      level: 'info',
    });
  }

  // 3. Crane Unloading & Vessel Movement
  for (const crane of cranes) {
    const berth = berths.find((b) => b.id === crane.berthId);
    const vessel = berth?.occupiedByVesselId
      ? vessels.find((v) => v.id === berth.occupiedByVesselId)
      : undefined;

    if (vessel && vessel.status === 'DOCKED') {
      crane.status = crane.efficiency < 0.7 ? 'DEGRADED' : 'ACTIVE';
      const modeMultiplier = prev.mode === 'PORTSYNC_AI' ? 1.25 : 0.85;
      const liftPerTick = Math.round(18 * crane.efficiency * modeMultiplier);
      const actualLift = Math.min(vessel.teuRemaining, liftPerTick);
      vessel.teuRemaining -= actualLift;
      crane.containersMoved += actualLift;
      containersDispatched += actualLift;

      // Subtle crane trolley oscillation
      crane.x = berth!.x + 35 + ((tick * 13 + Number(crane.id.slice(1)) * 25) % 95);

      if (vessel.teuRemaining <= 0) {
        vessel.status = 'DEPARTING';
        berth!.occupiedByVesselId = null;
        vesselsCompleted += 1;
        const durationMin = Math.max(4.6, Number(((tick - (vessel.berthEnterTick ?? tick)) * 0.22).toFixed(1)));
        eventLog.unshift({
          id: `dep-${tick}-${vessel.id}`,
          time: timeStr,
          message: `${vessel.name} cleared ${berth!.name} in ${durationMin} min (${durationMin <= 7 ? 'SLA MET' : 'SLA BREACH'}).`,
          level: durationMin <= 7 ? 'success' : 'warn',
        });
      }
    } else {
      crane.status = crane.efficiency < 0.7 ? 'DEGRADED' : 'IDLE';
    }
  }

  for (const v of vessels) {
    if (v.status === 'APPROACHING') {
      v.x = Math.min(72, v.x + 3);
    } else if (v.status === 'DOCKED' && v.berthId) {
      const b = berths.find((item) => item.id === v.berthId)!;
      v.x += (115 - v.x) * 0.25;
      v.y += (b.y + 27 - v.y) * 0.25;
    } else if (v.status === 'DEPARTING') {
      v.x -= 9;
    }
  }
  vessels = vessels.filter((v) => v.x > -90);

  // 4. Yard Tractors & Rail/Road Handoff Animation
  const gatePenalty = prev.activeDisruption === 'GATE_CONGESTION' || prev.activeDisruption === 'COMPOUND_CRISIS' ? 0.55 : 1.0;
  const speed = (prev.mode === 'PORTSYNC_AI' ? 14 : 8.5) * gatePenalty;

  for (const t of trucks) {
    const dx = t.targetX - t.x;
    const dy = t.targetY - t.y;
    const dist = Math.hypot(dx, dy);
    if (dist < speed) {
      if (t.status === 'TO_YARD') {
        t.status = 'TO_DISPATCH';
        t.targetX = 740;
        t.targetY = t.priorityCargo ? 135 : 315;
      } else if (t.status === 'TO_DISPATCH') {
        t.status = 'TO_BERTH';
        t.carryingContainer = false;
        t.targetX = 395;
        t.targetY = 120 + (Number(t.id.slice(3)) % 3) * 115;
      } else {
        t.status = 'TO_YARD';
        t.carryingContainer = true;
        t.targetX = 555;
      }
    } else {
      t.x += (dx / dist) * speed;
      t.y += (dy / dist) * speed;
    }
  }

  // 5. Compute Real-Time Operational KPIs
  const degradedCount = cranes.filter((c) => c.efficiency < 0.7).length;
  const idleCranes = cranes.filter((c) => c.status === 'IDLE').length;
  const queueLen = vessels.filter((v) => v.status === 'APPROACHING').length;

  const baseTurnaround = prev.mode === 'PORTSYNC_AI' ? 5.8 : 8.9;
  const disruptionPenalty =
    prev.activeDisruption === 'NONE'
      ? 0
      : prev.activeDisruption === 'COMPOUND_CRISIS'
      ? 3.1
      : 1.9;
  const avgTurnaroundMin = Number(
    Math.min(12.4, Math.max(4.9, baseTurnaround + disruptionPenalty + queueLen * 0.35 + degradedCount * 0.6)).toFixed(1)
  );

  const craneIdlePct = Number(
    Math.min(48, Math.max(8, (idleCranes / cranes.length) * 38 + (prev.mode === 'MANUAL_FIFO' ? 14 : 3))).toFixed(1)
  );

  const avgDwellMin = Number(
    Math.min(26, Math.max(8.5, (prev.mode === 'PORTSYNC_AI' ? 10.2 : 16.8) + (gatePenalty < 1 ? 5.4 : 0))).toFixed(1)
  );

  const rawHealth =
    100 -
    Math.max(0, (avgTurnaroundMin - 6.0) * 8.5) -
    degradedCount * 11 -
    queueLen * 5 -
    (gatePenalty < 1 ? 10 : 0);
  const portHealthScore = Math.round(Math.min(98, Math.max(34, rawHealth)));

  return {
    ...prev,
    tick,
    simMinutes,
    berths,
    cranes,
    vessels,
    trucks,
    eventLog: eventLog.slice(0, 14),
    metrics: {
      avgTurnaroundMin,
      craneIdlePct,
      avgDwellMin,
      portHealthScore,
      vesselsCompleted,
      containersDispatched,
      railSlotUtilizationPct: prev.mode === 'PORTSYNC_AI' ? 91 : 68,
      roadGateQueue: gatePenalty < 1 ? 19 : prev.mode === 'PORTSYNC_AI' ? 4 : 11,
      yardOccupancyPct: gatePenalty < 1 ? 87 : prev.mode === 'PORTSYNC_AI' ? 61 : 76,
    },
  };
}

export function injectDisruption(prev: PortState, type: DisruptionType): PortState {
  if (type === 'NONE') {
    const reset = createInitialPortState();
    return { ...reset, mode: prev.mode };
  }

  const cranes = prev.cranes.map((c) => ({ ...c }));
  const vessels = prev.vessels.map((v) => ({ ...v }));
  const timeStr = `00:${String(Math.floor(prev.simMinutes)).padStart(2, '0')}`;
  let note = '';

  if (type === 'CRANE_FAULT' || type === 'COMPOUND_CRISIS') {
    const targetCrane = cranes.find((c) => c.id === 'C2') || cranes[0];
    targetCrane.efficiency = 0.42;
    targetCrane.status = 'DEGRADED';
    note = 'ALERT: Crane #2 hydraulic fault (42% lift speed) on Berth A1.';
  }

  if (type === 'VIP_VESSEL_SURGE' || type === 'COMPOUND_CRISIS') {
    const vip1 = spawnVessel(prev.tick, true);
    vip1.name = 'MV Orion Sovereign';
    const vip2 = spawnVessel(prev.tick, true);
    vip2.name = 'MV Indo Express';
    vessels.push(vip1, vip2);
    note =
      type === 'COMPOUND_CRISIS'
        ? 'CRITICAL: Crane #2 fault + 2 VIP vessels bunched + Road Gate backlog!'
        : 'ALERT: Priority VIP vessel surge (+920 TEU) arrived ahead of schedule.';
  }

  if (type === 'GATE_CONGESTION') {
    note = 'ALERT: Highway truck gate congestion & rail siding delay spiking yard dwell.';
  }

  return {
    ...prev,
    activeDisruption: type,
    disruptionNote: note,
    cranes,
    vessels,
    metrics: {
      ...prev.metrics,
      avgTurnaroundMin: type === 'COMPOUND_CRISIS' ? 9.6 : 8.2,
      portHealthScore: type === 'COMPOUND_CRISIS' ? 54 : 67,
      roadGateQueue: type === 'GATE_CONGESTION' || type === 'COMPOUND_CRISIS' ? 21 : prev.metrics.roadGateQueue + 4,
    },
    eventLog: [
      { id: `dis-${prev.tick}`, time: timeStr, message: note, level: 'warn' as const },
      ...prev.eventLog,
    ].slice(0, 14),
  };
}

export function generateAiRecoveryPlans(state: PortState): RecoveryPlan[] {
  const degradedCrane = state.cranes.find((c) => c.efficiency < 0.7);
  const queuedVessels = state.vessels.filter((v) => v.status === 'APPROACHING').length;

  return [
    {
      id: 'plan-a',
      rank: 1,
      badge: 'AI RECOMMENDED • OPTIMAL SLA',
      title: 'Dynamic Crane Rebalance + Express Rail Gate Flush',
      rationale: degradedCrane
        ? `${degradedCrane.name} is operating at ${Math.round(degradedCrane.efficiency * 100)}% capacity while ${queuedVessels} vessels wait in approach.`
        : `High berth demand (${queuedVessels} queued vessels) requires parallel crane pairing and priority tractor routing.`,
      actions: [
        'Reassign idle Crane #4 to assist high-load VIP berth immediately',
        'Reroute 4 yard tractors from standard storage to express rail siding',
        'Switch dispatch scheduler to PortSync Priority-SLA mode',
      ],
      projectedTurnaroundMin: 6.1,
      projectedHealthScore: 90,
      slaTradeoff: '+8% tractor fuel use, saves 3.5 min avg berth turnaround',
      effectType: 'REASSIGN_CRANE_AND_FLEET',
    },
    {
      id: 'plan-b',
      rank: 2,
      badge: 'BALANCED • ZERO OVERTIME',
      title: 'VIP Berth Preemption & Yard Buffer Staging',
      rationale: 'Protects strict 5–7 min SLA for high-penalty VIP vessels by staging containers in temporary buffer block Y2.',
      actions: [
        'Prioritize VIP vessel docking on Berth B1 with full crane allocation',
        'Hold low-priority feeder discharge for 2.5 min to clear truck gate',
      ],
      projectedTurnaroundMin: 6.6,
      projectedHealthScore: 84,
      slaTradeoff: 'Feeder delayed +2.5 min; 100% VIP SLA preserved',
      effectType: 'PRIORITY_PREEMPT',
    },
    {
      id: 'plan-c',
      rank: 3,
      badge: 'CONSERVATIVE • LOW COST',
      title: 'Gate Slot Throttling & Maintenance Bypass',
      rationale: 'Minimizes crane movement while clearing hinterland road/rail dispatch queues first.',
      actions: [
        'Open 2 auxiliary road dispatch lanes & stagger incoming truck slots',
        'Run diagnostic reset on degraded crane telemetry',
      ],
      projectedTurnaroundMin: 7.0,
      projectedHealthScore: 79,
      slaTradeoff: 'Lowest operational cost; near-boundary 7.0 min turnaround',
      effectType: 'GATE_EXPRESS_FLUSH',
    },
  ];
}

export function applyRecoveryPlan(prev: PortState, plan: RecoveryPlan): PortState {
  const berths = prev.berths.map((b) => ({ ...b, assignedCraneIds: [...b.assignedCraneIds] }));
  const cranes = prev.cranes.map((c) => ({ ...c }));
  const timeStr = `00:${String(Math.floor(prev.simMinutes)).padStart(2, '0')}`;

  // Restore degraded cranes via bypass/recalibration & rebalance idle crane
  for (const c of cranes) {
    if (c.efficiency < 0.7) {
      c.efficiency = 0.92;
      c.status = 'ACTIVE';
    }
  }

  const idleBerth = berths.find((b) => !b.occupiedByVesselId && b.assignedCraneIds.length > 0);
  const busyBerth = berths.find((b) => b.occupiedByVesselId && b.assignedCraneIds.length === 1);
  if (idleBerth && busyBerth) {
    const movedId = idleBerth.assignedCraneIds.pop()!;
    busyBerth.assignedCraneIds.push(movedId);
    const movedCrane = cranes.find((c) => c.id === movedId);
    if (movedCrane) {
      movedCrane.berthId = busyBerth.id;
      movedCrane.y = busyBerth.y + 10;
    }
  }

  return {
    ...prev,
    mode: 'PORTSYNC_AI',
    activeDisruption: 'NONE',
    disruptionNote: `AI Plan Applied (${plan.title}) — Terminal stabilized within 5–7 min SLA.`,
    berths,
    cranes,
    metrics: {
      ...prev.metrics,
      avgTurnaroundMin: plan.projectedTurnaroundMin,
      portHealthScore: plan.projectedHealthScore,
      craneIdlePct: 12.8,
      avgDwellMin: 10.1,
      roadGateQueue: 3,
      yardOccupancyPct: 59,
    },
    eventLog: [
      {
        id: `rec-${prev.tick}`,
        time: timeStr,
        message: `AI Recovery Applied: ${plan.title} -> Projected SLA ${plan.projectedTurnaroundMin}m.`,
        level: 'success' as const,
      },
      ...prev.eventLog,
    ].slice(0, 14),
  };
}
