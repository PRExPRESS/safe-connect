import { SearchInput } from "@/components/ui/SearchInput";
import { useDebounceCallback } from "@/hooks/useDebounceSearch";
import {
  getPlaceDetails,
  getPlaceIcon,
  placeDetailsToSearchLocation,
  reverseGeocode,
  searchPlaces,
  type PlaceSuggestion,
  type SearchLocation,
} from "@/services/geocodingService";
import { SafeRoute, safeRoutesService } from "@/services/safeRoutesService";
import { Feather } from "@expo/vector-icons";
import { router } from "expo-router";
import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Animated,
  FlatList,
  Keyboard,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

interface SearchBarProps {
  onSearch?: (query: string) => void;
  onLocationSelect?: (location: SearchLocation) => void;
  onNavigate?: () => void;
  onGetSafeRoutes?: (from: SearchLocation, to: SearchLocation) => void;
  onSafeRoutesCalculated?: (routes: SafeRoute[]) => void;
  placeholder?: string;
  userLocation?: { latitude: number; longitude: number };
}

export const SearchBar: React.FC<SearchBarProps> = ({
  onSearch,
  onLocationSelect,
  onNavigate,
  onGetSafeRoutes,
  onSafeRoutesCalculated,
  placeholder = "Where are you going?",
  userLocation,
}) => {
  const [searchQuery, setSearchQuery] = useState("");
  const [suggestions, setSuggestions] = useState<PlaceSuggestion[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [showDropdown, setShowDropdown] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [destinationLocation, setDestinationLocation] =
    useState<SearchLocation | null>(null);

  // Drawer state
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const drawerAnimation = useRef(new Animated.Value(0)).current;

  // Drawer search states
  const [fromQuery, setFromQuery] = useState("");
  const [toQuery, setToQuery] = useState("");
  const [fromSuggestions, setFromSuggestions] = useState<PlaceSuggestion[]>([]);
  const [toSuggestions, setToSuggestions] = useState<PlaceSuggestion[]>([]);
  const [fromLoading, setFromLoading] = useState(false);
  const [toLoading, setToLoading] = useState(false);
  const [fromShowDropdown, setFromShowDropdown] = useState(false);
  const [toShowDropdown, setToShowDropdown] = useState(false);
  const [fromError, setFromError] = useState<string | null>(null);
  const [toError, setToError] = useState<string | null>(null);

  // Current location for route calculation
  const [fromLocation, setFromLocation] = useState<SearchLocation | null>(null);
  const [toLocation, setToLocation] = useState<SearchLocation | null>(null);

  // Safe routes state
  const [isLoadingSafeRoutes, setIsLoadingSafeRoutes] = useState(false);

  // Drawer animation functions
  const openDrawer = useCallback(() => {
    setIsDrawerOpen(true);
    Animated.timing(drawerAnimation, {
      toValue: 1,
      duration: 300,
      useNativeDriver: true,
    }).start();
  }, [drawerAnimation]);

  const closeDrawer = useCallback(() => {
    Animated.timing(drawerAnimation, {
      toValue: 0,
      duration: 300,
      useNativeDriver: true,
    }).start(() => {
      setIsDrawerOpen(false);
      // Clear destination when closing drawer
      setDestinationLocation(null);
      setToQuery("");
      setToLocation(null);
    });
  }, [drawerAnimation]);

  // Open drawer when destination is selected
  useEffect(() => {
    if (destinationLocation) {
      openDrawer();
    }
  }, [destinationLocation, openDrawer]);

  // Get current location name from coordinates
  useEffect(() => {
    const getCurrentLocationName = async () => {
      if (userLocation) {
        try {
          const results = await reverseGeocode(userLocation);
          if (results.length > 0) {
            const address = results[0].formatted_address;
            // Get the first part of the address (street name or area)
            const shortAddress = address.split(",")[0] || "Current Location";
            setFromQuery(shortAddress); // Set initial FROM query
            
            // Set initial FROM location
            const currentLoc: SearchLocation = {
              id: "current-location",
              name: shortAddress,
              address: address,
              coordinates: userLocation,
              type: ["current"],
              placeId: "",
            };
            setFromLocation(currentLoc);
          }
        } catch (error) {
          console.error("Failed to get current location name:", error);
          setFromQuery("Current Location");
          
          // Set default current location
          const defaultLoc: SearchLocation = {
            id: "current-location",
            name: "Current Location",
            address: "Current Location",
            coordinates: userLocation,
            type: ["current"],
            placeId: "",
          };
          setFromLocation(defaultLoc);
        }
      }
    };

    getCurrentLocationName();
  }, [userLocation]);

  // Set initial TO query and location when destination is set
  useEffect(() => {
    if (destinationLocation) {
      setToQuery(destinationLocation.name);
      setToLocation(destinationLocation);
    }
  }, [destinationLocation]);

  // Debounced search function
  const debouncedSearch = useDebounceCallback(
    async (query: string) => {
      if (!query.trim()) {
        setSuggestions([]);
        setShowDropdown(false);
        setError(null);
        return;
      }

      setIsLoading(true);
      setError(null);

      try {
        

        const results = await searchPlaces(query, {
          location: userLocation,
          radius: userLocation ? 50000 : undefined, // 50km radius if user location available
        });

        setSuggestions(results);
        setShowDropdown(results.length > 0);

        
      } catch (err) {
        console.error("Search error:", err);
        setError(err instanceof Error ? err.message : "Search failed");
        setSuggestions([]);
        setShowDropdown(false);
      } finally {
        setIsLoading(false);
      }
    },
    800 // 800ms debounce delay
  );

  // Debounced search for FROM field
  const debouncedFromSearch = useDebounceCallback(
    async (query: string) => {
      if (!query.trim()) {
        setFromSuggestions([]);
        setFromShowDropdown(false);
        setFromError(null);
        return;
      }

      setFromLoading(true);
      setFromError(null);

      try {
        const results = await searchPlaces(query, {
          location: userLocation,
          radius: userLocation ? 50000 : undefined,
        });
        setFromSuggestions(results);
        setFromShowDropdown(results.length > 0);
      } catch (err) {
        setFromError(err instanceof Error ? err.message : "Search failed");
        setFromSuggestions([]);
        setFromShowDropdown(false);
      } finally {
        setFromLoading(false);
      }
    },
    800
  );

  // Debounced search for TO field
  const debouncedToSearch = useDebounceCallback(
    async (query: string) => {
      if (!query.trim()) {
        setToSuggestions([]);
        setToShowDropdown(false);
        setToError(null);
        return;
      }

      setToLoading(true);
      setToError(null);

      try {
        const results = await searchPlaces(query, {
          location: userLocation,
          radius: userLocation ? 50000 : undefined,
        });
        setToSuggestions(results);
        setToShowDropdown(results.length > 0);
      } catch (err) {
        setToError(err instanceof Error ? err.message : "Search failed");
        setToSuggestions([]);
        setToShowDropdown(false);
      } finally {
        setToLoading(false);
      }
    },
    800
  );

  const handleTextChange = useCallback(
    (text: string) => {
      setSearchQuery(text);
      onSearch?.(text);

      // Trigger debounced search
      debouncedSearch(text);
    },
    [onSearch, debouncedSearch]
  );

  const handleSuggestionSelect = useCallback(
    async (suggestion: PlaceSuggestion) => {
      // 1. Prevent the blur from firing if we are selecting
      setShowDropdown(false);
      Keyboard.dismiss();

      try {
        
        setSearchQuery(suggestion.structured_formatting.main_text);
        setIsLoading(true);

        const placeDetails = await getPlaceDetails(suggestion.place_id);
        const location = placeDetailsToSearchLocation(placeDetails);

        // Save as destination
        setDestinationLocation(location);

        

        // Notify parent component to pin on map
        onLocationSelect?.(location);
      } catch (err) {
        
        setError(err instanceof Error ? err.message : "Failed");
      } finally {
        setIsLoading(false);
      }
    },
    [onLocationSelect]
  );

  const handleClearSearch = useCallback(() => {
    setSearchQuery("");
    setSuggestions([]);
    setShowDropdown(false);
    setError(null);
    onSearch?.("");
  }, [onSearch]);

  const handleFocus = useCallback(() => {
    if (suggestions.length > 0) {
      setShowDropdown(true);
    }
  }, [suggestions.length]);

  // --- FIX 1: Simplify Blur Handling ---
  // We rely on keyboardShouldPersistTaps instead of complex timeouts
  const handleBlur = useCallback(() => {
    // We only close if the list is empty.
    // If the list has items, we let the user tap them.
    // Tapping the map (outside) will close it naturally via other means
    // or you can keep the timeout but make sure the FlatList handles the tap first.
    if (suggestions.length === 0) {
      setShowDropdown(false);
    }
  }, [suggestions.length]);

  const handleGetSafeRoutes = useCallback(async () => {
    // Use the locations from the drawer inputs
    const currentFromLocation = fromLocation;
    const currentToLocation = toLocation;

    if (!currentFromLocation || !currentToLocation) {
      
      
      return;
    }

    

    // Set loading state
    setIsLoadingSafeRoutes(true);

    try {
      // Use the safe routes service
      const routes = await safeRoutesService.getSafeRoutes(currentFromLocation, currentToLocation);
      
      // Pass the routes back to the parent component
      onSafeRoutesCalculated?.(routes);
      
      // Also call the original callback for map integration
      onGetSafeRoutes?.(currentFromLocation, currentToLocation);
      
      
      
    } catch (error) {
      Alert.alert("Error", "Failed to get safe routes. Please try again.");
      // You could add error state here if needed
    } finally {
      setIsLoadingSafeRoutes(false);
    }
  }, [fromLocation, toLocation, onGetSafeRoutes, onSafeRoutesCalculated]);

  const renderSuggestion = ({ item }: { item: PlaceSuggestion }) => {
    const icon = getPlaceIcon(item.types);
    return (
      <TouchableOpacity
        onPress={() => handleSuggestionSelect(item)}
        className="flex-row items-center p-4 border-b border-slate-700 bg-primary" // Added bg color to ensure touch capture
        activeOpacity={0.7}
      >
        <View className="w-10 h-10 bg-card rounded-full items-center justify-center mr-3">
          <Feather name={icon as any} size={16} color="#10b981" />
        </View>
        <View className="flex-1">
          <Text className="text-white font-medium text-base" numberOfLines={1}>
            {item.structured_formatting.main_text}
          </Text>
          {item.structured_formatting.secondary_text && (
            <Text className="text-slate-400 text-sm mt-1" numberOfLines={1}>
              {item.structured_formatting.secondary_text}
            </Text>
          )}
        </View>
        <Feather name="arrow-up-left" size={16} color="#64748b" />
      </TouchableOpacity>
    );
  };

  const renderDropdown = () => {
    if (!showDropdown) return null;

    return (
      <View
        className="absolute top-16 left-0 right-0 bg-primary/95 border border-slate-700 rounded-2xl shadow-xl shadow-black/50 backdrop-blur-sm z-50"
        // --- FIX 2: Block touches from passing through ---
        pointerEvents="auto"
      >
        {isLoading && (
          <View className="p-4 flex-row items-center justify-center">
            <ActivityIndicator size="small" color="#10b981" />
            <Text className="text-slate-400 ml-3">Searching...</Text>
          </View>
        )}

        {error && (
          <View className="p-4">
            <Text className="text-red-400 text-center">{error}</Text>
          </View>
        )}

        {!isLoading &&
          !error &&
          suggestions.length === 0 &&
          searchQuery.trim() && (
            <View className="p-4">
              <Text className="text-slate-400 text-center">
                No locations found
              </Text>
            </View>
          )}

        {!isLoading && !error && suggestions.length > 0 && (
          <FlatList
            data={suggestions}
            renderItem={renderSuggestion}
            keyExtractor={(item) => item.place_id}
            showsVerticalScrollIndicator={false}
            style={{ maxHeight: 300 }}
            nestedScrollEnabled={true}
            // --- FIX 3: The Magic Prop ---
            // "always" ensures the tap is caught by the list item,
            // NOT the keyboard dismisser, and NOT the map behind it.
            keyboardShouldPersistTaps="always"
          />
        )}
      </View>
    );
  };

  return (
    <View className="absolute top-14 left-5 right-5 z-10">
      {/* Main Search Bar */}
      <View className="flex-row items-center space-x-3">
        {/* Burger Menu Button */}
        <TouchableOpacity
          className="h-14 w-14 bg-primary/90 border border-slate-700 rounded-2xl justify-center items-center shadow-xl shadow-black/50"
          onPress={isDrawerOpen ? closeDrawer : openDrawer}
        >
          <Animated.View
            style={{
              transform: [
                {
                  rotate: drawerAnimation.interpolate({
                    inputRange: [0, 1],
                    outputRange: ['0deg', '90deg'],
                  }),
                },
              ],
            }}
          >
            <Feather name={isDrawerOpen ? "x" : "menu"} size={24} color="white" />
          </Animated.View>
        </TouchableOpacity>

        {/* Search Bar */}
        <View className="flex-1 relative">
          <View className="flex-row items-center bg-primary/90 border border-slate-700 rounded-2xl px-4 h-14 shadow-xl shadow-black/50">
            <Feather name="search" size={20} color="#94a3b8" />
            <TextInput
              placeholder={placeholder}
              placeholderTextColor="#64748b"
              value={searchQuery}
              onChangeText={handleTextChange}
              onFocus={handleFocus}
              onBlur={handleBlur}
              className="flex-1 ml-3 text-white text-base font-medium"
              autoCorrect={false}
              returnKeyType="search"
            />

            {/* Loading indicator */}
            {isLoading && searchQuery.trim() && (
              <ActivityIndicator
                size="small"
                color="#10b981"
                style={{ marginRight: 8 }}
              />
            )}

            {/* Clear button */}
            {searchQuery.length > 0 && !isLoading && (
              <TouchableOpacity
                onPress={handleClearSearch}
                className="p-1 mr-2"
              >
                <Feather name="x" size={16} color="#64748b" />
              </TouchableOpacity>
            )}

            <TouchableOpacity
              className="bg-card p-2 rounded-full"
              onPress={onNavigate}
            >
              <Feather name="navigation" size={18} color="#10b981" />
            </TouchableOpacity>
          </View>

          {/* Dropdown */}
          {renderDropdown()}
        </View>

        {/* Notification Bell Button */}
        <TouchableOpacity
          className="h-14 w-14 bg-primary/90 border border-slate-700 rounded-2xl justify-center items-center shadow-xl shadow-black/50"
          onPress={() => router.push("/notifications")}
        >
          <Feather name="bell" size={24} color="white" />
          {/* Optional Red Dot for unread */}
          <View className="absolute top-3 right-4 w-3 h-3 bg-rose-500 rounded-full border-2 border-primary" />
        </TouchableOpacity>
      </View>

      {/* Animated Location Selection Drawer */}
      {isDrawerOpen && (
        <Animated.View 
          className="mt-3 bg-primary/95 border border-slate-700 rounded-2xl shadow-xl shadow-black/50 backdrop-blur-sm overflow-hidden"
          style={{
            transform: [
              {
                translateY: drawerAnimation.interpolate({
                  inputRange: [0, 1],
                  outputRange: [-20, 0],
                }),
              },
            ],
            opacity: drawerAnimation,
            scaleY: drawerAnimation.interpolate({
              inputRange: [0, 1],
              outputRange: [0.95, 1],
            }),
          }}
        >
          {/* Header with Close Button */}
          <View className="flex-row items-center justify-between p-4 border-b border-slate-700">
            <Text className="text-white font-semibold text-lg">Plan Your Route</Text>
            <TouchableOpacity
              onPress={closeDrawer}
              className="w-8 h-8 bg-card rounded-full justify-center items-center"
            >
              <Feather name="x" size={16} color="white" />
            </TouchableOpacity>
          </View>

          {/* Current Location (From) */}
          <View className="p-4 border-b border-slate-700">
            <View className="flex-row items-center">
              <View className="w-3 h-3 bg-green-500 rounded-full mr-3" />
              <View className="flex-1">
                <Text className="text-slate-400 text-xs mb-1">FROM</Text>
                <SearchInput
                  value={fromQuery}
                  onChangeText={(text) => {
                    setFromQuery(text);
                    debouncedFromSearch(text);
                  }}
                  placeholder="Enter starting location"
                  onClear={() => {
                    setFromQuery("");
                    setFromSuggestions([]);
                    setFromShowDropdown(false);
                  }}
                  suggestions={fromSuggestions}
                  showDropdown={fromShowDropdown}
                  isLoading={fromLoading}
                  error={fromError}
                  onSuggestionSelect={async (suggestion) => {
                    setFromQuery(suggestion.structured_formatting.main_text);
                    setFromShowDropdown(false);
                    
                    // Get place details and update from location
                    try {
                      const placeDetails = await getPlaceDetails(suggestion.place_id);
                      if (placeDetails) {
                        const searchLocation = placeDetailsToSearchLocation(placeDetails);
                        setFromLocation(searchLocation);
                      }
                    } catch (error) {
                      console.error("Error getting place details:", error);
                    }
                  }}
                  compact={true}
                />
              </View>
            </View>
          </View>

          {/* Destination Location (To) */}
          <View className="p-4 border-b border-slate-700">
            <View className="flex-row items-center">
              <View className="w-3 h-3 bg-red-500 rounded-full mr-3" />
              <View className="flex-1">
                <Text className="text-slate-400 text-xs mb-1">TO</Text>
                <SearchInput
                  value={toQuery}
                  onChangeText={(text) => {
                    setToQuery(text);
                    debouncedToSearch(text);
                  }}
                  placeholder="Enter destination"
                  onClear={() => {
                    setToQuery("");
                    setToSuggestions([]);
                    setToShowDropdown(false);
                  }}
                  suggestions={toSuggestions}
                  showDropdown={toShowDropdown}
                  isLoading={toLoading}
                  error={toError}
                  onSuggestionSelect={async (suggestion) => {
                    setToQuery(suggestion.structured_formatting.main_text);
                    setToShowDropdown(false);
                    
                    // Convert to SearchLocation and update both destinations
                    try {
                      const placeDetails = await getPlaceDetails(suggestion.place_id);
                      if (placeDetails) {
                        const searchLocation = placeDetailsToSearchLocation(placeDetails);
                        setToLocation(searchLocation);
                        setDestinationLocation(searchLocation);
                        
                        // Notify parent component to update map
                        onLocationSelect?.(searchLocation);
                      }
                    } catch (error) {
                      console.error("Error getting place details:", error);
                    }
                  }}
                  compact={true}
                />
              </View>
            </View>
          </View>

          {/* Safe Routes Button */}
          <View className="p-4">
            <TouchableOpacity
              className={`rounded-xl px-4 h-12 flex-row items-center justify-center ${
                isLoadingSafeRoutes 
                  ? 'bg-safe opacity-70' 
                  : 'bg-brand'
              }`}
              onPress={handleGetSafeRoutes}
              activeOpacity={0.8}
              disabled={isLoadingSafeRoutes}
            >
              {isLoadingSafeRoutes ? (
                <>
                  <ActivityIndicator size="small" color="white" />
                  <Text className="text-white font-semibold text-base ml-2">
                    Calculating Routes...
                  </Text>
                </>
              ) : (
                <>
                  <Feather name="shield" size={18} color="white" />
                  <Text className="text-white font-semibold text-base ml-2">
                    Get Safe Routes
                  </Text>
                </>
              )}
            </TouchableOpacity>
          </View>
        </Animated.View>
      )}
    </View>
  );
};
