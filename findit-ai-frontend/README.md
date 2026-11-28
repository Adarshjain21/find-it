# FindIt AI – Frontend

Next.js 14 App Router frontend that talks to the independent FindIt AI backend
(`findit-ai-backend`) over its REST + Socket.IO contract.

## Stack

- **Next.js 14** (App Router) + **React 18** + **TypeScript**
- **Tailwind CSS** + hand-rolled shadcn/ui-style primitives (Radix UI underneath)
- **TanStack Query v5** (server state) · **Zustand** (auth session only)
- **React Hook Form** + **Zod** for form validation
- **Socket.IO client** for real-time notifications
- **Vitest** + Testing Library for unit tests
- **lucide-react** icons

## Project layout

```
src/
  app/                  Next.js App Router
    (app)/              Authenticated shell (dashboard, search, reports, admin)
    login/ register/    Public auth pages
  components/
    ui/                 Design-system primitives (button, card, dialog, …)
    layout/             Public nav, app shell, footer
    shared/             StatCard, ImageThumb, ReportStatusBadge
  features/
    api/                Typed clients for each backend module
    auth/               useAuth hooks, forms, ProtectedRoute
    reports/            Report form + detail
    search/             AI search page
    matches/            Side-by-side compare + feedback
    claims/             Claim form + detail + evidence upload
  lib/                  api-client, auth-store, cn, format
  providers/            React Query, Socket.IO
  types/                API type contract (keep in sync with backend OpenAPI)
```

## Environment

```bash
cp .env.example .env.local
```

Required:

| Var | Purpose |
|---|---|
| `NEXT_PUBLIC_API_URL` | Base API URL (default `/api/v1` with dev proxy) |
| `NEXT_PUBLIC_WS_URL` | Socket.IO base URL (default `http://localhost:3000`) |
| `BACKEND_INTERNAL_URL` | Dev only. Where Next proxies `/api/v1/*`. |

In production, set `NEXT_PUBLIC_API_URL` to the backend's public base URL and skip
the Next rewrite proxy.

## Run

```bash
pnpm install
pnpm dev          # runs on http://localhost:3001
pnpm typecheck
pnpm test
pnpm build
```

Make sure the backend is running at `http://localhost:3000` before `pnpm dev`.
Seed demo credentials from the backend (`alice@demo.local` / `ChangeMe!123`).

## Auth

The backend issues bearer tokens. We store them in `localStorage` via a Zustand
`persist` slice. On a 401 the API client auto-refreshes using the stored refresh
token, with a mutex so concurrent requests share the rotation. To switch to
httpOnly cookies, update the backend and strip tokens from this store.

## Real-time notifications

`NotificationsSocketProvider` opens `ws://…/notifications` with
`auth.token = accessToken`. Incoming `notification` events show a toast and
invalidate the `['notifications']` query.

## AI integration (notes)

- **AI search** (`/ai/search`): the page shows the LLM-extracted filters,
  a mode selector (hybrid / semantic / keyword), and a graceful degradation
  warning when the AI service is unreachable.
- **Image search** (`/ai/search/image`): uses CLIP for image → image.
  `/ai/search/image/text` is exposed on the same tab.
- **Match compare** (`/matches/:kind/:id`): shows per-factor progress bars and
  the explanation string. Includes thumbs-up / down / unsure feedback that the
  backend uses to populate `MatchFeedback`.
- **Claims**: evidence upload is private — only the claimant and admins can
  open the stream.

## Design principles

- Match scores are presented as *suggestions*, never certainties.
- Private evidence is never surfaced in a list view; only in dedicated streams.
- Empty states, error states, and skeleton loaders on every async surface.
- Keyboard + screen-reader friendly via Radix primitives.

## Known limitations

- `/auth/forgot-password` is a placeholder — the backend does not yet expose a
  recovery endpoint; the page links the user to a campus admin.
- The `/users/me/reports` convenience endpoint isn't in the backend yet; we fetch
  the user's reports by filtering the paginated `/lost-reports` + `/found-reports`
  lists. Add a server-side filter once the backend supports it for large tenants.
- The search result `score` field returns 0..1 for hybrid retrieval and 0..100
  from the matching engine. We render both correctly but a unified scale would be
  cleaner — tracked as future work.

## Testing

```bash
pnpm test           # one-off
pnpm test:watch     # watch mode
```

## License

UNLICENSED — intended for the MCA project and its reviewers.
