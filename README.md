<div align="center">

<h1>⚡ UrjaSetu</h1>

<p>
  <strong>Unified Multi-Source Renewable Energy Grid Operations &amp; AI Dispatch Platform</strong><br/>
  Consolidate live telemetry across Solar, Wind, Hydro, Biomass, Geothermal, and hybrid renewable stations in one high-contrast control room.
</p>

<p>
  <a href="https://urjasetu.techforce4u.xyz/"><img src="https://img.shields.io/badge/Live_App-urjasetu.techforce4u.xyz-10B981?style=flat-square" alt="Live App" /></a>
  <img src="https://img.shields.io/badge/React-19-61DAFB?style=flat-square&logo=react&logoColor=black" alt="React 19" />
  <img src="https://img.shields.io/badge/Node.js-24_ESM-339933?style=flat-square&logo=nodedotjs&logoColor=white" alt="Node.js 24" />
  <img src="https://img.shields.io/badge/MongoDB-Atlas-47A248?style=flat-square&logo=mongodb&logoColor=white" alt="MongoDB Atlas" />
  <img src="https://img.shields.io/badge/Gemini_AI-%40google%2Fgenai-4285F4?style=flat-square&logo=google&logoColor=white" alt="Gemini AI" />
  <img src="https://img.shields.io/badge/Weather-Open--Meteo-06B6D4?style=flat-square" alt="Open-Meteo" />
  <img src="https://img.shields.io/badge/100%25-JavaScript-F7DF1E?style=flat-square&logo=javascript&logoColor=black" alt="100% JavaScript" />
</p>

<p>
  <a href="https://urjasetu.techforce4u.xyz/"><strong>Live Platform</strong></a> &nbsp;·&nbsp;
  <a href="#where-to-start">Where to Start</a> &nbsp;·&nbsp;
  <a href="#features">Features</a> &nbsp;·&nbsp;
  <a href="#quick-start">Quick Start</a> &nbsp;·&nbsp;
  <a href="#ai-grid-copilot--guardrails">AI Copilot</a> &nbsp;·&nbsp;
  <a href="#two-ways-to-run-urjasetu">Deployment</a> &nbsp;·&nbsp;
  <a href="#api-reference">API Reference</a>
</p>

<br/>

<table>
  <tr>
    <td width="25%" align="center">
      <img src="client/public/images/solar.jpeg" alt="Solar Generation" width="100%" /><br/>
      <sub><strong>☀️ Solar Arrays</strong></sub>
    </td>
    <td width="25%" align="center">
      <img src="client/public/images/wind.jpeg" alt="Wind Farms" width="100%" /><br/>
      <sub><strong>💨 Wind Corridors</strong></sub>
    </td>
    <td width="25%" align="center">
      <img src="client/public/images/hydro.jpeg" alt="Hydro Units" width="100%" /><br/>
      <sub><strong>💧 Hydro Baseload</strong></sub>
    </td>
    <td width="25%" align="center">
      <img src="client/public/images/biomass.jpeg" alt="Biomass Plants" width="100%" /><br/>
      <sub><strong>🌿 Biomass &amp; Geo</strong></sub>
    </td>
  </tr>
</table>

<p>
  Modern renewable grids are fragmented across isolated vendor dashboards. <strong>UrjaSetu</strong> unifies real-time generation output, capacity utilization, regional grid balance, operational anomalies, and AI-guided dispatch into a single command center.
</p>

<p>
  Under the hood, a Node.js physics engine ingests live irradiance, wind speed, and ambient temperature from <strong>Open-Meteo</strong> (with an automatic IST diurnal fallback), enforces strict capacity and fault invariants in <strong>MongoDB Atlas</strong>, and grounds every <strong>Gemini AI</strong> recommendation against pre-computed server totals.
</p>

</div>

---

## Where to start

<table>
<tr>
<td width="50%" valign="top" align="left">
  <strong>🚀 Run it locally</strong><br/><br/>
  Spin up the Express API and React Control Room on your machine with automatic demo fleet seeding.<br/><br/>
  <a href="#quick-start"><strong>Quick Start →</strong></a>
