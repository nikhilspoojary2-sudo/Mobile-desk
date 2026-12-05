# BUGS_AND_ISSUES.md — Mobiledesk

## Known Environment Notes
- `git`, `psql`, `docker`, and `pnpm` are not installed in the local PATH. Using `npm` for package management; `prisma generate` can run without a live PostgreSQL connection, while migrations (`prisma db push` / `migrate`) require a configured `DATABASE_URL` pointing to a PostgreSQL instance.

## Resolved Issues
- None yet.
