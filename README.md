# DevPulse - Deployment & Incident Tracker

A full-stack MERN application for recording software deployments across environments, tracking their health, and documenting incidents. Built as the technical assessment for the Software Developer Intern role at Frigga Cloud Labs.

> **Scope note:** DevPulse is a deployment **record-keeping** application. It does not monitor infrastructure, execute deployments, connect to Kubernetes, or run CI/CD pipelines. Health values are entered by users, not detected automatically.

---

## 1. Problem Statement

Small and medium-sized engineering teams deploy microservices to several environments (development, staging, production). Without a central record, teams struggle to answer:

- Which version of a service was deployed most recently?
- Who deployed it, and to which environment?
- Is the service currently healthy or degraded?
- Was a bad deployment rolled back, and why?

Scattered chat messages make deployment tracking and incident investigation slow and error-prone.

## 2. Project Overview

DevPulse provides one dashboard where teams log deployments, update their health, read the deployment history, and review incident explanations.

**Key business rule:** the *current* health of a service is determined by its **latest deployment in each environment**. For example, if `payment` v1.0 was Healthy, v1.1 was Degraded, and v1.2 is Healthy in `prod`, the current prod health is Healthy. The earlier Degraded record stays visible in the history.

This is implemented in the backend with a MongoDB aggregation (sort by newest, group by service + environment, take the first status).

## 3. Features

| # | Feature | Description |
|---|---|---|
| 1 | Dashboard | Total deployments, production releases, active degraded services, total rollbacks, environment health, status distribution, recent activity. All values are calculated from MongoDB. |
| 2 | Log a deployment | Form with frontend and backend validation. Notes are mandatory when the status is Degraded or Rolled Back. |
| 3 | View, search, filter | Newest first. Search by service name or deployer; filter by environment and status; all combinable. Summary counts returned with results. |
| 4 | Update status | Change status and notes. Notes required for Degraded and Rolled Back. The record is preserved. |
| 5 | Delete deployment | Confirmation prompt; the API returns 400 for malformed ids and 404 for unknown ids. |
| 6 | Deployment history | Table with service, version, environment, status, deployed by, timestamp and notes. |
| 7 | Incident tracking | Lists Degraded and Rolled Back deployments with explanation, date and deployer. |

Also included: loading states, empty states, error banners, success feedback, responsive layout.

### Screenshots

**Dashboard overview** - metrics calculated from MongoDB, environment health, status distribution and recent activity.

<!-- SCREENSHOT 1: Dashboard with 3 deployments, Active Degraded Services = 0 (save as docs/screenshots/dashboard.png) -->
![Dashboard](docs/screenshots/dashboard.png)

**Latest deployment rule, step 1** - a newer Degraded deployment (payment v1.3) makes *Active Degraded Services* = 1 and prod health shows Degraded.

<!-- SCREENSHOT 2: Dashboard with 4 deployments, Active Degraded Services = 1 (save as docs/screenshots/dashboard-degraded.png) -->
![Dashboard with a degraded service](docs/screenshots/dashboard-degraded.png)

**Latest deployment rule, step 2** - a newer Healthy deployment (payment v1.4) brings *Active Degraded Services* back to 0, while the Degraded v1.3 record stays in the history.

<!-- SCREENSHOT 3: Dashboard with 5 deployments, Active Degraded Services = 0 (save as docs/screenshots/dashboard-recovered.png) -->
![Dashboard after recovery](docs/screenshots/dashboard-recovered.png)

**Incidents** - Degraded and Rolled Back deployments with explanation, date and deployer.

<!-- SCREENSHOT 4: Incidents page (save as docs/screenshots/incidents.png) -->
![Incidents](docs/screenshots/incidents.png)

## 4. Technologies

| Layer | Technology |
|---|---|
| Database | MongoDB Atlas (free tier) |
| ODM | Mongoose |
| Backend | Node.js, Express 5 |
| Frontend | React (functional components and Hooks), Vite |
| HTTP client | Axios |
| Routing | React Router |
| Security / middleware | Helmet, CORS, Morgan, dotenv |
| Dev tooling | Nodemon, ESLint |
| AI development tool | Code0 (CodeZero AI IDE), VS Code extension by Frigga Labs |

## 5. Architecture

