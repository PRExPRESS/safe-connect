/**
 * RouteSelectionPanel Component
 * Displays route options with safety scores and selection controls
 */

import {
    estimateTravelTime,
    formatDistance
} from '@/services/directionsService';
import { SafeRoute } from '@/types/routes';
import {
    generateSafetySummary,
    getRouteColor
} from '@/utils/safeRouting';
import React from 'react';
import { Alert, ScrollView, Text, TouchableOpacity, View } from 'react-native';

// ============================================================================
// TYPES & INTERFACES
// ============================================================================

interface RouteSelectionPanelProps {
  routes: SafeRoute[];
  selectedRoute: SafeRoute | null;
  onRouteSelect: (route: SafeRoute) => void;
  onStartNavigation?: (route: SafeRoute) => void;
  className?: string;
}

interface RouteCardProps {
  route: SafeRoute;
  isSelected: boolean;
  onSelect: () => void;
  onStartNavigation?: () => void;
}

// ============================================================================
// ROUTE CARD COMPONENT
// ============================================================================

function RouteCard({ 
  route, 
  isSelected, 
  onSelect, 
  onStartNavigation 
}: RouteCardProps) {
  const safetyColor = getRouteColor(route.safetyScore);
  const travelTime = estimateTravelTime(route);
  const totalDistance = route.legs.reduce((sum, leg) => sum + leg.distance.value, 0);
  
  const getSafetyLevelColor = (level: string) => {
    switch (level) {
      case 'SAFE': return 'text-green-600 bg-green-100';
      case 'MODERATE': return 'text-yellow-600 bg-yellow-100';
      case 'RISKY': return 'text-orange-600 bg-orange-100';
      case 'DANGEROUS': return 'text-red-600 bg-red-100';
      default: return 'text-gray-600 bg-gray-100';
    }
  };

  const handleRouteInfo = () => {
    const summary = generateSafetySummary(route.safetyScore);
    const riskDetails = route.risksEncountered.length > 0 
      ? `\n\nRisks on route:\n${route.risksEncountered.map(risk => 
          `• ${risk.description} (${risk.severity})`
        ).join('\n')}`
      : '\n\nNo major safety risks detected on this route.';

    Alert.alert(
      `Route ${route.alternativeRank}${route.isRecommended ? ' (Recommended)' : ''}`,
      `${summary}${riskDetails}`,
      [{ text: 'OK' }]
    );
  };

  return (
    <TouchableOpacity
      onPress={onSelect}
      className={`p-4 mb-3 rounded-xl border-2 ${
        isSelected 
          ? 'border-blue-500 bg-blue-50' 
          : 'border-gray-200 bg-white'
      }`}
    >
      {/* Header with route number and recommendation badge */}
      <View className="flex-row items-center justify-between mb-3">
        <View className="flex-row items-center">
          <Text className={`text-lg font-bold ${isSelected ? 'text-blue-700' : 'text-gray-800'}`}>
            Route {route.alternativeRank}
          </Text>
          {route.isRecommended && (
            <View className="ml-2 px-2 py-1 bg-green-500 rounded-full">
              <Text className="text-xs font-medium text-white">Recommended</Text>
            </View>
          )}
        </View>
        
        {/* Safety score indicator */}
        <View className="flex-row items-center">
          <View 
            className="w-4 h-4 rounded-full mr-2"
            style={{ backgroundColor: safetyColor }}
          />
          <Text className="text-lg font-bold text-gray-700">
            {route.safetyScore.score}
          </Text>
          <Text className="text-sm text-gray-500 ml-1">/100</Text>
        </View>
      </View>

      {/* Travel info */}
      <View className="flex-row items-center mb-3">
        <View className="flex-1">
          <Text className="text-sm text-gray-500">Travel Time</Text>
          <Text className="text-base font-semibold text-gray-800">
            {travelTime} min
          </Text>
          {route.estimatedSafetyTime > 0 && (
            <Text className="text-xs text-blue-600">
              +{route.estimatedSafetyTime} min safer
            </Text>
          )}
        </View>
        
        <View className="flex-1">
          <Text className="text-sm text-gray-500">Distance</Text>
          <Text className="text-base font-semibold text-gray-800">
            {formatDistance(totalDistance)}
          </Text>
        </View>

        <View className="flex-1">
          <Text className="text-sm text-gray-500">Safety Level</Text>
          <View className={`px-2 py-1 rounded-md ${getSafetyLevelColor(route.safetyScore.level)}`}>
            <Text className="text-xs font-medium text-center">
              {route.safetyScore.level}
            </Text>
          </View>
        </View>
      </View>

      {/* Safety concerns summary */}
      {route.safetyScore.reasons.length > 0 && (
        <View className="mb-3">
          <Text className="text-sm text-gray-600 mb-1">Safety Concerns:</Text>
          <View className="flex-row flex-wrap">
            {route.safetyScore.reasons.slice(0, 3).map((reason, index) => (
              <View 
                key={index}
                className="mr-2 mb-1 px-2 py-1 bg-gray-100 rounded-md"
              >
                <Text className="text-xs text-gray-600">
                  {reason.type.replace('_', ' ').toLowerCase()}
                </Text>
              </View>
            ))}
            {route.safetyScore.reasons.length > 3 && (
              <TouchableOpacity onPress={handleRouteInfo}>
                <View className="px-2 py-1 bg-blue-100 rounded-md">
                  <Text className="text-xs text-blue-600">
                    +{route.safetyScore.reasons.length - 3} more
                  </Text>
                </View>
              </TouchableOpacity>
            )}
          </View>
        </View>
      )}

      {/* Action buttons */}
      <View className="flex-row space-x-3">
        <TouchableOpacity
          onPress={handleRouteInfo}
          className="flex-1 py-2 px-3 border border-gray-300 rounded-lg"
        >
          <Text className="text-center text-sm text-gray-600">View Details</Text>
        </TouchableOpacity>
        
        {isSelected && onStartNavigation && (
          <TouchableOpacity
            onPress={() => onStartNavigation()}
            className="flex-1 py-2 px-3 bg-blue-500 rounded-lg"
          >
            <Text className="text-center text-sm text-white font-medium">
              Start Navigation
            </Text>
          </TouchableOpacity>
        )}
      </View>
    </TouchableOpacity>
  );
}

