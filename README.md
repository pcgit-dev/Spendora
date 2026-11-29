# Spendora – Corporate Spend Approval System

Spendora is a web application for managing corporate spending requests. It helps employees request approval before spending money, managers review requests, and the finance team record invoices and payments.

This is the first working demo of the application. It uses sample company data and demo users. No real payments are processed.

## 1. Application links

| Component | Link |
| --- | --- |
| Web application | [Open Spendora](https://spendora-web.onrender.com/login) |
| Backend API | [Health check](https://spendora-api-tiwi.onrender.com/health) |
| Database connectivity | [Readiness check](https://spendora-api-tiwi.onrender.com/ready) |
| API documentation | [Swagger UI](https://spendora-api-tiwi.onrender.com/docs) (when enabled) |
| Source code | [GitHub repository](https://github.com/pcgit-dev/Spendora) (repository access required if private) |

The demo is hosted on Render and Supabase using free-tier services. The backend may take some time to respond after a period of inactivity. Demo login credentials are shared separately.

## 2. Business problem

In many companies, spending approvals are handled through emails, spreadsheets and manual follow-ups. This makes it difficult to know who needs to approve a request, whether spending was authorised, and whether an invoice has been paid.

Spendora brings these activities into one application. It provides a clear approval process and keeps a record of the main actions taken on each request.

## 3. Main features

- Login and role-based access control.
- Employee dashboard and personal spend request history.
- Spend request creation with amount, currency, category, supplier, justification and project or trip details.
- Approval preview before submitting a request.
- Sequential approval based on the request amount and category.
- Approval and rejection with decision history; a reason is required when rejecting.
- Finance workspace for approved requests, invoice matching and payment recording.
- Partial and full payment tracking.
- Audit history for important request, approval and finance actions.
- Responsive web interface for desktop and mobile browsers.

## 4. User roles

| Role | Demo user | What the user can do |
| --- | --- | --- |
| Employee | Priya Sharma – `priya@orvane.test` | Create and submit requests, view own requests and track their status. |
| Line Manager | John Becker – `john@orvane.test` | Review and approve or reject requests assigned to the manager. |
| Additional Approver | Nadia Frost – `nadia@orvane.test` | Review requests that require additional approval. |
| Finance | Tom Becker – `tom@orvane.test` | View approved requests, register invoices and record payments. |

Passwords are not included in this repository. Use the passwords shared for the hosted demo, or generate local demo passwords using the seed and password utilities.

## 5. Business workflow

The normal spending process is shown below.

```text
+-------------------------+
| Employee creates request|
+------------+------------+
             |
             v
+-------------------------+
| Submit spend request    |
+------------+------------+
             |
             v
+-------------------------+       Reject
| Line Manager review     |------------------+
+------------+------------+                  |
             | Approve                       v
             v                       +----------------+
      +--------------+               | Request        |
      | IT or large  |               | rejected       |
      | expenditure? |               +----------------+
      +------+-------+                       ^
             |                               |
     Yes     |          No                   | Reject
      +------+-----------+                   |
      v                  |                   |
+-------------------+    |                   |
| Additional review |------------------------+
| by Nadia          |    |
+---------+---------+    |
          | Approve      |
          v              v
      +----------------------+
      | Approved request     |
      +----------+-----------+
                 |
                 v
      +----------------------+
      | Finance registers    |
      | and matches invoice  |
      +----------+-----------+
                 |
                 v
      +----------------------+
      | Record payment       |
      | (partial or full)    |
      +----------------------+
```

### Approval rules used in the demo

- A line manager approval is always required.
- An additional approval from Nadia is required for IT expenditure or expenditure above USD 5,000 (using the USD equivalent for other currencies).
- The same person should not be asked to approve the same request twice.
- Approvals are processed in order. The next approver acts after the previous approval is completed.
- Rejected requests require a reason.
- Finance can process approved requests only.

The threshold and sample exchange rates are demo assumptions. They should be confirmed against the actual company spending policy before business use.

### Example

An employee submits a software purchase request for USD 8,000. John reviews it first. After John approves it, the request is sent to Nadia because it is an IT purchase and exceeds the demo approval threshold. After both approvals, Tom can register an invoice and record payment.

## 6. Technical architecture

The application uses a separate frontend, backend and PostgreSQL database. The frontend does not connect directly to the database.

```text
+------------------------------------------------+
| User                                           |
| Desktop / Mobile Browser                       |
+------------------------+-----------------------+
                         | HTTPS
                         v
+------------------------------------------------+
| React + TypeScript + Vite                      |
| Login, Dashboard, Requests, Approvals, Finance |
| Hosted on Render Static Site                   |
+------------------------+-----------------------+
                         | REST API / JWT
                         v
+------------------------------------------------+
| Python FastAPI Backend                         |
| Authentication, Validation, Business Rules,    |
| Approval Workflow, Finance and Audit           |
| Hosted on Render Web Service                   |
+------------------------+-----------------------+
                         | SQLAlchemy / Psycopg
                         | TLS (verify-full)
                         v
+------------------------------------------------+
| PostgreSQL Database                            |
| Hosted on Supabase                             |
| Users, Requests, Approvals, Invoices, Payments  |
+------------------------------------------------+
```

GitHub stores the source code. Render builds the frontend and backend from the `feature-dev` branch. Supabase hosts the PostgreSQL database. Alembic manages database schema changes.

### Technology stack

| Layer | Technology |
| --- | --- |
| Frontend | React, TypeScript, Vite |
| UI | Tailwind CSS, shadcn/ui |
| API client | Axios |
| Backend | Python 3.12, FastAPI, Uvicorn |
| Data access | SQLAlchemy, Psycopg |
| Database | PostgreSQL |
| Database migrations | Alembic |
| Authentication | JWT, Argon2 password hashing |
| Local database | Docker |
| Hosting | Render and Supabase |
| Version control | Git and GitHub |

## 7. Main application screens

| Screen | Purpose |
| --- | --- |
| Login | Authenticate a demo user. |
| Dashboard | View role-relevant information and request summaries. |
| My Requests | View and track personal spend requests. |
| Create Spend Request | Enter spending details, preview the approval route and submit. |
| Request Details | View request details, approval status and audit history. |
| Approvals | Review pending and completed approval tasks. |
| Finance | View approved spending, register invoices and record payments. |

## 8. Project structure

The repository contains both the frontend and backend in one project. The main folders are shown below; generated files and some supporting files are omitted.

```text
Spendora/
|
+-- backend/
|   +-- app/
|   |   +-- main.py              FastAPI application
|   |   +-- config.py            Application configuration
|   |   +-- database.py          Database connection
|   |   +-- auth_routes.py       Authentication endpoints
|   |   +-- seed.py              Sample data setup
|   |   +-- password.py          Demo password reset
|   |   +-- modules/
|   |       +-- master_data/     Users, categories, currencies, etc.
|   |       +-- spend/           Spend requests
|   |       +-- approvals/       Approval workflow
|   |       +-- finance/         Invoices and payments
|   |       +-- audit/           Audit-related functionality
|   +-- alembic/                 Database migration scripts
|   +-- certificates/           Public database CA certificate (if committed)
|   +-- tests/                   Backend tests
|   +-- cloud_db.py              Local cloud database command helper
|   +-- requirements.txt         Python dependencies
|   +-- .env.example             Sample backend settings
|
+-- frontend/
|   +-- src/
|   |   +-- api/                 API client and service calls
|   |   +-- features/            Feature-specific screens and logic
|   |   +-- ...                  Shared UI, layouts and routing
|   +-- package.json             Node.js dependencies and scripts
|   +-- package-lock.json        Locked dependencies
|   +-- .env.example             Sample frontend settings
|
+-- .gitignore                   Files excluded from Git
+-- README.md                    Project documentation
```

## 9. Database design

The database separates master data, request information, approvals and finance records.

```text
+---------------+        +------------------+
| Departments   |------->| Users            |
+---------------+        +---------+--------+
                                   | creates
                                   v
+---------------+        +------------------+
| Master data   |------->| Spend Requests   |
| Categories    |        +--+-----+-----+---+
| Projects      |           |     |     |
| Trips         |           |     |     +------> Audit Events
| Currencies    |           |     |
+---------------+           |     +------------> Invoices
                            |                        |
                            v                        v
                    Request Versions              Payments
                            |
                            v
                     Approval Tasks <--------- Users (approvers)
```

This is a simplified diagram showing the main business relationships, not a complete database schema. Approval policies are stored separately and used when building the approval route.

Main application tables: `departments`, `users`, `categories`, `currencies`, `projects`, `trips`, `approval_policies`, `spend_requests`, `request_versions`, `approval_tasks`, `audit_events`, `invoices` and `payments`.

## 10. Run the application locally

### Prerequisites

- Git
- Python 3.12 (the project was prepared with Python 3.12.10)
- Node.js compatible with the project's Vite version and npm
- Docker Desktop for the local PostgreSQL database

The commands below are for Windows CMD. Run them from the specified folders.

### 10.1 Clone the repository

```cmd
git clone -b feature-dev https://github.com/pcgit-dev/Spendora.git
cd Spendora
```

### 10.2 Set up the backend

```cmd
cd backend
python -m venv .venv
.venv\Scripts\activate.bat
python -m pip install -r requirements.txt
copy .env.example .env
```

Update `.env` with your local database and application settings. For example:

```dotenv
APP_ENV=development
POSTGRES_PASSWORD=YOUR_LOCAL_DATABASE_PASSWORD
DATABASE_URL=postgresql+psycopg://spendora:YOUR_LOCAL_DATABASE_PASSWORD@127.0.0.1:5433/spendora
JWT_SECRET=YOUR_RANDOM_SECRET_AT_LEAST_32_CHARACTERS
ACCESS_TOKEN_EXPIRE_MINUTES=60
CORS_ORIGINS=["http://localhost:5173","http://127.0.0.1:5173"]
ENABLE_API_DOCS=true
```

Use your own local password and a random JWT secret. URL-encode special characters in the database password when adding it to `DATABASE_URL`. Do not commit `.env`.

Generate a random JWT secret locally:

```cmd
python -c "import secrets; print(secrets.token_hex(32))"
```

Start Docker Desktop, then run the following from the folder containing the project's Docker Compose file (normally `backend`):

```cmd
docker compose up -d
```

The local database is expected to use port `5433`. Check the Compose file if your database settings differ.

Create the database tables and insert demo data:

```cmd
python -m alembic upgrade head
python -m app.seed
```

Keep any generated demo passwords private. To reset a demo user password, run:

```cmd
python -m app.password
```

Start the backend:

```cmd
python -m uvicorn app.main:app --host 127.0.0.1 --port 8000
```

Local backend links:

- Health: http://127.0.0.1:8000/health
- Database readiness: http://127.0.0.1:8000/ready
- Swagger: http://127.0.0.1:8000/docs

### 10.3 Set up the frontend

Open a second CMD terminal from the project root:

```cmd
cd frontend
npm ci
```

Create a file named `.env.local` under `frontend` with this value:

```dotenv
VITE_API_BASE_URL=http://127.0.0.1:8000/api/v1
```

Start the frontend:

```cmd
npm run dev
```

Open http://localhost:5173/login (or the local URL shown by Vite).

### 10.4 Build and test

From the frontend directory:

```cmd
npm run build
npm run lint
```

From the backend directory, with the virtual environment active and local test dependencies installed:

```cmd
python -m pytest -v
```

Run database-related tests against a local test database, not the hosted demo database.

## 11. API overview

The main application APIs use the prefix `/api/v1`. Health endpoints are outside this prefix.

| Method | Endpoint | Purpose |
| --- | --- | --- |
| GET | `/health` | Check if the backend is running. |
| GET | `/ready` | Check database connectivity. |
| POST | `/api/v1/auth/login` | Authenticate and obtain an access token. |
| GET | `/api/v1/auth/me` | Get the logged-in user's details. |
| POST | `/api/v1/approvals/{task_id}/decision` | Submit an approval or rejection decision. |
| GET | `/api/v1/finance/approved-requests` | List approved requests for finance. |
| GET | `/api/v1/finance/requests/{id}/summary` | View finance summary. |
| GET / POST | `/api/v1/finance/requests/{id}/invoices` | List or register invoices. |
| GET / POST | `/api/v1/finance/invoices/{id}/payments` | List or record payments. |

Other APIs support master data, request preview, request submission, request details and history. Refer to Swagger for the full list and the exact request and response formats.

## 12. Cloud deployment

```text
                    GitHub (feature-dev)
                       /           \
                      /             \
                     v               v
             Render Static Site   Render Web Service
             React Frontend       FastAPI Backend
                     |               |
                     +---- HTTPS --->+
                                     |
                                     | TLS
                                     v
                              Supabase PostgreSQL
```

### Backend – Render Web Service

| Setting | Value |
| --- | --- |
| Branch | `feature-dev` |
| Root directory | `backend` |
| Runtime | Python |
| Build command | `pip install -r requirements.txt` |
| Start command | `python -m uvicorn app.main:app --host 0.0.0.0 --port $PORT --workers 1` |
| Health check path | `/ready` |

Main backend environment variables:

| Variable | Value / purpose |
| --- | --- |
| `APP_ENV` | `production` |
| `PYTHON_VERSION` | `3.12.10` |
| `DATABASE_URL` | Supabase connection URL with TLS certificate verification. Store in Render, not Git. |
| `JWT_SECRET` | Dedicated random secret for the hosted backend. |
| `ACCESS_TOKEN_EXPIRE_MINUTES` | `60` |
| `CORS_ORIGINS` | `["https://spendora-web.onrender.com"]` |
| `ENABLE_API_DOCS` | `true` for demo API documentation, or `false` to disable it. |

Use the Supabase session pooler connection and `sslmode=verify-full`. The certificate path must refer to a file available on Render (for example, a public CA certificate in the repository or a Render secret file). Do not use a Windows file path on Render.

Database migrations and demo seeding are performed separately from the web application startup. The local `cloud_db.py` helper can run those commands against the configured cloud database without replacing the local `.env` file.

### Frontend – Render Static Site

| Setting | Value |
| --- | --- |
| Branch | `feature-dev` |
| Root directory | `frontend` |
| Build command | `npm ci && npm run build` (recommended for repeatable builds) |
| Publish directory | `dist` |
| Environment variable | `VITE_API_BASE_URL=https://spendora-api-tiwi.onrender.com/api/v1` |

The initial successful frontend deployment used `npm install && npm run build`. Both approaches build the static application; `npm ci` is preferred when the lockfile is committed.

Add a rewrite rule in Render so that React Router can handle page refreshes and direct links:

| Source | Destination | Action |
| --- | --- | --- |
| `/*` | `/index.html` | Rewrite |

Only public frontend settings belong in Vite environment variables. Never place database passwords or JWT secrets in frontend settings.

## 13. Security and audit

The demo includes the following basic controls:

- Password hashing and JWT-based authentication.
- Backend role and request access checks.
- Login rate limiting for the single backend process.
- HTTPS for browser-to-API communication.
- Verified TLS connection from the backend to Supabase.
- CORS restricted to the configured frontend origin.
- Separate local and hosted environment settings.
- Audit records for important business actions.

The current demo uses the database administrator account for backend connectivity. A restricted database runtime account is planned before real business use. Corporate SSO, stronger operational security controls, backup and recovery testing, and a production security review are also required before production use.

## 14. Assumptions and current limitations

The first version is based on the assignment requirements and working assumptions while further business clarification is pending.

- USD 5,000 is the assumed additional approval threshold; the final delegation of authority policy is not yet confirmed.
- Exchange rates, users, departments and suppliers are sample data.
- Invoice matching uses basic business checks. It is not an accounting system integration.
- Payments are recorded for tracking only; the application does not transfer money.
- Quote and invoice file names can be recorded, but full document upload and storage are not included in the initial demo.
- Corporate SSO, temporary delegation, Teams/email notifications, request amendments with re-approval, advanced department/project reporting and AI invoice processing are future enhancements.
- Free hosting has resource and availability limits. It does not provide a production uptime guarantee.

## 15. Suggested demo walkthrough

Use this checklist to validate the hosted application before presenting it.

- [ ] Log in as Priya and create a request for an IT purchase of USD 8,000.
- [ ] Check the approval preview and submit the request.
- [ ] Log in as John and approve the request.
- [ ] Log in as Nadia and complete the additional approval.
- [ ] Log in as Tom and open the approved request in Finance.
- [ ] Register a matching invoice and record a partial or full payment.
- [ ] Verify the request status, invoice status and audit history.
- [ ] Test a rejection with a reason and check that a user cannot act on an unauthorised request.
- [ ] Refresh a frontend route and confirm that the application loads correctly.

Deployment of the frontend and backend has completed, and the backend readiness check has confirmed database connectivity. The checklist above is intended for end-to-end business validation; it is not a claim that every test has already passed.

## 16. Next steps

- Confirm the final business approval policy with the stakeholder.
- Add temporary approval delegation and notifications.
- Support request amendments and re-approval when spending increases.
- Add document uploads and improve reporting.
- Introduce corporate SSO and a restricted runtime database user.
- Improve automated tests, monitoring and production deployment controls.
- Explore AI-assisted invoice extraction and matching.

## 17. Project status

Spendora is an initial working application developed for a corporate spend approval assignment. It demonstrates the main spending approval lifecycle with a cloud-hosted frontend, backend and database. Further improvements can be made after stakeholder feedback and business policy confirmation.
