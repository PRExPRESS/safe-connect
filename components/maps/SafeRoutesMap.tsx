/**
 * SafeRoutesMap Component
 * Displays interactive map with safe route planning and visualization
 */

import { DARK_MAP_STYLE } from '@/constants/mapStyles';
import {
    createDirectionsRequest,
    fetchSafeRoutes,
    isApiKeyConfigured
} from '@/services/directionsService';
import { getActiveRiskZones } from '@/services/riskZoneService';
import {
    DirectionsRequest,
    RiskZone,
    RouteCoordinate,
    SafeRoute
} from '@/types/routes';
import {
    generateSafetySummary,
    getRouteColor,
    getRouteStrokeWidth
} from '@/utils/safeRouting';
import * as Location from 'expo-location';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Alert, View } from 'react-native';
import MapView, { Marker, Polyline, PROVIDER_GOOGLE, Region } from 'react-native-maps';

// ============================================================================
// TYPES & INTERFACES
// ============================================================================

interface SafeRoutesMapProps {
  destination?: RouteCoordinate;
  onRouteSelect?: (route: SafeRoute) => void;
  onDestinationSelect?: (coordinate: RouteCoordinate) => void;
  showRiskZones?: boolean;
  prioritizeSafety?: boolean;
  className?: string;
}

interface MapState {
  isLoading: boolean;
  routes: SafeRoute[];
  selectedRoute: SafeRoute | null;
  riskZones: RiskZone[];
  userLocation: RouteCoordinate | null;
  locationLoading: boolean;
}

// ============================================================================
// COMPONENT
// ============================================================================

