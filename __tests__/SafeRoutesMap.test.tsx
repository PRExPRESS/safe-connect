/**
 * Safe Routes Map Component Tests
 * Tests for React Native MapView component with safe routing functionality
 */

import { fireEvent, render } from '@testing-library/react-native';
import React from 'react';
import { SafeRoutesMap } from '../components/maps/SafeRoutesMap';

// Mock React Native Maps
jest.mock('react-native-maps', () => {
  const MockMapView = React.forwardRef<any, any>((props, ref) => {
    return React.createElement('MapView', {
      ...props,
      ref,
      testID: 'map-view',
    });
  });
  MockMapView.displayName = 'MockMapView';
  
  const MockPolyline = (props: any) => {
    return React.createElement('Polyline', {
      ...props,
      testID: 'polyline',
    });
  };
  
  const MockMarker = (props: any) => {
    return React.createElement('Marker', {
      ...props,
      testID: 'marker',
    });
  };

  const MockCircle = (props: any) => {
    return React.createElement('Circle', {
      ...props,
      testID: 'circle',
    });
  };

  return {
    default: MockMapView,
    Polyline: MockPolyline,
    Marker: MockMarker,
    Circle: MockCircle,
    PROVIDER_GOOGLE: 'google',
  };
});

// Mock Expo Location
jest.mock('expo-location', () => ({
  requestForegroundPermissionsAsync: jest.fn(() => Promise.resolve({ status: 'granted' })),
  getCurrentPositionAsync: jest.fn(() => 
    Promise.resolve({
      coords: {
        latitude: 6.9271,
        longitude: 79.8612,
        accuracy: 5,
      },
    })
  ),
}));

// Mock services
jest.mock('../services/directionsService', () => ({
  getDirections: jest.fn(),
  estimateTravelTime: jest.fn().mockReturnValue(10),
  isApiKeyConfigured: jest.fn().mockReturnValue(true),
  fetchSafeRoutes: jest.fn().mockResolvedValue([]),
  createDirectionsRequest: jest.fn(),
}));

jest.mock('../services/riskZoneService', () => ({
  getNearbyRiskZones: jest.fn().mockResolvedValue([]),
  getActiveRiskZones: jest.fn().mockReturnValue([]),
}));

jest.mock('../utils/safeRouting', () => ({
  calculateRouteRisks: jest.fn().mockReturnValue([]),
  analyzeSafety: jest.fn().mockReturnValue({
    score: 85,
    level: 'SAFE',
    reasons: [],
  }),
  getRouteColor: jest.fn().mockReturnValue('#22C55E'),
  generateSafetySummary: jest.fn().mockReturnValue('Test safety summary'),
  getRouteStrokeWidth: jest.fn().mockReturnValue(4),
}));

const mockDestination = {
  latitude: 6.8942,
  longitude: 79.8588,
};

