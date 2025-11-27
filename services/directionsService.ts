/**
 * Google Directions API Service
 * Handles route fetching, processing, and safety enhancement
 */

import {
    DirectionsRequest,
    GoogleRoute,
    RiskZone,
    RouteCoordinate,
    SafeRoute,
} from '@/types/routes';
import {
    enhanceRouteWithSafety,
    rankRoutesBySafety,
} from '@/utils/safeRouting';

// ============================================================================
// GOOGLE DIRECTIONS API CONFIGURATION
// ============================================================================

const GOOGLE_MAPS_API_KEY = process.env.EXPO_PUBLIC_GOOGLE_MAPS_API_KEY || '';
const DIRECTIONS_API_BASE_URL = 'https://maps.googleapis.com/maps/api/directions/json';

/**
 * Default request parameters for Google Directions API
 */
const DEFAULT_REQUEST_PARAMS = {
  alternatives: true,
  units: 'metric',
  language: 'en',
  region: 'LK', // Sri Lanka
  avoid: '',
  departure_time: 'now',
};

// ============================================================================
// API REQUEST BUILDING
// ============================================================================

/**
 * Build Google Directions API URL with parameters
 * @param request Direction request parameters
 * @returns Complete API URL
 */
function buildDirectionsUrl(request: DirectionsRequest): string {
  // Helper function to format coordinates
  const formatCoord = (coord: RouteCoordinate | string) => {
    if (typeof coord === 'string') return coord;
    return `${coord.latitude},${coord.longitude}`;
  };

  const params = new URLSearchParams({
    origin: formatCoord(request.origin),
    destination: formatCoord(request.destination),
    mode: (request.travelMode || 'DRIVING').toLowerCase(),
    alternatives: String(request.alternatives || true),
    units: 'metric',
    language: request.language || DEFAULT_REQUEST_PARAMS.language,
    region: request.region || DEFAULT_REQUEST_PARAMS.region,
    key: GOOGLE_MAPS_API_KEY,
  });

  // Add avoidance parameters
  const avoidOptions = [];
  if (request.avoidTolls) avoidOptions.push('tolls');
  if (request.avoidHighways) avoidOptions.push('highways');
  if (request.avoidFerries) avoidOptions.push('ferries');
  
  if (avoidOptions.length > 0) {
    params.append('avoid', avoidOptions.join('|'));
  }

  // Add departure time
  if (request.departureTime) {
    params.append('departure_time', request.departureTime);
  }

  return `${DIRECTIONS_API_BASE_URL}?${params.toString()}`;
}

// ============================================================================
// API RESPONSE HANDLING
// ============================================================================

/**
 * Validate Google Directions API response
 * @param response API response object
 * @throws Error if response is invalid
 */
function validateDirectionsResponse(response: any): void {
  if (!response) {
    throw new Error('Empty response from Google Directions API');
  }

  if (response.status !== 'OK') {
    const statusMessages: Record<string, string> = {
      NOT_FOUND: 'One or more locations could not be geocoded',
      ZERO_RESULTS: 'No routes found between the specified locations',
      MAX_WAYPOINTS_EXCEEDED: 'Too many waypoints in the request',
      MAX_ROUTE_LENGTH_EXCEEDED: 'Requested route is too long',
      INVALID_REQUEST: 'Invalid request parameters',
      OVER_DAILY_LIMIT: 'API quota exceeded',
      OVER_QUERY_LIMIT: 'Rate limit exceeded',
      REQUEST_DENIED: 'Request denied - check API key',
      UNKNOWN_ERROR: 'Unknown server error',
    };

    const message = statusMessages[response.status] || `API error: ${response.status}`;
    throw new Error(message);
  }

  if (!response.routes || !Array.isArray(response.routes) || response.routes.length === 0) {
    throw new Error('No routes found in API response');
  }
}

/**
 * Parse Google Directions API response into structured route objects
 * @param response Raw API response from Google Directions API
 * @returns Array of parsed Google routes
 */
function parseDirectionsResponse(response: any): GoogleRoute[] {
  validateDirectionsResponse(response);

  return response.routes.map((route: any, index: number) => {
    return {
      summary: route.summary || `Route ${index + 1}`,
      legs: route.legs,
      overviewPolyline: route.overview_polyline.points,
      bounds: route.bounds,
      warnings: route.warnings || [],
      waypointOrder: route.waypoint_order || [],
    };
  });
}

// ============================================================================
// MAIN SERVICE FUNCTIONS
// ============================================================================

/**
 * Fetch route alternatives from Google Directions API
 * @param request Direction request parameters
 * @returns Promise resolving to array of Google routes
 * @throws Error if API request fails or returns invalid data
 */
