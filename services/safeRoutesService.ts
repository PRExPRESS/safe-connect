import { RiskZone } from "@/types/routes";
import { collection, getDocs, query, where } from "firebase/firestore";
import { firestore } from "./firebaseConfig";
import { SearchLocation } from "./geocodingService";
import { getActiveRiskZones } from "./riskZoneService";

// Route interface with safety scoring
export interface SafeRoute {
  id: string;
  polyline: string;
  distance: string;
  duration: string;
  distanceValue: number; // in meters
  durationValue: number; // in seconds
  safetyScore: number; // 0-100
  safetyLevel: "HIGH" | "MEDIUM" | "LOW";
  color: string; // hex color for polyline rendering
  warnings: string[]; // safety warnings for this route
  riskFactors: {
    zone: RiskZone;
    intersectionPoints: number;
  }[];
  summary?: string; // Route name/description from Google (e.g., "A1 Highway", "Colombo-Kandy Road")
}

// Google Directions API response interfaces
interface DirectionsLeg {
  distance: {
    text: string;
    value: number;
  };
  duration: {
    text: string;
    value: number;
  };
  start_location: {
    lat: number;
    lng: number;
  };
  end_location: {
    lat: number;
    lng: number;
  };
}

interface DirectionsRoute {
  overview_polyline: {
    points: string;
  };
  legs: DirectionsLeg[];
  summary: string;
  waypoint_order?: number[];
  copyrights?: string;
}

interface DirectionsResponse {
  routes: DirectionsRoute[];
  status: string;
}

class SafeRoutesService {
  private apiKey: string;
  // Caching removed: feedbackCache and FEEDBACK_CACHE_DURATION were intentionally removed

  constructor() {
    this.apiKey = process.env.EXPO_PUBLIC_GOOGLE_MAPS_API_KEY || "";
    if (!this.apiKey) {
      throw new Error("Google Maps API key not found in environment variables");
    }
  }

  /**
   * Generate a unique route identifier based on route characteristics
   * This ensures the same physical route always gets the same ID
   */
  private generateRouteId(
    route: DirectionsRoute,
    origin: SearchLocation,
    destination: SearchLocation
  ): string {
    // Create a hash-like identifier using:
    // 1. Route summary (main roads used)
    // 2. First and last few characters of polyline (start/end points)
    // 3. Origin and destination coordinates (rounded to avoid floating point issues)

    const polyline = route.overview_polyline.points;
    const summary = route.summary || "unknown";

    // Get route start and end signatures from polyline
    const polylineStart = polyline.substring(0, 10);
    const polylineEnd = polyline.substring(polyline.length - 10);

    // Round coordinates to 4 decimal places for consistency
    const originKey = `${Math.round(
      origin.coordinates.latitude * 10000
    )},${Math.round(origin.coordinates.longitude * 10000)}`;
    const destKey = `${Math.round(
      destination.coordinates.latitude * 10000
    )},${Math.round(destination.coordinates.longitude * 10000)}`;

    // Create route signature
    const routeSignature = `${originKey}-${destKey}-${summary.replace(
      /\s+/g,
      "_"
    )}-${polylineStart}-${polylineEnd}`;

    // Generate a shorter hash-like ID from the signature
    let hash = 0;
    for (let i = 0; i < routeSignature.length; i++) {
      const char = routeSignature.charCodeAt(i);
      hash = (hash << 5) - hash + char;
      hash = hash & hash; // Convert to 32bit integer
    }

    // Convert to positive hex string
    const routeId = `route_${Math.abs(hash).toString(16).substring(0, 8)}`;

    console.log(
      `🔗 Route ID generated: ${routeId} for "${summary}" (${originKey} → ${destKey})`
    );
    return routeId;
  }

