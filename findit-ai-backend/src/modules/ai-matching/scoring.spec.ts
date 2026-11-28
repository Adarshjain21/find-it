import {
  attributeOverlap,
  categorySimilarity,
  composite,
  locationProximityFromMeters,
  timeProximity,
} from './scoring';

const W = {
  semantic: 0.3,
  image: 0.25,
  category: 0.15,
  location: 0.15,
  time: 0.1,
  attributes: 0.05,
};

describe('scoring', () => {
  it('composite renormalises when image is missing', () => {
    const result = composite(
      { semantic: 1, category: 1, location: 1, time: 1, attributes: 1 /* image undefined */ },
      W,
    );
    // Every factor is 1, so the composite collapses to 1 (renormalised) → 100.
    expect(result.score).toBeCloseTo(100, 2);
    const used = result.weightsUsed;
    const total = Object.values(used).reduce((a, b) => (a as number) + (b as number), 0);
    expect(total).toBeCloseTo(1, 5);
    expect(used.image).toBeUndefined();
  });

  it('composite returns 0 when no factors are provided', () => {
    expect(composite({}, W).score).toBe(0);
  });

  it('categorySimilarity returns 1 for identical category', () => {
    expect(categorySimilarity({ id: 'a', parentId: null }, { id: 'a', parentId: null })).toBe(1);
  });

  it('categorySimilarity returns 0.6 for siblings', () => {
    expect(categorySimilarity({ id: 'a', parentId: 'p' }, { id: 'b', parentId: 'p' })).toBe(0.6);
  });

  it('categorySimilarity returns 0.8 for parent-child', () => {
    expect(categorySimilarity({ id: 'a', parentId: 'p' }, { id: 'p', parentId: null })).toBe(0.8);
  });

  it('locationProximity decays with distance', () => {
    expect(locationProximityFromMeters(0)!).toBeGreaterThan(0.99);
    expect(locationProximityFromMeters(500)!).toBeCloseTo(0.5, 2);
    expect(locationProximityFromMeters(5000)!).toBeLessThan(0.1);
    expect(locationProximityFromMeters(null)).toBeUndefined();
  });

  it('timeProximity near 1 for same day, small for a month', () => {
    const t = new Date('2026-11-01T10:00:00Z');
    expect(timeProximity(t, t)).toBeCloseTo(1, 4);
    const month = new Date('2026-12-01T10:00:00Z');
    expect(timeProximity(t, month)).toBeLessThan(0.2);
  });

  it('attributeOverlap matches exact and partial', () => {
    expect(
      attributeOverlap(
        { brand: 'Samsung', model: 'Galaxy S21', color: 'Black' },
        { brand: 'samsung', model: 'galaxy s21', color: 'black' },
      ),
    ).toBeCloseTo(1, 2);
    expect(
      attributeOverlap(
        { brand: 'Samsung', model: null, color: 'Black' },
        { brand: 'Apple', model: null, color: 'Black' },
      ),
    ).toBeCloseTo(0.5, 2);
    expect(attributeOverlap({ brand: null, model: null, color: null }, { brand: null, model: null, color: null })).toBeUndefined();
  });
});
