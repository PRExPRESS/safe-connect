import { useTheme } from '@/contexts/ThemeContext';
import { SocialAuthButtonProps } from '@/types/auth';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import React from 'react';
import { ActivityIndicator, Text, TouchableOpacity, View } from 'react-native';

/**
 * SocialAuthButton Component
 * Social authentication button (Google, Apple, Facebook)
 */
export const SocialAuthButton: React.FC<SocialAuthButtonProps> = ({
  provider,
  onPress,
  loading = false
}) => {
  const { theme, isDark } = useTheme();
  
  const getProviderConfig = () => {
    switch (provider) {
      case 'google':
        return {
          icon: 'google' as const,
          label: 'Continue with Google',
          bgColor: isDark ? theme.colors.card : '#ffffff',
          textColor: theme.colors.text,
          borderColor: theme.colors.border,
          iconColor: '#4285F4'
        };
      case 'apple':
        return {
          icon: 'apple' as const,
          label: 'Continue with Apple',
          bgColor: theme.colors.background,
          textColor: theme.colors.text,
          borderColor: theme.colors.border,
          iconColor: theme.colors.text
        };
      case 'facebook':
        return {
          icon: 'facebook' as const,
          label: 'Continue with Facebook',
          bgColor: '#1877F2',
          textColor: '#ffffff',
          borderColor: '#1877F2',
          iconColor: '#ffffff'
        };
    }
  };

  const config = getProviderConfig();

  return (
    <TouchableOpacity
      onPress={onPress}
      activeOpacity={0.8}
      disabled={loading}
      style={{
        backgroundColor: config.bgColor,
        height: 56,
        borderRadius: 12,
        flexDirection: 'row',
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 1,
        borderColor: config.borderColor
      }}
    >
      {loading ? (
        <ActivityIndicator color={provider === 'google' ? theme.colors.primary : '#ffffff'} />
      ) : (
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <MaterialCommunityIcons 
            name={config.icon} 
            size={24} 
            color={config.iconColor} 
          />
          <Text style={{ color: config.textColor, fontSize: 16, fontWeight: '600', marginLeft: 12 }}>
            {config.label}
          </Text>
        </View>
      )}
    </TouchableOpacity>
  );
};
