export type DispatchMode = 'PORTSYNC_AI' | 'MANUAL_FIFO';

export type DisruptionType =
  | 'NONE'
  | 'CRANE_FAULT'
  | 'VIP_VESSEL_SURGE'
  | 'GATE_CONGESTION'
  | 'COMPOUND_CRISIS';

export interface Vessel {
  id: string;
  name: string;
  teuTotal: number;
  teuRemaining: number;
  priority: 'VIP' | 'STANDARD' | 'FEEDER';
  status: 'APPROACHING' | 'DOCKED' | 'DEPARTING';
  berthId: string | null;
  arrivalTick: number;
  berthEnterTick: number | null;
  targetTurnaroundMin: number;
  x: number;
  y: number;
}

export interface Berth {
  id: string;
  name: string;
  x: number;
  y: number;
  width: number;
  height: number;
  occupiedByVesselId: string | null;
  assignedCraneIds: string[];
}

export interface QuayCrane {
  id: string;
  name: string;
  berthId: string;
  x: number;
  y: number;
  efficiency: number; // 0.0 to 1.0 (1.0 = 100% healthy)
  status: 'ACTIVE' | 'IDLE' | 'DEGRADED';
  containersMoved: number;
}

export interface YardTruck {
  id: string;
  driverName: string;
  shiftRemainingMin: number;
  status: 'TO_YARD' | 'TO_BERTH' | 'TO_DISPATCH' | 'IDLE';
  carryingContainer: boolean;
  priorityCargo: boolean;
  x: number;
  y: number;
  targetX: number;
  targetY: number;
}

export interface RecoveryPlan {
  id: string;
  rank: number;
  badge: string;
  title: string;
  rationale: string;
  actions: string[];
  projectedTurnaroundMin: number;
  projectedHealthScore: number;
  slaTradeoff: string;
  effectType: 'REASSIGN_CRANE_AND_FLEET' | 'PRIORITY_PREEMPT' | 'GATE_EXPRESS_FLUSH';
}

export interface PortMetrics {
  avgTurnaroundMin: number;
  craneIdlePct: number;
  avgDwellMin: number;
  portHealthScore: number;
  vesselsCompleted: number;
  containersDispatched: number;
  railSlotUtilizationPct: number;
  roadGateQueue: number;
  yardOccupancyPct: number;
}

export interface PortState {
  tick: number;
  simMinutes: number;
  mode: DispatchMode;
  activeDisruption: DisruptionType;
  disruptionNote: string;
  berths: Berth[];
  cranes: QuayCrane[];
  vessels: Vessel[];
  trucks: YardTruck[];
  metrics: PortMetrics;
  eventLog: { id: string; time: string; message: string; level: 'info' | 'warn' | 'success' }[];
}
