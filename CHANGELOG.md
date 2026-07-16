# Changelog

All notable changes to this project are documented here.

## [1.0.0] - 2026-07-16

### Added

- Authentication, demo login, signup, and httpOnly session cookies.
- SQLite-backed users, sessions, deals, and audit log for local development.
- Vercel-safe seeded runtime store for production demo requests when SQLite is unavailable.
- Deal create, read, update, soft-delete, search, filter, sort, and CSV export.
- Pipeline, forecast, accounts, and tasks views.
- Role-based admin, member, and viewer authorization.
- SEO metadata, robots.txt, sitemap.xml, OpenGraph image, JSON-LD, FAQ schema, and docs pages.
- README, LICENSE, CONTRIBUTING, case study, GitHub Actions CI, issue templates, and PR template.

### Fixed

- Production login no longer depends on a static `node:sqlite` import in serverless environments.
