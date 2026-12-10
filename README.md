# PaisaPolice

**Live:** https://paisa-police.vercel.app

A Bangla/Banglish personal finance tracker for students and bachelors sharing a flat — income, expenses, transfers, loans, monthly reports, budgets, and a spendable-balance warning that protects fixed monthly costs. Mobile-first PWA, built with Next.js, TypeScript and Supabase.

## Features

- **Multi-user login** — each user signs up with their own username and password; data is fully separate per account and syncs across phones.
- **Accounts** — bank, mobile banking and cash accounts with per-account balances and a total balance.
- **Fixed expenses** — room rent, utilities, WiFi, house-help and meal costs as separate items, each with its own paid status. Bills can be split by headcount, partial payments are tracked, and the unpaid remainder is reserved.
- **Spendable balance** — total balance minus unpaid fixed expenses. The app warns when spendable money runs low or an expense would eat into fixed-cost money.
- **Loans** — money lent and borrowed, partial repayments, due dates, and a settled-loans history.
- **Monthly report** — income, expenses, savings rate, daily average, projected month-end, comparison with the previous month, top categories and a six-month chart.
- **CSV export/import** for moving data between devices.

## Tech stack

- Next.js 14 (App Router) + React 18 + TypeScript
- Supabase (Postgres + Auth) for accounts and cross-device sync
- Vitest for unit tests, GitHub Actions for CI
- Deployed on Vercel

Without Supabase environment variables the app runs in demo mode, storing data in the browser's localStorage with bcrypt-hashed passwords.

## Getting started

```bash
npm install
cp .env.example .env.local
npm run dev
```

Set the Supabase variables in `.env.local` (see `.env.example`) and run `supabase/schema.sql` in your Supabase project's SQL editor. Without them, the app starts in demo mode.

## Tests

```bash
npm test
```

Unit tests cover the money calculations in `lib/calc.ts`: total balance, income/expense sums, fixed-expense remaining/reserved/spendable amounts, and outstanding loans. CI runs install, tests and a production build on every push and pull request.