describe('SafeRoutesMap', () => {
  const mockOnRouteSelect = jest.fn();
  const mockOnDestinationSelect = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('Map Rendering', () => {
    test('renders map view component', () => {
      const { getByTestId } = render(
        <SafeRoutesMap
          onRouteSelect={mockOnRouteSelect}
          onDestinationSelect={mockOnDestinationSelect}
        />
      );

      expect(getByTestId('map-view')).toBeTruthy();
    });

    test('renders with destination when provided', () => {
      const { getByTestId } = render(
        <SafeRoutesMap
          destination={mockDestination}
          onRouteSelect={mockOnRouteSelect}
          onDestinationSelect={mockOnDestinationSelect}
        />
      );

      const mapView = getByTestId('map-view');
      expect(mapView).toBeTruthy();
    });

    test('renders without crashing when no destination provided', () => {
      const { getByTestId } = render(
        <SafeRoutesMap
          onRouteSelect={mockOnRouteSelect}
          onDestinationSelect={mockOnDestinationSelect}
        />
      );

      expect(getByTestId('map-view')).toBeTruthy();
    });
  });

  describe('Markers', () => {
    test('renders destination marker when provided', () => {
      const { getAllByTestId } = render(
        <SafeRoutesMap
          destination={mockDestination}
          onRouteSelect={mockOnRouteSelect}
          onDestinationSelect={mockOnDestinationSelect}
        />
      );

      const markers = getAllByTestId('marker');
      expect(markers.length).toBeGreaterThan(0);
    });
  });

  describe('Route Display', () => {
    test('component loads without error', () => {
      const { getByTestId } = render(
        <SafeRoutesMap
          destination={mockDestination}
          onRouteSelect={mockOnRouteSelect}
          onDestinationSelect={mockOnDestinationSelect}
        />
      );

      expect(getByTestId('map-view')).toBeTruthy();
    });
  });

  describe('Risk Zone Display', () => {
    test('renders with risk zones when showRiskZones is true', () => {
      const { getByTestId } = render(
        <SafeRoutesMap
          destination={mockDestination}
          showRiskZones={true}
          onRouteSelect={mockOnRouteSelect}
          onDestinationSelect={mockOnDestinationSelect}
        />
      );

      expect(getByTestId('map-view')).toBeTruthy();
    });

    test('renders without risk zones when showRiskZones is false', () => {
      const { getByTestId } = render(
        <SafeRoutesMap
          destination={mockDestination}
          showRiskZones={false}
          onRouteSelect={mockOnRouteSelect}
          onDestinationSelect={mockOnDestinationSelect}
        />
      );

      expect(getByTestId('map-view')).toBeTruthy();
    });
  });

  describe('Interactions', () => {
    test('calls onDestinationSelect when map is pressed', () => {
      const { getByTestId } = render(
        <SafeRoutesMap
          onRouteSelect={mockOnRouteSelect}
          onDestinationSelect={mockOnDestinationSelect}
        />
      );

      const mapView = getByTestId('map-view');
      const mockEvent = {
        nativeEvent: {
          coordinate: mockDestination,
        },
      };

      fireEvent(mapView, 'press', mockEvent);
      expect(mockOnDestinationSelect).toHaveBeenCalledWith(mockDestination);
    });
  });

  describe('Safety Features', () => {
    test('renders with safety prioritization enabled', () => {
      const { getByTestId } = render(
        <SafeRoutesMap
          destination={mockDestination}
          prioritizeSafety={true}
          onRouteSelect={mockOnRouteSelect}
          onDestinationSelect={mockOnDestinationSelect}
        />
      );

      expect(getByTestId('map-view')).toBeTruthy();
    });

    test('renders with safety prioritization disabled', () => {
      const { getByTestId } = render(
        <SafeRoutesMap
          destination={mockDestination}
          prioritizeSafety={false}
          onRouteSelect={mockOnRouteSelect}
          onDestinationSelect={mockOnDestinationSelect}
        />
      );

      expect(getByTestId('map-view')).toBeTruthy();
    });
  });

  describe('Custom Styling', () => {
    test('applies custom className when provided', () => {
      const customClass = 'custom-map-class';

      const { getByTestId } = render(
        <SafeRoutesMap
          destination={mockDestination}
          className={customClass}
          onRouteSelect={mockOnRouteSelect}
          onDestinationSelect={mockOnDestinationSelect}
        />
      );

      expect(getByTestId('map-view')).toBeTruthy();
    });
  });

  describe('Error Handling', () => {
    test('handles invalid destination coordinates gracefully', () => {
      const invalidDestination = {
        latitude: NaN,
        longitude: NaN,
      };

      const { getByTestId } = render(
        <SafeRoutesMap
          destination={invalidDestination}
          onRouteSelect={mockOnRouteSelect}
          onDestinationSelect={mockOnDestinationSelect}
        />
      );

      expect(getByTestId('map-view')).toBeTruthy();
    });
  });
});