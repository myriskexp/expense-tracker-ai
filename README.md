# Expense Tracker (EN/ES)

A small bilingual (English / Spanish) personal expense tracker. You can add, edit and delete expenses, filter them, see spending by category and by month, and export everything to CSV.

Part of the engineering work in the MyRiskExp portfolio (David Medina Gutiérrez).

**Demo:** https://myriskexp.github.io/expense-tracker-ai/

## What it does

- Records expenses with date, amount, category and description, with input validation.
- Filters by text, category and date range.
- Shows total spending, spending for the current month, spending by category and a bar chart of the last 6 months.
- Exports the expenses to a CSV file.
- Language selector (EN / ES). The choice is remembered in the browser.
- Currency is always US dollars (USD), in both languages. The selector changes the text and number formats, not the currency.

## Where your data lives

All data is stored in the browser's `localStorage` on your device. There is no backend, no account and no network request that sends expenses anywhere. Consequences:

- Clearing the browser data, or using another browser or device, means starting from an empty list.
- Use "Export CSV" if you want a copy.
- Records in `localStorage` that do not have the expected shape are ignored, and the app tells you how many were dropped.

## Run it locally

Requires Node.js 20 or later.

```bash
npm install
npm run dev
```

Open http://localhost:3000/expense-tracker-ai/ (the site is configured to live under that path, to match GitHub Pages).

Other commands:

```bash
npm run lint    # ESLint
npm run build   # static export into ./out
```

## Stack

Next.js 16 (static export), React 19, TypeScript, Tailwind CSS 4. The app is a single client component, `src/components/ExpenseApp.tsx`, and the EN/ES texts live in `src/lib/i18n.ts`.

## Deployment

A GitHub Actions workflow (`.github/workflows/deploy.yml`) lints, builds and publishes `./out` to GitHub Pages on every push to `main`. In the repository settings, Pages must use "GitHub Actions" as its source.

## How it was built

This project was built with AI assistance (Claude) under the direction and review of the author. The AI wrote and revised code; the author defined the goals, reviewed the result and decided what to keep. A read-only review of the first version found defects (UTC date handling, unvalidated stored data, a misleading "highest month" with no data, a chart that hid older expenses, and leftover template files), and this version fixes them.

## Limits

- Demo scale: it is meant for a few hundred records in `localStorage`, not for heavy use.
- No sync between devices, no backups beyond the CSV export, no multi-user support.
- Single currency (USD); there is no conversion.
- The monthly chart draws only the last 6 months. Older expenses count in the totals but not in the bars, and the app says so.
- No automated tests yet. Quality checks are lint, type-check and the production build.
- Not financial advice and not an accounting tool.