export async function fetchRouteAlternatives(request: DirectionsRequest): Promise<GoogleRoute[]> {
  try {
    const url = buildDirectionsUrl(request);
    
    
    const response = await fetch(url);
    
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }

    const data: any = await response.json();
    const routes = parseDirectionsResponse(data);
    
    
    return routes;
  } catch (error) {
    console.error('Error fetching route alternatives:', error);
    throw error instanceof Error ? error : new Error('Unknown error occurred');
  }
}

/**
 * Fetch and enhance routes with safety analysis
 * @param request Direction request parameters
 * @param riskZones Array of risk zones for safety analysis
 * @param options Optional processing preferences
 * @returns Promise resolving to array of enhanced safe routes
 */
export async function fetchSafeRoutes(
  request: DirectionsRequest,
  riskZones: RiskZone[],
  options: {
    prioritizeSafety?: boolean;
    safetyThreshold?: number;
    maxDetourTime?: number;
  } = {}
): Promise<SafeRoute[]> {
  try {
    // Fetch route alternatives from Google
    const googleRoutes = await fetchRouteAlternatives(request);
    
    
    
    // Enhance each route with safety scoring
    const enhancedRoutes = googleRoutes.map((route, index) =>
      enhanceRouteWithSafety(route, riskZones, index)
    );
    
    // Rank and filter routes based on safety preferences
    const {
      prioritizeSafety = true,
      safetyThreshold = 50,
      maxDetourTime = 15,
    } = options;
    
    const rankedRoutes = rankRoutesBySafety(
      enhancedRoutes,
      prioritizeSafety,
      safetyThreshold,
      maxDetourTime
    );
    
    
    return rankedRoutes;
  } catch (error) {
    console.error('Error fetching safe routes:', error);
    throw error instanceof Error ? error : new Error('Failed to fetch safe routes');
  }
}

// ============================================================================
// UTILITY FUNCTIONS
// ============================================================================

/**
 * Create a simple directions request for common use cases
 * @param origin Starting coordinates
 * @param destination Ending coordinates
 * @param mode Transportation mode
 * @returns Basic directions request
 */
export function createDirectionsRequest(
  origin: RouteCoordinate,
  destination: RouteCoordinate,
  travelMode: 'DRIVING' | 'WALKING' | 'BICYCLING' | 'TRANSIT' = 'DRIVING'
): DirectionsRequest {
  return {
    origin,
    destination,
    travelMode,
    alternatives: true,
    language: 'en',
    region: 'LK',
  };
}

/**
 * Estimate travel time in minutes from route duration
 * @param route Route object with leg information
 * @returns Estimated travel time in minutes
 */
export function estimateTravelTime(route: GoogleRoute | SafeRoute): number {
  const totalSeconds = route.legs.reduce((sum, leg) => sum + leg.duration.value, 0);
  return Math.round(totalSeconds / 60);
}

/**
 * Format distance for display
 * @param meters Distance in meters
 * @returns Formatted distance string
 */
export function formatDistance(meters: number): string {
  if (meters < 1000) {
    return `${Math.round(meters)} m`;
  }
  
  const kilometers = meters / 1000;
  if (kilometers < 10) {
    return `${kilometers.toFixed(1)} km`;
  }
  
  return `${Math.round(kilometers)} km`;
}

/**
 * Format duration for display
 * @param seconds Duration in seconds
 * @returns Formatted duration string
 */
export function formatDuration(seconds: number): string {
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);
  const remainingMinutes = minutes % 60;
  
  if (hours > 0) {
    return remainingMinutes > 0 
      ? `${hours}h ${remainingMinutes}m`
      : `${hours}h`;
  }
  
  return `${minutes}m`;
}

/**
 * Check if API key is configured
 * @returns True if API key is available
 */
export function isApiKeyConfigured(): boolean {
  return Boolean(GOOGLE_MAPS_API_KEY && GOOGLE_MAPS_API_KEY.trim() !== '');
}

/**
 * Get API configuration status for debugging
 * @returns Configuration status object
 */
export function getApiStatus() {
  return {
    hasApiKey: isApiKeyConfigured(),
    apiKeyLength: GOOGLE_MAPS_API_KEY.length,
    baseUrl: DIRECTIONS_API_BASE_URL,
    defaultParams: DEFAULT_REQUEST_PARAMS,
  };
}

export default {
  fetchRouteAlternatives,
  fetchSafeRoutes,
  createDirectionsRequest,
  estimateTravelTime,
  formatDistance,
  formatDuration,
  isApiKeyConfigured,
  getApiStatus,
};