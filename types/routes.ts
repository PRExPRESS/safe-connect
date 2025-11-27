/**
 * Safe Routes Types
 * Data models for the intelligent safe routing system
 */


// ============================================================================
// CORE ROUTE TYPES
// ============================================================================

export interface RouteCoordinate {
  latitude: number;
  longitude: number;
}

export interface RouteStep {
  distance: {
    text: string;
    value: number; // meters
  };
  duration: {
    text: string;
    value: number; // seconds
  };
  endLocation: RouteCoordinate;
  startLocation: RouteCoordinate;
  instructions: string;
  polyline: string;
  travelMode: "DRIVING" | "WALKING" | "BICYCLING" | "TRANSIT";
}

export interface RouteLeg {
  distance: {
    text: string;
    value: number; // meters
  };
  duration: {
    text: string;
    value: number; // seconds
  };
  endAddress: string;
  endLocation: RouteCoordinate;
  startAddress: string;
  startLocation: RouteCoordinate;
  steps: RouteStep[];
}

export interface GoogleRoute {
  bounds: {
    northeast: RouteCoordinate;
    southwest: RouteCoordinate;
  };
  legs: RouteLeg[];
  overviewPolyline: string;
  summary: string;
  warnings: string[];
  waypointOrder: number[];
}

// ============================================================================
// SAFETY SYSTEM TYPES
// ============================================================================

export interface RiskZone {
  id: string;
  coordinates: RouteCoordinate;
  radius: number; // meters
  severity: "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";
  type:
    | "POOR_LIGHTING"
    | "HIGH_CRIME"
    | "HARASSMENT_REPORTS"
    | "CONSTRUCTION"
    | "ISOLATED_AREA"
    | "UNSAFE_INFRASTRUCTURE";
  description: string;
  reportCount: number;
  lastUpdated: string; // ISO date string
  isActive: boolean;
}

export interface SafetyScore {
  score: number; // 0-100 (100 = safest)
  level: "SAFE" | "MODERATE" | "RISKY" | "DANGEROUS";
  reasons: SafetyFactor[];
}

export interface SafetyFactor {
  type: RiskZone["type"];
  impact: number; // negative score impact
  description: string;
  severity: RiskZone["severity"];
}

export interface SafeRoute extends GoogleRoute {
  id: string;
  safetyScore: SafetyScore;
  coordinates: RouteCoordinate[]; // decoded polyline
  risksEncountered: RiskZone[];
  alternativeRank: number; // 1 = primary recommendation
  isRecommended: boolean;
  estimatedSafetyTime: number; // additional time for safety vs fastest route
}

// ============================================================================
// USER FEEDBACK TYPES
// ============================================================================

export interface RouteFeedback {
  id: string;
  routeId: string;
  // Optional route metadata to make feedback aggregation stable
  routeSummary?: string; // e.g., "Colombo - Kandy Road"
  originKey?: string; // rounded origin coords key (e.g., "69271,798612")
  destKey?: string;   // rounded destination coords key
  userId: string;
  rating: 1 | 2 | 3 | 4 | 5;
  safetyRating: 1 | 2 | 3 | 4 | 5;
  speedRating: 1 | 2 | 3 | 4 | 5;
  lightingRating?: 1 | 2 | 3 | 4 | 5;
  tags: FeedbackTag[];
  comment?: string;
  timestamp: string; // ISO date string
  // Location can be a single point (where feedback was submitted) or an origin/destination pair
  location: RouteCoordinate;

  origin: string;
  destination: string;
}

export type FeedbackTag =
  | "WELL_LIT"
  | "POORLY_LIT"
  | "SAFE_AREA"
  | "UNSAFE_AREA"
  | "GOOD_VISIBILITY"
  | "POOR_VISIBILITY"
  | "CROWDED"
  | "ISOLATED"
  | "POLICE_PRESENCE"
  | "NO_SECURITY"
  | "GOOD_INFRASTRUCTURE"
  | "POOR_ROADS"
  | "CONSTRUCTION"
  | "HARASSMENT_INCIDENT"
  | "FELT_SAFE"
  | "FELT_UNSAFE";

// ============================================================================
// DIRECTIONS API TYPES
// ============================================================================

