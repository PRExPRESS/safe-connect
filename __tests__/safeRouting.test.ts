/**
 * Safety Routing Algorithm Tests
 * Comprehensive tests for geospatial calculations, risk analysis, and safety scoring
 */

import { GoogleRoute, RiskZone, RouteCoordinate, SafetyScore } from '../types/routes';
import * as safeRoutingModule from '../utils/safeRouting';

// Use module import for mocking
const {
  calculateDistance,
  decodePolyline,
  isPointInRiskZone,
  calculateProximityFactor,
  sampleRouteCoordinates,
  analyzeRouteRisks,
  calculateRiskPenalty,
  calculateSafetyScore,
  enhanceRouteWithSafety,
  rankRoutesBySafety,
  getRouteColor,
  generateSafetySummary,
} = safeRoutingModule;

// Test data constants
const COLOMBO_FORT: RouteCoordinate = { latitude: 6.9271, longitude: 79.8612 };
const BAMBALAPITIYA: RouteCoordinate = { latitude: 6.8942, longitude: 79.8588 };
const GALLE_FACE: RouteCoordinate = { latitude: 6.9230, longitude: 79.8439 };

const MOCK_RISK_ZONE_HIGH_CRIME: RiskZone = {
  id: 'test_high_crime',
  coordinates: { latitude: 6.9200, longitude: 79.8500 },
  radius: 200,
  severity: 'HIGH',
  type: 'HIGH_CRIME',
  description: 'High crime area with multiple reports',
  reportCount: 15,
  lastUpdated: '2024-01-15T10:30:00Z',
  isActive: true,
};

const MOCK_RISK_ZONE_POOR_LIGHTING: RiskZone = {
  id: 'test_poor_lighting',
  coordinates: { latitude: 6.9100, longitude: 79.8400 },
  radius: 150,
  severity: 'MEDIUM',
  type: 'POOR_LIGHTING',
  description: 'Poor street lighting reported',
  reportCount: 8,
  lastUpdated: '2024-01-14T16:45:00Z',
  isActive: true,
};

const MOCK_INACTIVE_RISK_ZONE: RiskZone = {
  id: 'test_inactive',
  coordinates: { latitude: 6.9000, longitude: 79.8300 },
  radius: 100,
  severity: 'CRITICAL',
  type: 'CONSTRUCTION',
  description: 'Inactive construction zone',
  reportCount: 5,
  lastUpdated: '2024-01-01T00:00:00Z',
  isActive: false,
};

describe('Geospatial Utility Functions', () => {
  describe('calculateDistance', () => {
    test('calculates distance between Colombo Fort and Bambalapitiya correctly', () => {
      const distance = calculateDistance(COLOMBO_FORT, BAMBALAPITIYA);
      
      // Expected distance is approximately 3.7 km
      expect(distance).toBeGreaterThan(3500);
      expect(distance).toBeLessThan(4000);
    });

    test('returns zero distance for identical coordinates', () => {
      const distance = calculateDistance(COLOMBO_FORT, COLOMBO_FORT);
      expect(distance).toBe(0);
    });

    test('calculates small distances accurately', () => {
      const nearby: RouteCoordinate = { 
        latitude: 6.9271, 
        longitude: 79.8613 // Very close to Colombo Fort
      };
      
      const distance = calculateDistance(COLOMBO_FORT, nearby);
      expect(distance).toBeGreaterThan(0);
      expect(distance).toBeLessThan(200); // Should be under 200 meters
    });

    test('handles negative coordinates correctly', () => {
      const coord1: RouteCoordinate = { latitude: -6.9271, longitude: -79.8612 };
      const coord2: RouteCoordinate = { latitude: -6.8942, longitude: -79.8588 };
      
      const distance = calculateDistance(coord1, coord2);
      expect(distance).toBeGreaterThan(0);
      expect(typeof distance).toBe('number');
    });
  });

  describe('isPointInRiskZone', () => {
    test('correctly identifies point inside risk zone', () => {
      // Point very close to risk zone center
      const pointInside: RouteCoordinate = { 
        latitude: 6.9201, 
        longitude: 79.8501 
      };
      
      const result = isPointInRiskZone(pointInside, MOCK_RISK_ZONE_HIGH_CRIME);
      expect(result).toBe(true);
    });

    test('correctly identifies point outside risk zone', () => {
      // Point far from risk zone
      const pointOutside: RouteCoordinate = { 
        latitude: 6.8500, 
        longitude: 79.9000 
      };
      
      const result = isPointInRiskZone(pointOutside, MOCK_RISK_ZONE_HIGH_CRIME);
      expect(result).toBe(false);
    });

    test('handles edge case at exact radius boundary', () => {
      // Calculate point exactly at radius distance
      const distance = MOCK_RISK_ZONE_HIGH_CRIME.radius; // 200 meters
      const pointAtBoundary: RouteCoordinate = {
        latitude: MOCK_RISK_ZONE_HIGH_CRIME.coordinates.latitude + (distance / 111320), // Approx degrees per meter
        longitude: MOCK_RISK_ZONE_HIGH_CRIME.coordinates.longitude,
      };
      
      const result = isPointInRiskZone(pointAtBoundary, MOCK_RISK_ZONE_HIGH_CRIME);
      expect(result).toBe(true); // Should be inclusive at boundary
    });
  });

  describe('calculateProximityFactor', () => {
    test('returns maximum impact at center (distance 0)', () => {
      const factor = calculateProximityFactor(0, 200);
      expect(factor).toBe(1);
    });

    test('returns zero impact outside radius', () => {
      const factor = calculateProximityFactor(300, 200);
      expect(factor).toBe(0);
    });

    test('returns proportional impact within radius', () => {
      const factor = calculateProximityFactor(100, 200); // Half way
      expect(factor).toBe(0.5);
    });

    test('handles exact boundary case', () => {
      const factor = calculateProximityFactor(200, 200);
      expect(factor).toBe(0);
    });
  });
});

