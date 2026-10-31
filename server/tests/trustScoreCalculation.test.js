/**
 * Unit Test Suite: Pure Mathematical Trust Score Calculations
 * Focus: Dimension weightings, rounding precision, loyalty tier boundaries, system telemetry metrics.
 * Architecture Note: Zero database connectivity or external mocks required for these pure functions.
 */

const {
  calculateWeightedScore,
  calculateTrustLevel,
  calculateSystemMetrics,
} = require('../services/trustScoreService');

describe('TrustScoreService - Pure Mathematical Calculations', () => {

  describe('calculateWeightedScore', () => {
    test('calculates perfect 5.0 score when all dimensions are 5', () => {
      const dimensions = {
        workQuality: 5,
        punctuality: 5,
        professionalism: 5,
        fairPricing: 5,
      };
      const score = calculateWeightedScore(dimensions);
      expect(score).toBe(5);
    });

    test('calculates minimum 1.0 score when all dimensions are 1', () => {
      const dimensions = {
        workQuality: 1,
        punctuality: 1,
        professionalism: 1,
        fairPricing: 1,
      };
      const score = calculateWeightedScore(dimensions);
      expect(score).toBe(1);
    });

    test('accurately respects individual dimension weights', () => {
      // Formula: (workQuality * 0.35) + (punctuality * 0.25) + (professionalism * 0.25) + (fairPricing * 0.15)
      // (5 * 0.35) + (4 * 0.25) + (3 * 0.25) + (2 * 0.15)
      // = 1.75 + 1.00 + 0.75 + 0.30 = 3.80
      const dimensions = {
        workQuality: 5,
        punctuality: 4,
        professionalism: 3,
        fairPricing: 2,
      };
      const score = calculateWeightedScore(dimensions);
      expect(score).toBe(3.8);
    });

    test('demonstrates that Work Quality has the highest weight (35%)', () => {
      // High work quality vs high fairPricing
      const highQuality = calculateWeightedScore({ workQuality: 5, punctuality: 3, professionalism: 3, fairPricing: 3 });
      // (5 * 0.35) + (3 * 0.25) + (3 * 0.25) + (3 * 0.15) = 1.75 + 0.75 + 0.75 + 0.45 = 3.70

      const highFairPricing = calculateWeightedScore({ workQuality: 3, punctuality: 3, professionalism: 3, fairPricing: 5 });
      // (3 * 0.35) + (3 * 0.25) + (3 * 0.25) + (5 * 0.15) = 1.05 + 0.75 + 0.75 + 0.75 = 3.30

      expect(highQuality).toBeGreaterThan(highFairPricing);
    });

    test('rounds result to exactly 2 decimal places', () => {
      // (4 * 0.35) + (3 * 0.25) + (4 * 0.25) + (3 * 0.15) = 1.40 + 0.75 + 1.00 + 0.45 = 3.60
      const dimensions = {
        workQuality: 4,
        punctuality: 3,
        professionalism: 4,
        fairPricing: 3,
      };
      const score = calculateWeightedScore(dimensions);
      expect(score).toBe(3.6);
      expect(typeof score).toBe('number');
    });

    test('falls back to default 5 when dimension values are missing or undefined', () => {
      // Defaults all undefined dimensions to 5: (5*0.35)+(5*0.25)+(5*0.25)+(5*0.15) = 5.0
      const score = calculateWeightedScore({});
      expect(score).toBe(5);
    });

    test('handles numeric strings gracefully by converting via Number()', () => {
      const dimensions = {
        workQuality: '4',
        punctuality: '4',
        professionalism: '4',
        fairPricing: '4',
      };
      const score = calculateWeightedScore(dimensions);
      expect(score).toBe(4);
    });

    test('falls back to default 5 when invalid non-numeric strings are supplied', () => {
      const dimensions = {
        workQuality: 'invalid_data',
        punctuality: null,
        professionalism: undefined,
        fairPricing: NaN,
      };
      const score = calculateWeightedScore(dimensions);
      expect(score).toBe(5);
    });
  });

  describe('calculateTrustLevel', () => {
    describe('Platinum Tier (500+ jobs, score >= 4.5)', () => {
      test('returns Platinum at exact qualifying threshold (500 jobs, 4.5 score)', () => {
        expect(calculateTrustLevel(500, 4.5)).toBe('Platinum');
      });

      test('returns Platinum above qualifying threshold (750 jobs, 4.9 score)', () => {
        expect(calculateTrustLevel(750, 4.9)).toBe('Platinum');
      });

      test('demotes to Gold if jobs >= 500 but score is just below 4.5 (500 jobs, 4.49 score)', () => {
        expect(calculateTrustLevel(500, 4.49)).toBe('Gold');
      });

      test('demotes to Gold if score >= 4.5 but jobs are just below 500 (499 jobs, 4.9 score)', () => {
        expect(calculateTrustLevel(499, 4.9)).toBe('Gold');
      });
    });

    describe('Gold Tier (200+ jobs, score >= 4.0)', () => {
      test('returns Gold at exact qualifying threshold (200 jobs, 4.0 score)', () => {
        expect(calculateTrustLevel(200, 4.0)).toBe('Gold');
      });

      test('returns Gold above threshold (350 jobs, 4.3 score)', () => {
        expect(calculateTrustLevel(350, 4.3)).toBe('Gold');
      });

      test('demotes to Silver if jobs >= 200 but score is just below 4.0 (200 jobs, 3.99 score)', () => {
        expect(calculateTrustLevel(200, 3.99)).toBe('Silver');
      });

      test('demotes to Silver if score >= 4.0 but jobs are just below 200 (199 jobs, 4.4 score)', () => {
        expect(calculateTrustLevel(199, 4.4)).toBe('Silver');
      });
    });

    describe('Silver Tier (50+ jobs, score >= 3.5)', () => {
      test('returns Silver at exact qualifying threshold (50 jobs, 3.5 score)', () => {
        expect(calculateTrustLevel(50, 3.5)).toBe('Silver');
      });

      test('returns Silver above threshold (120 jobs, 3.8 score)', () => {
        expect(calculateTrustLevel(120, 3.8)).toBe('Silver');
      });

      test('demotes to Bronze if jobs >= 50 but score is just below 3.5 (50 jobs, 3.49 score)', () => {
        expect(calculateTrustLevel(50, 3.49)).toBe('Bronze');
      });

      test('demotes to Bronze if score >= 3.5 but jobs are just below 50 (49 jobs, 4.8 score)', () => {
        expect(calculateTrustLevel(49, 4.8)).toBe('Bronze');
      });
    });

    describe('Bronze Tier (Default / New mechanics)', () => {
      test('returns Bronze for new mechanics with 0 completed jobs', () => {
        expect(calculateTrustLevel(0, 5.0)).toBe('Bronze');
      });

      test('returns Bronze for mechanics with low ratings despite high job volume', () => {
        expect(calculateTrustLevel(1000, 3.2)).toBe('Bronze');
      });

      test('handles null, undefined, and non-numeric inputs safely by defaulting to Bronze', () => {
        expect(calculateTrustLevel(null, null)).toBe('Bronze');
        expect(calculateTrustLevel(undefined, undefined)).toBe('Bronze');
        expect(calculateTrustLevel('abc', 'xyz')).toBe('Bronze');
      });

      test('parses string numbers correctly', () => {
        expect(calculateTrustLevel('550', '4.7')).toBe('Platinum');
        expect(calculateTrustLevel('250', '4.2')).toBe('Gold');
      });
    });
  });

  describe('calculateSystemMetrics', () => {
    test('calculates accurate response time in seconds from request to acceptance', () => {
      const requestedAt = new Date('2026-10-30T10:00:00.000Z');
      const acceptedAt = new Date('2026-10-30T10:01:30.000Z'); // 90 seconds difference

      const metrics = calculateSystemMetrics({
        requestedAt,
        acceptedAt,
        status: 'completed',
      });

      expect(metrics.responseTimeSeconds).toBe(90);
    });

    test('clamps negative response time to 0 if system clock skew occurs', () => {
      const requestedAt = new Date('2026-10-30T10:05:00.000Z');
      const acceptedAt = new Date('2026-10-30T10:04:00.000Z'); // Negative difference

      const metrics = calculateSystemMetrics({
        requestedAt,
        acceptedAt,
        status: 'completed',
      });

      expect(metrics.responseTimeSeconds).toBe(0);
    });

    test('returns 0 response time when timestamps are missing', () => {
      const metrics = calculateSystemMetrics({
        status: 'completed',
      });

      expect(metrics.responseTimeSeconds).toBe(0);
    });

    test('evaluates arrivedOnTime as true when mechanic arrives before or at ETA threshold', () => {
      const acceptedAt = new Date('2026-10-30T10:00:00.000Z');
      // Default estimatedArrivalMin is 15 minutes -> Max allowable arrival: 10:15:00
      const arrivedAt = new Date('2026-10-30T10:12:00.000Z'); // 12 min -> on time

      const metrics = calculateSystemMetrics({
        acceptedAt,
        arrivedAt,
        status: 'completed',
      });

      expect(metrics.arrivedOnTime).toBe(true);
    });

    test('evaluates arrivedOnTime as false when mechanic arrives after ETA threshold', () => {
      const acceptedAt = new Date('2026-10-30T10:00:00.000Z');
      const arrivedAt = new Date('2026-10-30T10:25:00.000Z'); // 25 min -> late (> 15 min default)

      const metrics = calculateSystemMetrics({
        acceptedAt,
        arrivedAt,
        status: 'completed',
      });

      expect(metrics.arrivedOnTime).toBe(false);
    });

    test('respects custom estimatedArrivalMin if provided in serviceRequest', () => {
      const acceptedAt = new Date('2026-10-30T10:00:00.000Z');
      const arrivedAt = new Date('2026-10-30T10:18:00.000Z'); // 18 min

      // Custom ETA = 15 min -> 18 min is late
      const metricsLate = calculateSystemMetrics({
        acceptedAt,
        arrivedAt,
        estimatedArrivalMin: 15,
        status: 'completed',
      });
      expect(metricsLate.arrivedOnTime).toBe(false);

      // Custom ETA = 20 min -> 18 min is on time
      const metricsOnTime = calculateSystemMetrics({
        acceptedAt,
        arrivedAt,
        estimatedArrivalMin: 20,
        status: 'completed',
      });
      expect(metricsOnTime.arrivedOnTime).toBe(true);
    });

    test('sets jobCompletedSuccessfully strictly based on status === "completed"', () => {
      expect(calculateSystemMetrics({ status: 'completed' }).jobCompletedSuccessfully).toBe(true);
      expect(calculateSystemMetrics({ status: 'cancelled' }).jobCompletedSuccessfully).toBe(false);
      expect(calculateSystemMetrics({ status: 'in_progress' }).jobCompletedSuccessfully).toBe(false);
    });
  });

});
