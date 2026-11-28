import { describe, expect, it } from 'vitest';
import { formatScore, scoreTier, toDate } from './format';

describe('format helpers', () => {
  it('toDate returns null for garbage', () => {
    expect(toDate('')).toBeNull();
    expect(toDate(null)).toBeNull();
    expect(toDate('not-a-date')).toBeNull();
  });

  it('scoreTier maps thresholds', () => {
    expect(scoreTier(90)).toBe('strong');
    expect(scoreTier(70)).toBe('possible');
    expect(scoreTier(50)).toBe('weak');
    expect(scoreTier(10)).toBe('none');
  });

  it('formatScore rounds to 1 decimal', () => {
    expect(formatScore(82.345)).toBe('82.3');
  });
});
