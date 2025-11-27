/**
 * Geocoding Service
 * Google Places API and Geocoding API integration for location search
 */

import { RouteCoordinate } from '@/types/routes';

// ============================================================================
// TYPES & INTERFACES
// ============================================================================

export interface PlaceDetails {
  id: string;
  name: string;
  formatted_address: string;
  geometry: {
    location: {
      lat: number;
      lng: number;
    };
  };
  place_id: string;
  types: string[];
}

export interface PlaceSuggestion {
  place_id: string;
  description: string;
  matched_substrings: {
    length: number;
    offset: number;
  }[];
  reference: string;
  structured_formatting: {
    main_text: string;
    secondary_text?: string;
    main_text_matched_substrings: {
      length: number;
      offset: number;
    }[];
  };
  types: string[];
  terms: {
    offset: number;
    value: string;
  }[];
}

export interface AutocompleteResponse {
  predictions: PlaceSuggestion[];
  status: 'OK' | 'ZERO_RESULTS' | 'INVALID_REQUEST' | 'OVER_QUERY_LIMIT' | 'REQUEST_DENIED' | 'UNKNOWN_ERROR';
}

export interface GeocodeResult {
  address_components: {
    long_name: string;
    short_name: string;
    types: string[];
  }[];
  formatted_address: string;
  geometry: {
    bounds?: {
      northeast: { lat: number; lng: number };
      southwest: { lat: number; lng: number };
    };
    location: {
      lat: number;
      lng: number;
    };
    location_type: 'ROOFTOP' | 'RANGE_INTERPOLATED' | 'GEOMETRIC_CENTER' | 'APPROXIMATE';
    viewport: {
      northeast: { lat: number; lng: number };
      southwest: { lat: number; lng: number };
    };
  };
  place_id: string;
  plus_code?: {
    compound_code: string;
    global_code: string;
  };
  types: string[];
}

export interface GeocodeResponse {
  results: GeocodeResult[];
  status: 'OK' | 'ZERO_RESULTS' | 'OVER_QUERY_LIMIT' | 'REQUEST_DENIED' | 'INVALID_REQUEST' | 'UNKNOWN_ERROR';
}

export interface SearchLocation {
  id: string;
  name: string;
  address: string;
  coordinates: RouteCoordinate;
  type: string[];
  placeId: string;
}

// ============================================================================
// CONFIGURATION
// ============================================================================

const GOOGLE_PLACES_API_BASE_URL = 'https://maps.googleapis.com/maps/api/place';
const GOOGLE_GEOCODING_API_BASE_URL = 'https://maps.googleapis.com/maps/api/geocode';

// Default to Sri Lanka for better local results
const DEFAULT_REGION = 'LK';
const DEFAULT_LOCATION = '6.9271,79.8612'; // Colombo coordinates for bias

/**
 * Get the Google Maps API key from environment variables
 */
