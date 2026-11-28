/**
 * Evaluation runner. Loads evaluation/dataset.json, uses `/api/v1/ai/search` to query
 * each lost-side query against the found-side corpus (and vice versa), and emits
 * Precision@5, Recall@5, MRR, F1, and latency stats.
 *
 * Preconditions: the API is running, demo campus + categories are seeded, and the
 * dataset's found reports have been loaded (see the --seed flag).
 *
 * Usage:
 *   pnpm ts-node --transpile-only evaluation/run.ts --seed    # seeds the dataset
 *   pnpm ts-node --transpile-only evaluation/run.ts --run     # runs evaluation
 *   pnpm ts-node --transpile-only evaluation/run.ts --all
 */
import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';

interface Pair {
  id: string;
  language: 'en' | 'hi';
  lost: string;
  found: string;
  category: string | null;
  label: 'match' | 'nonmatch' | 'ambiguous';
}

interface Dataset { description: string; pairs: Pair[] }

const API = process.env.FINDIT_API ?? 'http://localhost:3000/api/v1';

async function loadDataset(): Promise<Dataset> {
  const text = fs.readFileSync(path.join(__dirname, 'dataset.json'), 'utf8');
  return JSON.parse(text) as Dataset;
}

async function login(email: string, password: string): Promise<string> {
  const r = await fetch(`${API}/auth/login`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });
  if (!r.ok) throw new Error(`login failed: ${r.status}`);
  const body = await r.json();
  return body.data.tokens.accessToken;
}

async function getCampus(token: string, slug: string): Promise<{ id: string }> {
  const r = await fetch(`${API}/campuses/${slug}`, { headers: authHeaders(token) });
  if (!r.ok) throw new Error(`campus fetch failed: ${r.status}`);
  return (await r.json()).data;
}

function authHeaders(token: string): HeadersInit {
  return { 'content-type': 'application/json', authorization: `Bearer ${token}` };
}

async function createFound(token: string, campusId: string, p: Pair): Promise<string> {
  const r = await fetch(`${API}/found-reports`, {
    method: 'POST',
    headers: authHeaders(token),
    body: JSON.stringify({
      campusId,
      title: p.id.replaceAll('-', ' '),
      description: p.found,
      foundAt: new Date().toISOString(),
      language: p.language,
    }),
  });
  if (!r.ok) throw new Error(`create found ${p.id}: ${r.status} ${await r.text()}`);
  const body = await r.json();
  return body.data.id as string;
}

async function search(token: string, query: string): Promise<{ results: { reportId: string }[] }> {
  const r = await fetch(`${API}/ai/search`, {
    method: 'POST',
    headers: authHeaders(token),
    body: JSON.stringify({ query, side: 'FOUND', limit: 10, mode: 'hybrid' }),
  });
  if (!r.ok) throw new Error(`search: ${r.status} ${await r.text()}`);
  return (await r.json()).data;
}

async function seed(): Promise<Map<string, string>> {
  console.log('Seeding evaluation found reports…');
  const token = await login('alice@demo.local', 'ChangeMe!123');
  const campus = await getCampus(token, 'demo-campus');
  const dataset = await loadDataset();
  const foundIds = new Map<string, string>();
  for (const p of dataset.pairs) {
    const id = await createFound(token, campus.id, p);
    foundIds.set(p.id, id);
    console.log(`  + ${p.id} -> ${id}`);
  }
  fs.writeFileSync(path.join(__dirname, '.seed.json'), JSON.stringify(Object.fromEntries(foundIds)));
  console.log(`Seeded ${foundIds.size} pairs. Wait a few seconds for embeddings to catch up.`);
  return foundIds;
}

async function evaluate(foundIds: Map<string, string>) {
  console.log('Running evaluation…');
  const token = await login('alice@demo.local', 'ChangeMe!123');
  const dataset = await loadDataset();

  let tp = 0; // relevant and retrieved in top-5
  let fp = 0;
  let fn = 0;
  const reciprocalRanks: number[] = [];
  const latencies: number[] = [];

  for (const p of dataset.pairs.filter((x) => x.label === 'match')) {
    const target = foundIds.get(p.id);
    if (!target) continue;
    const started = Date.now();
    const res = await search(token, p.lost);
    latencies.push(Date.now() - started);
    const top5 = res.results.slice(0, 5).map((r) => r.reportId);
    const rank = res.results.findIndex((r) => r.reportId === target);
    if (top5.includes(target)) tp += 1;
    else fn += 1;
    reciprocalRanks.push(rank >= 0 ? 1 / (rank + 1) : 0);
    // Every other top-5 result is a false positive *for this query*.
    fp += top5.filter((r) => r !== target).length;
  }

  const p5 = tp / Math.max(tp + fp, 1);
  const r5 = tp / Math.max(tp + fn, 1);
  const mrr = reciprocalRanks.length ? reciprocalRanks.reduce((a, b) => a + b, 0) / reciprocalRanks.length : 0;
  const f1 = p5 + r5 > 0 ? (2 * p5 * r5) / (p5 + r5) : 0;

  console.log('\nResults:');
  console.table({
    'Precision@5': p5.toFixed(3),
    'Recall@5': r5.toFixed(3),
    'MRR': mrr.toFixed(3),
    'F1@5': f1.toFixed(3),
    'Latency p50 (ms)': percentile(latencies, 0.5),
    'Latency p95 (ms)': percentile(latencies, 0.95),
    'Queries': reciprocalRanks.length,
  });
}

function percentile(arr: number[], p: number): number {
  if (arr.length === 0) return 0;
  const sorted = [...arr].sort((a, b) => a - b);
  const idx = Math.min(sorted.length - 1, Math.floor(p * sorted.length));
  return sorted[idx];
}

async function main() {
  const args = new Set(process.argv.slice(2));
  const doSeed = args.has('--seed') || args.has('--all');
  const doRun = args.has('--run') || args.has('--all') || args.size === 0;

  let foundIds: Map<string, string>;
  if (doSeed) foundIds = await seed();
  else {
    const raw = JSON.parse(fs.readFileSync(path.join(__dirname, '.seed.json'), 'utf8'));
    foundIds = new Map(Object.entries(raw)) as Map<string, string>;
  }
  if (doRun) {
    console.log('\nWaiting 5 seconds for embedding jobs to settle…');
    await new Promise((r) => setTimeout(r, 5000));
    await evaluate(foundIds);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
