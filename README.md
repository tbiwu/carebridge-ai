# CareBridge AI – Hospital Discharge Support Assistant

Academic prototype that helps recently discharged patients and caregivers review **approved fictional discharge instructions** in plain language.

This application does **not** diagnose, prescribe, change medication doses, or replace clinical judgment. All patient records are fictional.

## Architecture

```
carebridge-ai/
├── client/          React + Vite frontend (port 5173)
├── server/          Node.js + Express REST API (port 4000)
│   ├── src/db/      Data-store abstraction (JSON default, PostgreSQL-ready)
│   ├── src/data/    Fictional seed records
│   └── src/services Retrieval-augmented answers from approved instructions only
```

**Request flow**

1. The patient (or caregiver/nurse/coordinator) signs in with a demo account.
2. The dashboard loads that patient’s discharge summary and upcoming appointments.
3. “Ask CareBridge” sends the question to `POST /api/assistant/ask`.
4. The RAG service retrieves matching sections from **that patient’s approved instructions**.
5. If sources support an answer, the API returns the extractive response plus citations.
6. If nothing approved supports the question — or the request is unsafe — the API escalates to the care team.
7. Feedback and question history are stored through the same data-store layer.

**Data stores**

| Mode | When | Notes |
|------|------|--------|
| JSON (default) | `DATA_STORE=json` or unset | Reads `server/src/data/seed.json`; writes history/feedback to `runtime.json` |
| PostgreSQL | `DATA_STORE=postgres` + `DATABASE_URL` | Same repository interface; schema in `server/src/db/schema.sql` |

## Responsible AI rules

- Fictional data only
- No diagnosis, prescribing, or dosage changes
- Answers must be grounded in approved discharge text
- Unsupported questions escalate: contact the care team
- Persistent educational-prototype banner

## Prerequisites

- Node.js 18+
- npm 9+
- PostgreSQL is optional

## Local setup

```bash
cd carebridge-ai
copy .env.example server\.env
npm run install:all
npm run dev
```

- Frontend (Vite): http://localhost:5173
- Backend API: http://localhost:4000
- Health check: http://localhost:4000/api/health

## Production (AWS App Runner)

The Node.js backend serves the built React app and the REST API on one port.

```bash
npm run install:all
npm run build
npm start
```

| Setting | Value |
|---------|--------|
| Build command | `npm install && npm install --prefix server && npm install --prefix client && npm run build --prefix client` |
| Start command | `npm start` |
| Port | `8080` |
| Health check | `/api/health` |

Set `NODE_ENV=production`, `PORT=8080`, and `DATA_STORE=json` in App Runner. Do not upload `.env` files or secrets. `SESSION_SECRET` is recommended; `DATABASE_URL` is only required if `DATA_STORE=postgres`.

JSON history/feedback is stored on the instance filesystem and is ephemeral on App Runner. This prototype uses fictional healthcare data only.


## Demo accounts

Password for every account: `demo1234`

| Email | Role | Linked record |
|-------|------|----------------|
| elena.vasquez@carebridge.demo | Patient | Elena Vasquez – appendectomy |
| james.okonkwo@carebridge.demo | Patient | James Okonkwo – heart failure |
| priya.sharma@carebridge.demo | Patient | Priya Sharma – knee replacement |
| marcus.chen@carebridge.demo | Patient | Marcus Chen – pneumonia |
| sofia.vasquez@carebridge.demo | Caregiver | Elena Vasquez |
| nurse.patel@carebridge.demo | Nurse | All patients |
| coordinator.lee@carebridge.demo | Care coordinator | All patients |

## API overview

| Method | Path | Purpose |
|--------|------|---------|
| POST | `/api/auth/login` | Demo login |
| GET | `/api/auth/me` | Current session |
| GET | `/api/patients` | Patients the user may view |
| GET | `/api/patients/:id` | Patient summary |
| GET | `/api/patients/:id/instructions` | Approved discharge packet |
| GET | `/api/patients/:id/appointments` | Follow-up visits |
| POST | `/api/assistant/ask` | Grounded Q&A |
| GET | `/api/history` | Question history |
| POST | `/api/feedback` | Thumbs up / down |

## Environment variables

See `.env.example`. Copy to `server/.env` before running the API.
