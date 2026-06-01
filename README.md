# Store Rating Platform

Full-stack intern coding challenge implementation using Express.js, PostgreSQL, and React.

## Features

- Single login system with role-based access for System Administrator, Normal User, and Store Owner
- Normal user signup, password update, store search, rating submission and modification
- Admin dashboard with user/store/rating totals
- Admin management for users and stores
- Store owner dashboard with average rating and list of rating users
- Sorting and filtering on listings
- Shared server-side validation for name, email, address, password, and ratings

## Tech Stack

- Backend: Express.js
- Database: PostgreSQL
- Frontend: React + Vite

## Setup

1. Create a PostgreSQL database.
2. Copy `backend/.env.example` to `backend/.env` and update `DATABASE_URL`.
3. Install dependencies:

```bash
npm install
npm run install:all
```

4. Initialize and seed the database:

```bash
npm run db:init --prefix backend
npm run db:seed --prefix backend
```

5. Run the app:

```bash
npm run dev
```

- API: `http://localhost:4000`
- Frontend: `http://localhost:5173`

## Seed Logins

All seeded users use password `Password@123`.

- Admin: `admin@example.com`
- Normal user: `normal@example.com`
- Store owner: `owner@example.com`
