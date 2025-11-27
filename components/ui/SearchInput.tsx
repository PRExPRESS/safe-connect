import { useTheme } from '@/contexts/ThemeContext';
import { getPlaceIcon, type PlaceSuggestion } from '@/services/geocodingService';
import { Feather } from '@expo/vector-icons';
import React from 'react';
import {
    ActivityIndicator,
    FlatList,
    Text,
    TextInput,
    TouchableOpacity,
    View
} from 'react-native';

interface SearchInputProps {
  value: string;
  placeholder?: string;
  onChangeText: (text: string) => void;
  onFocus?: () => void;
  onBlur?: () => void;
  onSuggestionSelect: (suggestion: PlaceSuggestion) => void;
  onClear: () => void;
  suggestions: PlaceSuggestion[];
  isLoading: boolean;
  showDropdown: boolean;
  error?: string | null;
  leftIcon?: string;
  compact?: boolean;
}

export const SearchInput: React.FC<SearchInputProps> = ({
  value,
  placeholder = "Search location...",
  onChangeText,
  onFocus,
  onBlur,
  onSuggestionSelect,
  onClear,
  suggestions,
  isLoading,
  showDropdown,
  error,
  leftIcon = "search",
  compact = false
}) => {
  const { theme } = useTheme();
  
  const renderSuggestion = ({ item }: { item: PlaceSuggestion }) => {
    const icon = getPlaceIcon(item.types);
    return (
      <TouchableOpacity
        onPress={() => onSuggestionSelect(item)}
        style={{ 
          flexDirection: 'row', 
          alignItems: 'center', 
          padding: 12, 
          borderBottomWidth: 1, 
          borderBottomColor: theme.colors.border, 
          backgroundColor: theme.colors.background 
        }}
        activeOpacity={0.7}
      >
        <View style={{ 
          width: 32, 
          height: 32, 
          backgroundColor: theme.colors.card, 
          borderRadius: 16, 
          alignItems: 'center', 
          justifyContent: 'center', 
          marginRight: 12 
        }}>
          <Feather name={icon as any} size={14} color={theme.colors.safe} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={{ color: theme.colors.text, fontWeight: '500', fontSize: 14 }} numberOfLines={1}>
            {item.structured_formatting.main_text}
          </Text>
          {item.structured_formatting.secondary_text && (
            <Text style={{ color: theme.colors.textMuted, fontSize: 12, marginTop: 2 }} numberOfLines={1}>
              {item.structured_formatting.secondary_text}
            </Text>
          )}
        </View>
      </TouchableOpacity>
    );
  };

  const renderDropdown = () => {
    if (!showDropdown) return null;

    return (
      <View
        style={{ 
          position: 'absolute', 
          top: '100%', 
          left: 0, 
          right: 0, 
          backgroundColor: theme.colors.background, 
          borderWidth: 1, 
          borderColor: theme.colors.border, 
          borderRadius: 12, 
          shadowColor: '#000', 
          shadowOffset: { width: 0, height: 8 }, 
          shadowOpacity: 0.5, 
          shadowRadius: 16, 
          elevation: 16, 
          zIndex: 50, 
          marginTop: 4 
        }}
        pointerEvents="auto"
      >
        {isLoading && (
          <View style={{ padding: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'center' }}>
            <ActivityIndicator size="small" color={theme.colors.safe} />
            <Text style={{ color: theme.colors.textMuted, marginLeft: 8, fontSize: 14 }}>Searching...</Text>
          </View>
        )}

        {error && (
          <View style={{ padding: 12 }}>
            <Text style={{ color: theme.colors.danger, textAlign: 'center', fontSize: 14 }}>{error}</Text>
          </View>
        )}

        {!isLoading && !error && suggestions.length === 0 && value.trim() && (
          <View style={{ padding: 12 }}>
            <Text style={{ color: theme.colors.textMuted, textAlign: 'center', fontSize: 14 }}>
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
            style={{ maxHeight: 200 }}
            nestedScrollEnabled={true}
            keyboardShouldPersistTaps="always"
          />
        )}
      </View>
    );
  };

  const inputHeight = compact ? 56 : 56;
  const iconSize = compact ? 20 : 20;

  return (
    <View style={{ position: 'relative' }}>
      <View style={{ 
        flexDirection: 'row', 
        alignItems: 'center', 
        backgroundColor: `${theme.colors.card}80`, 
        borderWidth: 1, 
        borderColor: theme.colors.border, 
        borderRadius: 12, 
        paddingHorizontal: 12, 
        height: inputHeight 
      }}>
        <Feather name={leftIcon as any} size={iconSize} color={theme.colors.textMuted} />
        <TextInput
          placeholder={placeholder}
          placeholderTextColor={theme.colors.textMuted}
          value={value}
          onChangeText={onChangeText}
          onFocus={onFocus}
          onBlur={onBlur}
          style={{ 
            flex: 1, 
            marginLeft: 12, 
            color: theme.colors.text, 
            fontSize: compact ? 14 : 16, 
            fontWeight: '500' 
          }}
          autoCorrect={false}
          returnKeyType="search"
        />

        {/* Loading indicator */}
        {isLoading && value.trim() && (
          <ActivityIndicator
            size="small"
            color={theme.colors.safe}
            style={{ marginRight: 8 }}
          />
        )}

        {/* Clear button */}
        {value.length > 0 && !isLoading && (
          <TouchableOpacity onPress={onClear} style={{ padding: 4 }}>
            <Feather name="x" size={compact ? 14 : 16} color={theme.colors.textMuted} />
          </TouchableOpacity>
        )}
      </View>

      {/* Dropdown */}
      {renderDropdown()}
    </View>
  );
};