import type { ComputedScore } from './scoring';

export interface ExplainContext {
  lostTitle: string;
  foundTitle: string;
  distanceMeters: number | null;
  daysApart: number;
  sharedAttributes: string[];
  category: { lost: string | null; found: string | null; sameId: boolean };
}

/**
 * Human-readable explanation of a match. Keeps terminology neutral: scores
 * *suggest* a connection, never prove ownership.
 */
export function explain(score: ComputedScore, ctx: ExplainContext): string {
  const reasons: string[] = [];
  const f = score.factors;

  if (f.semantic != null && f.semantic > 0.7) {
    reasons.push('descriptions are semantically very close');
  } else if (f.semantic != null && f.semantic > 0.5) {
    reasons.push('descriptions are semantically similar');
  }

  if (f.image != null && f.image > 0.7) {
    reasons.push('attached images are visually very similar');
  } else if (f.image != null && f.image > 0.5) {
    reasons.push('attached images look similar');
  }

  if (ctx.category.sameId) {
    reasons.push(`both reports are in the same category (${ctx.category.lost})`);
  } else if (f.category != null && f.category > 0.4) {
    reasons.push('categories are related');
  }

  if (ctx.distanceMeters != null) {
    if (ctx.distanceMeters < 100) reasons.push(`reported very close together (${Math.round(ctx.distanceMeters)} m apart)`);
    else if (ctx.distanceMeters < 500) reasons.push(`reported near each other (${Math.round(ctx.distanceMeters)} m apart)`);
    else if (ctx.distanceMeters < 2000) reasons.push(`reported within the same area (${Math.round(ctx.distanceMeters)} m apart)`);
  }

  if (ctx.daysApart <= 1) reasons.push('time stamps are within a day');
  else if (ctx.daysApart <= 7) reasons.push(`time stamps are within ${Math.ceil(ctx.daysApart)} days`);

  if (ctx.sharedAttributes.length > 0) {
    reasons.push(`shared attributes: ${ctx.sharedAttributes.join(', ')}`);
  }

  if (reasons.length === 0) return 'Low-confidence candidate; no single strong signal.';

  const summary =
    score.score >= 85
      ? 'Strong candidate.'
      : score.score >= 65
        ? 'Possible candidate.'
        : 'Weak candidate.';
  return `${summary} ${capitalise(reasons.join('; '))}. Note: this score suggests a connection; it is not proof of ownership.`;
}

function capitalise(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}