```
React (Vite)  --Axios-->  Express REST API  --Mongoose-->  MongoDB Atlas
  client/                    server/                         deployments collection
```

**Request flow:** a React page calls a function in `services/api.js` -> Axios sends an HTTP request -> an Express route forwards it to a controller -> the controller uses the Mongoose `Deployment` model -> MongoDB stores or returns the document -> the controller sends JSON back.

**Error flow:** controllers are `async` functions with no `try/catch`. Express 5 forwards rejected promises to the centralized `errorHandler` middleware, which maps Mongoose `ValidationError`, `CastError` and malformed JSON to HTTP 400, and anything else to a generic 500 (the real error is logged, not leaked).

**Validation:** done in both layers. The frontend gives fast feedback; the backend (Mongoose schema plus controller checks) is authoritative.

**Status update design:** PATCH loads the document with `findById`, sets the new values and calls `save()`, so the schema's validation hook always runs. (`findByIdAndUpdate` would skip it.) The endpoint also requires notes in the request itself for Degraded and Rolled Back, so a stale note from an earlier incident cannot satisfy the rule.

**Indexes:** `{ createdAt: -1 }` for newest-first listing, and `{ serviceName: 1, environment: 1, createdAt: -1 }` for the latest-per-service-per-environment query.

## 6. Folder Structure

```
DevPulse/
├── client/
│   ├── src/
│   │   ├── components/
│   │   │   ├── layout/        # Layout (sidebar + outlet)
│   │   │   ├── deployments/   # DeploymentForm
│   │   │   └── common/        # StatusBadge, Banner
│   │   ├── pages/             # DashboardPage, DeploymentsPage, IncidentsPage
│   │   ├── services/          # api.js (all Axios calls)
│   │   ├── utils/             # format.js
│   │   ├── App.jsx
│   │   ├── main.jsx
│   │   └── index.css
│   ├── .env.example
│   └── package.json
├── server/
│   ├── config/db.js
│   ├── models/Deployment.js
│   ├── controllers/deploymentController.js
│   ├── routes/deploymentRoutes.js
│   ├── middleware/
│   │   ├── errorHandler.js
│   │   └── notFound.js
│   ├── server.js
│   ├── .env.example
│   └── package.json
├── docs/screenshots/
├── .gitignore
└── README.md
```

## 7. Installation

**Prerequisites:** Node.js 18 or newer, npm, Git, and a MongoDB Atlas account (or a local MongoDB).

```bash
git clone https://github.com/Rishika2718/DevPulse.git
cd DevPulse

# Backend
cd server
npm install

# Frontend
cd ../client
npm install
```

## 8. Environment Setup

Copy the example files and fill in your own values. **Never commit `.env` files.**

**`server/.env`** (see `server/.env.example`):

```
PORT=5000
NODE_ENV=development
CLIENT_ORIGIN=http://localhost:5173
MONGODB_URI=your_mongodb_connection_string
```

**`client/.env`** (see `client/.env.example`):

```
VITE_API_URL=http://localhost:5000/api
```

**MongoDB Atlas setup:**
1. Create a free M0 cluster.
2. Under *Database Access*, create a user with read/write access.
3. Under *Network Access*, allow your IP (for development, `0.0.0.0/0` is the simplest option).
4. Copy the connection string, replace `<password>` with the user's password, and add the database name before the `?`, e.g. `.../devpulse?retryWrites=true&w=majority`.
5. URL-encode special characters in the password (for example `#` becomes `%23`).

## 9. Running the Application

Use two terminals.

```bash
# Terminal 1 - API on http://localhost:5000
cd server
npm run dev

# Terminal 2 - UI on http://localhost:5173
cd client
npm run dev
```

Open `http://localhost:5173`. The API health check is at `http://localhost:5000/api/health`.

## 10. API Documentation

Base URL: `http://localhost:5000/api`

### Deployment object

```json
{
  "_id": "6b1dcc11ec4b2a11d28959a0",
  "serviceName": "payment",
  "version": "1.1",
  "environment": "prod",
  "status": "Degraded",
  "deployedBy": "Rishika",
  "notes": "High latency",
  "createdAt": "2026-12-12T22:34:57.584Z",
  "updatedAt": "2026-12-12T22:34:57.584Z"
}
```