</td>
<td width="50%" valign="top" align="left">
  <strong>📊 Explore the Control Room</strong><br/><br/>
  Inspect 24h stacked generation curves, regional load balance, and live scenario simulations.<br/><br/>
  <a href="#features"><strong>Platform Features →</strong></a>
</td>
</tr>
<tr>
<td valign="top" align="left">
  <strong>🤖 Query the AI Grid Copilot</strong><br/><br/>
  Get structured dispatch reports, root-cause alert diagnoses, and natural-language Q&amp;A.<br/><br/>
  <a href="#ai-grid-copilot--guardrails"><strong>AI Copilot &amp; Guardrails →</strong></a>
</td>
<td valign="top" align="left">
  <strong>☁️ Live Cloud Platform</strong><br/><br/>
  Access the production deployment at <a href="https://urjasetu.techforce4u.xyz/">urjasetu.techforce4u.xyz</a> or host your own instance.<br/><br/>
  <a href="#two-ways-to-run-urjasetu"><strong>Deployment Options →</strong></a>
</td>
</tr>
</table>

---

## Features

| Feature | Description |
| :--- | :--- |
| **Multi-Source Unified Telemetry** | Monitors **Solar, Wind, Hydro, Biomass, Geothermal, and Other** renewable plants side by side with 15-second optional auto-polling and 24-hour historical continuity. |
| **Live Open-Meteo Physics** | Fetches real-time `shortwave_radiation`, `wind_speed_10m`, and `temperature_2m` per plant coordinates (`AbortSignal.timeout(4500)`), seamlessly falling back to IST diurnal curves if offline. |
| **Grid Balance &amp; Demand Overlay** | Compares live renewable supply (`MW`) against regional grid demand (`MW`), tracking `Surplus`, `Balanced`, or `Deficit` status, reserve margin, and `50.00 Hz` grid frequency. |
| **Strict Capacity &amp; Fault Guardrails** | Enforces `0 <= outputMW <= ratedCapacityMW`, sets `outputMW` and utilization to `0` on `fault`/`offline` units, and exposes `expectedOutputMW` vs. actual output. |
| **Manual Override Protection** | Plant Managers can log manual readings with a **10-minute `manualOverrideUntil` lock** so automated weather refreshes never silently overwrite field overrides until **Resume Auto-Sync** is clicked. |
| **Fact-Checked Gemini Copilot** | Uses `@google/genai` (`gemini-4-hydrogen` with resilient fallback) grounded in Node.js pre-computed totals and India's `0.82 tCO₂/MWh` grid emission factor, with post-response verification. |
| **Scenario Simulator &amp; Alerts** | One-click operational drills (`cloud_cover_drop`, `wind_surge`, `inverter_fault`, `restore_normal`), automatic anomaly alerting, and inline AI diagnosis. |
| **Role-Based Access Control** | JWT + `bcryptjs` authentication supporting **Grid Operator** (monitoring, alerts, simulations, AI Copilot) and **Plant Manager** (full fleet CRUD &amp; manual telemetry overrides). |

---

## How UrjaSetu Works

```text
Open-Meteo Weather API (irradiance, 10m wind speed, temperature)
        │  4.5s timeout + deterministic IST diurnal fallback
        ▼
Physics & Guardrail Engine (server/services/telemetry.service.js)
        │  computes expectedOutputMW, utilization %, grid balance & anomaly alerts
        │  honors 10-min manualOverrideUntil locks unless forceSync = true
        ▼
MongoDB Atlas (EnergySource, Telemetry, Alert, User)
        │
        ├──▶ Protected REST API (/api/plants, /api/sources, /api/telemetry, /api/alerts)
        │         └──▶ React + Recharts Control Room (https://urjasetu.techforce4u.xyz)
        │
        └──▶ Fact-Checked Gemini Copilot (server/services/gemini.service.js)
                  ├── Pre-computes verifiedTotals & CO2 (0.82 tCO2/MWh) in Node.js
                  └── Post-checks optimizationScore (0-100) & cited plant MW claims
```

