# UrjaSetu — RS-02 Multi-Source Renewable Monitor (Team TechForce)

Integrated monitoring platform consolidating real-time generation data from **Solar, Wind, Hydro, Biomass, Geothermal, and other renewable sources** with centralized output, efficiency, **grid balance (Supply vs Demand)**, anomaly detection, judge demo simulations, and a server-side **Gemini AI Grid Operations Copilot**.

## Architecture & Data Flow

```text
Open-Meteo Weather API (shortwave_radiation, wind_speed_10m, temperature_2m)
        │  (graceful IST diurnal curve fallback if offline/timeout)
        ▼
Telemetry Physics Engine (server/services/telemetry.service.js)
        │  computes MW output, efficiency %, grid frequency & anomaly alerts
        ▼
MongoDB Atlas (EnergySource, Telemetry, Alert, User)
        │
        ├──▶ Protected REST API (/api/plants, /api/telemetry, /api/alerts)
        │         └──▶ React Control Room Dashboard (Recharts + 15s polling)
        │
        └──▶ Gemini AI Grid Copilot (server/services/gemini.service.js @google/genai)
                  ├── POST /api/ai/analyze-grid (structured dispatch JSON)
                  ├── POST /api/ai/ask (live-grounded operator Q&A)
                  └── POST /api/alerts/:id/diagnose (root-cause remediation)
```

## Tech Stack (100% JavaScript)

- **Frontend (`client/`):** React 19 + Vite + Tailwind CSS v4 + Recharts + React Router v7 + Axios + Lucide React
- **Backend (`server/`):** Node.js + Express (ES Modules) + Helmet + CORS + JWT (`jsonwebtoken`) + `bcryptjs`
- **Database:** MongoDB Atlas via Mongoose (`EnergySource`, `Telemetry`, `Alert`, `User`)
- **Weather Ingestion:** Free Open-Meteo Forecast API (no API key required) + diurnal curve fallback
- **AI Layer:** Official `@google/genai` SDK (server-side only)

## Quick Start

### 1. Configure Environment Variables

```bash
cp server/.env.example server/.env
cp client/.env.example client/.env
```

Set in `server/.env`:
- `PORT=5000`
- `MONGO_URI=<your MongoDB Atlas connection string>`
- `JWT_SECRET=<random 32+ char secret>`
- `CLIENT_URL=http://localhost:5173`
- `GEMINI_API_KEY=<your Google AI Studio API key>`

### 2. Install Dependencies

```bash
npm --prefix server install
npm --prefix client install
```

### 3. Seed Plants, 24h Telemetry, Alerts & Demo Accounts

```bash
npm --prefix server run seed
```

Seeds:
- **6 Indian Renewable Plants:** Bhadla Solar Array A (250 MW), Pavagada Solar Park B (180 MW), Muppandal Wind Farm (200 MW), Jaisalmer Wind Cluster (150 MW), Tehri Hydro Unit 2 (220 MW), Pune Biomass Plant (80 MW)
- **24-Hour Historical Telemetry:** 25 hourly snapshots per plant
- **2 Sample Operational Alerts**
- **2 Demo Accounts (also available as 1-click fill buttons on `/login`):**
  - **Grid Operator:** `operator@techforce.dev` / `Operator@1234` (view telemetry, simulate scenarios, acknowledge/resolve alerts, use AI Copilot)
  - **Plant Manager:** `manager@techforce.dev` / `Manager@1234` (all operator features + add/edit/delete renewable plant units)

### 4. Run Development Servers

```bash
npm --prefix server run dev
npm --prefix client run dev
```

- Control Room UI: `http://localhost:5173`
- API Server: `http://localhost:5000`

## API Reference

All routes except `/api/auth/*` and `/api/health` require a valid JWT `Authorization: Bearer <token>` header.

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | Public | Server uptime, DB state, AI config flag |
| `POST` | `/api/auth/register` | Public | Register Grid Operator & issue JWT |
| `POST` | `/api/auth/login` | Public | Authenticate & issue JWT |
| `GET` | `/api/auth/me` | Protected | Current user profile |
| `PATCH` | `/api/auth/me` | Protected | Update display name |
| `GET` | `/api/plants` | Protected | List plants with latest telemetry |
| `POST` | `/api/plants` | Manager/Admin | Add new renewable plant unit |
| `PATCH` | `/api/plants/:id` | Manager/Admin | Update plant capacity, status, or location |
| `DELETE` | `/api/plants/:id` | Manager/Admin | Decommission plant unit |
| `GET` | `/api/telemetry/overview` | Protected | KPIs, energy mix, 24h series & live plants |
| `POST` | `/api/telemetry/refresh` | Protected | Pull Open-Meteo weather & detect anomalies |
| `POST` | `/api/telemetry/simulate` | Protected | Run `cloud_cover_drop`, `wind_surge`, `inverter_fault`, or `restore_normal` |
| `GET` | `/api/alerts` | Protected | Operational alert feed |
| `PATCH` | `/api/alerts/:id` | Protected | Acknowledge or resolve alert |
| `POST` | `/api/alerts/:id/diagnose` | Protected | Generate Gemini root-cause diagnosis on alert |
| `POST` | `/api/ai/analyze-grid` | Protected | Structured JSON grid health & dispatch report |
| `POST` | `/api/ai/ask` | Protected | Natural-language Q&A grounded in live telemetry |
