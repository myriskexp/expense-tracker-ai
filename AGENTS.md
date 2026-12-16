# Repository Guidelines

## Project Structure
Next.js 16 app (App Router), React 19, TypeScript, Tailwind CSS 4, exported as a static site.
- `src/app/` layout, global styles and the single page
- `src/components/ExpenseApp.tsx` the whole app (client component)
- `src/lib/i18n.ts` EN/ES texts and shared types
- `src/assets/` images (MyRiskExp logo)
- `.github/workflows/deploy.yml` builds and publishes to GitHub Pages from `main`

## Build, Test, and Development Commands
- `npm install` install dependencies
- `npm run dev` dev server at http://localhost:3000/expense-tracker-ai/
- `npm run lint` ESLint
- `npm run build` static export into `out/`

There is no automated test suite yet.

## Conventions
- Data lives only in the browser (`localStorage`). Anything read from storage must be validated before use.
- Currency is always USD. Every user-facing string goes through `src/lib/i18n.ts` in both languages.
- Dates are local calendar dates, never UTC slices.
- `basePath` and `assetPrefix` are `/expense-tracker-ai` in `next.config.ts` for GitHub Pages.
- Do not commit local paths, keys or personal data. Do not use dash-line separators in code comments.

## Commit & Pull Request Guidelines
Use clear, imperative messages such as `Fix local date handling`. Describe the change and motivation in the PR, and include screenshots for UI changes.