| Grid Concept | How UrjaSetu Models It |
| :--- | :--- |
| **Generation Station** | `EnergySource` document with type, coordinates, `ratedCapacityMW`, `status`, and `lastReadingSource` |
| **Live Snapshot** | `Telemetry` time-series record storing `outputMW`, `expectedOutputMW`, `efficiencyPercent`, and `weatherContext` |
| **Grid Balance** | Live supply (`totalOutputMW`) compared against regional `demandMW` (`Surplus`, `Balanced`, or `Deficit`) |
| **Field Override** | `POST /api/telemetry/manual` locks Open-Meteo overwrites for 10 minutes with a `Manual Override` badge |
| **AI Dispatch Copilot** | Structured JSON recommendations + Q&amp;A grounded and post-verified against MongoDB records |

<details>
<summary><strong>Grid &amp; Telemetry Terms, Explained</strong></summary>

| Term | Meaning in UrjaSetu |
| :--- | :--- |
| **Rated Capacity (MW)** | Maximum nameplate power a plant can generate under optimal conditions. |
| **Utilization (%)** | `Number(((currentOutputMW / ratedCapacityMW) * 100).toFixed(1))`, forced to `0` on `fault`/`offline`. |
| **Expected Output (MW)** | Theoretical healthy output computed from live site weather and rated capacity. |
| **Reading Origin** | Badge showing whether a plant's reading came from `Weather API`, `Manual Override`, or `Simulated`. |
| **CO₂ Offset (t/day)** | `totalOutputMW * 24 * 0.82` metric tons/day using India's grid emission factor. |

</details>

---

## Quick Start

### 1. Configure Environment Variables

```bash
cp server/.env.example server/.env
cp client/.env.example client/.env
```

Set in `server/.env`:

```env
PORT=5000
MONGO_URI=mongodb+srv://<username>:<password>@<cluster-host>/UrjaSetu?retryWrites=true&w=majority
JWT_SECRET=<random-32-plus-char-secret>
CLIENT_URL=https://urjasetu.techforce4u.xyz,http://localhost:5173
GEMINI_API_KEY=<your-google-ai-studio-key>
GEMINI_MODEL=gemini-4-hydrogen
GEMINI_FALLBACK_MODEL=gemini-3.5-flash
```

### 2. Install Dependencies

```bash
npm --prefix server install
npm --prefix client install
```

### 3. Seed Fleet, 24h Telemetry &amp; Demo Accounts

```bash
npm --prefix server run seed
```

> **Auto-Seed Ready:** Even without running the manual seed command, `ensureInitialDataSeeded()` automatically initializes the 7 Indian renewable stations, 24h telemetry, sample alerts, and demo accounts on a fresh MongoDB database.

| Role | Email | Password | Capabilities |
| :--- | :--- | :--- | :--- |
| **Grid Operator** | `operator@techforce.dev` | `Operator@1234` | Live telemetry, scenarios, alert actions, AI Copilot |
| **Plant Manager** | `manager@techforce.dev` | `Manager@1234` | All Operator features + fleet CRUD &amp; manual telemetry overrides |

### 4. Run Development Servers

```bash
npm --prefix server run dev
npm --prefix client run dev
```

- **Control Room UI:** `http://localhost:5173`
- **API Server:** `http://localhost:5000`

---

## AI Grid Copilot &amp; Guardrails

UrjaSetu uses the official `@google/genai` SDK strictly server-side (`server/services/gemini.service.js`):