export interface DirectionsRequest {
  origin: RouteCoordinate | string;
  destination: RouteCoordinate | string;
  travelMode?: "DRIVING" | "WALKING" | "BICYCLING" | "TRANSIT";
  alternatives?: boolean; // CRUCIAL: must be true for safe routing
  avoidTolls?: boolean;
  avoidHighways?: boolean;
  avoidFerries?: boolean;
  departureTime?: string;
  language?: string;
  region?: string;
}

export interface DirectionsResponse {
  routes: GoogleRoute[];
  status:
    | "OK"
    | "NOT_FOUND"
    | "ZERO_RESULTS"
    | "MAX_WAYPOINTS_EXCEEDED"
    | "INVALID_REQUEST"
    | "OVER_QUERY_LIMIT"
    | "REQUEST_DENIED"
    | "UNKNOWN_ERROR";
  errorMessage?: string;
}

// ============================================================================
// SAFE ROUTING SYSTEM TYPES
// ============================================================================

export interface SafeRoutingRequest extends DirectionsRequest {
  prioritizeSafety: boolean; // true = safety over speed
  safetyThreshold: number; // minimum safety score (0-100)
  maxDetourTime: number; // maximum additional time for safety (minutes)
  userPreferences?: SafetyPreferences;
}

export interface SafetyPreferences {
  avoidPoorLighting: boolean;
  avoidHighCrimeAreas: boolean;
  avoidIsolatedAreas: boolean;
  preferWellLitRoutes: boolean;
  preferCrowdedAreas: boolean;
  avoidConstructionZones: boolean;
}

export interface SafeRoutingResponse {
  routes: SafeRoute[];
  recommendedRoute: SafeRoute;
  fastestRoute: SafeRoute;
  safetyAnalysis: RouteSafetyAnalysis;
  status: DirectionsResponse["status"];
  errorMessage?: string;
}

export interface RouteSafetyAnalysis {
  overallSafetyLevel: "SAFE" | "MODERATE" | "RISKY" | "DANGEROUS";
  risksIdentified: number;
  safetyImprovement: number; // % improvement of recommended vs fastest route
  timeTradeoff: number; // additional minutes for safety
  recommendations: string[];
}

// ============================================================================
// MAP VISUALIZATION TYPES
// ============================================================================

export interface RouteMapProps {
  routes: SafeRoute[];
  selectedRoute?: SafeRoute;
  onRouteSelect: (route: SafeRoute) => void;
  showRiskZones?: boolean;
  userLocation?: RouteCoordinate;
  destination?: RouteCoordinate;
}

export interface RoutePolylineProps {
  route: SafeRoute;
  isSelected: boolean;
  onPress: () => void;
}

export interface RiskZoneMarkerProps {
  riskZone: RiskZone;
  onPress: (zone: RiskZone) => void;
}

// ============================================================================
// COLOR CODING FOR SAFETY LEVELS
// ============================================================================

export const SAFETY_COLORS = {
  SAFE: "#10b981", // Green
  MODERATE: "#f59e0b", // Amber/Yellow
  RISKY: "#ef4444", // Red
  DANGEROUS: "#dc2626", // Dark Red
} as const;

export const RISK_SEVERITY_COLORS = {
  LOW: "#fef3c7", // Light Yellow
  MEDIUM: "#fcd34d", // Yellow
  HIGH: "#f87171", // Light Red
  CRITICAL: "#dc2626", // Dark Red
} as const;

// ============================================================================
// ALGORITHM CONSTANTS
// ============================================================================

export const SAFETY_ALGORITHM_CONSTANTS = {
  BASE_SCORE: 100,

  // Penalty points by risk type
  RISK_PENALTIES: {
    POOR_LIGHTING: 15,
    HIGH_CRIME: 25,
    HARASSMENT_REPORTS: 30,
    CONSTRUCTION: 10,
    ISOLATED_AREA: 20,
    UNSAFE_INFRASTRUCTURE: 12,
  },

  // Severity multipliers
  SEVERITY_MULTIPLIERS: {
    LOW: 0.5,
    MEDIUM: 1.0,
    HIGH: 1.5,
    CRITICAL: 2.0,
  },

  // Distance-based risk decay (risks matter less if far from route)
  PROXIMITY_THRESHOLD: 100, // meters
  PROXIMITY_DECAY_RATE: 0.1,

  // Score thresholds
  SCORE_THRESHOLDS: {
    SAFE: 80,
    MODERATE: 50,
    RISKY: 20,
    DANGEROUS: 0,
  },
} as const;