  /**
   * Calculate feedback-based score adjustment for a specific route
   */
  private async calculateFeedbackScore(routeId: string, origin: SearchLocation, destination: SearchLocation, routeSummary?: string): Promise<{
    adjustment: number;
    feedbackCount: number;
    avgSafetyRating: number;
    warnings: string[];
  }> {
    try {
      console.log(`🔍 Fetching feedback for route: ${routeId}`);

      // Fetch recent feedback for this specific route by routeId
      // Note: Querying by complex objects (origin/destination) is unreliable.
      // Using routeId ensures proper aggregation and avoids index issues.
      const feedbackQueryRef = query(
        collection(firestore, "routeFeedbacks"),
        where("routeId", "==", routeId)
      );

      const querySnapshot = await getDocs(feedbackQueryRef);

      if (querySnapshot.empty) {
        // Fallback: try matching by origin/destination keys and route summary if available
        const originKey = `${Math.round(origin.coordinates.latitude * 10000)},${Math.round(origin.coordinates.longitude * 10000)}`;
        const destKey = `${Math.round(destination.coordinates.latitude * 10000)},${Math.round(destination.coordinates.longitude * 10000)}`;

        // Query by originKey only (to avoid composite index requirements), then filter client-side
        // Try originKey; if no docs (legacy), fallback to origin name
        let fallbackFeedbacks: any[] = [];
        {
          const byOriginKeyQuery = query(
            collection(firestore, "routeFeedbacks"),
            where("originKey", "==", originKey)
          );
          const byOriginSnap = await getDocs(byOriginKeyQuery);

          byOriginSnap.forEach((doc) => {
            const data = doc.data();
            if (!data) return;
            const destMatches = data.destKey ? data.destKey === destKey : (data.destination === destination.name);
            const summaryMatches = routeSummary ? (data.routeSummary === routeSummary) : true;
            if (destMatches && summaryMatches) {
              fallbackFeedbacks.push(data);
            }
          });
        }

        // Legacy fallback: query by origin name and filter client-side
        if (fallbackFeedbacks.length === 0) {
          const byOriginNameQuery = query(
            collection(firestore, "routeFeedbacks"),
            where("origin", "==", origin.name)
          );
          const byOriginNameSnap = await getDocs(byOriginNameQuery);

          byOriginNameSnap.forEach((doc) => {
            const data = doc.data();
            if (!data) return;
            const destMatches = data.destination === destination.name;
            const summaryMatches = routeSummary ? (data.routeSummary === routeSummary) : true;
            if (destMatches && summaryMatches) {
              fallbackFeedbacks.push(data);
            }
          });
        }

        if (fallbackFeedbacks.length === 0) {
          return {
            adjustment: 0,
            feedbackCount: 0,
            avgSafetyRating: 0,
            warnings: [],
          };
        }

        // Calculate averages on fallback set
        const avgSafetyRatingFb = fallbackFeedbacks.reduce((sum, f) => sum + f.safetyRating, 0) / fallbackFeedbacks.length;
        const avgLightingRatingFb =
          fallbackFeedbacks
            .filter((f) => f.lightingRating)
            .reduce((sum, f) => sum + (f.lightingRating || 0), 0) /
            (fallbackFeedbacks.filter((f) => f.lightingRating).length || 1);
        const avgOverallRatingFb = fallbackFeedbacks.reduce((sum, f) => sum + f.rating, 0) / fallbackFeedbacks.length;

        // Map ratings (scale down fallback influence to avoid conflating different alternates)
        const safetyAdj = (avgSafetyRatingFb - 3) * 10;
        const lightingAdj = avgLightingRatingFb > 0 ? (avgLightingRatingFb - 3) * 5 : 0;
        const overallAdj = (avgOverallRatingFb - 3) * 5;

  const totalAdjFallback = Math.round((safetyAdj + lightingAdj * 0.6 + overallAdj * 0.4) * 0.85);
  console.log(`📌 Using fallback feedback aggregation for ${routeId}: ${fallbackFeedbacks.length} review(s), adj ${totalAdjFallback}`);
        const warnings: string[] = [];
        if (avgSafetyRatingFb < 2.5) {
          warnings.push(`Users report safety concerns on this O/D pair (${avgSafetyRatingFb.toFixed(1)}/5)`);
        }
        if (avgLightingRatingFb > 0 && avgLightingRatingFb < 2.5) {
          warnings.push(`Poor lighting reported by users (${avgLightingRatingFb.toFixed(1)}/5)`);
        }

        return {
          adjustment: totalAdjFallback,
          feedbackCount: fallbackFeedbacks.length,
          avgSafetyRating: avgSafetyRatingFb,
          warnings,
        };
      }

      const feedbacks: any[] = [];
      querySnapshot.forEach((doc) => {
        feedbacks.push(doc.data());
      });

      // Calculate average ratings
      const avgSafetyRating =
        feedbacks.reduce((sum, f) => sum + f.safetyRating, 0) /
        feedbacks.length;
      const avgLightingRating =
        feedbacks
          .filter((f) => f.lightingRating)
          .reduce((sum, f) => sum + (f.lightingRating || 0), 0) /
          feedbacks.filter((f) => f.lightingRating).length || 0;
      const avgOverallRating =
        feedbacks.reduce((sum, f) => sum + f.rating, 0) / feedbacks.length;

      // Calculate adjustment based on average ratings
      // Scale: 1-5 rating -> -20 to +20 adjustment
      // 5 = +20, 4 = +10, 3 = 0, 2 = -10, 1 = -20
      const safetyAdjustment = (avgSafetyRating - 3) * 10; // -20 to +20
      const lightingAdjustment =
        avgLightingRating > 0 ? (avgLightingRating - 3) * 5 : 0; // -10 to +10
      const overallAdjustment = (avgOverallRating - 3) * 5; // -10 to +10

      const totalAdjustment =
        safetyAdjustment + lightingAdjustment * 0.6 + overallAdjustment * 0.4;

      // Generate warnings based on feedback patterns
      const warnings: string[] = [];
      if (avgSafetyRating < 2.5) {
        warnings.push(
          `Users report safety concerns on this route (${avgSafetyRating.toFixed(
            1
          )}/5)`
        );
      }
      if (avgLightingRating > 0 && avgLightingRating < 2.5) {
        warnings.push(
          `Poor lighting reported by users (${avgLightingRating.toFixed(1)}/5)`
        );
      }
      if (feedbacks.length >= 5 && avgOverallRating < 2.5) {
        warnings.push(
          `Route consistently rated poorly by users (${avgOverallRating.toFixed(
            1
          )}/5)`
        );
      }

      // Positive feedback messages
      if (avgSafetyRating > 4) {
        warnings.push(
          `✅ Users rate this route as very safe (${avgSafetyRating.toFixed(
            1
          )}/5)`
        );
      }

      const result = {
        adjustment: Math.round(totalAdjustment),
        feedbackCount: feedbacks.length,
        avgSafetyRating,
        warnings,
      };

      console.log(
        `📊 Route ${routeId} feedback analysis: ${feedbacks.length} reviews, safety ${avgSafetyRating.toFixed(1)}/5, adjustment: ${
          result.adjustment > 0 ? "+" : ""
        }${result.adjustment}`
      );

      return result;
    } catch (error) {
      console.error("❌ Error calculating feedback score:", error);
      return {
        adjustment: 0,
        feedbackCount: 0,
        avgSafetyRating: 0,
        warnings: [],
      };
    }
  }