`environment` is one of `dev`, `staging`, `prod`. `status` is one of `Healthy`, `Degraded`, `Rolled Back`.

### Endpoints

| Method | Path | Description | Success |
|---|---|---|---|
| GET | `/health` | Service health check | 200 |
| POST | `/deployments` | Log a deployment | 201 |
| GET | `/deployments` | List deployments (newest first) with filters | 200 |
| GET | `/deployments/stats` | Dashboard metrics | 200 |
| PATCH | `/deployments/:id/status` | Update status and notes | 200 |
| DELETE | `/deployments/:id` | Delete a deployment | 200 |

### POST `/deployments`

Body:

```json
{
  "serviceName": "payment",
  "version": "1.1",
  "environment": "prod",
  "status": "Degraded",
  "deployedBy": "Rishika",
  "notes": "High latency"
}
```

`notes` is required when `status` is `Degraded` or `Rolled Back`. Returns `201` with the created document, or `400`:

```json
{ "message": "Validation failed", "errors": ["Notes are required when status is Degraded or Rolled Back"] }
```

### GET `/deployments`

Query parameters (all optional and combinable): `search` (matches `serviceName` or `deployedBy`, case-insensitive), `environment`, `status`.

```
GET /api/deployments?search=pay&environment=prod&status=Degraded
```

Response:

```json
{
  "summary": { "total": 1, "Healthy": 0, "Degraded": 1, "Rolled Back": 0 },
  "data": [ { "...deployment..." } ]
}
```

The search text is regex-escaped before use.

### GET `/deployments/stats`

Returns `totalDeployments`, `productionReleases`, `degradedServices`, `totalRollbacks`, `environmentHealth` (per environment, based on the latest deployment of each service), `recentActivity` (5 newest) and `statusDistribution`.

### PATCH `/deployments/:id/status`

Body: `{ "status": "Rolled Back", "notes": "Reverted after errors" }`. Notes are required for `Degraded` and `Rolled Back`.

### DELETE `/deployments/:id`

Returns `{ "message": "Deployment deleted successfully" }`.

### Status codes

| Code | Meaning |
|---|---|
| 200 | Successful retrieval, update or deletion |
| 201 | Successful creation |
| 400 | Invalid request (validation failure, malformed id, malformed JSON) |
| 404 | Resource or route not found |
| 500 | Unexpected server error (generic message) |

## 11. Testing

Testing was performed manually against the running API (PowerShell `Invoke-RestMethod`) and in the browser.

### API tests

| Test | Expected | Result |
|---|---|---|
| Create a Healthy deployment | 201 | Passed |
| Create Degraded without notes | 400 | Passed |
| Create Degraded with notes | 201 | Passed |
| Invalid environment (`qa`) | 400 | Passed |
| Malformed JSON body | 400 | Passed |
| Empty request body | 400 listing missing fields | Passed |
| List, filter by environment/status, search | 200 with correct summary | Passed |
| Search containing regex characters (`(`) | No crash, empty result | Passed |
| PATCH Degraded to Healthy | 200 | Passed |
| PATCH to Rolled Back without notes | 400 | Passed |
| PATCH or DELETE with malformed id (`abc`) | 400 | Passed |
| PATCH or DELETE with unknown valid id | 404 | Passed |
| Stats: latest deployment determines current health | `degradedServices` changes with the newest record | Passed |

### UI checks

Empty form submission shows inline errors; Degraded without notes is blocked; create, filter, update and delete all update the table; a failed update shows the error inside the update panel.

<!-- TODO: add any further manual checks you ran (delete confirmation, backend-down message, responsive layout) -->

### Not covered

Automated tests (Jest/Supertest) have not been written. A MongoDB connection failure causes the server to log the error and exit at startup; this was observed during development (invalid scheme, DNS and authentication errors) but not covered by a formal test.

### Running the checks yourself

Start the API, then for example:

```powershell
Invoke-RestMethod -Method Post -Uri http://localhost:5000/api/deployments -ContentType "application/json" -Body '{"serviceName":"payment","version":"1.0","environment":"prod","status":"Healthy","deployedBy":"Rishika"}'
Invoke-RestMethod "http://localhost:5000/api/deployments?search=pay&environment=prod"
Invoke-RestMethod "http://localhost:5000/api/deployments/stats"
```

