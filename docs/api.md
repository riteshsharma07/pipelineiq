# API Reference

| Method | Path | Auth | Purpose |
| --- | --- | --- | --- |
| POST | `/api/auth/login` | Public | Sign in with email and password. |
| POST | `/api/auth/register` | Public | Create a member account and sign in. |
| POST | `/api/auth/logout` | User | Delete the current session. |
| GET | `/api/me` | Optional | Return current user, team list, and audit log. |
| GET | `/api/deals` | User | List deals with `q`, `stage`, `sort`, and `dir` query filters. |
| POST | `/api/deals` | Admin/member | Create a deal after Zod validation. |
| PUT | `/api/deals/:id` | Admin/member owner | Update a deal after row-level authorization. |
| DELETE | `/api/deals/:id` | Admin/member owner | Soft-delete a deal. |
| GET | `/api/deals/export` | User | Export the current filtered view as CSV. |

All write payloads use the shared `dealSchema` from `src/lib/validators.ts`.
