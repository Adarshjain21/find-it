# Security Notes

## Secrets

- `.env` is gitignored. Never commit secrets.
- Rotate all JWT secrets and `AI_SERVICE_INTERNAL_TOKEN` per environment.
- Use a secrets manager (AWS SM, Doppler, Vault) in production.

## Transport

- Public API: HTTPS only; HSTS; `Strict-Transport-Security`.
- AI service bound to a private network. If run in Docker, remain on the internal `findit-net` bridge; do not publish its port to `0.0.0.0` in production.

## Authentication

- Argon2id with `memory_cost=19456 KB`, `time_cost=2`, `parallelism=1` (OWASP 2024 baseline).
- Access tokens 15m, rotating refresh tokens 14d, token-family revocation on reuse (detect replay).
- Account lockout on repeated failed logins; configurable per environment.

## Authorization

- Global `JwtAuthGuard` with explicit `@Public()` decorator for anonymous routes.
- `RolesGuard` on admin routes.
- `OwnershipGuard` for user-scoped resources.

## Inputs

- `class-validator` on every DTO; strip unknown properties.
- Max JSON body 1 MiB; max upload 10 MiB; MIME + magic-byte verified.
- Private evidence uploaded to a non-public path; signed URL only on admin fetch.

## Database

- Only parameterised queries via Prisma; raw SQL reserved for vector/geography and audited.
- Separate DB user for migrations vs. runtime.

## AI output handling

- LLM responses are JSON-validated via Pydantic on AI service and `class-validator` on NestJS.
- Never executed as code or passed to shells.
- Never used as an authorization decision.

## Logging

- No secrets, no PII beyond user id, in logs.
- OCR extracted serial numbers / card numbers masked before persistence.
- Audit log is append-only; admins cannot edit prior entries.

## Rate limits

- Default 120 rpm per IP + user.
- Auth routes 10 rpm per IP.
- AI search 30 rpm per user.
