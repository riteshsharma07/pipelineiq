# PipelineIQ

Sales pipeline forecasting for lean B2B teams that need deal tracking, weighted revenue, ownership, audit history, and exportable views.

![PipelineIQ dashboard preview](public/og-image.svg)

[Live app](https://pipelineiq-iota.vercel.app) · [Case study](docs/case-study.md) · [Architecture](docs/architecture.md) · [API notes](docs/api.md)

Built for the Digital Heroes full-stack developer trial task.

## Demo Login

- Email: `demo@pipelineiq.dev`
- Password: `demo1234`

## Features

- Email/password auth with bcrypt hashing and httpOnly session cookies.
- SQLite persistence for users, sessions, deals, and audit events in local development.
- Vercel-safe seeded runtime store for the public demo when `node:sqlite` is unavailable.
- Role-aware access: admin, member, and viewer.
- Full deal CRUD with shared Zod validation and row-level authorization.
- Search, stage filter, stable sorting, pagination-ready API responses, and CSV export.
- Pipeline, forecast, accounts, and tasks views with metrics over real seeded data.
- Responsive dashboard with mobile card layout and desktop table layout.
- Loading, empty, error/toast, and success states.
- SEO basics: canonical metadata, OpenGraph image, robots.txt, sitemap.xml, JSON-LD, FAQ schema, and docs routes.
- GitHub Actions CI for lint, typecheck, tests, and production build.

## Tech Stack

Next.js App Router, TypeScript strict, React, Tailwind CSS, SQLite via `node:sqlite`, bcryptjs, Zod, Vitest, GitHub Actions, Vercel.

## Quick Start

```bash
git clone https://github.com/riteshsharma07/pipelineiq.git
cd pipelineiq
cp .env.example .env
npm install
npm run dev
```

Open `http://localhost:3000`, then sign in with the demo credentials above.

## Environment Variables

| Variable | Required | Description |
| --- | --- | --- |
| `DATABASE_URL` | No | SQLite path for local development. Example: `file:./data/pipelineiq.sqlite`. |
| `NEXT_PUBLIC_APP_URL` | Yes in production | Absolute app URL for canonical links, sitemap, robots.txt, and social cards. |

## Useful Commands

```bash
npm run lint
npm run typecheck
npm run test
npm run build
npm run ci
```

## Project Structure

```text
src/app              Next.js routes, metadata, API handlers, docs, SEO files
src/components       Dashboard and interactive product UI
src/lib              Auth, database/repository layer, validation schemas
docs                 Architecture, API notes, and case study
.github              CI workflow, issue templates, PR template
public               Static social preview asset
```

## Core Workflow

1. Sign in with the demo account or create a new account locally.
2. Review the forecast metrics and active pipeline.
3. Search, filter, sort, create, edit, soft-delete, and export deals.
4. Open Forecast, Accounts, and Tasks to explain revenue risk and next actions.
5. Review the activity log to confirm server-side mutations were recorded.

## Documentation

- [Architecture](docs/architecture.md)
- [API notes](docs/api.md)
- [Case study](docs/case-study.md)
- App docs: `/docs/getting-started`, `/docs/features`, `/docs/deploy`, `/docs/faq`

## Submission Notes

- Public repo: https://github.com/riteshsharma07/pipelineiq
- Live app: https://pipelineiq-iota.vercel.app
- Demo video: record a 60-90 second Loom after final deployment.
- Release tag: create `v1.0.0` after pushing the final verified commit.

## License

MIT - see [LICENSE](LICENSE).
