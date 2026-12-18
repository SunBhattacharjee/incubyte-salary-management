# Prompts and AI usage

This project was built with **Claude Code** (Claude Opus 5.5) as a pair programmer, working in my local repository with access to the shell, the test suites and a browser. This file records what I asked for, what the AI did, where it went wrong or had to change course, and what I take away from it.

## How I split the work

Before involving the AI for code, I wrote a brief (kept outside the repo) with the requirements, evaluation criteria and a build plan. That brief held the decisions I wanted to own:

- **Stack:** Rails API + React (Vite) + PostgreSQL, matching the role and my day-to-day stack.
- **Data model:** `full_name, job_title, country, salary (decimal), currency, email (unique), department, employment_type, hired_on`.
- **The key design call:** store salary in local currency with a currency code, report insights per country, and **do not fake an FX conversion**.
- **Performance approach:** a paginated, searchable list that never returns all 10k rows; insights as SQL aggregates, not Ruby loops; seeding with `insert_all` in batches and a seeded RNG.
- **Indexes:** `(country)`, `(country, job_title)`, `(salary)`.
- **Process:** one commit per step, so the history shows how the work progressed.

## The prompt

A single build prompt drove the session, pointing at that brief:

> Read BRIEF.md in this folder first — full Incubyte take-home context, requirements, deliverables, evaluation criteria, and build plan (Rails 7 API + React/Vite + PostgreSQL). Build the complete Salary Management System per the brief, in this commit sequence: 1) scaffold + README skeleton, 2) Employee model/validations/indexes, 3) CRUD endpoints (paginated, searchable, filterable) + RSpec request specs, 4) seed script with first/last name files generating 10,000 employees via insert_all batches with seeded RNG, 5) insights endpoint (min/max/avg per country, avg per title per country, headcount + median per country, top-paying titles; SQL aggregates) + specs, 6) React UI (table, search/filters/pagination, add/edit/delete, insights panel), 7) README (setup, architecture, trade-offs, assumptions) + PROMPTS.md (prompts, AI assistance, reflections). Keep the design call: salary in local currency + currency code, per-country insights, no fake FX conversion. Init git, one commit per step so the process shows. Run tests and seed, verify end to end, tell me when ready to push and submit. Ask only if genuinely ambiguous — otherwise build it.

The prompt is deliberately specific about **what** and **in what order**, and about the one design decision I didn't want reinterpreted. It leaves the **how** to the AI, with a standing instruction to verify by running things rather than assuming.

## What the AI did, step by step

| Step | What the AI did | Decisions it made within my brief |
| ---- | --------------- | --------------------------------- |
| 1. Scaffold | Generated the Rails API (trimmed of mailers, jobs, Action Cable and so on) and the Vite React-TS app; wired up RSpec, FactoryBot, shoulda-matchers, Vitest and a Vite `/api` proxy. | Used the installed Rails 8 instead of the brief's Rails 7 (see corrections). Kept the private brief out of git. |
| 2. Model | Migration, `Employee` model and a `Country` lookup. | Made currency **derived from country** and validated, so per-country stats can't mix currencies. Replaced the planned `(country)` index with the composite index's leftmost prefix. Added a trigram index for "contains" search, plus DB check constraints. |
| 3. CRUD | Controllers, an `EmployeesQuery` object and a serializer, with 30+ request specs. | Capped `per_page` at 100, whitelisted sort columns, escaped LIKE wildcards, and added an `id` tie-breaker so pagination stays stable. |
| 4. Seed | Name files plus `EmployeeSeeder`. | Salary = country base (local currency) × title multiplier ± 20%, so insights show real structure. Wrote specs for count, determinism, validity and currency. |
| 5. Insights | `SalaryInsights` with `GROUP BY` and `PERCENTILE_CONT`, with specs on a hand-checkable dataset. | Proposed the **pay index** (salary ÷ country median) to rank "top-paying titles overall" without FX. |
| 6. UI | React components, typed API client, `useFetch` with abort; 23 Vitest tests. | Plain CSS, no UI kit. Kept the Employees page mounted so filters survive tab switches. |
| 7. Docs and CI | README, this file and a GitHub Actions workflow. | Measured real timings and checked query plans before writing the performance section. |

