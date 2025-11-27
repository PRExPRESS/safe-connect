/**
 * Journey Tracking Service
 * Handles journey completion detection and automatic feedback loop trigger
 * Implements the requirement from development guide: "detect when user reaches destination"
 */

import { SafeRoute } from '@/services/safeRoutesService';
import { RouteCoordinate } from '@/types/routes';
import * as Location from 'expo-location';

// ============================================================================
// TYPES & INTERFACES
// ============================================================================

export interface Journey {
  id: string;
  route: SafeRoute;
  startTime: Date;
  endTime?: Date;
  status: 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED';
  currentLocation?: RouteCoordinate;
  distanceToDestination?: number;
  estimatedTimeRemaining?: number;
}

export interface JourneyCallbacks {
  onJourneyStart?: (journey: Journey) => void;
  onJourneyUpdate?: (journey: Journey) => void;
  onJourneyComplete?: (journey: Journey) => void;
  onDestinationReached?: (journey: Journey) => void;
  onOffRoute?: (journey: Journey, deviationDistance: number) => void;
}

// ============================================================================
// JOURNEY TRACKING SERVICE
// ============================================================================

class JourneyService {
  private currentJourney: Journey | null = null;
  private locationWatcher: Location.LocationSubscription | null = null;
  private callbacks: JourneyCallbacks = {};
  private readonly DESTINATION_THRESHOLD = 50; // meters
  private readonly OFF_ROUTE_THRESHOLD = 100; // meters
  private readonly UPDATE_INTERVAL = 5000; // 5 seconds

