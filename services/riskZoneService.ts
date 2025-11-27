/**
 * Risk Zone Data Service
 * Provides risk zone data for safety calculations from Firebase Firestore
 */

import { RiskZone } from '@/types/routes';
import { addDoc, collection, doc, getDocs, query, serverTimestamp, updateDoc, where } from 'firebase/firestore';
import { firestore } from './firebaseConfig';

// ============================================================================
// FIREBASE INTEGRATION
// ============================================================================

/**
 * Cache for risk zones to avoid excessive Firebase calls
 */
let riskZonesCache: RiskZone[] = [];
let cacheTimestamp = 0;
const CACHE_DURATION = 5 * 60 * 1000; // 5 minutes cache

/**
 * Clear the risk zones cache to force refresh
 * Used when new feedback affects route scoring
 */
export function clearRiskZonesCache(): void {
  riskZonesCache = [];
  cacheTimestamp = 0;
  console.log('🧹 Risk zones cache cleared - forcing refresh on next request');
}

/**
 * Fetch all active risk zones from Firebase Firestore
 * @returns Array of active risk zones
 */
export async function getActiveRiskZones(): Promise<RiskZone[]> {
  try {
    // Check cache first
    const now = Date.now();
    if (riskZonesCache.length > 0 && (now - cacheTimestamp) < CACHE_DURATION) {
      console.log(`📦 Using cached risk zones (${riskZonesCache.length} zones)`);
      return riskZonesCache;
    }

    console.log('🔥 Fetching risk zones from Firebase...');
    
    // Query active risk zones from Firestore (simplified to avoid index requirements)
    const riskZonesRef = collection(firestore, 'riskZones');
    const activeZonesQuery = query(
      riskZonesRef,
      where('isActive', '==', true)
    );
    
    const querySnapshot = await getDocs(activeZonesQuery);
    const zones: RiskZone[] = [];
    
    querySnapshot.forEach((doc) => {
      const data = doc.data();
      zones.push({
        id: doc.id,
        coordinates: data.coordinates,
        radius: data.radius,
        severity: data.severity,
        type: data.type,
        description: data.description,
        reportCount: data.reportCount,
        lastUpdated: data.lastUpdated,
        isActive: data.isActive,
      });
    });

    // Sort by reportCount in descending order (client-side)
    zones.sort((a, b) => b.reportCount - a.reportCount);

    // Update cache
    riskZonesCache = zones;
    cacheTimestamp = now;
    
    console.log(`✅ Fetched ${zones.length} active risk zones from Firebase`);
    return zones;
    
  } catch (error) {
    console.error('❌ Error fetching risk zones from Firebase:', error);
    
    // Return cached data if available, otherwise empty array
    if (riskZonesCache.length > 0) {
      console.log('📦 Falling back to cached risk zones');
      return riskZonesCache;
    }
    
    console.log('⚠️ No risk zones available - starting with empty state');
    return [];
  }
}

/**
 * Get risk zones within a bounding box
 * @param northEast Northeast corner of bounding box
 * @param southWest Southwest corner of bounding box
 * @returns Risk zones within the specified area
 */
export async function getRiskZonesInBounds(
  northEast: { latitude: number; longitude: number },
  southWest: { latitude: number; longitude: number }
): Promise<RiskZone[]> {
  const zones = await getActiveRiskZones();
  return zones.filter(zone => {
    const { latitude, longitude } = zone.coordinates;
    return (
      latitude <= northEast.latitude &&
      latitude >= southWest.latitude &&
      longitude <= northEast.longitude &&
      longitude >= southWest.longitude
    );
  });
}

/**
 * Get risk zones by severity level
 * @param severities Array of severity levels to include
 * @returns Filtered risk zones
 */
export async function getRiskZonesBySeverity(
  severities: ('LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL')[]
): Promise<RiskZone[]> {
  const zones = await getActiveRiskZones();
  return zones.filter(zone => 
    severities.includes(zone.severity)
  );
}

/**
 * Get risk zones by type
 * @param types Array of risk types to include
 * @returns Filtered risk zones
 */
export async function getRiskZonesByType(
  types: RiskZone['type'][]
): Promise<RiskZone[]> {
  const zones = await getActiveRiskZones();
  return zones.filter(zone => 
    types.includes(zone.type)
  );
}

/**
 * Get recent risk zones (updated within specified days)
 * @param days Number of days to look back
 * @returns Recently updated risk zones
 */
export async function getRecentRiskZones(days: number = 7): Promise<RiskZone[]> {
  const zones = await getActiveRiskZones();
  const cutoffDate = new Date();
  cutoffDate.setDate(cutoffDate.getDate() - days);
  
  return zones.filter(zone => {
    const lastUpdated = new Date(zone.lastUpdated);
    return lastUpdated >= cutoffDate;
  });
}

