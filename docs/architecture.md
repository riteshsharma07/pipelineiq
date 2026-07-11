# PipelineIQ Architecture

PipelineIQ is a single-repo Next.js application with route handlers for server-side auth and deal operations. The UI fetches JSON APIs, while all sensitive checks happen server-side before data leaves SQLite.

```mermaid
erDiagram
  users ||--o{ sessions : owns
  users ||--o{ deals : owns
  users ||--o{ audit_log : performs
  deals ||--o{ audit_log : references

  users {
    text id PK
    text name
    text email
    text password_hash
    text role
    text email_verified_at
  }

  deals {
    text id PK
    text company
    text contact
    integer value
    text stage
    integer probability
    text owner_id FK
    text deleted_at
  }
```

Auth uses email/password with bcrypt cost 12. Sessions are random UUIDs stored in SQLite and sent through httpOnly, SameSite=Lax cookies. Admins can manage all rows, members can manage owned rows, and viewers are read-only. The API verifies row ownership on every mutation.

The app uses `node:sqlite` so the trial can run locally with a real relational database without extra native dependencies. For production, replace `DATABASE_URL` with a mounted SQLite file path or migrate the repository pattern to Postgres.
