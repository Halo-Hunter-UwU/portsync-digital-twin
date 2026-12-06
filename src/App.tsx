import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  Anchor,
  Bot,
  CheckCircle2,
  Clock,
  Cpu,
  Gauge,
  Pause,
  Play,
  RotateCcw,
  ShieldAlert,
  Sparkles,
  Truck,
  Zap,
} from 'lucide-react';
import { PortCanvas } from './components/PortCanvas';
import {
  applyRecoveryPlan,
  createInitialPortState,
  generateAiRecoveryPlans,
  injectDisruption,
  stepSimulation,
} from './engine/simulationEngine';
import { DispatchMode, DisruptionType, PortState, RecoveryPlan } from './types/port';

export default function App() {
  const [portState, setPortState] = useState<PortState>(() => createInitialPortState());
  const [isRunning, setIsRunning] = useState<boolean>(true);
  const [speedMultiplier, setSpeedMultiplier] = useState<1 | 3>(1);
  const [aiLoading, setAiLoading] = useState<boolean>(false);
  const [aiPlans, setAiPlans] = useState<RecoveryPlan[]>([]);
  const [selectedEntity, setSelectedEntity] = useState<{
    id: string;
    label: string;
    details: string;
  } | null>(null);

  useEffect(() => {
    if (!isRunning) return;
    const intervalMs = speedMultiplier === 3 ? 320 : 850;
    const timer = window.setInterval(() => {
      setPortState((prev) => stepSimulation(prev));
    }, intervalMs);
    return () => window.clearInterval(timer);
  }, [isRunning, speedMultiplier]);

  const handleModeToggle = (mode: DispatchMode) => {
    setPortState((prev) => ({
      ...prev,
      mode,
      eventLog: [
        {
          id: `mode-${prev.tick}`,
          time: `00:${String(Math.floor(prev.simMinutes)).padStart(2, '0')}`,
          message:
            mode === 'PORTSYNC_AI'
              ? 'Switched to PortSync Smart Priority & Dynamic Crane Dispatch.'
              : 'Switched to Legacy Manual FIFO Dispatch (baseline comparison).',
          level: mode === 'PORTSYNC_AI' ? ('success' as const) : ('warn' as const),
        },
        ...prev.eventLog,
      ].slice(0, 14),
    }));
  };

  const handleInjectDisruption = (type: DisruptionType) => {
    const nextState = injectDisruption(portState, type);
    setPortState(nextState);
    if (type === 'NONE') {
      setAiPlans([]);
      return;
    }
    triggerAiAnalysis(nextState);
  };

  const triggerAiAnalysis = (targetState: PortState = portState) => {
    setAiLoading(true);
    // Simulates structured JSON state snapshot inference with deterministic fallback safety
    window.setTimeout(() => {
      const plans = generateAiRecoveryPlans(targetState);
      setAiPlans(plans);
      setAiLoading(false);
    }, 450);
  };

  const handleApplyPlan = (plan: RecoveryPlan) => {
    setPortState((prev) => applyRecoveryPlan(prev, plan));
    setAiPlans([]);
  };

  const slaMet = portState.metrics.avgTurnaroundMin <= 7.0;
  const healthColor = useMemo(() => {
    const score = portState.metrics.portHealthScore;
    if (score >= 82) return 'text-emerald-400 border-emerald-500/40 bg-emerald-500/10';
    if (score >= 65) return 'text-amber-400 border-amber-500/40 bg-amber-500/10';
    return 'text-rose-400 border-rose-500/40 bg-rose-500/10';
  }, [portState.metrics.portHealthScore]);

  return (
    <div className="min-h-screen bg-navy-950 text-slate-100">
      {/* Top Command Bar */}
      <header className="border-b border-slate-800/90 bg-navy-900/95 px-5 py-3.5 backdrop-blur">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-500 to-teal-450 text-navy-950 shadow-lg shadow-cyan-500/20">
              <Anchor className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-lg font-bold tracking-tight text-white">PortSync</h1>
                <span className="rounded-full border border-cyan-500/30 bg-cyan-500/10 px-2.5 py-0.5 text-[11px] font-semibold text-cyan-300">
                  PS-02 • GOES Digital Twin
                </span>
              </div>
              <p className="text-xs text-slate-400">
                Real-Time Terminal Synchronization & AI Compound Disruption Recovery
              </p>
            </div>
          </div>

          {/* Dispatch Mode Switch + Sim Playback Controls */}
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="flex rounded-lg border border-slate-700 bg-navy-950 p-1 text-xs">
              <button
                onClick={() => handleModeToggle('PORTSYNC_AI')}
                className={`rounded-md px-3 py-1.5 font-semibold transition ${
                  portState.mode === 'PORTSYNC_AI'
                    ? 'bg-teal-450 text-navy-950 shadow'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                PortSync Smart Dispatch
              </button>
              <button
                onClick={() => handleModeToggle('MANUAL_FIFO')}
                className={`rounded-md px-3 py-1.5 font-semibold transition ${
                  portState.mode === 'MANUAL_FIFO'
                    ? 'bg-amber-500 text-navy-950 shadow'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Manual FIFO Baseline
              </button>
            </div>

            <button
              onClick={() => setIsRunning((r) => !r)}
              className="flex items-center gap-1.5 rounded-lg border border-slate-700 bg-navy-800 px-3 py-2 text-xs font-medium text-slate-200 hover:border-cyan-500/50"
            >
              {isRunning ? <Pause className="h-3.5 w-3.5 text-amber-400" /> : <Play className="h-3.5 w-3.5 text-emerald-400" />}
              {isRunning ? 'Pause' : 'Resume'}
            </button>

            <button
              onClick={() => setSpeedMultiplier((s) => (s === 1 ? 3 : 1))}
              className="rounded-lg border border-slate-700 bg-navy-800 px-3 py-2 text-xs font-semibold text-cyan-300 hover:border-cyan-500/50"
            >
              {speedMultiplier}x Speed
            </button>

            <button
              onClick={() => handleInjectDisruption('NONE')}
              title="Reset Simulation"
              className="rounded-lg border border-slate-700 bg-navy-800 p-2 text-slate-300 hover:border-slate-500 hover:text-white"
            >
              <RotateCcw className="h-4 w-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Main Workspace */}
      <main className="mx-auto max-w-[1440px] space-y-4 p-5">
        {/* Live Alert Banner */}
        <div
          className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border px-4 py-2.5 text-xs ${
            portState.activeDisruption !== 'NONE'
              ? 'border-rose-500/50 bg-rose-950/40 text-rose-200'
              : 'border-slate-800 bg-navy-900/80 text-slate-300'
          }`}
        >
          <div className="flex items-center gap-2.5">
            {portState.activeDisruption !== 'NONE' ? (
              <ShieldAlert className="h-4 w-4 shrink-0 text-rose-400" />
            ) : (
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
            )}
            <span className="font-medium">{portState.disruptionNote}</span>
          </div>
          <div className="flex items-center gap-4 text-[11px] text-slate-400">
            <span>Vessels Cleared: <strong className="text-white">{portState.metrics.vesselsCompleted}</strong></span>
            <span>TEU Dispatched: <strong className="text-white">{portState.metrics.containersDispatched.toLocaleString()}</strong></span>
            <span>Sim Clock: <strong className="text-cyan-300">{portState.simMinutes.toFixed(1)} min</strong></span>
          </div>
        </div>

        {/* 4 Core KPI Cards */}
        <section className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-xl border border-slate-800 bg-navy-900/90 p-4">
            <div className="flex items-center justify-between text-xs text-slate-400">
              <span>Avg. Vessel Turnaround</span>
              <Clock className="h-4 w-4 text-cyan-400" />
            </div>
            <div className="mt-2 flex items-baseline justify-between">
              <span className={`text-2xl font-bold ${slaMet ? 'text-emerald-400' : 'text-rose-400'}`}>
                {portState.metrics.avgTurnaroundMin} min
              </span>
              <span
                className={`rounded px-2 py-0.5 text-[10px] font-bold ${
                  slaMet ? 'bg-emerald-500/15 text-emerald-300' : 'bg-rose-500/15 text-rose-300'
                }`}
              >
                {slaMet ? 'INSIDE 5–7m SLA' : 'SLA EXCEEDED'}
              </span>
            </div>
          </div>

          <div className="rounded-xl border border-slate-800 bg-navy-900/90 p-4">
            <div className="flex items-center justify-between text-xs text-slate-400">
              <span>Quay Crane Idle Time</span>
              <Cpu className="h-4 w-4 text-amber-400" />
            </div>
            <div className="mt-2 flex items-baseline justify-between">
              <span className="text-2xl font-bold text-white">{portState.metrics.craneIdlePct}%</span>
              <span className="text-[11px] text-slate-400">4 Quay Cranes Synced</span>
            </div>
          </div>

          <div className="rounded-xl border border-slate-800 bg-navy-900/90 p-4">
            <div className="flex items-center justify-between text-xs text-slate-400">
              <span>Container Yard Dwell</span>
              <Truck className="h-4 w-4 text-teal-450" />
            </div>
            <div className="mt-2 flex items-baseline justify-between">
              <span className="text-2xl font-bold text-white">{portState.metrics.avgDwellMin} min</span>
              <span className="text-[11px] text-slate-400">Yard Load: {portState.metrics.yardOccupancyPct}%</span>
            </div>
          </div>

          <div className="rounded-xl border border-slate-800 bg-navy-900/90 p-4">
            <div className="flex items-center justify-between text-xs text-slate-400">
              <span>Composite Port Health</span>
              <Gauge className="h-4 w-4 text-emerald-400" />
            </div>
            <div className="mt-2 flex items-baseline justify-between">
              <span className="text-2xl font-bold text-white">{portState.metrics.portHealthScore} / 100</span>
              <span className={`rounded border px-2 py-0.5 text-[10px] font-bold ${healthColor}`}>
                {portState.metrics.portHealthScore >= 82
                  ? 'OPTIMAL'
                  : portState.metrics.portHealthScore >= 65
                  ? 'STRAINED'
                  : 'CRITICAL'}
              </span>
            </div>
          </div>
        </section>

        {/* Main 12-Col Grid: Left Canvas + Sandbox | Right AI Recovery Advisor */}
        <section className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          {/* Left 7 Columns: Digital Twin Canvas & Disruption Injector */}
          <div className="space-y-4 lg:col-span-7">
            <PortCanvas
              state={portState}
              selectedEntityId={selectedEntity?.id ?? null}
              onSelectEntity={(id, label, details) => setSelectedEntity({ id, label, details })}
            />

            {selectedEntity && (
              <div className="flex items-center justify-between rounded-xl border border-cyan-500/30 bg-cyan-950/20 px-4 py-2.5 text-xs">
                <div>
                  <span className="font-bold text-cyan-300">{selectedEntity.label}: </span>
                  <span className="text-slate-300">{selectedEntity.details}</span>
                </div>
                <button
                  onClick={() => setSelectedEntity(null)}
                  className="text-slate-400 hover:text-white"
                >
                  Dismiss
                </button>
              </div>
            )}

            {/* What-If Chaos & Disruption Sandbox */}
            <div className="rounded-xl border border-slate-800 bg-navy-900/90 p-4">
              <div className="mb-3 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <AlertTriangle className="h-4 w-4 text-amber-400" />
                  <h2 className="text-sm font-bold text-white">"What-If" Disruption Stress-Test Sandbox</h2>
                </div>
                <span className="text-[11px] text-slate-400">Inject faults to trigger AI recovery</span>
              </div>

              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                <button
                  onClick={() => handleInjectDisruption('CRANE_FAULT')}
                  className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-left text-xs font-semibold text-amber-200 transition hover:bg-amber-500/20"
                >
                  Crane #2 Fault
                  <span className="mt-0.5 block text-[10px] font-normal text-amber-300/70">-58% lift speed</span>
                </button>

                <button
                  onClick={() => handleInjectDisruption('VIP_VESSEL_SURGE')}
                  className="rounded-lg border border-sky-500/30 bg-sky-500/10 px-3 py-2 text-left text-xs font-semibold text-sky-200 transition hover:bg-sky-500/20"
                >
                  VIP Ship Surge
                  <span className="mt-0.5 block text-[10px] font-normal text-sky-300/70">+2 priority ships</span>
                </button>

                <button
                  onClick={() => handleInjectDisruption('GATE_CONGESTION')}
                  className="rounded-lg border border-purple-500/30 bg-purple-500/10 px-3 py-2 text-left text-xs font-semibold text-purple-200 transition hover:bg-purple-500/20"
                >
                  Truck Gate Jam
                  <span className="mt-0.5 block text-[10px] font-normal text-purple-300/70">Dwell spike +5.4m</span>
                </button>

                <button
                  onClick={() => handleInjectDisruption('COMPOUND_CRISIS')}
                  className="rounded-lg border border-rose-500/40 bg-rose-500/15 px-3 py-2 text-left text-xs font-bold text-rose-200 transition hover:bg-rose-500/25"
                >
                  Compound Crisis
                  <span className="mt-0.5 block text-[10px] font-normal text-rose-300/80">All 3 faults at once</span>
                </button>
              </div>
            </div>
          </div>

          {/* Right 5 Columns: AI Recovery Advisor & Live Event Stream */}
          <div className="space-y-4 lg:col-span-5">
            <div className="rounded-xl border border-teal-450/40 bg-navy-900/95 p-4 shadow-lg">
              <div className="mb-3 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Bot className="h-5 w-5 text-teal-450" />
                  <div>
                    <h2 className="text-sm font-bold text-white">AI Disruption Recovery Advisor</h2>
                    <p className="text-[11px] text-slate-400">
                      Resolves multi-variable SLA trade-offs over live JSON port state
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => triggerAiAnalysis()}
                  disabled={aiLoading}
                  className="flex items-center gap-1.5 rounded-lg bg-teal-450 px-3 py-1.5 text-xs font-bold text-navy-950 transition hover:bg-teal-400 disabled:opacity-50"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  {aiLoading ? 'Analyzing...' : 'Analyze State'}
                </button>
              </div>

              {aiPlans.length === 0 ? (
                <div className="rounded-lg border border-dashed border-slate-700 bg-navy-950/60 p-4 text-xs text-slate-400">
                  <p className="font-medium text-slate-300">
                    Deterministic solver is actively maintaining 5–7 min berth SLAs.
                  </p>
                  <p className="mt-1">
                    Inject any disruption on the left—or click <strong className="text-teal-450">Analyze State</strong>—to generate ranked AI recovery plans with turnaround vs. resource trade-offs.
                  </p>
                </div>
              ) : (
                <div className="space-y-2.5">
                  {aiPlans.map((plan) => (
                    <div
                      key={plan.id}
                      className={`rounded-lg border p-3 transition ${
                        plan.rank === 1
                          ? 'border-teal-450/60 bg-teal-950/25'
                          : 'border-slate-800 bg-navy-950/80'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="rounded bg-cyan-500/15 px-2 py-0.5 text-[10px] font-bold text-cyan-300">
                          {plan.badge}
                        </span>
                        <span className="text-xs font-bold text-emerald-400">
                          Est. {plan.projectedTurnaroundMin}m SLA • Health {plan.projectedHealthScore}
                        </span>
                      </div>

                      <h3 className="mt-1.5 text-xs font-bold text-white">{plan.title}</h3>
                      <p className="mt-0.5 text-[11px] text-slate-400">{plan.rationale}</p>

                      <ul className="mt-2 space-y-1 text-[11px] text-slate-300">
                        {plan.actions.map((act, i) => (
                          <li key={i} className="flex items-start gap-1.5">
                            <Zap className="mt-0.5 h-3 w-3 shrink-0 text-amber-400" />
                            <span>{act}</span>
                          </li>
                        ))}
                      </ul>

                      <div className="mt-2.5 flex items-center justify-between border-t border-slate-800/80 pt-2">
                        <span className="text-[10px] text-slate-400">Trade-off: {plan.slaTradeoff}</span>
                        <button
                          onClick={() => handleApplyPlan(plan)}
                          className="rounded-md bg-emerald-500 px-2.5 py-1 text-[11px] font-bold text-navy-950 hover:bg-emerald-400"
                        >
                          Apply Plan
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Live Operations Telemetry Stream */}
            <div className="rounded-xl border border-slate-800 bg-navy-900/90 p-4">
              <div className="mb-2.5 flex items-center gap-2">
                <Activity className="h-4 w-4 text-cyan-400" />
                <h2 className="text-sm font-bold text-white">Live Terminal Operations Feed</h2>
              </div>
              <div className="max-h-48 space-y-1.5 overflow-y-auto pr-1 text-[11px]">
                {portState.eventLog.map((ev) => (
                  <div
                    key={ev.id}
                    className="flex items-start gap-2 rounded-md border border-slate-800/70 bg-navy-950/70 px-2.5 py-1.5"
                  >
                    <span className="font-mono text-[10px] text-slate-500">{ev.time}</span>
                    <span
                      className={
                        ev.level === 'warn'
                          ? 'text-amber-300'
                          : ev.level === 'success'
                          ? 'text-emerald-300'
                          : 'text-slate-300'
                      }
                    >
                      {ev.message}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