describe('Polyline Processing', () => {
  describe('decodePolyline', () => {
    test('decodes valid Google polyline string', () => {
      // Simple test polyline (encoded version of a few coordinates)
      const encodedPolyline = 'o{~vAa}w_NgF}@';
      
      const decoded = decodePolyline(encodedPolyline);
      
      expect(Array.isArray(decoded)).toBe(true);
      expect(decoded.length).toBeGreaterThan(0);
      
      // Check structure of decoded coordinates
      decoded.forEach(coord => {
        expect(coord).toHaveProperty('latitude');
        expect(coord).toHaveProperty('longitude');
        expect(typeof coord.latitude).toBe('number');
        expect(typeof coord.longitude).toBe('number');
      });
    });

    test('returns empty array for invalid polyline', () => {
      const decoded = decodePolyline('invalid_polyline');
      expect(decoded).toEqual([]);
    });

    test('handles empty string gracefully', () => {
      const decoded = decodePolyline('');
      expect(decoded).toEqual([]);
    });
  });

  describe('sampleRouteCoordinates', () => {
    test('returns all coordinates for short routes', () => {
      const shortRoute = [COLOMBO_FORT, BAMBALAPITIYA];
      const sampled = sampleRouteCoordinates(shortRoute);
      
      expect(sampled).toHaveLength(2);
      expect(sampled).toEqual(shortRoute);
    });

    test('samples longer routes at specified intervals', () => {
      // Create a route with many close coordinates
      const longRoute: RouteCoordinate[] = [];
      for (let i = 0; i < 100; i++) {
        longRoute.push({
          latitude: 6.9271 + (i * 0.0001), // Small increments
          longitude: 79.8612 + (i * 0.0001),
        });
      }
      
      const sampled = sampleRouteCoordinates(longRoute, 100); // 100 meter intervals
      
      expect(sampled.length).toBeLessThan(longRoute.length);
      expect(sampled.length).toBeGreaterThan(2);
      
      // First and last coordinates should be preserved
      expect(sampled[0]).toEqual(longRoute[0]);
      expect(sampled[sampled.length - 1]).toEqual(longRoute[longRoute.length - 1]);
    });

    test('handles single coordinate route', () => {
      const singlePoint = [COLOMBO_FORT];
      const sampled = sampleRouteCoordinates(singlePoint);
      
      expect(sampled).toEqual(singlePoint);
    });
  });
});

