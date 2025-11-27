/**
 * Safe Routing Components Index
 * Exports all components related to safe route planning and display
 */

export { RouteSelectionPanel } from './RouteSelectionPanel';
export { SafeRoutesMap } from './SafeRoutesMap';

// Re-export types for convenience
export type {
    DirectionsRequest, RiskZone, RouteCoordinate, SafeRoute, SafetyFactor, SafetyScore
} from '@/types/routes';

// Re-export services for convenience
export {
    createDirectionsRequest,
    estimateTravelTime, fetchSafeRoutes, formatDistance,
    formatDuration,
    isApiKeyConfigured
} from '@/services/directionsService';

export {
    getActiveRiskZones, getHighPriorityRiskZones,
    getRiskZoneStats, getRiskZonesBySeverity,
    getRiskZonesByType, getRiskZonesInBounds
} from '@/services/riskZoneService';

export {
    calculateDistance, calculateSafetyScore, decodePolyline, enhanceRouteWithSafety, generateSafetySummary, getRouteColor, rankRoutesBySafety
} from '@/utils/safeRouting';
