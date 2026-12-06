# PortSync — GOES Port Digital Twin & AI Recovery Planner
**NavUtkarsh × Leo Hackathon 2026 | Problem Statement 02 (`02 · PortSync`)**  
**Team:** Huss Huss Huss (Mayank Patil, Devendra Kurrewar)

## Overview
PortSync is an interactive React + TypeScript digital twin for high-throughput GOES container terminals where vessels operate under strict **5–7 minute berth turnaround windows**.

- **Deterministic Scheduling Engine:** Enforces collision-free berth allocation, dynamic quay crane pairing, yard tractor routing, and rail/road dispatch telemetry.
- **What-If Disruption Sandbox:** Allows terminal controllers to inject single or compound disruptions (*Crane Fault*, *VIP Vessel Surge*, *Highway Truck Gate Jam*, *Compound Crisis*).
- **AI Recovery Advisor:** Evaluates the live structured JSON port state and generates ranked recovery plans with explicit turnaround SLA vs. resource trade-offs and a deterministic fallback guardrail.

## Quick Start
```bash
npm install
npm run dev
```

## Deploy in 60 Seconds (Vercel / Netlify)
1. Push this folder to a GitHub repository.
2. Import the repository into [Vercel](https://vercel.com) or [Netlify](https://netlify.com) (framework preset: **Vite**).
3. Copy the deployed URL into Slide 6 of your submission PPTX.