At each step the AI ran the relevant tests, RuboCop and the TypeScript build before committing. It also drove the running app in a browser to check search, filters, create, edit, delete and insights against the real API and the seeded data.

## Where it was corrected or changed course

These are the moments that most shaped the code. Most were caught by tests, tooling or by actually using the app, not by reading the code.

1. **Rails 7 → 8.0 → 8.1.** The brief said Rails 7; the machine had Rails 8, which the AI used. Brakeman then flagged **Rails 8.0 as end-of-life**, so it upgraded to 8.1 in a separate commit.
2. **A `json` gem incompatibility.** On Rails 8.0, every JSON response crashed (`unknown keyword: quirks_mode`) because the newly released `json` 3.x dropped an option Active Support 8.0 still passed. The AI pinned `json` to 2.x with a comment explaining why, and removed the pin once the Rails 8.1 upgrade made it unnecessary. Both commits are in the history.
3. **Currency derivation.** The first version set currency in a `before_validation` callback. Specs that save with `validate: false` (including shoulda's uniqueness matcher) then hit a `NOT NULL` violation. It moved the derivation into the `country=` writer, plus a validation that rejects a mismatched currency, so currency can never be out of step with country.
4. **Seed rounding.** The first rounding rule used the role's salary to pick the rounding step, so Indian support staff got ₹643,500 while everyone else in India was rounded to ₹10,000. It now keys off the country's base. Caught by inspecting the seeded data with SQL, not by a test.
5. **Stacked validation messages.** Browser testing of the form showed "can't be blank, is invalid" and "can't be blank, is not a supported country". The follow-up checks now skip blank values, so each empty field says exactly one thing, and a spec locks that in.
6. **A search that "didn't work".** Searching "priya sh" filtered to India returned nothing. Instead of "fixing" the search, the AI checked the API directly and confirmed that no such name combination exists in the random seed. The behaviour was correct.
7. **A visual that didn't earn its place.** An insights "spread" bar (median position between min and max) looked nearly identical for every country on the synthetic data, so it was removed rather than polished.
8. **A React lint warning.** oxlint flagged `setState` called synchronously inside an effect in `useFetch`. The hook was rewritten to derive `loading` from which request has settled, which is also simpler to reason about.
9. **A wrong test assumption.** An insights test expected `¥7,000,000` to appear once, but a one-person country shows it as min, median, average and max. The test now asserts the whole row.

## Reflections

- **Owning the decisions made the AI faster, not slower.** The brief fixed the data model, the currency decision and the commit plan, so the session spent its time on execution rather than re-debating architecture. The most valuable AI contribution beyond typing speed was design work *inside* those constraints, such as deriving currency from country and the pay index for cross-country ranking. Those were judgment calls I'd defend in review, but I wouldn't have wanted the AI making them without a frame.
- **Verification is where AI-written code becomes trustworthy.** Nearly every correction above came from running something: specs, Brakeman, the browser, SQL against the seeded data. The bugs were the plausible kind (a callback that skips a code path, a rounding rule keyed off the wrong number) that read fine in a diff. Asking the AI to run and look, not just to write, was the most important instruction in the prompt.
- **Tooling catches what review doesn't.** The Rails end-of-life warning and the `json` incompatibility are environment problems, not logic problems. No amount of careful code reading would have found them; Brakeman and a failing request spec did.
- **Small commits kept the AI honest.** One commit per step meant each step had to stand on its own with passing tests, and the corrections show up as visible commits ("pin json", "upgrade to Rails 8.1") instead of disappearing into a single final diff.
- **What I'd do differently:** start from the exact framework version I intend to ship (I'd have gone straight to Rails 8.1), and write the hand-checkable insights dataset before the query, as a true test-first step. The insights specs were written alongside the query rather than strictly first.
