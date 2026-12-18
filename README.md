# Salary Management System

A web application for an HR Manager to manage salary data for 10,000 employees across ten countries, and to answer the question *"how does this organisation pay people?"*

- **Employees:** add, view, edit and delete employees. The list is paginated and supports name search, filters (country, job title, department, employment type) and sorting.
- **Insights:** min / max / average / median salary and headcount per country; average salary per job title within each country; the top-paying job titles across the organisation.
- **Seed data:** 10,000 realistic employees, built from first-name and last-name files, in under a second.

| Layer    | Choice                                                 |
| -------- | ------------------------------------------------------ |
| API      | Ruby on Rails 8.1 (API mode), Ruby 3.4                 |
| Database | PostgreSQL (uses `pg_trgm` and `PERCENTILE_CONT`)      |
| Frontend | React 19 + TypeScript, built with Vite                 |
| Tests    | RSpec (71 specs) · Vitest + Testing Library (23 tests) |
| CI       | GitHub Actions: RuboCop, RSpec, oxlint, Vitest, build  |

---

## Setup

**Prerequisites:** Ruby 3.4, Node 20+, PostgreSQL 14+ running locally.

The database connection uses the standard `PG*` environment variables (`PGHOST`, `PGUSER`, `PGPASSWORD`, `PGPORT`), so it works with Postgres.app, Homebrew or Docker without editing config. For example, with Docker:

```bash
docker run -d --name salary-pg -p 5432:5432 -e POSTGRES_PASSWORD=postgres postgres:17
export PGHOST=localhost PGUSER=postgres PGPASSWORD=postgres
```

### 1. API (port 3000)

```bash
cd backend
bundle install
bin/rails db:setup      # create databases, load schema, seed 10,000 employees
bin/rails server
```

### 2. Frontend (port 5173)

```bash
cd frontend
npm install
npm run dev
```

Open http://localhost:5173. Vite proxies `/api` to the Rails server, so no CORS setup is needed in development.

### Re-seeding

```bash
cd backend
bin/rails db:seed                  # replaces all employees with the same 10,000
SEED_COUNT=50000 bin/rails db:seed # any size
```

The seed is deterministic (fixed RNG seed), so every machine gets the same dataset. It refuses to run in production.

### Tests

```bash
cd backend && bundle exec rspec     # model, query, seeder and request specs
cd frontend && npm test             # component and unit tests
```

---

## API

All endpoints are under `/api/v1` and return JSON.

| Method | Path               | Purpose                                                                    |
| ------ | ------------------ | -------------------------------------------------------------------------- |
| GET    | `/employees`       | Paginated list. Params: `q`, `country`, `job_title`, `department`, `employment_type`, `sort`, `direction`, `page`, `per_page` (max 100) |
| GET    | `/employees/:id`   | One employee                                                               |
| POST   | `/employees`       | Create; body `{ "employee": { ... } }`                                     |
| PATCH  | `/employees/:id`   | Update                                                                     |
| DELETE | `/employees/:id`   | Delete (204)                                                               |
| GET    | `/insights`        | Summary, per-country stats, per-title-per-country stats, top-paying titles |
| GET    | `/lookups`         | Countries (with currency), job titles, departments, employment types       |

Errors are consistent: `422 { "errors": { "field": ["message"] } }`, `404 { "error": "Not found" }`, `400` for a missing payload.

---

## Architecture

```
frontend (React SPA)                         backend (Rails API)
┌──────────────────────────┐   /api/v1   ┌──────────────────────────────────────────┐
│ App ─┬─ EmployeesPage    │ ──────────▶ │ EmployeesController ─▶ EmployeesQuery    │
│      │   ├ EmployeeTable │             │                     ─▶ EmployeeSerializer│
│      │   ├ EmployeeForm  │             │ InsightsController  ─▶ SalaryInsights    │──▶ PostgreSQL
│      │   └ Pagination    │             │ LookupsController                        │
│      └─ InsightsPage     │             │ Employee (model) · Country (lookup)      │
│ api/client · useFetch    │             │ lib/EmployeeSeeder (db:seed)             │
└──────────────────────────┘             └──────────────────────────────────────────┘
```

**Backend.** Controllers stay thin: they parse params and render. Logic lives in small, separately tested objects:

- `EmployeesQuery` (`app/queries`): search, filters, whitelisted sorting and pagination for the list.
- `SalaryInsights` (`app/queries`): every insight as a SQL aggregate (`GROUP BY` with `MIN`, `MAX`, `AVG`, `PERCENTILE_CONT`). Ruby only reshapes the rows.
- `Employee`: validations and normalisation, mirrored by database constraints.
- `Country`: a plain Ruby lookup of supported countries and their payroll currencies.
- `EmployeeSeeder` (`lib`): generates the dataset; `db/seeds.rb` just calls it.

