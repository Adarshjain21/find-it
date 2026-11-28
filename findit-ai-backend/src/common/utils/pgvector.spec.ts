import { cosine, fromPgVectorLiteral, l2Normalize, toPgVectorLiteral } from './pgvector';

describe('pgvector helpers', () => {
  it('round-trips a literal', () => {
    const v = [1, 2, 3.5, -0.25];
    expect(fromPgVectorLiteral(toPgVectorLiteral(v))).toEqual(v);
  });

  it('parses null-ish input safely', () => {
    expect(fromPgVectorLiteral(null)).toBeNull();
    expect(fromPgVectorLiteral('')).toBeNull();
    expect(fromPgVectorLiteral('not-a-vector')).toBeNull();
    expect(fromPgVectorLiteral('["a","b"]')).toBeNull();
  });

  it('normalises to unit length', () => {
    const v = l2Normalize([3, 4]);
    expect(v[0]).toBeCloseTo(0.6);
    expect(v[1]).toBeCloseTo(0.8);
  });

  it('returns zero cosine for mismatched lengths', () => {
    expect(cosine([1, 2], [1, 2, 3])).toBe(0);
  });

  it('returns 1 for identical unit vectors', () => {
    const v = l2Normalize([1, 2, 3]);
    expect(cosine(v, v)).toBeCloseTo(1);
  });
});