1. **Pre-Computation in Node.js:** Before calling Gemini, `buildLiveGridContext()` calculates exact `totalRatedMW`, `totalOutputMW`, `overallUtilizationPct`, per-plant `utilizationPct`, and `verifiedCO2SavedTonsDay` (`totalOutputMW * 24 * 0.82`).
2. **Resilient Model Chain:** Primary `gemini-4-hydrogen` with automatic retry and fallback (`gemini-3.5-flash-lite`, `gemini-3.5-flash`, `gemini-3-flash-preview`, or deterministic telemetry fallback if upstream is unavailable).
3. **Post-Response Verification (`verifyGridAnalysis`):** Clamps `optimizationScore` to `0–100`, enforces deterministic CO₂ savings, and checks cited plant names and MW values against `EnergySource` rated capacities.

---

## Two ways to run UrjaSetu

<div align="center">

_Deploy frontend and backend separately, or run the full stack from a single Node service._

</div>

<table>
<tr>
<td width="50%" valign="top" align="left"><strong>PRODUCTION CLOUD</strong> &nbsp;·&nbsp; <code>LIVE</code></td>
<td width="50%" valign="top" align="left"><strong>UNIFIED NODE SERVICE</strong> &nbsp;·&nbsp; <code>SINGLE DEPLOY</code></td>
</tr>
<tr>
<td valign="top" align="left">
  Live at <a href="https://urjasetu.techforce4u.xyz/"><strong>https://urjasetu.techforce4u.xyz/</strong></a> — static SPA served with <code>client/vercel.json</code> rewrites and API backed by Render.<br/><br/>
  Set <code>VITE_API_URL=https://&lt;your-api-host&gt;/api</code> on the frontend and <code>CLIENT_URL=https://urjasetu.techforce4u.xyz</code> on the backend.
</td>
<td valign="top" align="left">
  Build and serve the React SPA directly from Express using the root monorepo scripts:<br/><br/>
  <code>npm run build &amp;&amp; npm start</code>
</td>
</tr>
</table>

---

## API Reference

All routes except `/api/auth/*` and `/api/health` require a valid JWT `Authorization: Bearer <token>` header.

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | Public | Server uptime, DB state, AI configuration status |
| `POST` | `/api/auth/register` | Public | Register `operator` or `manager` and issue JWT |
| `POST` | `/api/auth/login` | Public | Authenticate user and issue JWT |
| `GET` | `/api/auth/me` | Protected | Fetch authenticated user profile |
| `PATCH` | `/api/auth/me` | Protected | Update display name |
| `GET` | `/api/plants` · `/api/sources` | Protected | List plants enriched with latest telemetry &amp; origin |
| `POST` | `/api/plants` · `/api/sources` | Manager / Admin | Add a new renewable plant unit |
| `PATCH` | `/api/plants/:id` · `/api/sources/:id` | Manager / Admin | Update plant config, manual output override, or `forceSync` |
| `DELETE` | `/api/plants/:id` · `/api/sources/:id` | Manager / Admin | Decommission plant and purge associated telemetry/alerts |
| `GET` | `/api/telemetry/overview` | Protected | KPIs, grid balance, energy mix, 24h chart series &amp; plants |
| `POST` | `/api/telemetry/refresh` | Protected | Pull Open-Meteo weather (skips active manual locks unless `forceSync: true`) |
| `POST` | `/api/telemetry/manual` | Manager / Admin | Log manual MW reading with `[0, ratedCapacityMW]` bounds &amp; 10-min lock |
| `POST` | `/api/telemetry/simulate` | Protected | Execute `cloud_cover_drop`, `wind_surge`, `inverter_fault`, or `restore_normal` |
| `GET` | `/api/alerts` | Protected | List operational alerts newest-first |
| `PATCH` | `/api/alerts/:id` | Protected | Acknowledge or resolve an alert |
| `POST` | `/api/alerts/:id/diagnose` | Protected | Generate Gemini root-cause &amp; mitigation diagnosis on an alert |
| `POST` | `/api/ai/analyze-grid` | Protected | Fact-checked structured JSON grid health &amp; dispatch report |
| `POST` | `/api/ai/ask` | Protected | Natural-language Q&amp;A grounded in live telemetry |

---

<p align="center">Made with ♥ by Team TechForce • UrjaSetu Energy Systems</p>
