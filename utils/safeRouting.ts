/**
 * Safe Route Algorithm Implementation
 * Core safety scoring system for intelligent route analysis
 */

import {
  GoogleRoute,
  RiskZone,
  RouteCoordinate,
  SafeRoute,
  SAFETY_ALGORITHM_CONSTANTS,
  SAFETY_COLORS,
  SafetyFactor,
  SafetyScore,
} from '@/types/routes';
import polyline from '@mapbox/polyline';

// ============================================================================
// GEOSPATIAL UTILITY FUNCTIONS
// ============================================================================

/**
 * Calculate distance between two coordinates using Haversine formula
 * @param coord1 First coordinate
 * @param coord2 Second coordinate
 * @returns Distance in meters
 */
/**
 * Haversine distance between two coordinates in meters.
 */
export function calculateDistance(coord1: RouteCoordinate, coord2: RouteCoordinate): number {
  const R = 6371000; // Earth's radius in meters
  const lat1Rad = (coord1.latitude * Math.PI) / 180;
  const lat2Rad = (coord2.latitude * Math.PI) / 180;
  const deltaLatRad = ((coord2.latitude - coord1.latitude) * Math.PI) / 180;
  const deltaLngRad = ((coord2.longitude - coord1.longitude) * Math.PI) / 180;

  const a =
    Math.sin(deltaLatRad / 2) * Math.sin(deltaLatRad / 2) +
    Math.cos(lat1Rad) * Math.cos(lat2Rad) * Math.sin(deltaLngRad / 2) * Math.sin(deltaLngRad / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return R * c;
}

/**
 * Check if a point is within a given radius of a risk zone
 * @param point Point to check
 * @param riskZone Risk zone with coordinates and radius
 * @returns True if point is within risk zone
 */
/**
 * Checks if a point lies within a circular risk zone radius.
 */
export function isPointInRiskZone(point: RouteCoordinate, riskZone: RiskZone): boolean {
  const distance = calculateDistance(point, riskZone.coordinates);
  return distance <= riskZone.radius;
}

/**
 * Calculate proximity factor for risk impact (closer risks have more impact)
 * @param distance Distance from risk zone center
 * @param riskRadius Risk zone radius
 * @returns Proximity factor (0-1, where 1 is maximum impact)
 */
/**
 * Converts distance to a proximity factor [0,1] with 1 at center, 0 at radius.
 */
export function calculateProximityFactor(distance: number, riskRadius: number): number {
  if (distance >= riskRadius) return 0;
  
  // Linear decay within risk zone, maximum impact at center
  const normalizedDistance = distance / riskRadius;
  return 1 - normalizedDistance;
}

// ============================================================================
// POLYLINE PROCESSING
// ============================================================================

/**
 * Decode Google Maps polyline string to array of coordinates
 * @param encodedPolyline Encoded polyline string from Google Directions API
 * @returns Array of decoded coordinates
 */
export function decodePolyline(encodedPolyline: string): RouteCoordinate[] {
  try {
    const decoded = polyline.decode(encodedPolyline);
    return decoded.map(([latitude, longitude]: [number, number]) => ({
      latitude,
      longitude,
    }));
  } catch (error) {
    console.error('Error decoding polyline:', error);
    return [];
  }
}

/**
 * Sample route coordinates at regular intervals for analysis
 * @param coordinates Route coordinates
 * @param sampleDistance Distance between samples in meters (default: 50m)
 * @returns Sampled coordinates for risk analysis
 */
export function sampleRouteCoordinates(
  coordinates: RouteCoordinate[],
  sampleDistance: number = 50
): RouteCoordinate[] {
  if (coordinates.length < 2) return coordinates;

  const sampledCoords: RouteCoordinate[] = [coordinates[0]];
  let accumulatedDistance = 0;
  
  for (let i = 1; i < coordinates.length; i++) {
    const segmentDistance = calculateDistance(coordinates[i - 1], coordinates[i]);
    accumulatedDistance += segmentDistance;
    
    // Add coordinate if we've traveled the sample distance
    if (accumulatedDistance >= sampleDistance) {
      sampledCoords.push(coordinates[i]);
      accumulatedDistance = 0;
    }
  }
  
  // Always include the last coordinate
  if (sampledCoords[sampledCoords.length - 1] !== coordinates[coordinates.length - 1]) {
    sampledCoords.push(coordinates[coordinates.length - 1]);
  }
  
  return sampledCoords;
}

// ============================================================================
// SAFETY SCORING ALGORITHM
// ============================================================================

/**
 * Analyze route against risk zones to identify safety concerns
 * @param routeCoordinates Decoded route coordinates
 * @param riskZones Array of risk zones to check against
 * @returns Array of risk zones that intersect with the route
 */
export function analyzeRouteRisks(
  routeCoordinates: RouteCoordinate[],
  riskZones: RiskZone[]
): RiskZone[] {
  const activeRiskZones = riskZones.filter(zone => zone.isActive);
  const encounteredRisks: RiskZone[] = [];
  
  // Sample route coordinates for efficient analysis
  const sampledCoords = sampleRouteCoordinates(routeCoordinates, 50);
  
  for (const riskZone of activeRiskZones) {
    // Check if any route point intersects with this risk zone
    const hasIntersection = sampledCoords.some(coord => 
      isPointInRiskZone(coord, riskZone)
    );
    
    if (hasIntersection) {
      encounteredRisks.push(riskZone);
    }
  }
  
  return encounteredRisks;
}

/**
 * Calculate penalty for a specific risk zone intersection
 * @param riskZone Risk zone that intersects with route
 * @param routeCoordinates Route coordinates for proximity calculation
 * @returns Calculated penalty points
 */
export function calculateRiskPenalty(
  riskZone: RiskZone,
  routeCoordinates: RouteCoordinate[]
): number {
  const { RISK_PENALTIES, SEVERITY_MULTIPLIERS } = SAFETY_ALGORITHM_CONSTANTS;
  
  // Base penalty for this risk type
  const basePenalty = RISK_PENALTIES[riskZone.type] || 10;
  
  // Severity multiplier
  const severityMultiplier = SEVERITY_MULTIPLIERS[riskZone.severity];
  
  // Find closest point on route to risk zone for proximity calculation
  let minDistance = Infinity;
  for (const coord of routeCoordinates) {
    const distance = calculateDistance(coord, riskZone.coordinates);
    minDistance = Math.min(minDistance, distance);
  }
  
  // Calculate proximity factor (risks closer to route have more impact)
  const proximityFactor = minDistance <= riskZone.radius 
    ? calculateProximityFactor(minDistance, riskZone.radius)
    : 0;
  
  // Report count factor (more reports = higher penalty)
  const reportCountFactor = Math.min(1 + (riskZone.reportCount * 0.1), 2);
  
  return basePenalty * severityMultiplier * proximityFactor * reportCountFactor;
}

/**
 * Calculate comprehensive safety score for a route
 * @param routeCoordinates Decoded route coordinates
 * @param riskZones Array of risk zones to analyze against
 * @returns Safety score object with detailed breakdown
 */
export function calculateSafetyScore(
  routeCoordinates: RouteCoordinate[],
  riskZones: RiskZone[]
): SafetyScore {
  const { BASE_SCORE, SCORE_THRESHOLDS } = SAFETY_ALGORITHM_CONSTANTS;
  
  // Start with perfect score
  let currentScore: number = BASE_SCORE;
  const reasons: SafetyFactor[] = [];
  
  // Analyze risks encountered on this route
  const encounteredRisks = analyzeRouteRisks(routeCoordinates, riskZones);
  
  // Apply penalties for each risk encountered
  for (const risk of encounteredRisks) {
    const penalty = calculateRiskPenalty(risk, routeCoordinates);
    currentScore -= penalty;
    
    reasons.push({
      type: risk.type,
      impact: penalty,
      description: risk.description,
      severity: risk.severity,
    });
  }
  
  // Ensure score doesn't go below 0
  const finalScore = Math.max(0, Math.round(currentScore));
  
  // Determine safety level based on score thresholds
  let level: SafetyScore['level'] = 'DANGEROUS';
  if (finalScore >= SCORE_THRESHOLDS.SAFE) {
    level = 'SAFE';
  } else if (finalScore >= SCORE_THRESHOLDS.MODERATE) {
    level = 'MODERATE';
  } else if (finalScore >= SCORE_THRESHOLDS.RISKY) {
    level = 'RISKY';
  }
  
  return {
    score: finalScore,
    level,
    reasons,
  };
}

// ============================================================================
// ROUTE PROCESSING & ENHANCEMENT
// ============================================================================

/**
 * Process a Google route and enhance it with safety analysis
 * @param googleRoute Raw route from Google Directions API
 * @param riskZones Array of risk zones for safety analysis
 * @param routeIndex Index of this route in the alternatives list
 * @returns Enhanced SafeRoute with safety scoring
 */
export function enhanceRouteWithSafety(
  googleRoute: GoogleRoute,
  riskZones: RiskZone[],
  routeIndex: number
): SafeRoute {
  // Decode the route polyline to coordinates
  const coordinates = decodePolyline(googleRoute.overviewPolyline);
  
  // Calculate safety score
  const safetyScore = calculateSafetyScore(coordinates, riskZones);
  
  // Find risks encountered on this route
  const risksEncountered = analyzeRouteRisks(coordinates, riskZones);
  
  // Generate unique route ID
  const routeId = `route_${Date.now()}_${routeIndex}_${Math.random().toString(36).substr(2, 9)}`;
  
  return {
    ...googleRoute,
    id: routeId,
    coordinates,
    safetyScore,
    risksEncountered,
    alternativeRank: routeIndex + 1,
    isRecommended: false, // Will be determined by ranking algorithm
    estimatedSafetyTime: 0, // Will be calculated during route comparison
  };
}

/**
 * Rank and sort routes based on safety score and user preferences
 * @param routes Array of enhanced routes
 * @param prioritizeSafety Whether to prioritize safety over speed
 * @param safetyThreshold Minimum acceptable safety score
 * @param maxDetourTime Maximum additional time acceptable for safety (minutes)
 * @returns Sorted routes with recommended route marked
 */
export function rankRoutesBySafety(
  routes: SafeRoute[],
  prioritizeSafety: boolean = true,
  safetyThreshold: number = 50,
  maxDetourTime: number = 15
): SafeRoute[] {
  if (routes.length === 0) return routes;
  
  // Find the fastest route for comparison
  const fastestRoute = routes.reduce((fastest, current) => {
    const fastestTime = fastest.legs.reduce((sum, leg) => sum + leg.duration.value, 0);
    const currentTime = current.legs.reduce((sum, leg) => sum + leg.duration.value, 0);
    return currentTime < fastestTime ? current : fastest;
  });
  
  const fastestTime = fastestRoute.legs.reduce((sum, leg) => sum + leg.duration.value, 0);
  
  // Calculate additional time for each route and filter by constraints
  const viableRoutes = routes.map(route => {
    const routeTime = route.legs.reduce((sum, leg) => sum + leg.duration.value, 0);
    const additionalTimeSeconds = routeTime - fastestTime;
    const additionalTimeMinutes = additionalTimeSeconds / 60;
    
    return {
      ...route,
      estimatedSafetyTime: Math.round(additionalTimeMinutes),
    };
  }).filter(route => {
    // Filter out routes that don't meet minimum safety threshold
    if (route.safetyScore.score < safetyThreshold) return false;
    
    // Filter out routes that take too much additional time
    if (route.estimatedSafetyTime > maxDetourTime) return false;
    
    return true;
  });
  
  // Sort routes based on priority
  const sortedRoutes = viableRoutes.sort((a, b) => {
    if (prioritizeSafety) {
      // Primary sort: Safety score (higher is better)
      const scoreDiff = b.safetyScore.score - a.safetyScore.score;
      if (Math.abs(scoreDiff) > 5) return scoreDiff; // Significant safety difference
      
      // Secondary sort: Additional time (lower is better)
      return a.estimatedSafetyTime - b.estimatedSafetyTime;
    } else {
      // Primary sort: Additional time (lower is better)
      const timeDiff = a.estimatedSafetyTime - b.estimatedSafetyTime;
      if (Math.abs(timeDiff) > 3) return timeDiff; // Significant time difference
      
      // Secondary sort: Safety score (higher is better)
      return b.safetyScore.score - a.safetyScore.score;
    }
  });
  
  // Mark the top route as recommended and update rankings
  return sortedRoutes.map((route, index) => ({
    ...route,
    alternativeRank: index + 1,
    isRecommended: index === 0,
  }));
}

// ============================================================================
// ROUTE DISPLAY UTILITIES
// ============================================================================

/**
 * Get appropriate color for route based on safety score
 * @param safetyScore Route safety score
 * @returns Hex color string for map display
 */
export function getRouteColor(safetyScore: SafetyScore): string {
  return SAFETY_COLORS[safetyScore.level];
}

/**
 * Get route stroke width based on recommendation status
 * @param isRecommended Whether this is the recommended route
 * @param isSelected Whether this route is currently selected
 * @returns Stroke width for map polyline
 */
export function getRouteStrokeWidth(isRecommended: boolean, isSelected: boolean): number {
  if (isSelected) return 8;
  if (isRecommended) return 6;
  return 4;
}

/**
 * Generate safety summary text for route
 * @param safetyScore Safety score object
 * @returns Human-readable safety summary
 */
export function generateSafetySummary(safetyScore: SafetyScore): string {
  const { score, reasons } = safetyScore;
  
  if (score >= 90) {
    return `Excellent safety score (${score}/100). This route has minimal safety concerns.`;
  } else if (score >= 80) {
    return `Very safe route (${score}/100). Minor safety considerations noted.`;
  } else if (score >= 60) {
    return `Generally safe route (${score}/100). ${reasons.length} safety concern${reasons.length !== 1 ? 's' : ''} identified.`;
  } else if (score >= 40) {
    return `Moderately safe route (${score}/100). Consider alternative routes for better safety.`;
  } else if (score >= 20) {
    return `Safety concerns identified (${score}/100). Use with caution.`;
  } else {
    return `High safety risk (${score}/100). Strongly consider alternative routes.`;
  }
}

export default {
  calculateDistance,
  decodePolyline,
  calculateSafetyScore,
  enhanceRouteWithSafety,
  rankRoutesBySafety,
  getRouteColor,
  generateSafetySummary,
};