**Frontend.** No UI kit or state library, because the app doesn't need one. A typed `api/client` turns error responses into an `ApiError` that carries field errors. The `useFetch` hook aborts superseded requests, so a slow response for an old search can never overwrite a newer one. Filter state lives in `EmployeesPage`, which stays mounted while you look at Insights, so your filters survive the trip.

---

## Design decisions

### Salaries are stored in local currency, and insights are per country

Each employee's salary is stored in the currency they are paid in (`salary` plus an ISO 4217 `currency`), and the currency is **derived from the country**, not chosen by the client. That guarantees one currency per country, so every per-country figure (min, max, average, median, per-title average) compares like with like.

I deliberately did **not** convert to a common currency. Exchange rates change daily, and a hard-coded rate table would make the numbers look precise while quietly being wrong. An HR manager comparing pay inside India wants rupees anyway.

### "Top-paying titles" without currency conversion

Ranking titles across the whole organisation needs a currency-free measure. I used a **pay index**: each salary is divided by the median salary of the employee's country, then averaged per title. A pay index of 1.5× means "earns 1.5 times a typical salary in their country". This answers "which roles do we pay most?" across currencies without inventing exchange rates.

### The database enforces the rules too

Validations give friendly errors. The schema backs them up with `NOT NULL` columns, a unique index on `email`, `CHECK (salary > 0)` and a 3-letter currency check, so bulk imports (like the seed's `insert_all`) or future scripts can't write bad data.

### Indexes chosen for the actual queries

| Index                              | Serves                                                                  |
| ---------------------------------- | ----------------------------------------------------------------------- |
| `(country, job_title)`             | Country filter, country + title filter, the grouped insights queries   |
| `salary`                           | Sorting by salary                                                       |
| GIN trigram on `full_name`         | "Contains" name search (`ILIKE '%priya%'`), which a B-tree can't serve |
| unique `email`                     | Identity and duplicate prevention                                       |

A separate index on `country` alone would be redundant, because the composite index serves it through its leftmost column. I confirmed with `EXPLAIN ANALYZE` that name search uses the trigram index and the country + title filter uses the composite index.

### Performance at 10,000 employees

The list endpoint never returns everything: `per_page` defaults to 25 and is capped at 100. Every list request is one indexed query plus a `COUNT`. Insights are four aggregate queries. Measured locally on the seeded dataset (development mode, median of 5 runs):

| Request                                   | Time    |
| ----------------------------------------- | ------- |
| `GET /employees` (page 1)                 | ~8 ms   |
| `GET /employees?country=India&job_title=…`| ~4 ms   |
| `GET /employees?q=priya&sort=salary`      | ~5 ms   |
| `GET /employees?page=400` (deep offset)   | ~16 ms  |
| `GET /insights`                           | ~28 ms  |
| `bin/rails db:seed` (10,000 rows)         | ~0.8 s  |

The seed uses `insert_all` in batches of 1,000, so it runs 10 `INSERT` statements instead of 10,000.

### Other choices

- **Rails API + React, not Hotwire.** Hotwire would ship faster as a single app. I chose a separate React SPA to mirror the stack I work in day to day and to keep a clean, versioned API boundary (`/api/v1`) that other clients could use.
- **Free-text job titles and departments,** with autocomplete from existing values. HR can add a new title without a code change. The cost is possible near-duplicates ("Sr. Engineer" vs "Senior Engineer").
- **Countries in code** (`Country`), not a table. Adding a country means setting up a new payroll currency, which is a deliberate change that belongs in code review.
- **Seeded RNG** for reproducible data and stable demos. Salaries come from a per-country base in local currency × a per-title multiplier ± 20%, so the insights show real patterns rather than noise.

---

## Trade-offs and what I'd do next

- **Offset pagination.** Simple, and it supports "jump to page N". It gets slower for very deep pages (page 400 is about 2× page 1). At 10k rows that's fine; at millions of rows I'd switch to keyset pagination.
- **Insights are computed on every request** (~28 ms). At much larger scale I'd cache them, invalidated on writes, or use a materialised view refreshed on change.
- **No authentication or authorisation.** The brief describes a single HR Manager. Salary data is sensitive, so real deployment needs auth, role-based access and audit logging first.
- **No salary history.** An update overwrites the salary. HR usually needs effective-dated history ("what did we pay them last year?"), which would be my first data-model extension: a `salary_changes` table.
- **Hard delete.** It's simple, but HR systems usually need soft delete or a termination date to keep records.
- **Part-time salaries are not pro-rated.** There is no FTE field, so part-time employees are included in averages at their actual salary.
- **Name search only** (not email), so the trigram index can serve it. A second trigram index would add email search cheaply if HR asked for it.

## Assumptions

- `salary` is **annual gross base salary** in the employee's local currency. Bonuses and equity are out of scope.
- Each country has **exactly one payroll currency** (the ten supported countries are in `app/models/country.rb`).
- **Email is the unique identifier** for an employee.
- A hire date cannot be in the future (offers not yet started are out of scope).
- The HR Manager is the only user, so there are no roles or permissions.
