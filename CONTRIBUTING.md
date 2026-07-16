# Contributing

Thanks for improving PipelineIQ. Start with the [README quick start](README.md#quick-start), then run the verification commands before opening a pull request.

## Local Setup

```bash
cp .env.example .env
npm install
npm run dev
```

## Branches And Commits

- Use focused branches such as `feat/forecast-panel`, `fix/auth-cookie`, or `docs/case-study`.
- Use Conventional Commits: `feat:`, `fix:`, `docs:`, `test:`, `refactor:`, and `chore:`.
- Keep commits small enough that a reviewer can understand one product change at a time.

## Pull Requests

- Fill out the PR template.
- Include screenshots for UI changes.
- Explain what changed and why.
- Never commit `.env`, database files, build output, or secrets.

## Verification

```bash
npm run lint
npm run typecheck
npm run test
npm run build
```