## 12. Known Limitations

- Record-keeping only: no real monitoring, deployment execution, or CI/CD integration.
- No authentication or authorization; anyone who can reach the API can create, edit or delete records.
- `deployedBy` is a free-text field, not tied to a user account.
- Status updates overwrite the record rather than keeping a per-record audit trail. Deployment history is the list of separate deployment records.
- Delete is permanent and uses the browser's confirmation dialog.
- No pagination; the list endpoint returns all matching records.
- No automated test suite yet (see Testing).
- Atlas network access may be set to `0.0.0.0/0` for development; restrict it in any real deployment.
- <!-- TODO: if you kept the `dns.setServers` lines in server/server.js, mention that they are a local-network workaround for DNS SRV lookups and can be removed on networks where `mongodb+srv` resolves normally. -->

## 13. Code0 Development Activities

Code0 (CodeZero AI IDE, a VS Code extension by Frigga Labs) was used through its OpenRouter connection. The activities below record what actually happened, including where Code0 fell short.


### Activity 1 - Mongoose schema with conditional validation

- **Task:** Create the `Deployment` schema with an enum for `environment` and `status`, and make `notes` required only for Degraded and Rolled Back.
- **How Code0 assisted:** Create a Mongoose schema and model for a Deployment with serviceName, version, environment (dev/staging/prod), status (Healthy/Degraded/Rolled Back), deployedBy, and notes. Notes must be required when status is Degraded or Rolled Back. Add timestamps and trim string fields. Code0 read the project and created `server/models/Deployment.js` with the fields, enums, trimming, timestamps and a `pre('validate')` hook for the notes rule.
- **What I verified independently:** Checked the enums and the conditional rule. Found that the hook used a `next` callback, which can fail with newer Mongoose versions; trimming on enum fields was pointless; there was no default for `notes`; and no indexes. I rewrote the hook without `next`, added `default: ''` and two indexes, then ran a validation script covering five cases (healthy without notes, degraded without notes, blank notes, degraded with notes, invalid environment). All five behaved as expected.
- **Outcome:** Final schema in `server/models/Deployment.js`.

### Activity 2 - Controller, routes and error middleware (POST and GET)

- **Task:** Implement `POST /api/deployments`, `GET /api/deployments` with search, filters and summary counts, a 404 handler and a centralized error handler.
- **How Code0 assisted:**  In my Express 5 + Mongoose project, create server/controllers/deploymentController.js with two async handlers: createDeployment (POST, validates and saves a Deployment with serviceName, version, environment, status, deployedBy, notes) and getDeployments (GET, newest first, with optional query params search matching serviceName or deployedBy case-insensitively, environment, and status, all combinable; also return summary counts by status). Also create server/routes/deploymentRoutes.js, server/middleware/notFound.js and server/middleware/errorHandler.js that returns 400 for Mongoose ValidationError and CastError, and 500 otherwise. Use CommonJS. The model is in server/models/Deployment.js.

Code0 first produced a plan and waited for approval, then generated the controller, routes and both middleware files and wired them into `server.js`. Its first attempts to edit `server.js` failed several times; it then rewrote the file, and one rewrite used a wrong import path before it corrected it.
- **What I verified independently:** Reviewed regex escaping, sort order, field picking from `req.body`, the generic 500 response and middleware order. Found one bug: a POST with no body returned 500 because `req.body` is `undefined` in Express 5; fixed with `req.body || {}`. Tested creation, validation failures, malformed JSON, empty body, filtering, and a search of `(` (no crash).
- **Outcome:** Working create and list API, committed with the fix.

### Activity 3 - PATCH, DELETE and dashboard statistics

- **Task:** Status update (with notes rule), delete with id validation, and the stats endpoint using latest-per-service-per-environment logic.
- **How Code0 assisted:**
Approve nothing outside server/. In my Express 5 + Mongoose project, implement the plan for deployment CRUD in CommonJS, using the existing model at server/models/Deployment.js.

Create:

