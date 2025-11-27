import { BottomActionPanel, DashboardMap, FeedbackModal, SearchBar } from '@/components/dashboard';
import { DARK_MAP_STYLE } from '@/constants/mapStyles';
import { useTheme } from '@/contexts/ThemeContext';
import { useLocation } from '@/hooks/useLocation';
import { startBleSosListening, stopBleSosListening } from '@/services/bleService';
import { feedbackService } from '@/services/feedbackService';
import { SearchLocation, testGeocodingService } from '@/services/geocodingService';
import { Journey, JourneyCallbacks, journeyService } from '@/services/journeyService';
import { SafeRoute } from '@/services/safeRoutesService';
import { sendSosSms } from '@/services/smsAutoService';
import { sendSosToContacts } from '@/services/sosService';
import { RouteFeedback } from '@/types/routes';
import * as Haptics from 'expo-haptics';
import * as Speech from 'expo-speech';
import { StatusBar } from 'expo-status-bar';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Alert, Vibration, View } from 'react-native';

/**
 * Dashboard Screen
 * Main screen showing map, search, and emergency controls
 */
export default function DashboardScreen() {
  // Theme context
  const { theme, isDark } = useTheme();
  
  // Initial location: Colombo, Sri Lanka
  const INITIAL_REGION = {
    latitude: 6.9271,
    longitude: 79.8612,
    latitudeDelta: 0.05,
    longitudeDelta: 0.05,
  };

  const { region, userLocation } = useLocation(INITIAL_REGION);
  const [selectedLocation, setSelectedLocation] = useState<SearchLocation | null>(null);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [safeRoutes, setSafeRoutes] = useState<SafeRoute[]>([]);
  const [originLocation, setOriginLocation] = useState<SearchLocation | null>(null);
  const [destinationLocation, setDestinationLocation] = useState<SearchLocation | null>(null);
  const [selectedRoute, setSelectedRoute] = useState<SafeRoute | null>(null);
  const [showFeedbackModal, setShowFeedbackModal] = useState(false);
  const [feedbackRoute, setFeedbackRoute] = useState<SafeRoute | null>(null);
  const [, setIsJourneyActive] = useState(false);
  const [, setCurrentJourney] = useState<Journey | null>(null);

  // Test geocoding service on mount
  useEffect(() => {
    const runGeocodingTest = async () => {
      try {
        
        const testResult = await testGeocodingService();
        
        
        if (!testResult.success) {
          console.error('Geocoding test failed:', testResult.message);
          Alert.alert(
            'Geocoding Service Error',
            `The location search service is not working correctly: ${testResult.message}`,
            [{ text: 'OK' }]
          );
        } else {
          
        }
      } catch (error) {
        console.error('Error testing geocoding service:', error);
      }
    };

    runGeocodingTest();
  }, []);
  

  // Handler for search functionality
  const handleSearch = useCallback((query: string) => {
    setSearchQuery(query);
    
    
    // Clear selected location when user starts typing new search
    if (!query.trim()) {
      setSelectedLocation(null);
    }
  }, []);

  // Handler for getting safe routes
  const handleGetSafeRoutes = useCallback((from: SearchLocation, to: SearchLocation) => {
    
    
    // Store the origin and destination for map markers
    setOriginLocation(from);
    setDestinationLocation(to);
    
    // Note: The actual route calculation is now handled in SearchBar component
    // This callback will be triggered after safe routes are calculated
    
  }, []);

  // Callback to receive calculated safe routes from SearchBar
  const handleSafeRoutesCalculated = useCallback((routes: SafeRoute[]) => {
    
    // Defensive: ensure routes are sorted by highest safety score first
    const sorted = [...routes].sort((a, b) => b.safetyScore - a.safetyScore);
    setSafeRoutes(sorted);
    
    // Show a summary of the best route
    if (sorted.length > 0) {
      const bestRoute = sorted[0];
      Alert.alert(
        'Safe Routes Found',
        `Best route: ${bestRoute.duration} (Safety Score: ${bestRoute.safetyScore}/100)\n` +
        `${bestRoute.warnings.length > 0 ? 'Warnings: ' + bestRoute.warnings.join(', ') : 'No safety concerns detected'}`,
        [{ text: 'OK' }]
      );
    }
  }, []);

  // Handler for location selection from search results
  const handleLocationSelect = useCallback((location: SearchLocation) => {
    
    setSelectedLocation(location);
    // No alert - directly pin the location on map
  }, []);

  // Handler for navigation button
  const handleNavigate = useCallback(() => {
    
    
    if (selectedLocation) {
      
      // TODO: Implement navigation to selected location
      // This could integrate with your SafeRoutesMap component
      Alert.alert(
        'Navigation',
        `Starting navigation to ${selectedLocation.name}`,
        [{ text: 'OK' }]
      );
    } else if (searchQuery.trim()) {
      Alert.alert(
        'Select Location',
        'Please select a location from the search results first.',
        [{ text: 'OK' }]
      );
    } else {
      Alert.alert(
        'No Destination',
        'Please search for a destination first.',
        [{ text: 'OK' }]
      );
    }
  }, [selectedLocation, searchQuery]);

  // Handler for map press (e.g., to add custom location)
  const handleMapPress = useCallback((coordinate: { latitude: number; longitude: number }) => {
    
    
    // Create a custom location from map tap
    const customLocation: SearchLocation = {
      id: `custom_${Date.now()}`,
      name: 'Custom Location',
      address: `${coordinate.latitude.toFixed(6)}, ${coordinate.longitude.toFixed(6)}`,
      coordinates: coordinate,
      type: ['custom'],
      placeId: '',
    };
    
    setSelectedLocation(customLocation);
    setSearchQuery('Custom Location');
  }, []);

  // Journey tracking callbacks
  const journeyCallbacks: JourneyCallbacks = useMemo(() => ({
    onJourneyStart: (journey: Journey) => {
      
      setIsJourneyActive(true);
      setCurrentJourney(journey);
    },

    onJourneyUpdate: (journey: Journey) => {
      
      setCurrentJourney(journey);
    },

    onDestinationReached: (journey: Journey) => {
      
      setIsJourneyActive(false);
      setCurrentJourney(null);
      
      // Auto-trigger feedback modal as per development guide
      setFeedbackRoute(journey.route);
      setShowFeedbackModal(true);
      
      Alert.alert(
        'Destination Reached!',
        'You have safely arrived at your destination. Please share your experience to help other users stay safe.',
        [{ text: 'OK' }]
      );
    },

    onJourneyComplete: (journey: Journey) => {
      
      setIsJourneyActive(false);
      setCurrentJourney(null);
    },

    onOffRoute: (journey: Journey, deviationDistance: number) => {
      
      Alert.alert(
        'Route Deviation',
        `You appear to be off the planned route. Would you like to recalculate?`,
        [
          { text: 'Continue', style: 'cancel' },
          { text: 'Recalculate', onPress: () => {
            // TODO: Implement route recalculation
            
          }}
        ]
      );
    }
  }), []);

  // Handler for starting navigation
  const handleStartNavigation = useCallback(async (route: SafeRoute) => {
    try {
      
      
      // Start journey tracking
      await journeyService.startJourney(route, journeyCallbacks);
      
      Alert.alert(
        'Navigation Started',
        'Following your selected safe route. Stay alert and safe! You will be prompted for feedback when you reach your destination.',
        [{ text: 'OK' }]
      );
      
    } catch (error) {
      console.error('Error starting navigation:', error);
      Alert.alert(
        'Navigation Error',
        'Could not start navigation. Please check location permissions and try again.',
        [{ text: 'OK' }]
      );
    }
  }, [journeyCallbacks]);

  // Handler for route selection
  const handleRouteSelect = useCallback((route: SafeRoute) => {
    
    setSelectedRoute(route);
    
    // Ask user if they want to start navigation or provide feedback
    Alert.alert(
      'Route Selected',
      `You've selected a ${route.safetyLevel.toLowerCase()} safety route.\nWhat would you like to do?`,
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Start Navigation', 
          onPress: () => handleStartNavigation(route)
        },
        { 
          text: 'Give Feedback', 
          onPress: () => {
            setFeedbackRoute(route);
            setShowFeedbackModal(true);
          }
        },
      ]
    );
  }, [handleStartNavigation]);

  // Handler for feedback submission
  const handleFeedbackSubmit = useCallback(async (feedback: Omit<RouteFeedback, 'id' | 'timestamp' | 'location'>) => {
    
    
    // Create full feedback object
    const fullFeedback: RouteFeedback = {
      ...feedback,
      // Supply stable route metadata for better aggregation if routeId changes
      // Prefer feedbackRoute summary (the route the modal is bound to)
      routeSummary: feedbackRoute?.summary || selectedRoute?.summary,
      originKey: originLocation ? `${Math.round(originLocation.coordinates.latitude * 10000)},${Math.round(originLocation.coordinates.longitude * 10000)}` : undefined,
      destKey: destinationLocation ? `${Math.round(destinationLocation.coordinates.latitude * 10000)},${Math.round(destinationLocation.coordinates.longitude * 10000)}` : undefined,
      id: `feedback_${Date.now()}`,
      timestamp: new Date().toISOString(),
      location: {
        latitude: destinationLocation?.coordinates.latitude || 0,
        longitude: destinationLocation?.coordinates.longitude || 0,
      },
    };

    // Submit feedback via service
    const result = await feedbackService.submitFeedback(fullFeedback);
    
    // Close modal
    setShowFeedbackModal(false);
    setFeedbackRoute(null);
    
    // Show result to user
    Alert.alert(
      result.success ? 'Feedback Submitted!' : 'Feedback Saved',
      result.success 
        ? 'Thank you for helping make routes safer for other women. Your feedback has been recorded.'
        : result.message,
      [{ text: 'OK' }]
    );
  }, [destinationLocation, originLocation, selectedRoute?.summary, feedbackRoute?.summary]);

  // Handler for SOS trigger
  const handleSOSTrigger = useCallback(async () => {
    try {
      // Strong haptic immediately on trigger (with fallback vibration)
      try {
        await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
        await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      } catch {
        Vibration.vibrate(300);
      }

      // Audible cue (short voice prompt as a “buzz” substitute)
      try {
        Speech.stop();
        Speech.speak('S O S', { language: 'en', pitch: 0.9, rate: 1.0 });
      } catch {}

      const coords = userLocation || region;

      // Try using native SMS composer (works on both iOS and Android)
      try {
        const result = await sendSosSms({ latitude: coords.latitude, longitude: coords.longitude });
        if (result.completed) {
          Alert.alert('SOS Sent', 'Your SOS message has been sent to your emergency contacts.');
        } else if (result.cancelled) {
          Alert.alert('SOS Cancelled', 'SOS message was cancelled.');
        } else if (result.error) {
          Alert.alert('SOS Failed', 'There was an error sending your SOS message.');
        }
        return; // done
      } catch {
        // Fallback to expo-sms composer
        Alert.alert('SMS Error', 'Could not open SMS composer. Falling back to alternative method.');
      }

      // Fallback: expo-sms composer
      const result = await sendSosToContacts({ latitude: coords.latitude, longitude: coords.longitude });
      if (!result.sent && result.error) {
        Alert.alert('SOS Failed', result.error);
      } else {
        Alert.alert(
          'SOS Prepared',
          'An SMS has been prepared with your location. Please confirm/send from your Messages app.',
          [{ text: 'OK' }]
        );
      }
    } catch (e: any) {
      Alert.alert('SOS Error', e?.message || 'Something went wrong while sending SOS.');

    }
  }, [region, userLocation]);

  // Start BLE listening for the ESP32 wearable (after handlers are defined)
  useEffect(() => {
    const serviceUUID = '4fafc201-1fb5-459e-8fcc-c5c9c331914b';
    const characteristicUUID = 'beb5483e-36e1-4688-b7f5-ea07361b26a8';

    startBleSosListening({
      serviceUUID,
      characteristicUUID,
      deviceNamePrefix: 'ESP32',
      onTrigger: () => {
        Alert.alert('BLE SOS Triggered', 'Your ESP32 device has sent an SOS signal.');
        handleSOSTrigger();
      },
    });

    return () => {
      stopBleSosListening();
    };
  }, [handleSOSTrigger]);

  return (
    <View style={{ flex: 1, backgroundColor: theme.colors.background }}>
      <StatusBar style={isDark ? 'light' : 'dark'} />

      {/* Full Screen Map */}
      <DashboardMap 
        region={region}
        customMapStyle={DARK_MAP_STYLE}
        selectedLocation={selectedLocation}
        onMapPress={handleMapPress}
        showUserLocation={true}
        userLocation={userLocation || undefined}
        safeRoutes={safeRoutes}
        originLocation={originLocation}
        destinationLocation={destinationLocation}
        onRouteSelect={handleRouteSelect}
      />

      {/* Floating Search Bar */}
      <SearchBar 
        onSearch={handleSearch}
        onLocationSelect={handleLocationSelect}
        onNavigate={handleNavigate}
        onGetSafeRoutes={handleGetSafeRoutes}
        onSafeRoutesCalculated={handleSafeRoutesCalculated}
        userLocation={userLocation || undefined}
        placeholder="Where are you going?"
      />

      {/* Bottom Action Panel with SOS Button and Status Card */}
      <BottomActionPanel 
        onSOSTrigger={handleSOSTrigger}
        safetyStatus="active"
      />

      {/* Feedback Modal */}
      <FeedbackModal
        isVisible={showFeedbackModal}
        route={feedbackRoute}
        originLocation={originLocation!}
        destinationLocation={destinationLocation!}
        onClose={() => {
          setShowFeedbackModal(false);
          setFeedbackRoute(null);
        }}
        onSubmit={handleFeedbackSubmit}
      />
    </View>
  );
}
