# Evaluation

Smoke-test corpus + runner for the FindIt AI retrieval and matching engine.

> This is **not** a published benchmark. It contains 15 bilingual (English + Hindi) curated pairs, including an "ambiguous" look-alike to probe false-positive behaviour. Use it as a *sanity check* on changes to embedding, reranking, or matching code — not to make claims about accuracy at scale.

## What it measures

- **Precision@5** – of the top 5 results returned for a lost-side query, how many are the correct found report.
- **Recall@5** – fraction of match-labelled queries whose correct found report appears in the top 5.
- **MRR** – mean reciprocal rank.
- **F1@5** – harmonic mean of P@5 and R@5.
- **Latency p50 / p95** – wall-clock time of each `POST /ai/search` call.

## Prerequisites

1. Postgres + Redis + the backend running: `docker compose up -d` then `pnpm start:dev`.
2. The Python AI service running: `uvicorn app.main:app` from `ai-service/`.
3. The seed script has been run (demo user `alice@demo.local` / `ChangeMe!123` is required).

## Run

```bash
pnpm ts-node --transpile-only evaluation/run.ts --all
```

- `--seed` – creates one found-report per pair and writes `evaluation/.seed.json`.
- `--run` – runs evaluation against the previously seeded reports.
- `--all` – both.

## Interpreting results

| Metric | Floor | Reasonable | Note |
|---|---|---|---|
| P@5 | > 0.6 | > 0.8 | <0.5 usually means retrieval is broken |
| R@5 | > 0.7 | > 0.9 | with this tiny dataset, both phones + both wallets should always surface |
| MRR | > 0.5 | > 0.8 | measures how early the correct result appears |

Do **not** report these numbers externally. They cover a 15-row toy dataset; scale changes everything. Use them to spot regressions, not to make accuracy claims.