// ============================================================================
// MAIN COMPONENT
// ============================================================================

export function RouteSelectionPanel({
  routes,
  selectedRoute,
  onRouteSelect,
  onStartNavigation,
  className,
}: RouteSelectionPanelProps) {
  
  // ============================================================================
  // EVENT HANDLERS
  // ============================================================================

  const handleStartNavigation = (route: SafeRoute) => {
    if (onStartNavigation) {
      onStartNavigation(route);
    } else {
      // Default behavior - show confirmation
      Alert.alert(
        'Start Navigation',
        `Begin navigation using Route ${route.alternativeRank}${route.isRecommended ? ' (Recommended)' : ''}?`,
        [
          { text: 'Cancel', style: 'cancel' },
          { 
            text: 'Start', 
            onPress: () => {
              // In a real app, this would open the navigation interface
              Alert.alert('Navigation Started', 'Route navigation would begin here.');
            }
          }
        ]
      );
    }
  };

  // ============================================================================
  // RENDER HELPERS
  // ============================================================================

  const renderEmptyState = () => (
    <View className="flex-1 items-center justify-center p-6">
      <View className="w-16 h-16 bg-gray-200 rounded-full items-center justify-center mb-4">
        <Text className="text-2xl">🗺️</Text>
      </View>
      <Text className="text-lg font-semibold text-gray-700 mb-2 text-center">
        No Routes Available
      </Text>
      <Text className="text-sm text-gray-500 text-center">
        Select a destination on the map to view safe route options
      </Text>
    </View>
  );

  const renderRoutesSummary = () => (
    <View className="px-4 py-3 border-b border-gray-200">
      <Text className="text-lg font-semibold text-gray-800 mb-1">
        Safe Routes Found
      </Text>
      <Text className="text-sm text-gray-600">
        {routes.length} route{routes.length !== 1 ? 's' : ''} analyzed for safety
      </Text>
      
      {selectedRoute && (
        <View className="mt-2 flex-row items-center">
          <View 
            className="w-3 h-3 rounded-full mr-2"
            style={{ backgroundColor: getRouteColor(selectedRoute.safetyScore) }}
          />
          <Text className="text-sm text-gray-600">
            Selected route safety score: {selectedRoute.safetyScore.score}/100
          </Text>
        </View>
      )}
    </View>
  );

  // ============================================================================
  // MAIN RENDER
  // ============================================================================

  if (!routes || routes.length === 0) {
    return (
      <View className={`bg-white ${className || ''}`}>
        {renderEmptyState()}
      </View>
    );
  }

  return (
    <View className={`bg-white ${className || ''}`}>
      {renderRoutesSummary()}
      
      <ScrollView 
        className="flex-1" 
        contentContainerStyle={{ padding: 16 }}
        showsVerticalScrollIndicator={false}
      >
        {routes.map((route) => (
          <RouteCard
            key={route.id}
            route={route}
            isSelected={selectedRoute?.id === route.id}
            onSelect={() => onRouteSelect(route)}
            onStartNavigation={() => handleStartNavigation(route)}
          />
        ))}
        
        {/* Safety disclaimer */}
        <View className="mt-4 p-3 bg-blue-50 rounded-lg">
          <Text className="text-xs text-blue-700 text-center">
            Safety scores are based on community reports and real-time data. 
            Always exercise personal judgment and remain alert while traveling.
          </Text>
        </View>
      </ScrollView>
    </View>
  );
}

export default RouteSelectionPanel;