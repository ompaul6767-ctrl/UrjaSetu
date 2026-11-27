# Team TechForce — Avishkaar Season 4 Base App

Domain-agnostic, deployment-ready full-stack starter engineered for rapid feature plug-in during a 24-hour hackathon.

## Tech Stack

- **Frontend (`client/`):** React 19 + Vite + Tailwind CSS v4 + React Router v7 + Axios + Lucide React
- **Backend (`server/`):** Node.js + Express (ES Modules) + Helmet + CORS
- **Database:** MongoDB Atlas via Mongoose
- **Auth:** JWT (`jsonwebtoken`) + `bcryptjs` + protected route middleware + role checks
- **AI Service Layer:** Official Google Gemini SDK (`@google/genai`) configured server-side only

## Project Structure

```text
├── client/
│   ├── src/
│   │   ├── api/            # Axios instance with JWT request/response interceptors
│   │   ├── components/     # Navbar, Sidebar, DashboardLayout, ProtectedRoute, StatCard, Alert, Toast
│   │   ├── context/        # AuthContext (login, register, updateUser, logout)
│   │   ├── pages/          # Landing, Login, Register, Dashboard, Workspace, Settings
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── .env.example
│   └── package.json
├── server/
│   ├── config/             # db.js (MongoDB Atlas connector with bounded retries)
│   ├── controllers/        # auth.controller.js
│   ├── middleware/         # auth.middleware.js, error.middleware.js
│   ├── models/             # User.model.js
│   ├── routes/             # auth.routes.js, health.routes.js, ai.routes.js
│   ├── scripts/            # seed.js (seeds demo@techforce.dev / Demo@1234)
│   ├── services/           # gemini.service.js (@google/genai text & structured JSON helpers)
│   ├── server.js
│   ├── .env.example
│   └── package.json
└── README.md
```

## Quick Start

### 1. Configure Environment Variables

Copy the example env files and fill in your credentials:

```bash
cp server/.env.example server/.env
cp client/.env.example client/.env
```

Required in `server/.env`:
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

### 3. Seed Demo User (Optional)

```bash
npm --prefix server run seed
```

Seeds:
- **Email:** `demo@techforce.dev`
- **Password:** `Demo@1234`

### 4. Run Development Servers

Start the API server and frontend in separate terminals:

```bash
npm --prefix server run dev
npm --prefix client run dev
```

- Frontend: `http://localhost:5173`
- Backend API: `http://localhost:5000`
- Health Check: `GET http://localhost:5000/api/health`

## API Endpoints

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | Public | Server uptime, DB state, AI config status |
| `POST` | `/api/auth/register` | Public | Create user account and issue JWT |
| `POST` | `/api/auth/login` | Public | Authenticate user and issue JWT |
| `GET` | `/api/auth/me` | Protected | Fetch authenticated user profile |
| `PATCH` | `/api/auth/me` | Protected | Update authenticated user display name |
| `GET` | `/api/ai/status` | Public | Check Gemini SDK readiness & default model |
| `POST` | `/api/ai/test` | Protected | Test `@google/genai` (text or structured JSON) |
