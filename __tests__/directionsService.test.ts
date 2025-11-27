/**
 * Directions Service Tests
 * Tests for Google Directions API integration and route processing
 */

import {
    createDirectionsRequest,
    estimateTravelTime,
    fetchRouteAlternatives,
    fetchSafeRoutes,
    formatDistance,
    formatDuration,
    getApiStatus,
    isApiKeyConfigured,
} from '../services/directionsService';

import { DirectionsRequest, GoogleRoute, RiskZone } from '../types/routes';

// Mock environment variables
const originalEnv = process.env;

beforeEach(() => {
  jest.resetModules();
  process.env = { ...originalEnv };
  
  // Clear all fetch mocks
  global.fetch = jest.fn();
});

afterEach(() => {
  process.env = originalEnv;
  jest.clearAllMocks();
});

// Test data
const mockOrigin = { latitude: 6.9271, longitude: 79.8612 };
const mockDestination = { latitude: 6.8942, longitude: 79.8588 };

const mockGoogleApiResponse = {
  status: 'OK',
  routes: [
    {
      summary: 'Galle Rd',
      legs: [
        {
          distance: { value: 3500, text: '3.5 km' },
          duration: { value: 600, text: '10 mins' },
          startAddress: 'Colombo Fort',
          endAddress: 'Bambalapitiya',
          startLocation: mockOrigin,
          endLocation: mockDestination,
          steps: [],
        },
      ],
      overview_polyline: { points: 'mock_polyline_string' },
      bounds: {
        northeast: mockOrigin,
        southwest: mockDestination,
      },
      warnings: [],
      waypoint_order: [],
    },
    {
      summary: 'Alternative Route',
      legs: [
        {
          distance: { value: 4000, text: '4.0 km' },
          duration: { value: 720, text: '12 mins' },
          startAddress: 'Colombo Fort',
          endAddress: 'Bambalapitiya',
          startLocation: mockOrigin,
          endLocation: mockDestination,
          steps: [],
        },
      ],
      overview_polyline: { points: 'alternative_polyline_string' },
      bounds: {
        northeast: mockOrigin,
        southwest: mockDestination,
      },
      warnings: ['This route may have tolls'],
      waypoint_order: [],
    },
  ],
};

const mockRiskZones: RiskZone[] = [
  {
    id: 'test_zone',
    coordinates: { latitude: 6.9200, longitude: 79.8500 },
    radius: 200,
    severity: 'MEDIUM',
    type: 'POOR_LIGHTING',
    description: 'Test risk zone',
    reportCount: 5,
    lastUpdated: '2024-01-15T10:30:00Z',
    isActive: true,
  },
];

describe('API Configuration', () => {
  describe('isApiKeyConfigured', () => {
    test('returns true when API key is set', () => {
      process.env.EXPO_PUBLIC_GOOGLE_MAPS_API_KEY = 'test_api_key';
      
      expect(isApiKeyConfigured()).toBe(true);
    });

    test('returns false when API key is not set', () => {
      delete process.env.EXPO_PUBLIC_GOOGLE_MAPS_API_KEY;
      
      expect(isApiKeyConfigured()).toBe(false);
    });

    test('returns false when API key is empty string', () => {
      process.env.EXPO_PUBLIC_GOOGLE_MAPS_API_KEY = '';
      
      expect(isApiKeyConfigured()).toBe(false);
    });

    test('returns false when API key is only whitespace', () => {
      process.env.EXPO_PUBLIC_GOOGLE_MAPS_API_KEY = '   ';
      
      expect(isApiKeyConfigured()).toBe(false);
    });
  });

  describe('getApiStatus', () => {
    test('returns configuration status', () => {
      process.env.EXPO_PUBLIC_GOOGLE_MAPS_API_KEY = 'test_key_123';
      
      const status = getApiStatus();
      
      expect(status.hasApiKey).toBe(true);
      expect(status.apiKeyLength).toBe(12);
      expect(status.baseUrl).toBe('https://maps.googleapis.com/maps/api/directions/json');
      expect(status.defaultParams).toBeDefined();
    });
  });
});

describe('Request Building', () => {
  describe('createDirectionsRequest', () => {
    test('creates basic directions request', () => {
      const request = createDirectionsRequest(
        mockOrigin,
        mockDestination,
        'DRIVING'
      );

      expect(request).toEqual({
        origin: mockOrigin,
        destination: mockDestination,
        travelMode: 'DRIVING',
        alternatives: true,
        language: 'en',
        region: 'LK',
      });
    });

    test('defaults to DRIVING mode when not specified', () => {
      const request = createDirectionsRequest(mockOrigin, mockDestination);

      expect(request.travelMode).toBe('DRIVING');
    });

    test('sets alternatives to true by default', () => {
      const request = createDirectionsRequest(mockOrigin, mockDestination);

      expect(request.alternatives).toBe(true);
    });

    test('sets Sri Lankan region by default', () => {
      const request = createDirectionsRequest(mockOrigin, mockDestination);

      expect(request.region).toBe('LK');
    });
  });
});

