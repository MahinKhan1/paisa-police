# PaisaPolice

**Live:** https://paisa-police.vercel.app

Bangla/Banglish personal finance tracker built with Next.js, TypeScript and Supabase — multi-user login, accounts, loans, fixed-expense spendable warnings, monthly reports and CSV export/import. Mobile-first PWA.

Tomar taka, tomar niyom. Bangla/Banglish personal finance tracker — income, khoroch, transfer, loan, monthly report, budget, ar fixed khoroch er spendable warning, ek jaygay.

Mobile-first, dark-friendly. iPhone e Safari → Share → Add to Home Screen korle app er moto cholbe.

## Kivabe kaj kore

- **Multi-user login:** prottek jon nijer username + password diye sign up / login kore. Jar data tar tai, alada thake. Sign out na korle logged in thake.
- **Accounts:** signup e default DBBL, bKash, Cash (CityBank nai). Account add/remove kora jay — notun account e shudhu naam ar "Ekhon koto taka ache?" likhte hoy. Prottek account e "Taka add koro" button ache, ar income e "Taka Add" category ache. Total Balance = sob account er jogfol.
- **Loan:** dhar nile + balance e jog hoy (dite hobe), dhar dile − kombe (pabe). Sodh korle ulta hobe. Prottek loan e checkbox / "Sodh korechi" ache, partial sodh kora jay, baki amount update hoy, puro sodh hole "Sodh hoyeche" list e date shoho chole jay. Due date dile due soon hole highlight hobe.
- **Fixed khoroch (main feature):** Room Vara, Utilities, WiFi Bill, Bua Bill, Meal — alada alada item, quick-add template ache. Mot bill ar koy jon vag hobe dile share auto ber hoy (jemon ৳12,000 / 4 = ৳3,000). Prottek item e "Dite hobe ৳X, diyechi ৳Y, baki ৳Z" dekha jay, partial payment kora jay — joto tuku dile toto tuku reserved theke kombe, puro dilei shudhu Reserved list theke jabe. Reserved = ei masher baki fixed er jogfol. Spendable = total balance − reserved. Spendable ৳500 ba tar kom hole warning ashe, ar spendable er beshi khoroch add korte gele confirm chaibe. Puro paid hole khoroch ta expense hisebe boshe jay, reserved theke bad jay, ar tarpor oi bill niye ar warning ashe na. Notun mash e fixed gulo abar unpaid hoy.
- **Report:** income, expense, savings, savings rate, daily average, projected month-end khoroch/savings, ager mash er sathe % tulona, top category, spend-free days, last 6 mash er chart.
- **CSV:** Export / Import — onno phone e data nite Export kore Import koro.

## Demo mode vs Supabase

Env var na thakle app demo mode e cholbe — data oi browser er localStorage e save hobe, password bcrypt diye hash kora thake. Eta diye Vercel e ekhuni chalano jay.

Supabase env var dile auth + data server e (Postgres) save hobe, ar jekono phone theke login diye eki data pawa jabe.

## Deploy — GitHub + Vercel

```bash
cd paisa-police
git init
git add .
git commit -m "PaisaPolice v1"
git branch -M main
git remote add origin https://github.com/MahinKhan1/paisa-police.git
git push -u origin main
```

Vercel e giye **Add New → Project → Import** `paisa-police` repo ta, framework Next.js rekhe Deploy dao.

## Env vars (Vercel → Project → Settings → Environment Variables)

| Name | Required | Kothay pabe |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase chaile | Supabase project → Settings → API → Project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase chaile | Supabase project → Settings → API → anon public key |
| `SUPABASE_SERVICE_ROLE_KEY` | Optional | Supabase project → Settings → API → service_role key (kokhono frontend e dibe na) |

Env var na dileo deploy hobe — demo mode e cholbe.

## Supabase setup

1. [supabase.com](https://supabase.com) e notun project kholo.
2. SQL Editor e giye `supabase/schema.sql` er pura file ta run koro. Ete tables toiri hobe: `profiles`, `accounts`, `transactions`, `fixed_expenses`, `fixed_payments`, `budgets`, `loans` — sobgulote Row Level Security on, prottek user shudhu nijer row dekhte/change korte pare.
3. Authentication → Providers → Email on rakho. App username ke `username@paisapolice.local` email hisebe use kore, tai alada email lage na.
4. Uporer env var duto Vercel e boshao, redeploy dao.

## Local e chalano

```bash
npm install
npm run dev
```

Khulbe http://localhost:3000 — prothom e Sign up kore nio.

## Build check

```bash
npm run build
```
