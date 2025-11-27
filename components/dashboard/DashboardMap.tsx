import { SearchLocation } from "@/services/geocodingService";
import { SafeRoute } from "@/services/safeRoutesService";
import React, { useEffect, useRef, useState } from "react";
import { Alert } from "react-native";
import MapView, {
  Marker,
  Polyline,
  PROVIDER_GOOGLE,
  Region,
} from "react-native-maps";

interface DashboardMapProps {
  region: Region;
  customMapStyle?: any[];
  selectedLocation?: SearchLocation | null;
  onMapPress?: (coordinate: { latitude: number; longitude: number }) => void;
  showUserLocation?: boolean;
  userLocation?: { latitude: number; longitude: number };
  safeRoutes?: SafeRoute[];
  originLocation?: SearchLocation | null;
  destinationLocation?: SearchLocation | null;
  onRouteSelect?: (route: SafeRoute) => void;
}

export const DashboardMap: React.FC<DashboardMapProps> = ({
  region,
  customMapStyle,
  selectedLocation,
  onMapPress,
  showUserLocation = true,
  userLocation,
  safeRoutes = [],
  originLocation,
  destinationLocation,
  onRouteSelect,
}) => {
  const mapRef = useRef<MapView>(null);
  const [currentRegion, setCurrentRegion] = useState<Region>(region);
  const [selectedRouteId, setSelectedRouteId] = useState<string | null>(null);

  /**
   * Decode Google polyline to coordinates
   */
  const decodePolyline = (
    encoded: string
  ): { latitude: number; longitude: number }[] => {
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
  };

  // Focus on destination when routes are calculated
  useEffect(() => {
    if (safeRoutes.length > 0 && destinationLocation && mapRef.current) {
      // Create bounds that include both origin and destination
      const coordinates = [destinationLocation.coordinates];
      if (originLocation) {
        coordinates.push(originLocation.coordinates);
      }

      // Fit the map to show both points with padding
      mapRef.current.fitToCoordinates(coordinates, {
        edgePadding: { top: 100, right: 100, bottom: 200, left: 100 },
        animated: true,
      });
    }
  }, [safeRoutes.length, destinationLocation, originLocation]);

  // Update region when selectedLocation changes
  useEffect(() => {
    if (selectedLocation && mapRef.current) {
      const newRegion: Region = {
        latitude: selectedLocation.coordinates.latitude,
        longitude: selectedLocation.coordinates.longitude,
        latitudeDelta: 0.01, // Zoom in closer to the selected location
        longitudeDelta: 0.01,
      };

      // Animate to the new location
      mapRef.current.animateToRegion(newRegion, 1000);
      setCurrentRegion(newRegion);
    } else if (selectedLocation === null) {
      // Reset to initial region
    }
  }, [selectedLocation]);

  // Update region when prop changes
  useEffect(() => {
    setCurrentRegion(region);
  }, [region]);

  const handleMapPress = (event: any) => {
    if (onMapPress) {
      const coordinate = event.nativeEvent.coordinate;
      onMapPress(coordinate);
    }
  };

  // Handle route selection
  const handleRoutePress = (route: SafeRoute) => {
    // Update selected route
    setSelectedRouteId(route.id);

    // Show route information alert
    const warningText =
      route.warnings.length > 0
        ? `\n\nWarnings: ${route.warnings.join(", ")}`
        : "\n\nNo safety concerns detected";

    Alert.alert(
      `Route Selected: ${route.safetyLevel} Safety`,
      `Safety Score: ${route.safetyScore}/100\nDuration: ${route.duration}\nDistance: ${route.distance}${warningText}`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Use This Route",
          onPress: () => {
            onRouteSelect?.(route);
          },
        },
      ]
    );
  };

  const handleRegionChangeComplete = (newRegion: Region) => {
    setCurrentRegion(newRegion);
  };

  return (
    <MapView
      ref={mapRef}
      style={{ flex: 1, width: "100%", height: "100%" }}
      customMapStyle={customMapStyle}
      region={currentRegion}
      onRegionChangeComplete={handleRegionChangeComplete}
      onPress={handleMapPress}
      showsUserLocation={showUserLocation}
      showsCompass={false}
      showsMyLocationButton={false}
      provider={PROVIDER_GOOGLE}
      mapType="standard"
      pitchEnabled={true}
      rotateEnabled={true}
      scrollEnabled={true}
      zoomEnabled={true}
    >
      {/* User Location Marker (if not using built-in showsUserLocation) */}
      {!showUserLocation && userLocation && (
        <Marker
          coordinate={userLocation}
          title="Your Location"
          description="Current location"
          pinColor="blue"
        />
      )}

      {/* Selected Location Marker */}
      {selectedLocation && (
        <Marker
          coordinate={selectedLocation.coordinates}
          title={selectedLocation.name}
          description={selectedLocation.address}
          pinColor="red"
          identifier={`selected-${selectedLocation.id}`}
          onPress={() =>
            console.log(
              "Selected location marker pressed:",
              selectedLocation.name
            )
          }
        />
      )}

      {/* Route Origin Marker (Green for start point) */}
      {originLocation && safeRoutes.length > 0 && (
        <Marker
          coordinate={originLocation.coordinates}
          title="🟢 Start"
          description={`From: ${originLocation.name}`}
          identifier="route-origin"
          pinColor="green"
          onPress={() =>
            console.log("Origin marker pressed:", originLocation.name)
          }
        />
      )}

      {/* Route Destination Marker (Red for end point) */}
      {destinationLocation && safeRoutes.length > 0 && (
        <Marker
          coordinate={destinationLocation.coordinates}
          title="🔴 Destination"
          description={`To: ${destinationLocation.name}`}
          identifier="route-destination"
          pinColor="red"
          onPress={() =>
            console.log("Destination marker pressed:", destinationLocation.name)
          }
        />
      )}

      {/* Safe Routes Polylines */}
      {/* Ensure safest route is emphasized based on highest safety score */}
      {safeRoutes
        .slice()
        .sort((a, b) => b.safetyScore - a.safetyScore)
        .map((route, index) => {
          const coordinates = decodePolyline(route.polyline);
          const isSelected = selectedRouteId === route.id;
          const isMainRoute = index === 0; // After sort, index 0 is the safest

          // Dynamic styling based on selection and route priority
          let strokeWidth = 4;
          let strokeColor = route.color;
          const zIndex = isSelected ? 1000 : safeRoutes.length - index;

          if (isSelected) {
            strokeWidth = 8;
            strokeColor = "#03b6fc"; 
          } else if (isMainRoute) {
            strokeWidth = 6; 
          } else {
            // Alternative routes with slightly different styling
            strokeColor = route.color;
            strokeWidth = 4;
          }

          return (
            <Polyline
              key={route.id}
              coordinates={coordinates}
              strokeColor={strokeColor}
              strokeWidth={strokeWidth}
              zIndex={zIndex}
              tappable={true}
              onPress={() => handleRoutePress(route)}
              lineCap="round"
              lineJoin="round"
              geodesic={true}
            />
          );
        })}
    </MapView>
  );
};