export function SafeRoutesMap({
  destination,
  onRouteSelect,
  onDestinationSelect,
  showRiskZones = true,
  prioritizeSafety = true,
  className,
}: SafeRoutesMapProps) {
  // ============================================================================
  // STATE & REFS
  // ============================================================================
  
  const mapRef = useRef<MapView>(null);
  
  const [mapState, setMapState] = useState<MapState>({
    isLoading: false,
    routes: [],
    selectedRoute: null,
    riskZones: [],
    userLocation: null,
    locationLoading: true,
  });

  // Default region for Colombo, Sri Lanka
  const defaultRegion: Region = {
    latitude: 6.9271,
    longitude: 79.8612,
    latitudeDelta: 0.1,
    longitudeDelta: 0.1,
  };

  // ============================================================================
  // EFFECTS
  // ============================================================================

  // Initialize map and load data on mount
  useEffect(() => {
    const initialize = async () => {
      try {
        // Check API configuration
        if (!isApiKeyConfigured()) {
          Alert.alert(
            'Configuration Required',
            'Google Maps API key is not configured. Please check your environment settings.',
            [{ text: 'OK' }]
          );
        }

        // Load risk zones (async)
        const zones = await getActiveRiskZones();
        setMapState(prev => ({ ...prev, riskZones: zones }));

        // Request location permission and get current location
        const { status } = await Location.requestForegroundPermissionsAsync();
        
        if (status !== 'granted') {
          setMapState(prev => ({ ...prev, locationLoading: false }));
          Alert.alert(
            'Location Permission Required',
            'Please enable location services to use safe routing features.',
            [{ text: 'OK' }]
          );
          return;
        }

        // Get current location
        const location = await Location.getCurrentPositionAsync({});
        const userLocation: RouteCoordinate = {
          latitude: location.coords.latitude,
          longitude: location.coords.longitude,
        };

        setMapState(prev => ({ 
          ...prev, 
          userLocation,
          locationLoading: false 
        }));

      } catch (error) {
        console.error('Error initializing map:', error);
        setMapState(prev => ({ ...prev, locationLoading: false }));
        Alert.alert(
          'Initialization Error',
          'Failed to initialize map. Please try again.',
          [{ text: 'OK' }]
        );
      }
    };

    initialize();
  }, []);

  // Fetch routes when location and destination are available
  useEffect(() => {
    if (mapState.userLocation && destination) {
      const fetchRoutes = async () => {
        setMapState(prev => ({ 
          ...prev, 
          isLoading: true, 
          routes: [], 
          selectedRoute: null 
        }));

        try {
          // Create directions request
          const request: DirectionsRequest = createDirectionsRequest(
            mapState.userLocation!,
            destination,
            'DRIVING'
          );

          // Fetch safe routes with current risk zones
          const routes = await fetchSafeRoutes(
            request,
            mapState.riskZones,
            {
              prioritizeSafety,
              safetyThreshold: 40,
              maxDetourTime: 20,
            }
          );

          if (routes.length === 0) {
            Alert.alert(
              'No Routes Found',
              'No safe routes could be found for the selected destination. Please try a different location.',
              [{ text: 'OK' }]
            );
            setMapState(prev => ({ ...prev, isLoading: false }));
            return;
          }

          // Update state with routes
          const selectedRoute = routes[0]; // Auto-select recommended route
          setMapState(prev => ({
            ...prev,
            routes,
            selectedRoute,
            isLoading: false,
          }));

          // Notify parent component
          if (onRouteSelect) {
            onRouteSelect(selectedRoute);
          }

          // Fit map to show all routes
          if (mapRef.current && routes.length > 0) {
            const allCoordinates: RouteCoordinate[] = [];
            
            // Collect all route coordinates
            routes.forEach(route => {
              allCoordinates.push(...route.coordinates);
            });

            // Include user location and destination
            if (mapState.userLocation) {
              allCoordinates.push(mapState.userLocation);
            }
            allCoordinates.push(destination);

            // Fit map to show all coordinates
            mapRef.current.fitToCoordinates(allCoordinates, {
              edgePadding: {
                top: 100,
                right: 50,
                bottom: 100,
                left: 50,
              },
              animated: true,
            });
          }

        } catch (error) {
          console.error('Error fetching routes:', error);
          setMapState(prev => ({ ...prev, isLoading: false }));
          
          Alert.alert(
            'Route Error',
            'Failed to fetch routes. Please check your internet connection and try again.',
            [{ text: 'OK' }]
          );
        }
      };

      fetchRoutes();
    }
  }, [mapState.userLocation, destination, mapState.riskZones, prioritizeSafety, onRouteSelect]);

  // ============================================================================
  // INITIALIZATION (MOVED TO INLINE FUNCTIONS)
  // ============================================================================

  // ============================================================================
  // EVENT HANDLERS
  // ============================================================================

  const handleMapPress = useCallback((event: any) => {
    const coordinate = event.nativeEvent.coordinate;
    
    if (onDestinationSelect) {
      onDestinationSelect(coordinate);
    }
  }, [onDestinationSelect]);

  const handleRoutePress = useCallback((route: SafeRoute) => {
    setMapState(prev => ({ ...prev, selectedRoute: route }));
    
    if (onRouteSelect) {
      onRouteSelect(route);
    }

    // Show route summary
    const summary = generateSafetySummary(route.safetyScore);
    Alert.alert(
      `Route ${route.alternativeRank}${route.isRecommended ? ' (Recommended)' : ''}`,
      summary,
      [{ text: 'OK' }]
    );
  }, [onRouteSelect]);

  const handleRiskZonePress = useCallback((riskZone: RiskZone) => {
    Alert.alert(
      'Safety Alert',
      `${riskZone.description}\n\nSeverity: ${riskZone.severity}\nReports: ${riskZone.reportCount}`,
      [{ text: 'OK' }]
    );
  }, []);

  // ============================================================================
  // RENDER HELPERS
  // ============================================================================

  const renderRoutes = () => {
    return mapState.routes.map((route) => {
      const isSelected = mapState.selectedRoute?.id === route.id;
      
      return (
        <Polyline
          key={route.id}
          coordinates={route.coordinates}
          strokeColor={getRouteColor(route.safetyScore)}
          strokeWidth={getRouteStrokeWidth(route.isRecommended, isSelected)}
          lineCap="round"
          lineJoin="round"
          onPress={() => handleRoutePress(route)}
          tappable={true}
          zIndex={isSelected ? 1000 : route.isRecommended ? 500 : 100}
        />
      );
    });
  };

  const renderRiskZones = () => {
    if (!showRiskZones) return null;

    return mapState.riskZones.map((zone) => (
      <Marker
        key={zone.id}
        coordinate={zone.coordinates}
        onPress={() => handleRiskZonePress(zone)}
        anchor={{ x: 0.5, y: 0.5 }}
      >
        <View className="items-center justify-center">
          {/* Risk Zone Circle */}
          <View 
            className={`rounded-full border-2 items-center justify-center ${
              zone.severity === 'CRITICAL' ? 'bg-red-500 border-red-700' :
              zone.severity === 'HIGH' ? 'bg-orange-500 border-orange-700' :
              zone.severity === 'MEDIUM' ? 'bg-yellow-500 border-yellow-700' :
              'bg-blue-500 border-blue-700'
            }`}
            style={{
              width: 24,
              height: 24,
            }}
          >
            <View className="w-2 h-2 bg-white rounded-full" />
          </View>
        </View>
      </Marker>
    ));
  };

  const renderMarkers = () => (
    <>
      {/* User Location Marker */}
      {mapState.userLocation && (
        <Marker
          coordinate={mapState.userLocation}
          title="Your Location"
          description="Current location"
          pinColor="blue"
        />
      )}

      {/* Destination Marker */}
      {destination && (
        <Marker
          coordinate={destination}
          title="Destination"
          description="Selected destination"
          pinColor="red"
        />
      )}
    </>
  );

  // ============================================================================
  // LOADING STATE
  // ============================================================================

  if (mapState.locationLoading) {
    return (
      <View className="flex-1 items-center justify-center bg-gray-100">
        <ActivityIndicator size="large" color="#3B82F6" />
      </View>
    );
  }

  // ============================================================================
  // MAIN RENDER
  // ============================================================================

  return (
    <View className={`flex-1 ${className || ''}`}>
      <MapView
        ref={mapRef}
        provider={PROVIDER_GOOGLE}
        style={{ flex: 1 }}
        initialRegion={defaultRegion}
        customMapStyle={DARK_MAP_STYLE}
        showsUserLocation={true}
        showsMyLocationButton={true}
        showsTraffic={false}
        showsIndoors={false}
        onPress={handleMapPress}
        mapType="standard"
        pitchEnabled={true}
        rotateEnabled={true}
        scrollEnabled={true}
        zoomEnabled={true}
      >
        {renderMarkers()}
        {renderRoutes()}
        {renderRiskZones()}
      </MapView>

      {/* Loading Overlay */}
      {mapState.isLoading && (
        <View className="absolute inset-0 bg-black/50 items-center justify-center">
          <View className="bg-white p-6 rounded-lg items-center">
            <ActivityIndicator size="large" color="#3B82F6" />
            <View className="mt-3 text-gray-700">
              Calculating safe routes...
            </View>
          </View>
        </View>
      )}
    </View>
  );
}

export default SafeRoutesMap;