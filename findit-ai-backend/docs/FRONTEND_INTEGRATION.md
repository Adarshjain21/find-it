# Frontend integration contract

Authoritative source: `http://localhost:3000/api/v1/docs` (Swagger UI) and `/api/v1/docs-json` (OpenAPI).

## Base

- Base URL (dev): `http://localhost:3000/api/v1`
- Auth: `Authorization: Bearer <access_token>` on all non-public endpoints.
- Request IDs: send `x-request-id` (uuid) for correlation; the server echoes it.
- All responses use a consistent envelope:

```json
{
  "success": true,
  "data": { ... },
  "requestId": "…",
  "timestamp": "2026-11-28T12:34:56.000Z"
}
```

Errors:

```json
{
  "success": false,
  "error": { "code": "VALIDATION_ERROR", "message": "…", "details": [...] },
  "requestId": "…",
  "timestamp": "…",
  "path": "/api/v1/…"
}
```

## Endpoints

### Auth
| Method | Path | Body |
|---|---|---|
| POST | `/auth/register` | `{ email, password, displayName, campusId? }` |
| POST | `/auth/login` | `{ email, password }` |
| POST | `/auth/refresh` | `{ refreshToken }` |
| POST | `/auth/logout` | `{ refreshToken }` |

Auth responses carry `{ user: {...}, tokens: { accessToken, refreshToken, accessExpiresAt, refreshExpiresAt } }`.

### Users
| Method | Path | Notes |
|---|---|---|
| GET | `/users/me` | current user + profile |
| PATCH | `/users/me` | `UpdateProfileDto` |
| GET | `/users?skip=&take=` | admin / moderator |

### Taxonomy (public reads)
- `GET /campuses`, `GET /campuses/:slugOrId`
- `GET /campuses/:campusId/locations`
- `GET /categories` (tree), `GET /categories/:idOrSlug`

### Reports
- `GET /lost-reports?campusId=&categoryId=&status=&q=&skip=&take=`
- `GET /lost-reports/:id`
- `POST /lost-reports` – create (triggers AI extraction + embedding + match)
- `PATCH /lost-reports/:id` – owner / admin / moderator
- `DELETE /lost-reports/:id` – soft close

Same shape for `/found-reports` with `custody` and `depositedWithSecurity` fields.

### Item images
- `POST /item-images/upload` (multipart) – file + `lostReportId` OR `foundReportId`
- `GET /item-images/:id/content` – binary stream

### AI – reporting-form assist
- `POST /ai/extract-details` – `{ text, language?, referenceTimestamp?, timezone? }` → structured fields

### AI – search
- `POST /ai/search` – `{ query, side?, campusId?, categoryId?, limit?, mode? }`
  - `mode`: `semantic | hybrid | keyword` (default `hybrid`)
  - response includes `extracted` (structured filters) and `degraded` flag
- `POST /ai/search/image/text` – text-to-image (CLIP text encoder)
- `POST /ai/search/image` (multipart) – image-to-image

### AI – matching
- `GET /ai/matches/:reportId?side=LOST|FOUND`
- `POST /ai/matches/recalculate` – `{ reportType, reportId }`
- `POST /ai/matches/:matchId/feedback` – `{ verdict, comment? }`

### Claims
- `POST /claims` – `{ foundReportId, rationale }`
- `GET /claims/mine`
- `GET /claims/pending` (admin)
- `GET /claims/:id`
- `POST /claims/:id/evidence` (multipart) – private
- `GET /claims/evidence/:evidenceId/content` – claimant or admin only
- `PATCH /claims/:id/review` – admin
- `POST /claims/:id/handover` – admin / security

### Notifications
- `GET /notifications?skip=&take=&unreadOnly=`
- `PATCH /notifications/:id/read`
- `POST /notifications/read-all`
- **Socket.IO** namespace `/notifications` – handshake `auth.token = <accessToken>`; server emits `notification` events.

### Admin / analytics
- `PATCH /admin/users/:id/role` – admin
- `PATCH /admin/users/:id/active` – admin
- `POST /admin/reports/:id/moderate` – admin / moderator
- `GET /admin/actions`, `GET /admin/audit-logs`
- `GET /analytics/overview`, `/analytics/searches-7d`, `/analytics/top-categories`, `/analytics/match-quality`

## Generating a typed client

```bash
# after the backend is running
curl http://localhost:3000/api/v1/docs-json -o frontend/openapi.json
# in the frontend repo
pnpm add -D openapi-typescript
npx openapi-typescript frontend/openapi.json -o src/lib/api-types.ts
```

## WebSocket example (frontend)

```ts
import { io } from 'socket.io-client';

const socket = io('http://localhost:3000/notifications', {
  auth: { token: accessToken },
  transports: ['websocket'],
});
socket.on('notification', (n) => console.log('push:', n));
```

## Important semantics

- **Match scores are suggestions, not proof of ownership.** Every endpoint that returns a match includes a disclaimer in the `explanation` text; surface this in the UI.
- Reports are soft-deleted (`status=CLOSED`, `deletedAt` set). Admin reopen restores them.
- Private claim evidence is never included in list/detail responses — only accessible via the dedicated streaming endpoint by the claimant or an admin.
- The AI service may be unavailable; responses include a `degraded: true` flag with a short `degraded_reason`. The UI should show a soft warning, not an error.
