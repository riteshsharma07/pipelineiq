# PipelineIQ Case Study

## Problem

Small B2B sales teams often track pipeline in scattered spreadsheets. That makes weighted forecast reviews slow, hides next steps, and gives managers no simple way to see who owns each opportunity.

## Approach

PipelineIQ narrows the product to one job: help a sales lead review the active pipeline and decide what to do next. The data model centers on users, sessions, deals, and audit events. Deals store stage, value, probability, owner, close date, and next step so the UI can support CRUD, filtering, CSV export, weighted forecasting, and role-aware access without extra ceremony.

The app uses Next.js App Router, TypeScript, Zod validation, bcrypt password hashing, httpOnly cookies, SQLite locally, and a Vercel-safe seeded runtime store for production demo requests when SQLite is not available.

## Result

The finished product includes a public landing/login screen, demo auth, a dashboard with pipeline, forecast, accounts, and tasks views, server-side authorization, audit logs, SEO metadata, docs pages, GitHub Actions CI, open-source files, and a submission-ready README.

Live app: https://pipelineiq-iota.vercel.app

Repository: https://github.com/riteshsharma07/pipelineiq

## What I Learned

The most important product decision was keeping the surface area focused. A smaller CRM with strong auth, clear state handling, and useful forecast math is more convincing than a wide app with shallow workflows. The deployment work also exposed a real production constraint: local SQLite is useful for a trial, but serverless environments need either an external database or a runtime fallback for a stable demo.

## Next Steps

- Replace the Vercel demo store with hosted Postgres or Supabase for durable production writes.
- Add Playwright coverage for login, create, edit, delete, and export.
- Add a release video and portfolio screenshots after final visual QA.
