/**
 * Helpers for pgvector columns that Prisma exposes as Unsupported(...).
 * All reads/writes go through raw SQL via PrismaService.
 */

/** Serialise a float array into pgvector literal syntax: `[1.0,2.0,...]`. */
export function toPgVectorLiteral(vec: number[]): string {
  // JSON.stringify yields "[1,2,3]" — pgvector happily accepts that as text.
  return JSON.stringify(vec);
}

/** Parse a vector literal (`[1,2,3]`) back to number[]. */
export function fromPgVectorLiteral(lit: string | null | undefined): number[] | null {
  if (!lit) return null;
  try {
    const parsed = JSON.parse(lit);
    if (Array.isArray(parsed) && parsed.every((n) => typeof n === 'number')) {
      return parsed as number[];
    }
    return null;
  } catch {
    return null;
  }
}

/** L2 normalise a vector in-place (idempotent if already unit length). */
export function l2Normalize(vec: number[]): number[] {
  let norm = 0;
  for (const v of vec) norm += v * v;
  norm = Math.sqrt(norm);
  if (norm === 0) return vec.slice();
  return vec.map((v) => v / norm);
}

/** Cosine similarity for two same-length vectors. */
export function cosine(a: number[], b: number[]): number {
  if (a.length !== b.length || a.length === 0) return 0;
  let dot = 0;
  let na = 0;
  let nb = 0;
  for (let i = 0; i < a.length; i += 1) {
    dot += a[i] * b[i];
    na += a[i] * a[i];
    nb += b[i] * b[i];
  }
  if (na === 0 || nb === 0) return 0;
  return dot / (Math.sqrt(na) * Math.sqrt(nb));
}