describe('Safety Scoring Algorithm', () => {
  describe('analyzeRouteRisks', () => {
    test('identifies risks along route path', () => {
      const route = [
        COLOMBO_FORT,
        { latitude: 6.9200, longitude: 79.8500 }, // Near high crime zone
        GALLE_FACE,
      ];
      
      const riskZones = [MOCK_RISK_ZONE_HIGH_CRIME, MOCK_RISK_ZONE_POOR_LIGHTING];
      
      const risks = analyzeRouteRisks(route, riskZones);
      
      expect(risks).toHaveLength(1);
      expect(risks[0].id).toBe('test_high_crime');
    });

    test('filters out inactive risk zones', () => {
      const route = [
        { latitude: 6.9000, longitude: 79.8300 }, // Near inactive zone
        COLOMBO_FORT,
      ];
      
      const riskZones = [MOCK_INACTIVE_RISK_ZONE];
      
      const risks = analyzeRouteRisks(route, riskZones);
      
      expect(risks).toHaveLength(0);
    });

    test('returns empty array for safe route', () => {
      const safeRoute = [
        { latitude: 6.8000, longitude: 79.7000 }, // Far from any risk zones
        { latitude: 6.8100, longitude: 79.7100 },
      ];
      
      const riskZones = [MOCK_RISK_ZONE_HIGH_CRIME, MOCK_RISK_ZONE_POOR_LIGHTING];
      
      const risks = analyzeRouteRisks(safeRoute, riskZones);
      
      expect(risks).toHaveLength(0);
    });
  });

  describe('calculateRiskPenalty', () => {
    test('calculates higher penalty for high severity risks', () => {
      const route = [MOCK_RISK_ZONE_HIGH_CRIME.coordinates]; // Route goes through center
      
      const penalty = calculateRiskPenalty(MOCK_RISK_ZONE_HIGH_CRIME, route);
      
      expect(penalty).toBeGreaterThan(20); // Should be substantial for HIGH severity
      expect(typeof penalty).toBe('number');
    });

    test('calculates lower penalty for medium severity risks', () => {
      const route = [MOCK_RISK_ZONE_POOR_LIGHTING.coordinates];
      
      const penalty = calculateRiskPenalty(MOCK_RISK_ZONE_POOR_LIGHTING, route);
      
      expect(penalty).toBeGreaterThan(5);
      expect(penalty).toBeLessThan(25); // Should be less than high severity
    });

    test('penalty increases with report count', () => {
      const lowReportsZone: RiskZone = {
        ...MOCK_RISK_ZONE_HIGH_CRIME,
        reportCount: 1,
      };
      
      const highReportsZone: RiskZone = {
        ...MOCK_RISK_ZONE_HIGH_CRIME,
        reportCount: 50,
      };
      
      const route = [MOCK_RISK_ZONE_HIGH_CRIME.coordinates];
      
      const lowPenalty = calculateRiskPenalty(lowReportsZone, route);
      const highPenalty = calculateRiskPenalty(highReportsZone, route);
      
      expect(highPenalty).toBeGreaterThan(lowPenalty);
    });
  });

  describe('calculateSafetyScore', () => {
    test('returns perfect score for safe route', () => {
      const safeRoute = [
        { latitude: 6.8000, longitude: 79.7000 },
        { latitude: 6.8100, longitude: 79.7100 },
      ];
      
      const score = calculateSafetyScore(safeRoute, []);
      
      expect(score.score).toBe(100);
      expect(score.level).toBe('SAFE');
      expect(score.reasons).toHaveLength(0);
    });

    test('reduces score for routes with risk zones', () => {
      const riskyRoute = [
        COLOMBO_FORT,
        { latitude: 6.9200, longitude: 79.8500 }, // Through high crime zone
        GALLE_FACE,
      ];
      
      const riskZones = [MOCK_RISK_ZONE_HIGH_CRIME];
      
      const score = calculateSafetyScore(riskyRoute, riskZones);
      
      expect(score.score).toBeLessThan(100);
      expect(score.reasons.length).toBeGreaterThan(0);
      expect(score.reasons[0].type).toBe('HIGH_CRIME');
    });

    test('assigns correct safety levels based on score', () => {
      // Test different score ranges
      const routes = [
        { route: [{ latitude: 6.8000, longitude: 79.7000 }], expectedLevel: 'SAFE' },
      ];
      
      routes.forEach(({ route, expectedLevel }) => {
        const score = calculateSafetyScore(route, []);
        expect(score.level).toBe(expectedLevel);
      });
    });

    test('ensures score never goes below zero', () => {
      const route = [MOCK_RISK_ZONE_HIGH_CRIME.coordinates];
      
      // Create many high-severity risk zones at the same location
      const manyRisks: RiskZone[] = Array(20).fill(0).map((_, i) => ({
        ...MOCK_RISK_ZONE_HIGH_CRIME,
        id: `test_risk_${i}`,
        severity: 'CRITICAL' as const,
        reportCount: 100,
      }));
      
      const score = calculateSafetyScore(route, manyRisks);
      
      expect(score.score).toBeGreaterThanOrEqual(0);
    });
  });
});

