# PipelineIQ Build Plan

## User Stories

- As a sales manager, I can sign in and see weighted pipeline metrics within one minute.
- As a sales rep, I can create and update opportunities with owner, stage, value, probability, close date, and next step.
- As an admin, I can review all deals and activity history.
- As a viewer, I can inspect the pipeline without mutating data.
- As a reviewer, I can clone, run, test, deploy, and understand the repository from the README and docs.

## Acceptance Criteria

- Auth works in local development and deployed production.
- Deals support create, read, update, soft-delete, search, filter, sort, and CSV export.
- Role checks are enforced by API handlers and repository functions.
- The UI includes loading, empty, error/toast, success, mobile, and keyboard states.
- README, LICENSE, CONTRIBUTING, CHANGELOG, .env.example, docs, CI, templates, sitemap, robots, and OG image are present.

## Data Shapes

- User: id, name, email, passwordHash, role, emailVerifiedAt.
- Session: id, userId, expiresAt.
- Deal: id, company, contact, value, stage, probability, closeDate, nextStep, ownerId, timestamps, deletedAt.
- AuditEntry: id, actorId, action, entity, entityId, createdAt.

## Edge Cases

- Bad credentials show a readable error.
- Empty search results show a reset action.
- Unauthorized mutations return 401 or 403.
- Deleted deals are soft-deleted and excluded from normal lists.
- Serverless production does not crash if node:sqlite is unavailable.

## Assumptions

- The trial accepts Next.js as the full-stack framework.
- SQLite is acceptable for the local database requirement.
- Vercel production can use a seeded runtime fallback until a hosted SQL database is added.