/**
 * Search risk zones by description
 * @param searchTerm Term to search for in descriptions
 * @returns Matching risk zones
 */
export async function searchRiskZones(searchTerm: string): Promise<RiskZone[]> {
  const zones = await getActiveRiskZones();
  const term = searchTerm.toLowerCase();
  return zones.filter(zone =>
    zone.description.toLowerCase().includes(term) ||
    zone.type.toLowerCase().includes(term)
  );
}

/**
 * Get high-priority risk zones (HIGH or CRITICAL severity with multiple reports)
 * @returns High-priority risk zones
 */
export async function getHighPriorityRiskZones(): Promise<RiskZone[]> {
  const zones = await getActiveRiskZones();
  return zones.filter(zone =>
    (zone.severity === 'HIGH' || zone.severity === 'CRITICAL') &&
    zone.reportCount >= 5
  );
}

/**
 * Get risk zone statistics
 * @returns Statistical summary of risk zones
 */
export async function getRiskZoneStats() {
  const activeZones = await getActiveRiskZones();
  
  const stats = {
    total: activeZones.length,
    bySeverity: {
      LOW: activeZones.filter(z => z.severity === 'LOW').length,
      MEDIUM: activeZones.filter(z => z.severity === 'MEDIUM').length,
      HIGH: activeZones.filter(z => z.severity === 'HIGH').length,
      CRITICAL: activeZones.filter(z => z.severity === 'CRITICAL').length,
    },
    byType: {
      POOR_LIGHTING: activeZones.filter(z => z.type === 'POOR_LIGHTING').length,
      HIGH_CRIME: activeZones.filter(z => z.type === 'HIGH_CRIME').length,
      HARASSMENT_REPORTS: activeZones.filter(z => z.type === 'HARASSMENT_REPORTS').length,
      CONSTRUCTION: activeZones.filter(z => z.type === 'CONSTRUCTION').length,
      ISOLATED_AREA: activeZones.filter(z => z.type === 'ISOLATED_AREA').length,
      UNSAFE_INFRASTRUCTURE: activeZones.filter(z => z.type === 'UNSAFE_INFRASTRUCTURE').length,
    },
    totalReports: activeZones.reduce((sum, zone) => sum + zone.reportCount, 0),
    averageReports: activeZones.length > 0 
      ? activeZones.reduce((sum, zone) => sum + zone.reportCount, 0) / activeZones.length 
      : 0,
    recentlyUpdated: (await getRecentRiskZones(7)).length,
    highPriority: (await getHighPriorityRiskZones()).length,
  };
  
  return stats;
}

/**
 * Update an existing risk zone's report count in Firebase
 * @param zoneId Risk zone ID
 * @returns Updated risk zone or null if not found
 */
export async function addRiskZoneReport(zoneId: string): Promise<RiskZone | null> {
  try {
    const zoneRef = doc(firestore, 'riskZones', zoneId);
    
    // Get current data first
    const zones = await getActiveRiskZones();
    const zone = zones.find(z => z.id === zoneId && z.isActive);
    
    if (!zone) {
      console.log(`❌ Risk zone ${zoneId} not found or inactive`);
      return null;
    }
    
    const newReportCount = zone.reportCount + 1;
    let newSeverity = zone.severity;
    
    // Simulate severity escalation based on report count
    if (newReportCount >= 20 && zone.severity !== 'CRITICAL') {
      newSeverity = 'CRITICAL';
    } else if (newReportCount >= 15 && zone.severity === 'LOW') {
      newSeverity = 'HIGH';
    } else if (newReportCount >= 10 && zone.severity === 'LOW') {
      newSeverity = 'MEDIUM';
    }
    
    // Update in Firebase
    await updateDoc(zoneRef, {
      reportCount: newReportCount,
      severity: newSeverity,
      lastUpdated: serverTimestamp(),
    });
    
    // Update local cache
    zone.reportCount = newReportCount;
    zone.severity = newSeverity;
    zone.lastUpdated = new Date().toISOString();
    
    console.log(`📈 Updated risk zone report count: ${zoneId} (${newReportCount} reports, ${newSeverity})`);
    
    return zone;
  } catch (error) {
    console.error('❌ Error updating risk zone report:', error);
    return null;
  }
}

/**
 * Create a new risk zone based on user feedback and save to Firebase
 * This implements the core requirement from the development guide
 * @param coordinates Location of the risk
 * @param type Type of risk reported
 * @param severity Initial severity level
 * @param description User-provided description
 * @returns Created risk zone
 */