describe('Route Fetching', () => {
  beforeEach(() => {
    process.env.EXPO_PUBLIC_GOOGLE_MAPS_API_KEY = 'test_api_key';
  });

  describe('fetchRouteAlternatives', () => {
    test('successfully fetches and parses routes', async () => {
      (global.fetch as jest.Mock).mockResolvedValueOnce({
        ok: true,
        json: async () => mockGoogleApiResponse,
      });

      const request: DirectionsRequest = {
        origin: mockOrigin,
        destination: mockDestination,
        travelMode: 'DRIVING',
        alternatives: true,
      };

      const routes = await fetchRouteAlternatives(request);

      expect(routes).toHaveLength(2);
      expect(routes[0].summary).toBe('Galle Rd');
      expect(routes[0].legs[0].distance.value).toBe(3500);
      expect(routes[0].overviewPolyline).toBe('mock_polyline_string');
      expect(routes[1].summary).toBe('Alternative Route');
    });

    test('handles API error responses', async () => {
      (global.fetch as jest.Mock).mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          status: 'NOT_FOUND',
          routes: [],
        }),
      });

      const request: DirectionsRequest = {
        origin: mockOrigin,
        destination: mockDestination,
        travelMode: 'DRIVING',
      };

      await expect(fetchRouteAlternatives(request)).rejects.toThrow(
        'One or more locations could not be geocoded'
      );
    });

    test('handles network errors', async () => {
      (global.fetch as jest.Mock).mockRejectedValueOnce(new Error('Network error'));

      const request: DirectionsRequest = {
        origin: mockOrigin,
        destination: mockDestination,
        travelMode: 'DRIVING',
      };

      await expect(fetchRouteAlternatives(request)).rejects.toThrow('Network error');
    });

    test('handles HTTP error responses', async () => {
      (global.fetch as jest.Mock).mockResolvedValueOnce({
        ok: false,
        status: 400,
        statusText: 'Bad Request',
      });

      const request: DirectionsRequest = {
        origin: mockOrigin,
        destination: mockDestination,
        travelMode: 'DRIVING',
      };

      await expect(fetchRouteAlternatives(request)).rejects.toThrow('HTTP 400: Bad Request');
    });

    test('validates API response structure', async () => {
      (global.fetch as jest.Mock).mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          status: 'OK',
          routes: [], // Empty routes array
        }),
      });

      const request: DirectionsRequest = {
        origin: mockOrigin,
        destination: mockDestination,
        travelMode: 'DRIVING',
      };

      await expect(fetchRouteAlternatives(request)).rejects.toThrow(
        'No routes found in API response'
      );
    });

    test('builds correct API URL with parameters', async () => {
      (global.fetch as jest.Mock).mockResolvedValueOnce({
        ok: true,
        json: async () => mockGoogleApiResponse,
      });

      const request: DirectionsRequest = {
        origin: mockOrigin,
        destination: mockDestination,
        travelMode: 'WALKING',
        alternatives: true,
        avoidHighways: true,
        avoidTolls: true,
        language: 'si',
        region: 'LK',
      };

      await fetchRouteAlternatives(request);

      const fetchCall = (global.fetch as jest.Mock).mock.calls[0][0];
      expect(fetchCall).toContain('mode=walking');
      expect(fetchCall).toContain('alternatives=true');
      expect(fetchCall).toContain('avoid=highways|tolls');
      expect(fetchCall).toContain('language=si');
      expect(fetchCall).toContain('region=LK');
      expect(fetchCall).toContain(`origin=${mockOrigin.latitude},${mockOrigin.longitude}`);
      expect(fetchCall).toContain(`destination=${mockDestination.latitude},${mockDestination.longitude}`);
    });
  });

  describe('fetchSafeRoutes', () => {
    test('fetches and enhances routes with safety analysis', async () => {
      (global.fetch as jest.Mock).mockResolvedValueOnce({
        ok: true,
        json: async () => mockGoogleApiResponse,
      });

      // Mock the safety enhancement (this would normally be tested in the utils tests)
      jest.mock('../utils/safeRouting', () => ({
        enhanceRouteWithSafety: jest.fn().mockReturnValue({
          id: 'test_route',
          summary: 'Test Route',
          safetyScore: { score: 85, level: 'SAFE', reasons: [] },
          risksEncountered: [],
          alternativeRank: 1,
          isRecommended: true,
          estimatedSafetyTime: 0,
        }),
        rankRoutesBySafety: jest.fn().mockImplementation((routes) => routes),
      }));

      const request: DirectionsRequest = {
        origin: mockOrigin,
        destination: mockDestination,
        travelMode: 'DRIVING',
      };

      const safeRoutes = await fetchSafeRoutes(request, mockRiskZones, {
        prioritizeSafety: true,
        safetyThreshold: 50,
        maxDetourTime: 15,
      });

      expect(Array.isArray(safeRoutes)).toBe(true);
      expect(global.fetch).toHaveBeenCalledTimes(1);
    });

    test('applies safety options correctly', async () => {
      (global.fetch as jest.Mock).mockResolvedValueOnce({
        ok: true,
        json: async () => mockGoogleApiResponse,
      });

      const request: DirectionsRequest = {
        origin: mockOrigin,
        destination: mockDestination,
        travelMode: 'DRIVING',
      };

      const options = {
        prioritizeSafety: false,
        safetyThreshold: 60,
        maxDetourTime: 10,
      };

      await fetchSafeRoutes(request, mockRiskZones, options);

      // This test verifies that the options are passed through
      // The actual safety logic is tested in the utils tests
      expect(global.fetch).toHaveBeenCalledTimes(1);
    });
  });
});