function getApiKey(): string {
  const apiKey = process.env.EXPO_PUBLIC_GOOGLE_MAPS_API_KEY;
  
  if (!apiKey || apiKey.trim() === '') {
    throw new Error('Google Maps API key is not configured. Please set EXPO_PUBLIC_GOOGLE_MAPS_API_KEY in your environment variables.');
  }
  
  // Remove any quotes and trim whitespace
  const cleanedKey = apiKey.replace(/['"]/g, '').trim();
  
  if (cleanedKey.length < 10) {
    throw new Error('Google Maps API key appears to be invalid (too short).');
  }
  
  return cleanedKey;
}

/**
 * Check if the API key is properly configured
 */
export function isGeocodingConfigured(): boolean {
  try {
    const apiKey = getApiKey();
    console.log('API key configured:', apiKey.substring(0, 10) + '...');
    return apiKey.length > 10; // Basic validation
  } catch (error) {
    console.error('API key configuration error:', error);
    return false;
  }
}

// ============================================================================
// PLACES AUTOCOMPLETE API
// ============================================================================

/**
 * Search for place suggestions using Google Places Autocomplete API
 * @param query Search query
 * @param options Additional search options
 * @returns Array of place suggestions
 */
export async function searchPlaces(
  query: string, 
  options: {
    location?: RouteCoordinate;
    radius?: number;
    types?: string;
    language?: string;
  } = {}
): Promise<PlaceSuggestion[]> {
  if (!query.trim()) {
    return [];
  }

  try {
    const apiKey = getApiKey();
    console.log('Using API key for places search:', apiKey.substring(0, 10) + '...');
    
    // Build URL parameters
    const params = new URLSearchParams({
      input: query.trim(),
      key: apiKey,
      region: DEFAULT_REGION,
      language: options.language || 'en',
    });

    // Add location bias if provided
    if (options.location) {
      params.append('location', `${options.location.latitude},${options.location.longitude}`);
      params.append('radius', (options.radius || 50000).toString()); // 50km default radius
      console.log('Using user location bias:', options.location);
    } else {
      // Use Colombo as default bias
      params.append('location', DEFAULT_LOCATION);
      params.append('radius', '100000'); // 100km radius for Sri Lanka
      console.log('Using default location bias:', DEFAULT_LOCATION);
    }

    // Add place types filter if provided
    if (options.types) {
      params.append('types', options.types);
    }

    const url = `${GOOGLE_PLACES_API_BASE_URL}/autocomplete/json?${params.toString()}`;
    console.log('Places API URL:', url.replace(apiKey, 'API_KEY_HIDDEN'));
    
    console.log('Searching places for:', query);
    
    const response = await fetch(url);
    
    if (!response.ok) {
      throw new Error(`Places API request failed: ${response.status} ${response.statusText}`);
    }
    
    const data: AutocompleteResponse = await response.json();
    
    if (data.status === 'REQUEST_DENIED') {
      throw new Error('Places API request denied. Check your API key and billing setup.');
    }
    
    if (data.status === 'OVER_QUERY_LIMIT') {
      throw new Error('Places API quota exceeded. Please try again later.');
    }
    
    if (data.status === 'ZERO_RESULTS') {
      console.log('No places found for query:', query);
      return [];
    }
    
    if (data.status !== 'OK') {
      throw new Error(`Places API error: ${data.status}`);
    }
    
    console.log(`Found ${data.predictions.length} place suggestions`);
    return data.predictions;
    
  } catch (error) {
    console.error('Error searching places:', error);
    throw error instanceof Error ? error : new Error('Unknown error occurred while searching places');
  }
}

// ============================================================================
// PLACE DETAILS API
// ============================================================================

/**
 * Get detailed information about a specific place
 * @param placeId Google Place ID
 * @returns Detailed place information
 */
export async function getPlaceDetails(placeId: string): Promise<PlaceDetails> {
  try {
    const apiKey = getApiKey();
    
    const params = new URLSearchParams({
      place_id: placeId,
      key: apiKey,
      fields: 'place_id,name,formatted_address,geometry,types',
      language: 'en',
    });
    
    const url = `${GOOGLE_PLACES_API_BASE_URL}/details/json?${params.toString()}`;
    console.log('Place Details API URL:', url.replace(apiKey, 'API_KEY_HIDDEN'));
    
    console.log('Fetching place details for:', placeId);
    
    const response = await fetch(url);
    
    if (!response.ok) {
      console.error('Place Details API HTTP error:', response.status, response.statusText);
      throw new Error(`Place Details API request failed: ${response.status} ${response.statusText}`);
    }
    
    const data = await response.json();
    console.log('Place Details API response:', JSON.stringify(data, null, 2));
    
    if (data.status !== 'OK') {
      console.error('Place Details API error status:', data.status);
      if (data.error_message) {
        console.error('Place Details API error message:', data.error_message);
      }
      throw new Error(`Place Details API error: ${data.status}`);
    }
    
    if (!data.result) {
      throw new Error('No place details found');
    }
    
    console.log('Retrieved place details successfully:', data.result);
    return data.result;
    
  } catch (error) {
    console.error('Error fetching place details:', error);
    throw error instanceof Error ? error : new Error('Unknown error occurred while fetching place details');
  }
}

// ============================================================================
// GEOCODING API
// ============================================================================

/**
 * Convert an address to coordinates using Google Geocoding API
 * @param address Address to geocode
 * @returns Geocoding results
 */
export async function geocodeAddress(address: string): Promise<GeocodeResult[]> {
  if (!address.trim()) {
    return [];
  }

  try {
    const apiKey = getApiKey();
    
    const params = new URLSearchParams({
      address: address.trim(),
      key: apiKey,
      region: DEFAULT_REGION,
      language: 'en',
    });
    
    const url = `${GOOGLE_GEOCODING_API_BASE_URL}/json?${params.toString()}`;
    
    console.log('Geocoding address:', address);
    
    const response = await fetch(url);
    
    if (!response.ok) {
      throw new Error(`Geocoding API request failed: ${response.status} ${response.statusText}`);
    }
    
    const data: GeocodeResponse = await response.json();
    
    if (data.status === 'REQUEST_DENIED') {
      throw new Error('Geocoding API request denied. Check your API key and billing setup.');
    }
    
    if (data.status === 'OVER_QUERY_LIMIT') {
      throw new Error('Geocoding API quota exceeded. Please try again later.');
    }
    
    if (data.status === 'ZERO_RESULTS') {
      console.log('No geocoding results found for:', address);
      return [];
    }
    
    if (data.status !== 'OK') {
      throw new Error(`Geocoding API error: ${data.status}`);
    }
    
    console.log(`Found ${data.results.length} geocoding results`);
    return data.results;
    
  } catch (error) {
    console.error('Error geocoding address:', error);
    throw error instanceof Error ? error : new Error('Unknown error occurred while geocoding address');
  }
}

/**
 * Convert coordinates to an address using reverse geocoding
 * @param coordinates Coordinates to reverse geocode
 * @returns Address information
 */
export async function reverseGeocode(coordinates: RouteCoordinate): Promise<GeocodeResult[]> {
  try {
    const apiKey = getApiKey();
    
    const params = new URLSearchParams({
      latlng: `${coordinates.latitude},${coordinates.longitude}`,
      key: apiKey,
      language: 'en',
    });
    
    const url = `${GOOGLE_GEOCODING_API_BASE_URL}/json?${params.toString()}`;
    
    console.log('Reverse geocoding coordinates:', coordinates);
    
    const response = await fetch(url);
    
    if (!response.ok) {
      throw new Error(`Reverse geocoding API request failed: ${response.status} ${response.statusText}`);
    }
    
    const data: GeocodeResponse = await response.json();
    
    if (data.status !== 'OK') {
      throw new Error(`Reverse geocoding API error: ${data.status}`);
    }
    
    console.log(`Found ${data.results.length} reverse geocoding results`);
    return data.results;
    
  } catch (error) {
    console.error('Error reverse geocoding:', error);
    throw error instanceof Error ? error : new Error('Unknown error occurred while reverse geocoding');
  }
}

// ============================================================================
// UTILITY FUNCTIONS
// ============================================================================

/**
 * Convert Google Place suggestion to SearchLocation format
 */
export function suggestionToSearchLocation(
  suggestion: PlaceSuggestion,
  coordinates?: RouteCoordinate
): SearchLocation {
  return {
    id: suggestion.place_id,
    name: suggestion.structured_formatting.main_text,
    address: suggestion.description,
    coordinates: coordinates || { latitude: 0, longitude: 0 }, // Will be filled by place details
    type: suggestion.types,
    placeId: suggestion.place_id,
  };
}

/**
 * Convert PlaceDetails to SearchLocation format
 */
export function placeDetailsToSearchLocation(details: PlaceDetails): SearchLocation {
  return {
    id: details.place_id,
    name: details.name,
    address: details.formatted_address,
    coordinates: {
      latitude: details.geometry.location.lat,
      longitude: details.geometry.location.lng,
    },
    type: details.types,
    placeId: details.place_id,
  };
}

/**
 * Convert GeocodeResult to SearchLocation format
 */
export function geocodeResultToSearchLocation(result: GeocodeResult): SearchLocation {
  const mainName = result.address_components[0]?.long_name || 'Unknown Location';
  
  return {
    id: result.place_id,
    name: mainName,
    address: result.formatted_address,
    coordinates: {
      latitude: result.geometry.location.lat,
      longitude: result.geometry.location.lng,
    },
    type: result.types,
    placeId: result.place_id,
  };
}

/**
 * Get place category icon based on place types
 */
export function getPlaceIcon(types: string[]): string {
  // Define priority order for place types
  const typeIconMap: Record<string, string> = {
    // Transportation
    'airport': 'plane',
    'bus_station': 'truck',
    'subway_station': 'navigation',
    'train_station': 'navigation',
    'gas_station': 'zap',
    
    // Accommodation
    'lodging': 'home',
    'hotel': 'home',
    
    // Food & Drink
    'restaurant': 'coffee',
    'food': 'coffee',
    'meal_takeaway': 'coffee',
    'cafe': 'coffee',
    
    // Shopping
    'shopping_mall': 'shopping-bag',
    'store': 'shopping-bag',
    'supermarket': 'shopping-cart',
    
    // Healthcare
    'hospital': 'heart',
    'pharmacy': 'heart',
    'health': 'heart',
    
    // Education
    'school': 'book-open',
    'university': 'book-open',
    
    // Finance
    'bank': 'credit-card',
    'atm': 'credit-card',
    
    // Entertainment
    'movie_theater': 'film',
    'amusement_park': 'smile',
    
    // Government & Public
    'city_hall': 'flag',
    'police': 'shield',
    'fire_station': 'shield',
    'post_office': 'mail',
    
    // Religious
    'place_of_worship': 'star',
    
    // Default
    'establishment': 'map-pin',
    'point_of_interest': 'map-pin',
  };
  
  // Find the first matching type
  for (const type of types) {
    if (typeIconMap[type]) {
      return typeIconMap[type];
    }
  }
  
  // Default icon
  return 'map-pin';
}

/**
 * Test function to verify geocoding service is working
 */
export async function testGeocodingService(): Promise<{ success: boolean; message: string; details?: any }> {
  try {
    console.log('Testing geocoding service...');
    
    // Test 1: Check API key
    const status = getGeocodingStatus();
    console.log('Geocoding status:', status);
    
    if (!status.hasApiKey) {
      return { success: false, message: 'API key not configured' };
    }
    
    // Test 2: Simple search
    console.log('Testing places search...');
    const searchResults = await searchPlaces('Colombo');
    
    if (searchResults.length === 0) {
      return { success: false, message: 'No search results found for test query' };
    }
    
    console.log(`Search test passed: found ${searchResults.length} results`);
    
    // Test 3: Place details
    console.log('Testing place details...');
    const placeDetails = await getPlaceDetails(searchResults[0].place_id);
    
    if (!placeDetails.geometry?.location) {
      return { success: false, message: 'Place details missing coordinates' };
    }
    
    console.log('Place details test passed:', placeDetails.name);
    
    return {
      success: true,
      message: 'Geocoding service is working correctly',
      details: {
        searchResults: searchResults.length,
        placeDetails: {
          name: placeDetails.name,
          coordinates: placeDetails.geometry.location
        }
      }
    };
    
  } catch (error) {
    console.error('Geocoding test failed:', error);
    return {
      success: false,
      message: error instanceof Error ? error.message : 'Unknown error during test',
      details: { error: String(error) }
    };
  }
}

/**
 * Get API status and configuration information
 */
export function getGeocodingStatus() {
  return {
    hasApiKey: isGeocodingConfigured(),
    apiKeyLength: isGeocodingConfigured() ? getApiKey().length : 0,
    placesApiUrl: GOOGLE_PLACES_API_BASE_URL,
    geocodingApiUrl: GOOGLE_GEOCODING_API_BASE_URL,
    defaultRegion: DEFAULT_REGION,
    defaultLocation: DEFAULT_LOCATION,
  };
}