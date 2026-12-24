# NatSet

A two-sided freelance marketplace. A client describes a goal and a budget, a local Ollama model splits it into five priced tasks, and a freelancer claims the project and works through them. The client approves or rejects each submission, and approving a task records its payout.

Payouts are a simulated ledger. No real money moves.

## Stack

- `frontend/`: React, Vite, Tailwind CSS, React Router
- `backend/`: Express, Mongoose, JWT, bcrypt
- MongoDB for storage, Ollama (`llama2`) for task generation

## Run it locally

You need Node 22.12+, MongoDB, and Ollama with `llama2` pulled.

```
cd backend
npm install
cp .env.example .env     # set MONGO_CONN and JWT_SECRET
npm start                # http://localhost:3001

cd frontend
npm install
cp .env.example .env
npm run dev              # http://localhost:5173
```

| Variable | Where | Purpose |
| --- | --- | --- |
| `MONGO_CONN` | backend | MongoDB connection string (required) |
| `JWT_SECRET` | backend | Key that signs login tokens (required) |
| `PORT` | backend | API port, default `3001` |
| `CLIENT_URL` | backend | Frontend address allowed by CORS, default `http://localhost:5173` |
| `VITE_API_URL` | frontend | API address, default `http://localhost:3001` |

## How a task moves

`not_started` → `in_progress` → `submitted` → `approved` or `rejected`

The freelancer starts and submits, and the client approves or rejects with a note. The freelancer can resume a rejected task. A project completes when all its tasks are approved.

## Checks

```
cd backend && npm test
cd frontend && npx eslint . && npm run build
```

The backend tests run against an in-memory MongoDB, which is a large download the first time.