  /**
   * Start tracking a journey
   * @param route Selected route to track
   * @param callbacks Event callbacks
   * @returns Journey object
   */
  async startJourney(route: SafeRoute, callbacks: JourneyCallbacks = {}): Promise<Journey> {
    try {
      // Stop any existing journey
      if (this.currentJourney) {
        this.stopJourney();
      }

      // Check location permissions
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        throw new Error('Location permission is required to track journey');
      }

      // Create journey object
      const journey: Journey = {
        id: `journey_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        route,
        startTime: new Date(),
        status: 'IN_PROGRESS',
      };

      this.currentJourney = journey;
      this.callbacks = callbacks;

      // Start location tracking
      await this.startLocationTracking();

      console.log('🛣️ Journey started:', {
        journeyId: journey.id,
        routeId: route.id,
        safetyScore: route.safetyScore,
        safetyLevel: route.safetyLevel
      });

      // Notify journey start
      if (this.callbacks.onJourneyStart) {
        this.callbacks.onJourneyStart(journey);
      }

      return journey;
    } catch (error) {
      console.error('Error starting journey:', error);
      throw error;
    }
  }

  /**
   * Stop the current journey
   */
  stopJourney(): void {
    if (this.locationWatcher) {
      this.locationWatcher.remove();
      this.locationWatcher = null;
    }

    if (this.currentJourney && this.currentJourney.status === 'IN_PROGRESS') {
      this.currentJourney.status = 'CANCELLED';
      this.currentJourney.endTime = new Date();

      console.log('🛑 Journey stopped:', {
        journeyId: this.currentJourney.id,
        duration: this.calculateJourneyDuration(this.currentJourney)
      });
    }

    this.currentJourney = null;
    this.callbacks = {};
  }

  /**
   * Get the current active journey
   * @returns Current journey or null
   */
  getCurrentJourney(): Journey | null {
    return this.currentJourney;
  }

  /**
   * Check if a journey is currently active
   * @returns True if journey is in progress
   */
  isJourneyActive(): boolean {
    return this.currentJourney?.status === 'IN_PROGRESS';
  }

  /**
   * Start real-time location tracking
   */
  private async startLocationTracking(): Promise<void> {
    try {
      this.locationWatcher = await Location.watchPositionAsync(
        {
          accuracy: Location.Accuracy.BestForNavigation,
          timeInterval: this.UPDATE_INTERVAL,
          distanceInterval: 10, // Update every 10 meters
        },
        (location) => {
          this.handleLocationUpdate(location);
        }
      );

      console.log('📍 Location tracking started');
    } catch (error) {
      console.error('Error starting location tracking:', error);
      throw error;
    }
  }

  /**
   * Handle location updates during journey
   */
  private handleLocationUpdate(location: Location.LocationObject): void {
    if (!this.currentJourney || this.currentJourney.status !== 'IN_PROGRESS') {
      return;
    }

    const currentLocation: RouteCoordinate = {
      latitude: location.coords.latitude,
      longitude: location.coords.longitude,
    };

    // Get destination coordinates
    const destination = this.getDestinationCoordinates();
    if (!destination) return;

    // Calculate distance to destination
    const distanceToDestination = this.calculateDistance(currentLocation, destination);

    // Update journey object
    this.currentJourney.currentLocation = currentLocation;
    this.currentJourney.distanceToDestination = distanceToDestination;

    // Check if destination reached
    if (distanceToDestination <= this.DESTINATION_THRESHOLD) {
      this.handleDestinationReached();
      return;
    }

    // Check if user went off-route
    this.checkOffRoute(currentLocation);

    // Calculate estimated time remaining
    this.currentJourney.estimatedTimeRemaining = this.calculateEstimatedTimeRemaining();

    // Notify journey update
    if (this.callbacks.onJourneyUpdate) {
      this.callbacks.onJourneyUpdate(this.currentJourney);
    }

    console.log('📍 Journey update:', {
      distanceToDestination: Math.round(distanceToDestination),
      estimatedTimeRemaining: this.currentJourney.estimatedTimeRemaining
    });
  }

  /**
   * Handle destination reached event
   */
  private handleDestinationReached(): void {
    if (!this.currentJourney) return;

    // Mark journey as completed
    this.currentJourney.status = 'COMPLETED';
    this.currentJourney.endTime = new Date();

    console.log('🎯 Destination reached!', {
      journeyId: this.currentJourney.id,
      duration: this.calculateJourneyDuration(this.currentJourney)
    });

    // Stop location tracking
    if (this.locationWatcher) {
      this.locationWatcher.remove();
      this.locationWatcher = null;
    }

    // Notify destination reached
    if (this.callbacks.onDestinationReached) {
      this.callbacks.onDestinationReached(this.currentJourney);
    }

    // Notify journey completion
    if (this.callbacks.onJourneyComplete) {
      this.callbacks.onJourneyComplete(this.currentJourney);
    }
  }

  /**
   * Check if user has gone off the planned route
   */
  private checkOffRoute(currentLocation: RouteCoordinate): void {
    if (!this.currentJourney) return;

    // Decode polyline to get route coordinates
    const routeCoordinates = this.decodePolyline(this.currentJourney.route.polyline);
    
    // Find closest point on route to current location
    const closestDistance = this.findClosestDistanceToRoute(
      currentLocation, 
      routeCoordinates
    );

    // Check if user is significantly off route
    if (closestDistance > this.OFF_ROUTE_THRESHOLD) {
      console.log('⚠️ User appears to be off route:', {
        deviationDistance: Math.round(closestDistance),
        threshold: this.OFF_ROUTE_THRESHOLD
      });

      if (this.callbacks.onOffRoute) {
        this.callbacks.onOffRoute(this.currentJourney, closestDistance);
      }
    }
  }

  /**
   * Get destination coordinates from current journey
   */
  private getDestinationCoordinates(): RouteCoordinate | null {
    if (!this.currentJourney) return null;
    
    // Decode the polyline to get route coordinates
    const routeCoordinates = this.decodePolyline(this.currentJourney.route.polyline);
    
    // Return the last coordinate as destination
    if (routeCoordinates.length > 0) {
      return routeCoordinates[routeCoordinates.length - 1];
    }
    
    return null;
  }

  /**
   * Decode Google Maps polyline string to array of coordinates
   */
  private decodePolyline(encoded: string): RouteCoordinate[] {
    const coordinates: RouteCoordinate[] = [];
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

      const dlat = ((result & 1) !== 0 ? ~(result >> 1) : (result >> 1));
      lat += dlat;

      shift = 0;
      result = 0;

      do {
        b = encoded.charCodeAt(index++) - 63;
        result |= (b & 0x1f) << shift;
        shift += 5;
      } while (b >= 0x20);

      const dlng = ((result & 1) !== 0 ? ~(result >> 1) : (result >> 1));
      lng += dlng;

      coordinates.push({
        latitude: lat / 1e5,
        longitude: lng / 1e5
      });
    }

    return coordinates;
  }

  /**
   * Calculate distance between two coordinates using Haversine formula
   */
  private calculateDistance(coord1: RouteCoordinate, coord2: RouteCoordinate): number {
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
   * Find closest distance from current location to route
   */
  private findClosestDistanceToRoute(
    currentLocation: RouteCoordinate,
    routeCoordinates: RouteCoordinate[]
  ): number {
    let minDistance = Infinity;

    for (const routePoint of routeCoordinates) {
      const distance = this.calculateDistance(currentLocation, routePoint);
      minDistance = Math.min(minDistance, distance);
    }

    return minDistance;
  }

  /**
   * Calculate estimated time remaining based on current progress
   */
  private calculateEstimatedTimeRemaining(): number {
    if (!this.currentJourney?.distanceToDestination) return 0;

    // Simple estimation: assume 50 km/h average speed
    const averageSpeedKmh = 50;
    const averageSpeedMs = (averageSpeedKmh * 1000) / 3600; // meters per second
    
    const estimatedSeconds = this.currentJourney.distanceToDestination / averageSpeedMs;
    return Math.round(estimatedSeconds / 60); // Return minutes
  }

  /**
   * Calculate total journey duration
   */
  private calculateJourneyDuration(journey: Journey): number {
    const endTime = journey.endTime || new Date();
    const durationMs = endTime.getTime() - journey.startTime.getTime();
    return Math.round(durationMs / 1000 / 60); // Return minutes
  }

  /**
   * Format duration for display
   */
  formatDuration(minutes: number): string {
    if (minutes < 60) {
      return `${minutes} min`;
    }
    
    const hours = Math.floor(minutes / 60);
    const remainingMinutes = minutes % 60;
    
    if (remainingMinutes === 0) {
      return `${hours}h`;
    }
    
    return `${hours}h ${remainingMinutes}m`;
  }
}

// Export singleton instance
export const journeyService = new JourneyService();