# PipelineIQ

> Sales pipeline forecasting for lean B2B teams that need deal tracking, weighted revenue, ownership, and exportable views.

![PipelineIQ dashboard preview](public/og-image.svg)

**Live demo:** deploy this repository to Vercel or Netlify and set `NEXT_PUBLIC_APP_URL` to the deployed URL.

## Features

- Email/password auth with bcrypt hashing and httpOnly session cookies.
- SQLite persistence for users, sessions, deals, and audit events.
- Role-aware access: admin, member, and viewer.
- Full deal CRUD with shared Zod validation and row-level authorization.
- Search, stage filter, stable sorting, empty states, and CSV export.
- Responsive dashboard with mobile card layout and desktop table layout.
- SEO basics: canonical metadata, OpenGraph image, robots.txt, sitemap.xml, JSON-LD, and docs route.

## Tech Stack

Next.js App Router, TypeScript strict, React, Tailwind CSS, SQLite via `node:sqlite`, bcryptjs, Zod, Vitest, GitHub Actions.

## Quick Start

```bash
git clone https://github.com/you/pipelineiq
cd pipelineiq
cp .env.example .env
npm install
npm run dev
```

Open `http://localhost:3000`.

## Demo Credentials

Use `demo@pipelineiq.dev` / `demo1234`.

## Environment Variables

| Variable | Description |
| --- | --- |
| `DATABASE_URL` | SQLite path. Example: `file:./data/pipelineiq.sqlite`. |
| `NEXT_PUBLIC_APP_URL` | Absolute app URL for canonical links, sitemap, and social cards. |

## Architecture

See [docs/architecture.md](docs/architecture.md) for the data model, auth flow, and trade-offs. API details live in [docs/api.md](docs/api.md).

## Testing

```bash
npm run lint
npm run typecheck
npm run test
npm run build
```

## Roadmap

- [x] Authenticated CRM dashboard
- [x] Deal CRUD, search, filter, sort, and CSV export
- [x] Audit log and role checks
- [ ] Password reset email delivery
- [ ] OAuth provider through Auth.js
- [ ] Playwright critical-path test

## License

MIT - see [LICENSE](LICENSE).

Built for Digital Heroes digitalheroesco.com training task.
