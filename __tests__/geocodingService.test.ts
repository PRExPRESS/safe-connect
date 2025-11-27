/**
 * Geocoding Service Tests
 * Tests for Google Places API and Geocoding API integration
 */

import {
    geocodeAddress,
    getGeocodingStatus,
    getPlaceDetails,
    getPlaceIcon,
    isGeocodingConfigured,
    placeDetailsToSearchLocation,
    reverseGeocode,
    searchPlaces,
    suggestionToSearchLocation,
    type PlaceDetails,
    type PlaceSuggestion
} from '../services/geocodingService';

// Mock fetch globally
global.fetch = jest.fn();
const mockFetch = global.fetch as jest.MockedFunction<typeof fetch>;

describe('Geocoding Service', () => {
  beforeEach(() => {
    mockFetch.mockClear();
    
    // Set up environment variable
    process.env.EXPO_PUBLIC_GOOGLE_MAPS_API_KEY = 'test_api_key_12345';
  });

  afterEach(() => {
    delete process.env.EXPO_PUBLIC_GOOGLE_MAPS_API_KEY;
  });

  describe('Configuration', () => {
    test('isGeocodingConfigured returns true when API key is set', () => {
      expect(isGeocodingConfigured()).toBe(true);
    });

    test('isGeocodingConfigured returns false when API key is not set', () => {
      delete process.env.EXPO_PUBLIC_GOOGLE_MAPS_API_KEY;
      expect(isGeocodingConfigured()).toBe(false);
    });

    test('getGeocodingStatus returns correct configuration', () => {
      const status = getGeocodingStatus();
      
      expect(status.hasApiKey).toBe(true);
      expect(status.apiKeyLength).toBe(18); // 'test_api_key_12345'.length
      expect(status.placesApiUrl).toBe('https://maps.googleapis.com/maps/api/place');
      expect(status.geocodingApiUrl).toBe('https://maps.googleapis.com/maps/api/geocode');
      expect(status.defaultRegion).toBe('LK');
    });
  });

  describe('Places Search', () => {
    const mockPlacesResponse = {
      predictions: [
        {
          place_id: 'place_123',
          description: 'Colombo Fort, Colombo, Sri Lanka',
          matched_substrings: [{ length: 7, offset: 0 }],
          reference: 'ref_123',
          structured_formatting: {
            main_text: 'Colombo Fort',
            secondary_text: 'Colombo, Sri Lanka',
            main_text_matched_substrings: [{ length: 7, offset: 0 }]
          },
          types: ['establishment', 'point_of_interest'],
          terms: [
            { offset: 0, value: 'Colombo' },
            { offset: 8, value: 'Fort' }
          ]
        }
      ],
      status: 'OK'
    };

    test('searchPlaces returns suggestions successfully', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: () => Promise.resolve(mockPlacesResponse)
      } as Response);

      const results = await searchPlaces('Colombo Fort');

      expect(results).toHaveLength(1);
      expect(results[0].place_id).toBe('place_123');
      expect(results[0].structured_formatting.main_text).toBe('Colombo Fort');
      
      expect(mockFetch).toHaveBeenCalledWith(
        expect.stringContaining('place/autocomplete/json')
      );
    });

    test('searchPlaces handles empty query', async () => {
      const results = await searchPlaces('');
      expect(results).toEqual([]);
      expect(mockFetch).not.toHaveBeenCalled();
    });

    test('searchPlaces handles API error', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 400,
        statusText: 'Bad Request'
      } as Response);

      await expect(searchPlaces('test')).rejects.toThrow('Places API request failed: 400 Bad Request');
    });

    test('searchPlaces handles REQUEST_DENIED status', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve({ status: 'REQUEST_DENIED' })
      } as Response);

      await expect(searchPlaces('test')).rejects.toThrow('Places API request denied');
    });

    test('searchPlaces handles ZERO_RESULTS status', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve({ status: 'ZERO_RESULTS', predictions: [] })
      } as Response);

      const results = await searchPlaces('nonexistent place');
      expect(results).toEqual([]);
    });

    test('searchPlaces includes location bias when provided', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockPlacesResponse)
      } as Response);

      const userLocation = { latitude: 6.9271, longitude: 79.8612 };
      await searchPlaces('test', { location: userLocation, radius: 10000 });

      expect(mockFetch).toHaveBeenCalledWith(
        expect.stringContaining('location=6.9271,79.8612')
      );
      expect(mockFetch).toHaveBeenCalledWith(
        expect.stringContaining('radius=10000')
      );
    });
  });

  describe('Place Details', () => {
    const mockPlaceDetails = {
      id: 'place_123',
      place_id: 'place_123',
      name: 'Colombo Fort',
      formatted_address: 'Colombo Fort, Colombo 00100, Sri Lanka',
      geometry: {
        location: {
          lat: 6.9320,
          lng: 79.8438
        }
      },
      types: ['establishment', 'point_of_interest']
    };

    test('getPlaceDetails returns place information successfully', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve({ status: 'OK', result: mockPlaceDetails })
      } as Response);

      const result = await getPlaceDetails('place_123');

      expect(result.place_id).toBe('place_123');
      expect(result.name).toBe('Colombo Fort');
      expect(result.geometry.location.lat).toBe(6.9320);
      
      expect(mockFetch).toHaveBeenCalledWith(
        expect.stringContaining('place/details/json')
      );
    });

    test('getPlaceDetails handles API error', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 404
      } as Response);

      await expect(getPlaceDetails('invalid_place')).rejects.toThrow(
        'Place Details API request failed: 404'
      );
    });
  });

  describe('Geocoding', () => {
    const mockGeocodeResponse = {
      results: [
        {
          address_components: [
            { long_name: 'Colombo', short_name: 'Colombo', types: ['locality'] }
          ],
          formatted_address: 'Colombo, Sri Lanka',
          geometry: {
            location: { lat: 6.9271, lng: 79.8612 },
            location_type: 'APPROXIMATE' as const,
            viewport: {
              northeast: { lat: 6.9284, lng: 79.8625 },
              southwest: { lat: 6.9258, lng: 79.8599 }
            }
          },
          place_id: 'geo_123',
          types: ['locality', 'political']
        }
      ],
      status: 'OK' as const
    };

    test('geocodeAddress returns results successfully', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockGeocodeResponse)
      } as Response);

      const results = await geocodeAddress('Colombo, Sri Lanka');

      expect(results).toHaveLength(1);
      expect(results[0].formatted_address).toBe('Colombo, Sri Lanka');
      expect(results[0].geometry.location.lat).toBe(6.9271);
    });

    test('reverseGeocode returns address from coordinates', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockGeocodeResponse)
      } as Response);

      const coordinates = { latitude: 6.9271, longitude: 79.8612 };
      const results = await reverseGeocode(coordinates);

      expect(results).toHaveLength(1);
      expect(mockFetch).toHaveBeenCalledWith(
        expect.stringContaining('latlng=6.9271,79.8612')
      );
    });
  });

  describe('Utility Functions', () => {
    test('suggestionToSearchLocation converts correctly', () => {
      const suggestion: PlaceSuggestion = {
        place_id: 'place_123',
        description: 'Test Place, Sri Lanka',
        matched_substrings: [],
        reference: 'ref_123',
        structured_formatting: {
          main_text: 'Test Place',
          main_text_matched_substrings: []
        },
        types: ['establishment'],
        terms: []
      };

      const location = suggestionToSearchLocation(suggestion);

      expect(location.id).toBe('place_123');
      expect(location.name).toBe('Test Place');
      expect(location.address).toBe('Test Place, Sri Lanka');
      expect(location.placeId).toBe('place_123');
    });

    test('placeDetailsToSearchLocation converts correctly', () => {
      const details: PlaceDetails = {
        id: 'place_123',
        place_id: 'place_123',
        name: 'Test Place',
        formatted_address: 'Test Place, Sri Lanka',
        geometry: {
          location: { lat: 6.9271, lng: 79.8612 }
        },
        types: ['establishment']
      };

      const location = placeDetailsToSearchLocation(details);

      expect(location.coordinates.latitude).toBe(6.9271);
      expect(location.coordinates.longitude).toBe(79.8612);
    });

    test('getPlaceIcon returns correct icons for different types', () => {
      expect(getPlaceIcon(['airport'])).toBe('plane');
      expect(getPlaceIcon(['restaurant'])).toBe('coffee');
      expect(getPlaceIcon(['hospital'])).toBe('heart');
      expect(getPlaceIcon(['school'])).toBe('book-open');
      expect(getPlaceIcon(['bank'])).toBe('credit-card');
      expect(getPlaceIcon(['unknown_type'])).toBe('map-pin');
      expect(getPlaceIcon(['establishment'])).toBe('map-pin');
    });

    test('getPlaceIcon prioritizes first matching type', () => {
      expect(getPlaceIcon(['airport', 'restaurant'])).toBe('plane');
      expect(getPlaceIcon(['unknown_type', 'hospital'])).toBe('heart');
    });
  });

  describe('Error Handling', () => {
    test('throws error when API key is not configured', async () => {
      delete process.env.EXPO_PUBLIC_GOOGLE_MAPS_API_KEY;

      await expect(searchPlaces('test')).rejects.toThrow(
        'Google Maps API key is not configured'
      );
    });

    test('handles network errors gracefully', async () => {
      mockFetch.mockRejectedValueOnce(new Error('Network error'));

      await expect(searchPlaces('test')).rejects.toThrow('Network error');
    });

    test('handles malformed JSON response', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.reject(new Error('Invalid JSON'))
      } as Response);

      await expect(searchPlaces('test')).rejects.toThrow('Invalid JSON');
    });
  });
});