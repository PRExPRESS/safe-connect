/**
 * Route Selection Panel Component Tests
 * Tests for React Native component rendering and interactions
 */

import { fireEvent, render } from '@testing-library/react-native';
import React from 'react';
import { RouteSelectionPanel } from '../components/maps/RouteSelectionPanel';
import { SafeRoute } from '../types/routes';

// Mock the services
jest.mock('../services/directionsService', () => ({
  estimateTravelTime: jest.fn().mockReturnValue(10),
  formatDistance: jest.fn().mockReturnValue('3.5 km'),
}));

jest.mock('../utils/safeRouting', () => ({
  generateSafetySummary: jest.fn().mockReturnValue('Test safety summary'),
  getRouteColor: jest.fn().mockReturnValue('#22C55E'),
}));

const mockSafeRoute: SafeRoute = {
  id: 'test-route-1',
  summary: 'Test Route',
  legs: [
    {
      distance: { value: 3500, text: '3.5 km' },
      duration: { value: 600, text: '10 mins' },
      startAddress: 'Start Location',
      endAddress: 'End Location',
      startLocation: { latitude: 6.9271, longitude: 79.8612 },
      endLocation: { latitude: 6.8942, longitude: 79.8588 },
      steps: [],
    },
  ],
  overviewPolyline: 'test_polyline',
  bounds: {
    northeast: { latitude: 6.9271, longitude: 79.8612 },
    southwest: { latitude: 6.8942, longitude: 79.8588 },
  },
  warnings: [],
  waypointOrder: [],
  coordinates: [
    { latitude: 6.9271, longitude: 79.8612 },
    { latitude: 6.8942, longitude: 79.8588 },
  ],
  safetyScore: {
    score: 85,
    level: 'SAFE',
    reasons: [],
  },
  risksEncountered: [],
  alternativeRank: 1,
  isRecommended: true,
  estimatedSafetyTime: 2,
};

const mockRiskyRoute: SafeRoute = {
  ...mockSafeRoute,
  id: 'test-route-2',
  alternativeRank: 2,
  isRecommended: false,
  safetyScore: {
    score: 65,
    level: 'MODERATE',
    reasons: [
      {
        type: 'POOR_LIGHTING' as const,
        impact: 10,
        description: 'Poor street lighting',
        severity: 'MEDIUM' as const,
      },
      {
        type: 'CONSTRUCTION' as const,
        impact: 8,
        description: 'Road construction',
        severity: 'LOW' as const,
      },
    ],
  },
  risksEncountered: [
    {
      id: 'risk-1',
      coordinates: { latitude: 6.9200, longitude: 79.8500 },
      radius: 200,
      severity: 'MEDIUM',
      type: 'POOR_LIGHTING',
      description: 'Poor street lighting',
      reportCount: 5,
      lastUpdated: '2024-01-15T10:30:00Z',
      isActive: true,
    },
  ],
  estimatedSafetyTime: 5,
};