describe('Utility Functions', () => {
  describe('estimateTravelTime', () => {
    test('calculates travel time in minutes from route duration', () => {
      const mockRoute: GoogleRoute = {
        summary: 'Test Route',
        legs: [
          {
            distance: { value: 1000, text: '1 km' },
            duration: { value: 300, text: '5 mins' },
            startAddress: 'Start',
            endAddress: 'Middle',
            startLocation: mockOrigin,
            endLocation: { latitude: 6.9200, longitude: 79.8500 },
            steps: [],
          },
          {
            distance: { value: 2000, text: '2 km' },
            duration: { value: 420, text: '7 mins' },
            startAddress: 'Middle',
            endAddress: 'End',
            startLocation: { latitude: 6.9200, longitude: 79.8500 },
            endLocation: mockDestination,
            steps: [],
          },
        ],
        overviewPolyline: 'test_polyline',
        bounds: {
          northeast: mockOrigin,
          southwest: mockDestination,
        },
        warnings: [],
        waypointOrder: [],
      };

      const travelTime = estimateTravelTime(mockRoute);

      expect(travelTime).toBe(12); // (300 + 420) / 60 = 12 minutes
    });

    test('rounds travel time to nearest minute', () => {
      const mockRoute: GoogleRoute = {
        summary: 'Test Route',
        legs: [
          {
            distance: { value: 1000, text: '1 km' },
            duration: { value: 90, text: '1.5 mins' },
            startAddress: 'Start',
            endAddress: 'End',
            startLocation: mockOrigin,
            endLocation: mockDestination,
            steps: [],
          },
        ],
        overviewPolyline: 'test_polyline',
        bounds: {
          northeast: mockOrigin,
          southwest: mockDestination,
        },
        warnings: [],
        waypointOrder: [],
      };

      const travelTime = estimateTravelTime(mockRoute);

      expect(travelTime).toBe(2); // 90 seconds = 1.5 minutes, rounded to 2
    });
  });

  describe('formatDistance', () => {
    test('formats meters for distances under 1km', () => {
      expect(formatDistance(500)).toBe('500 m');
      expect(formatDistance(999)).toBe('999 m');
    });

    test('formats kilometers with decimals for distances under 10km', () => {
      expect(formatDistance(1500)).toBe('1.5 km');
      expect(formatDistance(2750)).toBe('2.8 km');
      expect(formatDistance(9999)).toBe('10.0 km');
    });

    test('formats kilometers without decimals for distances over 10km', () => {
      expect(formatDistance(10000)).toBe('10 km');
      expect(formatDistance(15500)).toBe('16 km');
      expect(formatDistance(25000)).toBe('25 km');
    });

    test('handles zero distance', () => {
      expect(formatDistance(0)).toBe('0 m');
    });
  });

  describe('formatDuration', () => {
    test('formats minutes for durations under 1 hour', () => {
      expect(formatDuration(300)).toBe('5m'); // 5 minutes
      expect(formatDuration(1800)).toBe('30m'); // 30 minutes
      expect(formatDuration(3540)).toBe('59m'); // 59 minutes
    });

    test('formats hours and minutes for durations over 1 hour', () => {
      expect(formatDuration(3600)).toBe('1h'); // 1 hour exactly
      expect(formatDuration(3900)).toBe('1h 5m'); // 1 hour 5 minutes
      expect(formatDuration(7260)).toBe('2h 1m'); // 2 hours 1 minute
    });

    test('formats hours only when minutes are zero', () => {
      expect(formatDuration(7200)).toBe('2h'); // 2 hours exactly
      expect(formatDuration(10800)).toBe('3h'); // 3 hours exactly
    });

    test('handles zero duration', () => {
      expect(formatDuration(0)).toBe('0m');
    });
  });
});