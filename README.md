# Sweety - Blood Glucose Tracker

Sweety is a beginner-friendly full-stack app for recording blood glucose readings and viewing daily and monthly reports.

## Stack

- React, Vite, JavaScript, CSS, Axios
- Node.js, Express
- PostgreSQL
- bcrypt and JWT

## Prerequisites

- Node.js 18 or newer
- PostgreSQL 13 or newer
- npm

## Database setup

1. Create a database:
   ```sql
   CREATE DATABASE sweety;
   ```
2. Copy `.env.example` to `.env` in the project root and update `DATABASE_URL` and `JWT_SECRET`.
3. Initialize tables:
   ```bash
   cd server
   npm install
   npm run init-db
   npm run seed
   ```

The seed account is `demo@sweety.com` with password `demo123`. Change or remove seed credentials before real use.

## Run the app

Backend:
```bash
cd server
npm install
npm run dev
```

Frontend:
```bash
cd client
npm install
npm run dev
```

Open the Vite URL shown in the terminal, usually `http://localhost:5173`.

## Environment variables

Server variables are documented in `server/.env.example`. Frontend uses `VITE_API_URL` in `.env.local` if the API is not at `http://localhost:5000/api`.

## Tests

```bash
cd server
npm test
```

The tests cover password hashing, authentication, glucose and future-date validation, protected reads, reading creation, and report calculations.

## Production build

```bash
cd client
npm run build
```

## Important implementation decisions

- Passwords are never stored in plain text; bcrypt creates a salted hash.
- Login returns a signed JWT. The frontend sends it in the `Authorization: Bearer <token>` header.
- Reading ownership is enforced both in SQL and API controllers with `user_id` checks.
- A database unique constraint on `(user_id, reading_date, time_slot)` is the final guard against duplicate slots.
- A maximum of four readings per day is enforced by the API and should be enforced by database transaction/application logic for concurrent requests.
- Report statistics are calculated from the user's readings only.

## Assumptions and future improvements

- All glucose values are stored as whole numbers in mg/dl.
- The monthly report automatically uses the complete previous calendar month.
- Production deployment could add HTTPS, rate limiting, refresh tokens, email verification, and chart visualizations.
