import * as Location from 'expo-location';
import { useEffect, useMemo, useState } from 'react';
import { Region } from 'react-native-maps';

interface UseLocationReturn {
  region: Region;
  setRegion: (region: Region) => void;
  userLocation: { latitude: number; longitude: number } | null;
  isLoading: boolean;
  error: string | null;
}

/**
 * Custom hook for managing map location and region
 * @param initialRegion - The initial map region
 */
export const useLocation = (initialRegion: Region): UseLocationReturn => {
  const [region, setRegion] = useState<Region>(initialRegion);
  const [userLocation, setUserLocation] = useState<{ latitude: number; longitude: number } | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Memoize the initial region values to prevent unnecessary re-renders
  const memoizedInitialRegion = useMemo(() => ({
    latitude: initialRegion.latitude,
    longitude: initialRegion.longitude,
    latitudeDelta: initialRegion.latitudeDelta,
    longitudeDelta: initialRegion.longitudeDelta,
  }), [
    initialRegion.latitude,
    initialRegion.longitude,
    initialRegion.latitudeDelta,
    initialRegion.longitudeDelta
  ]);

  useEffect(() => {
    const getCurrentLocation = async () => {
      try {
        setIsLoading(true);
        setError(null);

        // Request location permissions
        const { status } = await Location.requestForegroundPermissionsAsync();
        
        if (status !== 'granted') {
          setError('Location permission not granted');
          setIsLoading(false);
          return;
        }

        // Get current location
        const location = await Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.Balanced,
        });

        const coords = {
          latitude: location.coords.latitude,
          longitude: location.coords.longitude,
        };

        setUserLocation(coords);

        // Update region to user's location if it's significantly different from initial
        const distanceFromInitial = Math.abs(coords.latitude - memoizedInitialRegion.latitude) + 
                                   Math.abs(coords.longitude - memoizedInitialRegion.longitude);
        
        if (distanceFromInitial > 0.1) { // If more than ~10km away
          const newRegion: Region = {
            latitude: coords.latitude,
            longitude: coords.longitude,
            latitudeDelta: memoizedInitialRegion.latitudeDelta,
            longitudeDelta: memoizedInitialRegion.longitudeDelta,
          };
          setRegion(newRegion);
        }

        
        
      } catch (err) {
        console.error('Error getting location:', err);
        setError(err instanceof Error ? err.message : 'Failed to get location');
      } finally {
        setIsLoading(false);
      }
    };

    getCurrentLocation();
  }, [memoizedInitialRegion.latitude, memoizedInitialRegion.longitude, memoizedInitialRegion.latitudeDelta, memoizedInitialRegion.longitudeDelta]);

  return {
    region,
    setRegion,
    userLocation,
    isLoading,
    error
  };
};