  /**
   * Clear feedback cache for immediate updates
   */
  clearFeedbackCache(): void {
    // Caching removed — nothing to clear. Keep method as no-op for backward compatibility.
    console.log("🧹 clearFeedbackCache called — no-op (caching removed)");
  }

  /**
   * Get severity level penalty points for safety scoring
   */
  private getSeverityPenalty(severity: RiskZone["severity"]): number {
    const penalties = {
      LOW: 10,
      MEDIUM: 30,
      HIGH: 50,
      CRITICAL: 75,
    };
    return penalties[severity] || 30;
  }

  /**
   * Calculate distance between two coordinates using Haversine formula
   */
  private calculateDistance(
    lat1: number,
    lon1: number,
    lat2: number,
    lon2: number
  ): number {
    const R = 6371e3; // Earth's radius in meters
    const φ1 = (lat1 * Math.PI) / 180;
    const φ2 = (lat2 * Math.PI) / 180;
    const Δφ = ((lat2 - lat1) * Math.PI) / 180;
    const Δλ = ((lon2 - lon1) * Math.PI) / 180;

    const a =
      Math.sin(Δφ / 2) * Math.sin(Δφ / 2) +
      Math.cos(φ1) * Math.cos(φ2) * Math.sin(Δλ / 2) * Math.sin(Δλ / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

    return R * c;
  }

  /**
   * Decode Google polyline to coordinates
   */
  private decodePolyline(
    encoded: string
  ): { latitude: number; longitude: number }[] {
    const coordinates: { latitude: number; longitude: number }[] = [];
    let index = 0;
    let lat = 0;
    let lng = 0;

    while (index < encoded.length) {
      let b: number;
      let shift = 0;
      let result = 0;

      do {
        b = encoded.charCodeAt(index++) - 63;
        result |= (b & 0x1f) << shift;
        shift += 5;
      } while (b >= 0x20);

      const dlat = (result & 1) !== 0 ? ~(result >> 1) : result >> 1;
      lat += dlat;

      shift = 0;
      result = 0;

      do {
        b = encoded.charCodeAt(index++) - 63;
        result |= (b & 0x1f) << shift;
        shift += 5;
      } while (b >= 0x20);

      const dlng = (result & 1) !== 0 ? ~(result >> 1) : result >> 1;
      lng += dlng;

      coordinates.push({
        latitude: lat / 1e5,
        longitude: lng / 1e5,
      });
    }

    return coordinates;
  }

  /**
   * Calculate safety score for a route based on risk zone intersections AND user feedback
   */
  private async calculateSafetyScore(
    routeCoordinates: { latitude: number; longitude: number }[],
    routeId: string,
    origin: SearchLocation,
    destination: SearchLocation,
    routeSummary?: string
  ): Promise<{
    score: number;
    warnings: string[];
    riskFactors: { zone: RiskZone; intersectionPoints: number }[];
  }> {
    let score = 100; // Start with perfect score
    const warnings: string[] = [];
    const riskFactors: { zone: RiskZone; intersectionPoints: number }[] = [];

    try {
      // STEP 1: Calculate risk zone penalties (existing logic)
      const riskZones = await getActiveRiskZones();

      // Check each risk zone for intersections with the route
      riskZones.forEach((riskZone) => {
        let intersectionCount = 0;

        // Check each coordinate point in the route
        routeCoordinates.forEach((coord) => {
          const distance = this.calculateDistance(
            coord.latitude,
            coord.longitude,
            riskZone.coordinates.latitude,
            riskZone.coordinates.longitude
          );

          if (distance <= riskZone.radius) {
            intersectionCount++;
          }
        });

        // If route intersects with risk zone, apply penalty
        if (intersectionCount > 0) {
          const penalty = this.getSeverityPenalty(riskZone.severity);
          score = Math.max(0, score - penalty);

          warnings.push(
            `${riskZone.type.replace(/_/g, " ").toUpperCase()}: ${
              riskZone.description
            }`
          );
          riskFactors.push({
            zone: riskZone,
            intersectionPoints: intersectionCount,
          });

          console.log(
            `Route ${routeId} intersects with ${riskZone.type} zone (${riskZone.severity}). Penalty: -${penalty}, New Score: ${score}`
          );
        }
      });

      // STEP 2: Apply user feedback adjustments (NEW!)
  const feedbackAdjustment = await this.calculateFeedbackScore(routeId, origin, destination, routeSummary);
      score = Math.max(0, Math.min(100, score + feedbackAdjustment.adjustment));

      if (feedbackAdjustment.feedbackCount > 0) {
        console.log(
          `Route ${routeId} feedback adjustment: ${
            feedbackAdjustment.adjustment > 0 ? "+" : ""
          }${feedbackAdjustment.adjustment} (based on ${
            feedbackAdjustment.feedbackCount
          } reviews, avg safety: ${feedbackAdjustment.avgSafetyRating}/5)`
        );

        if (feedbackAdjustment.warnings.length > 0) {
          warnings.push(...feedbackAdjustment.warnings);
        }
      }
    } catch (error) {
      console.error("❌ Error calculating safety score:", error);
      // Fallback to a medium score if Firebase fails
      score = 60;
      warnings.push("Unable to verify all safety data - proceed with caution");
    }

    return { score, warnings, riskFactors };
  }

  /**
   * Get safety level and color based on score
   */
  private getSafetyLevelAndColor(score: number): {
    level: "HIGH" | "MEDIUM" | "LOW";
    color: string;
  } {
    if (score >= 80) {
      return { level: "HIGH", color: "#10B981" }; // Green
    } else if (score >= 50) {
      return { level: "MEDIUM", color: "#F59E0B" }; // Amber
    } else {
      return { level: "LOW", color: "#EF4444" }; // Red
    }
  }

  /**
   * Fetch multiple route alternatives from Google Directions API
   */
  private async fetchDirectionsAlternatives(
    origin: SearchLocation,
    destination: SearchLocation
  ): Promise<DirectionsRoute[]> {
    const originStr = `${origin.coordinates.latitude},${origin.coordinates.longitude}`;
    const destinationStr = `${destination.coordinates.latitude},${destination.coordinates.longitude}`;

    const url =
      `https://maps.googleapis.com/maps/api/directions/json?` +
      `origin=${encodeURIComponent(originStr)}&` +
      `destination=${encodeURIComponent(destinationStr)}&` +
      `alternatives=true&` + // CRUCIAL: Get multiple routes
      `key=${this.apiKey}`;

    try {
      const response = await fetch(url);
      const data: DirectionsResponse = await response.json();

      if (data.status !== "OK") {
        throw new Error(`Directions API error: ${data.status}`);
      }

      console.log(
        `✅ Fetched ${data.routes.length} route alternatives from Google`
      );
      return data.routes;
    } catch (error) {
      console.error("❌ Error fetching directions:", error);
      throw error;
    }
  }

  /**
   * Main method: Get safe routes with safety scoring
   */
  async getSafeRoutes(
    origin: SearchLocation,
    destination: SearchLocation
  ): Promise<SafeRoute[]> {
    try {
      console.log("🛣️ Starting safe routes calculation...");
      console.log(`From: ${origin.name} to: ${destination.name}`);

      // Step 1: Fetch route alternatives from Google
      const googleRoutes = await this.fetchDirectionsAlternatives(
        origin,
        destination
      );

      if (googleRoutes.length === 0) {
        throw new Error("No routes found");
      }

      // Step 2: Process each route and calculate safety scores (now async)
      const safeRoutesPromises = googleRoutes.map(async (route, index) => {
        // Generate unique route ID based on route characteristics
        const routeId = this.generateRouteId(route, origin, destination);

        // Decode polyline to coordinates for safety analysis
        const coordinates = this.decodePolyline(route.overview_polyline.points);

        // Calculate safety score (now async)
        const { score, warnings, riskFactors } =
          await this.calculateSafetyScore(coordinates, routeId, origin, destination, route.summary || `Route ${index + 1}`);

        // Get safety level and color
        const { level, color } = this.getSafetyLevelAndColor(score);

        const leg = route.legs[0]; // Assuming single leg journey

        return {
          id: routeId,
          polyline: route.overview_polyline.points,
          distance: leg.distance.text,
          duration: leg.duration.text,
          distanceValue: leg.distance.value,
          durationValue: leg.duration.value,
          safetyScore: score,
          safetyLevel: level,
          color,
          warnings,
          riskFactors,
          summary: route.summary || `Route ${index + 1}`, // Add route summary for user identification
        };
      });

      // Wait for all routes to be processed
      const safeRoutes = await Promise.all(safeRoutesPromises);

      // Step 3: Sort routes by safety score (highest first)
      safeRoutes.sort((a, b) => b.safetyScore - a.safetyScore);

      console.log("✅ Safe routes calculation completed:");
      safeRoutes.forEach((route, index) => {
        console.log(
          `${index + 1}. ${route.id} (${route.summary}): Score ${
            route.safetyScore
          } (${route.safetyLevel}) - ${route.duration}`
        );
      });

      return safeRoutes;
    } catch (error) {
      console.error("❌ Error in getSafeRoutes:", error);
      throw error;
    }
  }

  /**
   * Get all risk zones from Firebase (for debugging/admin)
   */
  async getRiskZones(): Promise<RiskZone[]> {
    try {
      return await getActiveRiskZones();
    } catch (error) {
      console.error("❌ Error fetching risk zones:", error);
      return [];
    }
  }
}

export const safeRoutesService = new SafeRoutesService();
