# NatSet

A two-sided freelance marketplace. A client describes a goal and a budget, a local Ollama model splits it into priced tasks, and the client edits the plan before saving it. A freelancer claims the project and works through the tasks. The client sets the money for a task aside before it starts, then approves the work to release it, or sends it back.

Payments go through Razorpay in test mode, so no real money moves. Without Razorpay keys, approving a task only records its payout.

**Try it:** press "Try the demo" on the homepage or login page. It opens private sample projects without an account, lets you switch between the client and the freelancer, and is deleted after a day.

## Stack

- `frontend/`: React, Vite, Tailwind CSS, React Router
- `backend/`: Express, Mongoose, JWT, bcrypt
- MongoDB for storage
- Ollama (`llama2`) for task generation, or any hosted service with an OpenAI-style API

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
| `AI_BASE_URL` | backend | Any OpenAI-style API, default local Ollama at `http://localhost:11434/v1` |
| `AI_API_KEY` | backend | Key for a hosted AI service. Leave empty for Ollama |
| `AI_MODEL` | backend | Model that writes the plan, default `llama2` |
| `AI_TIMEOUT_MS` | backend | How long to wait for the model, default `180000` |
| `AI_PLANS_PER_USER` | backend | Plans per client per day with a hosted AI, default `5`. Questions about goals have their own count with the same limit |
| `AI_PLANS_PER_DAY` | backend | The same for the whole site, default `50`. Demos share half of it |
| `AI_CHECKS_PER_USER` | backend | Submission checks per person per day with a hosted AI, default `10` |
| `AI_CHECKS_PER_DAY` | backend | Submission checks per day for the whole site with a hosted AI, default `50`. `0` turns them off |
| `DEFAULT_TASKS` | backend | Tasks per plan when the client doesn't choose, default `5` |
| `MAX_TASKS` | backend | Most tasks allowed in a project, default `10` |
| `LOGIN_MAX_ATTEMPTS` | backend | Wrong passwords allowed per account and address, default `10` |
| `LOGIN_WINDOW_MINUTES` | backend | How long a blocked login waits, default `15` |
| `TRUST_PROXY` | backend | Number of proxies in front of the API, default `0`. Set it when hosting behind one |
| `PAGE_SIZE` | backend | Projects per page for freelancers, default `12` |
| `RAZORPAY_KEY_ID` | backend | Razorpay **test** key, starting with `rzp_test_`. Live keys are refused. Leave both keys empty to only record payouts |
| `RAZORPAY_KEY_SECRET` | backend | The secret that comes with that key |
| `PAYMENT_CURRENCY` | backend | Currency Razorpay charges in, default `INR`. Keep it the same as `VITE_CURRENCY` |
| `REVIEW_DAYS` | backend | Days a client has to review funded work, default `7` |
| `REVIEW_EXTRA_DAYS` | backend | Extra days a client can take once, default `3` |
| `VITE_API_URL` | frontend | API address. Defaults to `http://localhost:3001` in development and to the same site once built |
| `VITE_CURRENCY` | frontend | Currency code for prices, default `INR` |
| `VITE_LEARN_MORE_URL` | frontend | Where the homepage's Learn More button goes |

## Put it online for free

`render.yaml` hosts the whole site as one Render web service: the backend also serves the built frontend. Use only the free plans, and stop if a service asks for card details.

1. **Database:** create a free cluster on MongoDB Atlas and a database user with a long random password. Render has no fixed address on its free plan, so allow access from anywhere (`0.0.0.0/0`) under Network Access. Copy the connection string and put a database name such as `natset` before the `?`.
2. **AI key:** create an API key on Groq's free plan.
3. **Payments:** switch the Razorpay dashboard to Test Mode and generate a test key.
4. **Host:** on Render choose New > Blueprint, pick this repository, and enter `MONGO_CONN`, `AI_API_KEY`, `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET` when asked. `JWT_SECRET` is generated for you.

Enter the secrets only on Render, never in this repository. A free site sleeps after 15 minutes without visitors and takes about a minute to wake up.

## How a task moves

`not_started` → `in_progress` → `submitted` → `approved` or `rejected`

The client sets the money aside, the freelancer starts and submits, and the client approves or rejects with a note. The freelancer can resume a rejected task. A project completes when all its tasks are approved, and both sides can then review each other.

- A task with a price can only start once its money is held. The client can get it back until the task starts, and deleting a project refunds everything held.
- If the client doesn't review submitted work in 7 days, it is accepted and the money is released. The client can take 3 more days, once. The free server sleeps, so this happens the next time either person opens NatSet.
- When work is submitted, the AI compares the freelancer's note with the task and tells the client what is covered and what may be missing. It cannot open links and never approves or rejects anything.
- The client can delete a project nobody has claimed, unless it has paid tasks.
- Either side can end a claimed project. Paid tasks stay paid, held money stays with its task, and the rest reopen for another freelancer. The client must review submitted tasks first.
- The client and the current freelancer can message each other on the project page.
- Every step is listed under Activity on the project page, and each paid task has a receipt to print or save as a PDF.
- Reviews are 1 to 5 with an optional comment. Both stay hidden until each side has written one or 14 days pass, so neither can answer a bad review with another. Averages only count public reviews.
- A client can repeat an earlier project as a new plan, and a freelancer can save open projects for later.
- Before planning, a client can let the AI ask up to 3 questions about a vague goal.

## Checks

```
cd backend && npm test
cd frontend && npx eslint . && npm run build
```

The backend tests run against an in-memory MongoDB, which is a large download the first time.
