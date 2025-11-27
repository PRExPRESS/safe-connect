import { useTheme } from '@/contexts/ThemeContext';
import { AuthHeaderProps } from '@/types/auth';
import { Feather } from '@expo/vector-icons';
import React from 'react';
import { Text, TouchableOpacity, View } from 'react-native';

/**
 * AuthHeader Component
 * Header with optional back button, title, subtitle, and badge
 */
export const AuthHeader: React.FC<AuthHeaderProps> = ({
  title,
  subtitle,
  badge,
  showBackButton = true,
  onBack
}) => {
  const { theme } = useTheme();
  
  return (
    <View>
      {showBackButton && onBack && (
        <View style={{ marginBottom: 24 }}>
          <TouchableOpacity
            onPress={onBack}
            style={{ 
              width: 40, 
              height: 40, 
              backgroundColor: theme.colors.card, 
              borderRadius: 20, 
              justifyContent: 'center', 
              alignItems: 'center', 
              borderWidth: 1, 
              borderColor: theme.colors.border 
            }}
          >
            <Feather name="arrow-left" size={20} color={theme.colors.textMuted} />
          </TouchableOpacity>
        </View>
      )}
      
      <View style={{ marginBottom: 32 }}>
        {badge && (
          <Text style={{ 
            color: theme.colors.brand, 
            fontWeight: 'bold', 
            fontSize: 14, 
            textTransform: 'uppercase', 
            letterSpacing: 2, 
            marginBottom: 4 
          }}>
            {badge}
          </Text>
        )}
        <Text style={{ color: theme.colors.text, fontSize: 30, fontWeight: 'bold', marginBottom: 8 }}>
          {title}
        </Text>
        {subtitle && (
          <Text style={{ color: theme.colors.textMuted, fontSize: 16 }}>
            {subtitle}
          </Text>
        )}
      </View>
    </View>
  );
};