export async function createRiskZoneFromFeedback(
  coordinates: { latitude: number; longitude: number },
  type: RiskZone['type'],
  severity: RiskZone['severity'] = 'MEDIUM',
  description: string
): Promise<RiskZone> {
  try {
    const newRiskZone: Omit<RiskZone, 'id'> = {
      coordinates,
      radius: getDefaultRadiusForRiskType(type),
      severity,
      type,
      description: `User reported: ${description}`,
      reportCount: 1,
      lastUpdated: new Date().toISOString(),
      isActive: true,
    };
    
    // Add to Firebase
    const riskZonesRef = collection(firestore, 'riskZones');
    const docRef = await addDoc(riskZonesRef, {
      ...newRiskZone,
      lastUpdated: serverTimestamp(),
    });
    
    const createdZone: RiskZone = {
      ...newRiskZone,
      id: docRef.id,
    };
    
    // Clear cache to force refresh
    riskZonesCache = [];
    
    console.log(`🚨 New risk zone created from user feedback:`, {
      id: createdZone.id,
      type: createdZone.type,
      coordinates: createdZone.coordinates,
      severity: createdZone.severity
    });
    
    return createdZone;
  } catch (error) {
    console.error('❌ Error creating risk zone from feedback:', error);
    throw error;
  }
}

/**
 * Check for existing risk zones near a location and aggregate feedback
 * This prevents duplicate risk zones and strengthens existing ones
 * @param coordinates Location to check
 * @param type Risk type
 * @param radiusMeters Search radius in meters
 * @returns Existing risk zone if found, null otherwise
 */
export async function findNearbyRiskZone(
  coordinates: { latitude: number; longitude: number },
  type: RiskZone['type'],
  radiusMeters: number = 200,
  routeId?: string // Optional route ID for route-aware searching
): Promise<RiskZone | null> {
  const activeZones = await getActiveRiskZones();
  
  for (const zone of activeZones) {
    if (zone.type !== type) continue;
    
    // Calculate distance between coordinates and risk zone
    const distance = calculateDistance(coordinates, zone.coordinates);
    
    if (distance <= radiusMeters) {
      // If route ID is provided, prefer zones that have feedback from this route
      // But still return any nearby zone of the same type if no route-specific match
      if (routeId && zone.description.includes(`Route ${routeId}`)) {
        console.log(`📍 Found route-specific risk zone for ${routeId}:`, zone.id);
        return zone;
      } else if (!routeId || !zone.description.includes('Route ')) {
        // Return general risk zones or if no route preference specified
        return zone;
      }
    }
  }
  
  return null;
}

/**
 * Process user feedback to either create new risk zone or strengthen existing one
 * This is the core feedback loop implementation from the development guide
 * @param feedbackLocation Location where feedback was given
 * @param feedbackType Type of safety issue reported
 * @param severity Severity based on user rating
 * @param description User description
 * @returns Created or updated risk zone
 */
export async function processFeedbackForRiskZone(
  feedbackLocation: { latitude: number; longitude: number },
  feedbackType: RiskZone['type'],
  severity: RiskZone['severity'],
  description: string,
  routeId?: string // Optional route ID for route-specific risk zones
): Promise<RiskZone> {
  // Check if there's an existing risk zone nearby (optionally for the same route)
  const existingZone = await findNearbyRiskZone(feedbackLocation, feedbackType, 150, routeId);
  
  if (existingZone) {
    // Strengthen existing zone
    const updatedZone = await addRiskZoneReport(existingZone.id);
    
    console.log(`📈 Strengthened existing risk zone:`, {
      id: existingZone.id,
      newReportCount: updatedZone?.reportCount,
      newSeverity: updatedZone?.severity
    });
    
    return updatedZone || existingZone;
  } else {
    // Create new risk zone (description already includes route info if provided)
    return await createRiskZoneFromFeedback(feedbackLocation, feedbackType, severity, description);
  }
}

/**
 * Get appropriate radius for different risk types
 * @param type Risk type
 * @returns Default radius in meters
 */
function getDefaultRadiusForRiskType(type: RiskZone['type']): number {
  const radiusMap: Record<RiskZone['type'], number> = {
    'POOR_LIGHTING': 100,
    'HIGH_CRIME': 200,
    'HARASSMENT_REPORTS': 150,
    'CONSTRUCTION': 80,
    'ISOLATED_AREA': 250,
    'UNSAFE_INFRASTRUCTURE': 120,
  };
  
  return radiusMap[type] || 150;
}

/**
 * Calculate distance between two coordinates (simplified version)
 * @param coord1 First coordinate
 * @param coord2 Second coordinate
 * @returns Distance in meters
 */
function calculateDistance(
  coord1: { latitude: number; longitude: number },
  coord2: { latitude: number; longitude: number }
): number {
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

export default {
  getActiveRiskZones,
  getRiskZonesInBounds,
  getRiskZonesBySeverity,
  getRiskZonesByType,
  getRecentRiskZones,
  searchRiskZones,
  getHighPriorityRiskZones,
  getRiskZoneStats,
  addRiskZoneReport,
  createRiskZoneFromFeedback,
  findNearbyRiskZone,
  processFeedbackForRiskZone,
};