describe('RouteSelectionPanel', () => {
  const mockOnRouteSelect = jest.fn();
  const mockOnStartNavigation = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('Empty State', () => {
    test('renders empty state when no routes provided', () => {
      const { getByText } = render(
        <RouteSelectionPanel
          routes={[]}
          selectedRoute={null}
          onRouteSelect={mockOnRouteSelect}
        />
      );

      expect(getByText('No Routes Available')).toBeTruthy();
      expect(getByText('Select a destination on the map to view safe route options')).toBeTruthy();
    });

    test('renders empty state when routes array is undefined', () => {
      const { getByText } = render(
        <RouteSelectionPanel
          routes={undefined as any}
          selectedRoute={null}
          onRouteSelect={mockOnRouteSelect}
        />
      );

      expect(getByText('No Routes Available')).toBeTruthy();
    });
  });

  describe('Routes Display', () => {
    test('renders route summary when routes are available', () => {
      const routes = [mockSafeRoute];
      
      const { getByText } = render(
        <RouteSelectionPanel
          routes={routes}
          selectedRoute={null}
          onRouteSelect={mockOnRouteSelect}
        />
      );

      expect(getByText('Safe Routes Found')).toBeTruthy();
      expect(getByText('1 route analyzed for safety')).toBeTruthy();
    });

    test('renders multiple routes summary correctly', () => {
      const routes = [mockSafeRoute, mockRiskyRoute];
      
      const { getByText } = render(
        <RouteSelectionPanel
          routes={routes}
          selectedRoute={null}
          onRouteSelect={mockOnRouteSelect}
        />
      );

      expect(getByText('2 routes analyzed for safety')).toBeTruthy();
    });

    test('shows selected route safety score in summary', () => {
      const routes = [mockSafeRoute];
      
      const { getByText } = render(
        <RouteSelectionPanel
          routes={routes}
          selectedRoute={mockSafeRoute}
          onRouteSelect={mockOnRouteSelect}
        />
      );

      expect(getByText('Selected route safety score: 85/100')).toBeTruthy();
    });
  });

  describe('Route Cards', () => {
    test('renders route card with basic information', () => {
      const routes = [mockSafeRoute];
      
      const { getByText } = render(
        <RouteSelectionPanel
          routes={routes}
          selectedRoute={null}
          onRouteSelect={mockOnRouteSelect}
        />
      );

      expect(getByText('Route 1')).toBeTruthy();
      expect(getByText('Recommended')).toBeTruthy();
      expect(getByText('85')).toBeTruthy();
      expect(getByText('/100')).toBeTruthy();
    });

    test('shows additional safety time for safer routes', () => {
      const routes = [mockSafeRoute];
      
      const { getByText } = render(
        <RouteSelectionPanel
          routes={routes}
          selectedRoute={null}
          onRouteSelect={mockOnRouteSelect}
        />
      );

      expect(getByText('+2 min safer')).toBeTruthy();
    });

    test('displays safety concerns when present', () => {
      const routes = [mockRiskyRoute];
      
      const { getByText } = render(
        <RouteSelectionPanel
          routes={routes}
          selectedRoute={null}
          onRouteSelect={mockOnRouteSelect}
        />
      );

      expect(getByText('Safety Concerns:')).toBeTruthy();
      expect(getByText('poor lighting')).toBeTruthy();
      expect(getByText('construction')).toBeTruthy();
    });

    test('shows "more" button when there are many safety concerns', () => {
      const routeWithManyConcerns = {
        ...mockRiskyRoute,
        safetyScore: {
          ...mockRiskyRoute.safetyScore,
          reasons: [
            { type: 'POOR_LIGHTING' as const, impact: 10, description: 'Poor lighting', severity: 'MEDIUM' as const },
            { type: 'CONSTRUCTION' as const, impact: 8, description: 'Construction', severity: 'LOW' as const },
            { type: 'HIGH_CRIME' as const, impact: 15, description: 'Crime area', severity: 'HIGH' as const },
            { type: 'ISOLATED_AREA' as const, impact: 12, description: 'Isolated', severity: 'MEDIUM' as const },
            { type: 'UNSAFE_INFRASTRUCTURE' as const, impact: 18, description: 'Bad roads', severity: 'HIGH' as const },
          ],
        },
      };

      const routes = [routeWithManyConcerns];
      
      const { getByText } = render(
        <RouteSelectionPanel
          routes={routes}
          selectedRoute={null}
          onRouteSelect={mockOnRouteSelect}
        />
      );

      expect(getByText('+2 more')).toBeTruthy();
    });
  });

  describe('Interactions', () => {
    test('calls onRouteSelect when route card is pressed', () => {
      const routes = [mockSafeRoute];
      
      const { getByText } = render(
        <RouteSelectionPanel
          routes={routes}
          selectedRoute={null}
          onRouteSelect={mockOnRouteSelect}
        />
      );

      const routeCard = getByText('Route 1').parent;
      fireEvent.press(routeCard!);

      expect(mockOnRouteSelect).toHaveBeenCalledWith(mockSafeRoute);
    });

    test('shows View Details button and handles press', () => {
      const routes = [mockSafeRoute];
      
      const { getByText } = render(
        <RouteSelectionPanel
          routes={routes}
          selectedRoute={null}
          onRouteSelect={mockOnRouteSelect}
        />
      );

      const viewDetailsButton = getByText('View Details');
      expect(viewDetailsButton).toBeTruthy();

      fireEvent.press(viewDetailsButton);
      // Note: Alert mocking would be needed to test the actual alert display
    });

    test('shows Start Navigation button for selected route', () => {
      const routes = [mockSafeRoute];
      
      const { getByText } = render(
        <RouteSelectionPanel
          routes={routes}
          selectedRoute={mockSafeRoute}
          onRouteSelect={mockOnRouteSelect}
          onStartNavigation={mockOnStartNavigation}
        />
      );

      expect(getByText('Start Navigation')).toBeTruthy();
    });

    test('calls onStartNavigation when Start Navigation is pressed', () => {
      const routes = [mockSafeRoute];
      
      const { getByText } = render(
        <RouteSelectionPanel
          routes={routes}
          selectedRoute={mockSafeRoute}
          onRouteSelect={mockOnRouteSelect}
          onStartNavigation={mockOnStartNavigation}
        />
      );

      const startButton = getByText('Start Navigation');
      fireEvent.press(startButton);

      expect(mockOnStartNavigation).toHaveBeenCalledWith(mockSafeRoute);
    });

    test('does not show Start Navigation button for non-selected routes', () => {
      const routes = [mockSafeRoute, mockRiskyRoute];
      
      const { queryByText } = render(
        <RouteSelectionPanel
          routes={routes}
          selectedRoute={mockSafeRoute}
          onRouteSelect={mockOnRouteSelect}
          onStartNavigation={mockOnStartNavigation}
        />
      );

      // Should only have one Start Navigation button (for selected route)
      const startButtons = queryByText('Start Navigation');
      expect(startButtons).toBeTruthy();
    });
  });

  describe('Safety Level Styling', () => {
    test('applies correct styling for different safety levels', () => {
      const safeRoute = { ...mockSafeRoute, safetyScore: { ...mockSafeRoute.safetyScore, level: 'SAFE' as const } };
      const moderateRoute = { ...mockRiskyRoute, safetyScore: { ...mockRiskyRoute.safetyScore, level: 'MODERATE' as const } };
      const riskyRoute = { ...mockRiskyRoute, safetyScore: { score: 45, level: 'RISKY' as const, reasons: [] } };
      const dangerousRoute = { ...mockRiskyRoute, safetyScore: { score: 25, level: 'DANGEROUS' as const, reasons: [] } };

      const routes = [safeRoute, moderateRoute, riskyRoute, dangerousRoute];
      
      const { getAllByText } = render(
        <RouteSelectionPanel
          routes={routes}
          selectedRoute={null}
          onRouteSelect={mockOnRouteSelect}
        />
      );

      expect(getAllByText('SAFE')).toBeTruthy();
      expect(getAllByText('MODERATE')).toBeTruthy();
      expect(getAllByText('RISKY')).toBeTruthy();
      expect(getAllByText('DANGEROUS')).toBeTruthy();
    });
  });

  describe('Accessibility', () => {
    test('renders safety disclaimer', () => {
      const routes = [mockSafeRoute];
      
      const { getByText } = render(
        <RouteSelectionPanel
          routes={routes}
          selectedRoute={null}
          onRouteSelect={mockOnRouteSelect}
        />
      );

      expect(getByText(/Safety scores are based on community reports/)).toBeTruthy();
      expect(getByText(/Always exercise personal judgment/)).toBeTruthy();
    });

    test('applies custom className when provided', () => {
      const routes = [mockSafeRoute];
      const customClass = 'custom-route-panel';
      
      render(
        <RouteSelectionPanel
          routes={routes}
          selectedRoute={null}
          onRouteSelect={mockOnRouteSelect}
          className={customClass}
        />
      );

      // Note: This would require adding testID to the component
      // or checking the container's style/className properties
    });
  });
});