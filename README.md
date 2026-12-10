# Hour Wise

Hour Wise (formerly Life Tracker) is a free app for tracking your work: your part-time jobs and mini-jobs, every shift, what you have earned so far and what is still to come. It warns you before your planned mini-job earnings pass the monthly limit, keeps track of paid vacation, and works well on a phone.

The project stays focused on work, shifts and earnings. Fitness, nutrition and personal finance tracking were planned in the early versions, but they are no longer part of this project.

**Live demo:** [hour-wise.vercel.app](https://hour-wise.vercel.app). Use the **Try the demo** button to explore the app without creating an account.

## Why this project exists

I built this project for two reasons.

First, I want to use it myself. I want one place for my jobs, my shifts and my pay instead of spreadsheets, notes and several different apps.

Second, this project is part of my software engineering portfolio. My other public projects use older tools like plain HTML, CSS, and Bootstrap. They do not show my experience with React, Node.js, Docker, or CI/CD pipelines. This project is built with those tools from the start. It also follows real industry practices, like automated testing, pull request reviews, and accessibility standards.

## What is in version 1

Version 1 only had two features, but they were built properly:

- User authentication, including signup, login, and secure sessions
- A dashboard that showed the logged in user's profile. Its placeholder cards for features that were planned for later (fitness, nutrition and finance) have since been removed, together with those plans

## Version 1.1: Work and schedule

Version 1.1 is the first real tracking module. It lets me track hours and earnings across my jobs:

- Jobs, each with an hourly rate and a type (part-time or mini-job)
- Shifts for a job, with a date, start and end time, a break, and optional notes. They are shown in two lists: upcoming shifts and history
- A weekly and monthly summary that shows what I have earned so far next to what I have planned
- A mini-job warning that shows when my planned mini-job earnings for a month go over the limit of the year (556 euros in 2025, 603 in 2026, 633 in 2027). It never blocks me from adding more shifts

## Versions 1.2 to 1.5: Password reset, redesign, demo, and paid vacation

These versions round out the work module and make the app easier to try and to use. The release tags mark the steps: 1.3 is the full redesign with phone layouts and a bottom navigation, 1.4 is the landing page, the demo and the redesigned sign-in pages, and 1.5 is paid vacation.

- **Paid vacation.** Each job can have a yearly vacation entitlement and carry-over hours from last year. I can add paid leave over a date range, counted only on the weekdays I choose and at a set number of minutes per day. A balance card and a year strip show how much vacation is left, and paid leave counts toward the weekly and monthly summary
- **Password reset.** Forgot-password and reset-password pages send a single-use, expiring reset link by email (Brevo). Only a hash of the token is stored, and changing a password signs out older sessions
- **Try the demo.** A button on the landing page opens the full app with sample data and no signup. The demo runs on an in-memory API in the browser that mirrors the real API's paths, response shapes, validation, and errors, so the pages cannot tell the difference
- **Landing page.** A public home page with a hero, how it works, a feature grid, a mini-job spotlight, and a phone showcase
- **Redesigned dashboard.** A next-up shift card, a week-at-a-glance card, a vacation card, and set-up steps for new users
- **Mobile-first interface.** A bottom tab bar and bottom-sheet dialogs on phones, a compact week agenda for shifts, and a card or table summary depending on screen size
- **Smoother shift entry.** The shift dialog shows a live summary of hours and earnings and remembers the last job used. Overnight shifts are supported
- **Job colours.** Each job gets its own colour and monogram, so it is easy to tell jobs apart in lists and in the earnings share bar
- **Better loading states.** Skeleton loaders, toast messages, and a notice that explains the wait when the free-tier server is waking up

## Version 1.6: A friendlier interface

Version 1.6 is a pass over every page, so that a visitor never has to guess what a screen is for. It changes wording and layout, not the data or the API.

- **One set of words.** Money is called "earned so far" (finished shifts), "still to come" (shifts that have not finished yet) and "total planned" (the two together) on every page. The three words live in one file, so renaming them is a one-line change. Earned so far plus still to come always equals total planned
- **Dashboard.** A "This week" card with those three figures, a "Coming up" card with today's shifts and the next two, and a vacation card that says how much is taken and what is planned. The floating Add button is gone: Add shift and Add job stay in the page header, also on a phone
- **Shifts.** One switch for Upcoming, History and Week. Rows open when pressed: Edit on a computer, and a bottom sheet with Edit, Delete and Cancel on a phone. Times read "18:00 to 00:00 (next day)", and job-type badges are gone from the rows
- **Week view.** A summary strip, a Today button, a calendar board with a big date number per day and shift blocks tinted in the job colour, "+ Add" on an empty day that opens the form on that day, and on a phone a seven-day strip that jumps to a day
- **Jobs.** A whole job card opens the job, with a "›" to show it. The job's page starts with three cards: the pay rate (with the next raise and the rate history behind "Manage rates"), this month against the mini-job limit, and the paid vacation left. Below them are the job's shifts, with an Add shift button. Edit is on the page and Delete is in its "⋯" menu
- **Summary.** It opens with one sentence ("You have earned €X of €Y planned") and a bar, then the three figures. The "where your earnings come from" bar only shows when two or more jobs have earned something, and the cards and table switch is a small "View as table" link
- **Consistent money.** Totals are rounded once per job, the same way on Shifts, the Dashboard and the Summary, so they agree to the cent
- **App footer.** Every signed-in page has a footer that stays at the bottom of the screen
- **Polish.** A job's colour appears only on the left edge of a card, a 3px keyboard focus ring, a small press effect on buttons and cards, about 150 ms of motion that stops for visitors who ask for reduced motion, and automated contrast checks for the colours used in the week view

## Version 1.7: pay rate history

A job keeps a history of hourly rates, each valid from a date, so a raise only changes the days from its start date on.

- **Pay rate section.** On a job's page, "Raise from a date" adds a rate (for example 13.90 until the end of 2026, 14.60 from 1 January 2027). A rate can be edited or deleted; the first rate always applies from the start and cannot be moved or deleted. A start date in the past shows a warning, because days that already passed are re-priced
- **Priced by date.** A shift uses the rate on its start date and each day of paid leave uses the rate on that day. Totals add up exact amounts per job and round once, so Shifts, the Dashboard and the Summary still agree to the cent
- **Edit job.** The edit form no longer changes the rate; use the Pay rate section

## Hour Wise: new name, logo and address

The app was called Life Tracker until version 1.6. It is now Hour Wise, because the app is about work, shifts and earnings and the old name no longer said that.

- **Name.** Defined once in `frontend/src/lib/app-name.ts` (and `backend/src/lib/app-name.ts` for the emails). A test keeps the page title and the backend wording equal to it
- **Logo.** A time ring that is part filled, around a euro sign: the hours worked and what they earn. The in-app mark, the favicon and the phone home-screen icon are drawn from the same shapes, and a test keeps them in step
- **Address.** The live site is `hour-wise.vercel.app`. The old address, `lifetracker-md.vercel.app`, stays attached to the project and redirects to the new one, keeping the page and the query string (see `frontend/vercel.json`). Old links, bookmarks and password-reset emails still work. People signed in on the old address sign in once more on the new one, because the login cookie belongs to the address

## Scope

Hour Wise is a work and earnings app. These ideas were part of the early plan and are no longer part of the project:

- Fitness and workout tracking
- Nutrition and protein tracking
- Personal finance tracking

## Screenshots

<!-- screenshots here, e.g.: -->
<!-- ![Login page](docs/screenshots/login.png) -->
<!-- ![Dashboard](docs/screenshots/dashboard.png) -->

_Screenshots coming soon._

## Tech stack

| Layer        | Choice                                                                           |
| ------------ | -------------------------------------------------------------------------------- |
| Frontend     | React, TypeScript, Vite, Tailwind CSS, React Router, Zustand                     |
| Backend      | Node.js, Express, TypeScript                                                     |
| Database     | PostgreSQL, Prisma                                                               |
| Auth         | JWT (short-lived access token in memory, httpOnly refresh cookie), bcrypt        |
| Validation   | Zod (every API request body and query)                                           |
| Email        | Brevo (password reset emails)                                                    |
| Security     | Helmet, CORS allowlist, rate limiting on auth routes                             |
| Containers   | Docker, Docker Compose                                                           |
| CI           | GitHub Actions (lint, typecheck, test, build on every PR; required before merge) |
| Testing      | Vitest, Testing Library, Supertest, jest-axe (accessibility)                     |
| Code quality | ESLint, Prettier, Husky                                                          |
| Hosting      | Vercel (frontend), Render (backend), Neon (database)                             |

## Architecture

```mermaid
flowchart LR
    Browser -->|HTTPS| Vercel["Vercel — React SPA"]
    Vercel -->|"/api/* rewrite"| Render["Render — Express API"]
    Render -->|Prisma| Neon[("Neon — PostgreSQL")]
```

The frontend and backend are deployed on different domains. Browser requests to `/api/*` are transparently proxied through Vercel to the Render backend, so the browser always talks to a single origin — this avoids third-party cookie blocking on the httpOnly refresh-token cookie, which modern browsers restrict across genuinely different domains.

Locally, `docker-compose.yml` runs both apps plus a Postgres container on the same machine, talking directly to each other over the compose network — no proxy needed there since everything is same-origin (`localhost`) already.

See [`docs/auth-design.md`](docs/auth-design.md) for the reasoning behind the token storage and refresh strategy.

## Project layout

This repository has two main folders: `backend` and `frontend`. Each one is its own separate project with its own `package.json`.

I chose not to use workspace tooling, like pnpm workspaces or a monorepo tool. A plain two-folder repo is simpler to set up and easier to understand. It also fits the time I have for this project. If the project grows a lot in the future, I may switch to workspace tooling then.

## Running this locally

You need Docker installed. You do not need Node or PostgreSQL installed on your own machine, since Docker runs both for you.

1. Clone the repository.
2. Copy `backend/.env.example` to `backend/.env`, and `frontend/.env.example` to `frontend/.env`.
3. From the repository root, run:
   ```
   docker compose up --build
   ```
4. The first time you run this, the database exists but has no tables yet. In a separate terminal, run the first migration:
   ```
   cd backend
   npx prisma migrate dev
   ```
5. Open `http://localhost:5173` for the frontend, and `http://localhost:4000` for the backend.

If you add a new npm dependency to either app while the containers are already running, a plain restart is not enough — Docker keeps each app's `node_modules` in its own anonymous volume, separate from your local files. Rebuild that service with a fresh volume instead:

```
docker compose up -d --build -V <service>
```

## Running tests

Backend tests use Vitest, including integration tests against a real (test-only) database:

```
cd backend
npm run test
```

Frontend tests use Vitest and Testing Library, including automated accessibility checks (jest-axe) on the pages and their dialogs, and contrast checks on the design colours:

```
cd frontend
npm run test
```

## Accessibility

This project targets WCAG 2.1 AA. Concretely, that means:

- Every form field has a real label, and validation errors are announced to screen readers (`role="alert"`, `aria-describedby`)
- Every text/background color pair meets the 4.5:1 AA contrast ratio
- All interactive elements have a visible keyboard focus indicator
- A skip-to-content link lets keyboard users bypass repeated navigation
- Heading levels are sequential (no skipped levels) on every page
- Automated accessibility tests (jest-axe) run in CI on every pull request, so a regression here fails the build, not just a one-time manual check

## Development workflow

Work happens on a `feature/*` branch, gets reviewed via a pull request into `staging`, and is periodically promoted to `main` the same way. GitHub Actions runs lint, typecheck, test, and build on every pull request, and branch protection on `main` requires all of them to pass before a merge is even possible. Both `main` and `staging` auto-deploy: `main` to the live production URLs above, `staging` to preview deployments for review before promotion. Releases are tagged on `main` (for example `v1.6.0`).
