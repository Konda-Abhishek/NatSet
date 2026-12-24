# NatSet

A two-sided freelance marketplace. A client describes a goal and a budget, a local Ollama model splits it into priced tasks, and the client edits the plan before saving it. A freelancer claims the project and works through the tasks. The client approves or rejects each submission, and approving a task records its payout.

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
| `JWT_EXPIRES_IN` | backend | How long a login lasts, default `24h` |
| `PORT` | backend | API port, default `3001` |
| `CLIENT_URL` | backend | Frontend address allowed by CORS, default `http://localhost:5173` |
| `OLLAMA_URL` | backend | Ollama address, default `http://localhost:11434` |
| `OLLAMA_MODEL` | backend | Model that writes the plan, default `llama2` |
| `OLLAMA_TIMEOUT_MS` | backend | How long to wait for the model, default `180000` |
| `DEFAULT_TASKS` | backend | Tasks per plan when the client doesn't choose, default `5` |
| `MAX_TASKS` | backend | Most tasks allowed in a project, default `10` |
| `LOGIN_MAX_ATTEMPTS` | backend | Wrong passwords allowed per account and address, default `10` |
| `LOGIN_WINDOW_MINUTES` | backend | How long a blocked login waits, default `15` |
| `TRUST_PROXY` | backend | Number of proxies in front of the API, default `0`. Set it when hosting behind one |
| `PAGE_SIZE` | backend | Projects per page for freelancers, default `12` |
| `VITE_API_URL` | frontend | API address, default `http://localhost:3001` |
| `VITE_CURRENCY` | frontend | Currency code for prices, default `USD` |
| `VITE_LEARN_MORE_URL` | frontend | Where the homepage's Learn More button goes |

## How a task moves

`not_started` → `in_progress` → `submitted` → `approved` or `rejected`

The freelancer starts and submits, and the client approves or rejects with a note. The freelancer can resume a rejected task. A project completes when all its tasks are approved, and the client can then rate the freelancer.

- The client can delete a project nobody has claimed, unless it has paid tasks.
- Either side can end a claimed project. Paid tasks stay paid and the rest reopen for another freelancer. The client must review submitted tasks first.
- The client and the current freelancer can message each other on the project page.

## Checks

```
cd backend && npm test
cd frontend && npx eslint . && npm run build
```

The backend tests run against an in-memory MongoDB, which is a large download the first time.