describe('Route Enhancement and Ranking', () => {
  const mockGoogleRoute: GoogleRoute = {
    summary: 'Test Route',
    legs: [{
      distance: { value: 3500, text: '3.5 km' },
      duration: { value: 600, text: '10 mins' },
      startAddress: 'Start',
      endAddress: 'End',
      startLocation: COLOMBO_FORT,
      endLocation: BAMBALAPITIYA,
      steps: [],
    }],
    overviewPolyline: 'mock_polyline',
    bounds: {
      northeast: COLOMBO_FORT,
      southwest: BAMBALAPITIYA,
    },
    warnings: [],
    waypointOrder: [],
  };

  describe('enhanceRouteWithSafety', () => {
    test('enhances Google route with safety analysis', () => {
      // Mock the decodePolyline function
      const mockDecodePolyline = jest.spyOn(safeRoutingModule, 'decodePolyline')
        .mockReturnValue([COLOMBO_FORT, GALLE_FACE, BAMBALAPITIYA]);
      
      const enhanced = enhanceRouteWithSafety(
        mockGoogleRoute, 
        [MOCK_RISK_ZONE_HIGH_CRIME], 
        0
      );
      
      expect(enhanced.id).toBeDefined();
      expect(enhanced.coordinates).toHaveLength(3);
      expect(enhanced.safetyScore).toBeDefined();
      expect(enhanced.risksEncountered).toBeDefined();
      expect(enhanced.alternativeRank).toBe(1);
      expect(enhanced.isRecommended).toBe(false);
      
      // Restore the original function
      mockDecodePolyline.mockRestore();
    });
  });

  describe('rankRoutesBySafety', () => {
    test('ranks routes by safety score when prioritizing safety', () => {
      const route1 = {
        ...mockGoogleRoute,
        id: 'route1',
        coordinates: [COLOMBO_FORT, BAMBALAPITIYA],
        safetyScore: { score: 95, level: 'SAFE' as const, reasons: [] },
        risksEncountered: [],
        alternativeRank: 1,
        isRecommended: false,
        estimatedSafetyTime: 0,
      };
      
      const route2 = {
        ...mockGoogleRoute,
        id: 'route2',
        coordinates: [COLOMBO_FORT, GALLE_FACE],
        safetyScore: { score: 70, level: 'MODERATE' as const, reasons: [] },
        risksEncountered: [],
        alternativeRank: 2,
        isRecommended: false,
        estimatedSafetyTime: 0,
      };
      
      const ranked = rankRoutesBySafety([route2, route1], true, 50, 15);
      
      expect(ranked[0].id).toBe('route1'); // Safer route first
      expect(ranked[0].isRecommended).toBe(true);
      expect(ranked[1].id).toBe('route2');
      expect(ranked[1].isRecommended).toBe(false);
    });

    test('filters out routes below safety threshold', () => {
      const unsafeRoute = {
        ...mockGoogleRoute,
        id: 'unsafe',
        coordinates: [COLOMBO_FORT],
        safetyScore: { score: 30, level: 'DANGEROUS' as const, reasons: [] },
        risksEncountered: [],
        alternativeRank: 1,
        isRecommended: false,
        estimatedSafetyTime: 0,
      };
      
      const ranked = rankRoutesBySafety([unsafeRoute], true, 50, 15);
      
      expect(ranked).toHaveLength(0);
    });
  });
});

describe('Display Utilities', () => {
  describe('getRouteColor', () => {
    test('returns correct colors for different safety levels', () => {
      const safeScore: SafetyScore = { score: 85, level: 'SAFE', reasons: [] };
      const moderateScore: SafetyScore = { score: 65, level: 'MODERATE', reasons: [] };
      const riskyScore: SafetyScore = { score: 45, level: 'RISKY', reasons: [] };
      const dangerousScore: SafetyScore = { score: 25, level: 'DANGEROUS', reasons: [] };
      
      expect(getRouteColor(safeScore)).toBe('#22C55E'); // Green
      expect(getRouteColor(moderateScore)).toBe('#EAB308'); // Yellow
      expect(getRouteColor(riskyScore)).toBe('#F97316'); // Orange
      expect(getRouteColor(dangerousScore)).toBe('#EF4444'); // Red
    });
  });

  describe('generateSafetySummary', () => {
    test('generates appropriate summary for excellent scores', () => {
      const excellentScore: SafetyScore = { score: 95, level: 'SAFE', reasons: [] };
      
      const summary = generateSafetySummary(excellentScore);
      
      expect(summary).toContain('Excellent safety score');
      expect(summary).toContain('95/100');
      expect(summary).toContain('minimal safety concerns');
    });

    test('generates appropriate summary for dangerous scores', () => {
      const dangerousScore: SafetyScore = { 
        score: 15, 
        level: 'DANGEROUS', 
        reasons: [
          { type: 'HIGH_CRIME', impact: 25, description: 'Crime area', severity: 'HIGH' }
        ] 
      };
      
      const summary = generateSafetySummary(dangerousScore);
      
      expect(summary).toContain('High safety risk');
      expect(summary).toContain('15/100');
      expect(summary).toContain('alternative routes');
    });

    test('mentions safety concerns count in summary', () => {
      const scoreWithConcerns: SafetyScore = { 
        score: 65, 
        level: 'MODERATE', 
        reasons: [
          { type: 'POOR_LIGHTING', impact: 10, description: 'Poor lighting', severity: 'MEDIUM' },
          { type: 'CONSTRUCTION', impact: 8, description: 'Construction', severity: 'LOW' }
        ] 
      };
      
      const summary = generateSafetySummary(scoreWithConcerns);
      
      expect(summary).toContain('2 safety concerns');
    });
  });
});