server/controllers/deploymentController.js with async handlers createDeployment and getDeployments.
createDeployment: pick only serviceName, version, environment, status, deployedBy, notes from req.body (do not pass the whole body), create the document, respond 201 with it.
getDeployments: optional query params search (case-insensitive match on serviceName OR deployedBy), environment, status, all combinable. Escape regex special characters in search before building the RegExp. Sort by createdAt descending. Respond 200 with { summary, data }, where summary is { total, Healthy, Degraded, 'Rolled Back' } computed for the filtered results, with all three statuses always present (zero if none).
server/routes/deploymentRoutes.js using express.Router(): GET / and POST /.
server/middleware/notFound.js: respond 404 with a JSON message.
server/middleware/errorHandler.js (4-argument Express error handler): 400 with a list of messages for Mongoose ValidationError, 400 for CastError, 400 for malformed JSON bodies (err.type === 'entity.parse.failed'), and otherwise 500 with a generic message that does not leak stack traces or internal error text (log the real error with console.error).
Update server/server.js: require the routes and both middleware, mount app.use('/api/deployments', deploymentRoutes) after the health-check route, then app.use(notFound) and app.use(errorHandler) after all routes. Do not remove the existing dns.setServers lines or connectDB startup logic.

Do not use try/catch in handlers (Express 5 forwards async errors). Do not touch .env or install packages. Do not run destructive commands.

 Code0 produced a detailed implementation plan that matched the requirements (`findById` + `save()`, `isValidObjectId` before queries, `/stats` before `/:id`, aggregation with `$sort` and `$group`/`$first`). The free OpenRouter request quota ran out before it could implement the plan.
- **What I verified independently:** I implemented the handlers myself, following that plan. Tested PATCH, malformed and unknown ids, and the stats logic (degraded count dropped to 0 after a newer Healthy deployment and rose to 1 after a newer Degraded one). Testing also revealed that PATCH to Rolled Back succeeded without new notes because an older note existed, so I added a check requiring notes in the PATCH request itself.
- **Outcome:** All three endpoints working and tested. Implementation written by me; Code0's contribution was the plan.

### Activity 4 - React deployment form

- **Task:** Build `DeploymentForm.jsx` with client-side validation.
- **How Code0 assisted:** 
In my Express 5 + Mongoose project (CommonJS), extend server/controllers/deploymentController.js and server/routes/deploymentRoutes.js. Do not touch .env, do not install packages, do not run destructive commands.

updateDeploymentStatus for PATCH /:id/status: validate the id with mongoose.isValidObjectId and return 400 if malformed; fetch with Deployment.findById and return 404 if not found; set status (and notes if provided) on the document and call save() so the schema's pre-validate hook enforces that notes are required for Degraded and Rolled Back; respond 200 with the updated document. Do not use findByIdAndUpdate.
deleteDeployment for DELETE /:id: 400 for a malformed id, 404 if not found, otherwise delete and respond 200 with a success message.
getDashboardStats for GET /stats: using MongoDB aggregation, compute the latest deployment per (serviceName, environment) by sorting on createdAt descending and grouping. Return { totalDeployments, productionReleases, degradedServices, totalRollbacks, environmentHealth, recentActivity, statusDistribution }. degradedServices counts only latest-per-service-per-environment records whose status is Degraded. totalRollbacks counts all records with status Rolled Back. environmentHealth has dev/staging/prod, each with Healthy/Degraded/Rolled Back counts based on latest records. recentActivity is the 5 newest deployments.
Register the routes, making sure GET /stats is declared before /:id routes.

 Code0 created the controlled form component with trimmed validation, a conditional notes rule, inline errors, a disabled submit button while submitting, and form reset after a successful submit.
- **What I verified independently:** Reviewed validation, label/input links and reset behavior. Added `noValidate` so the custom inline messages appear instead of browser popups, and a hint under Notes. The page re-throws submit errors so the form keeps its data when a save fails. Tested in the browser.
- **Outcome:** Form integrated into the Deployments page.

<!-- TODO (optional): Activity 5 - add only if you actually use Code0 for tests or refactoring, e.g. Jest/Supertest tests. Use the same four-part format. -->

### Reflection

Code0's output was a useful starting point but not production-ready: each activity needed review and fixes. The most valuable fixes came from running the code (the `req.body` bug, the stale-notes behavior), not from reading it.

## 14. Author

Rishika - [GitHub](https://github.com/Rishika2718)

Built for the Frigga Cloud Labs Software Developer Intern technical assessment.