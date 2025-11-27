import { useTheme } from '@/contexts/ThemeContext';
import { AuthButtonProps } from '@/types/auth';
import { Feather } from '@expo/vector-icons';
import React from 'react';
import { ActivityIndicator, Text, TouchableOpacity } from 'react-native';

/**
 * AuthButton Component
 * Primary action button for authentication screens
 */
export const AuthButton: React.FC<AuthButtonProps> = ({
  title,
  onPress,
  icon,
  loading = false
}) => {
  const { theme } = useTheme();
  
  return (
    <TouchableOpacity
      onPress={onPress}
      activeOpacity={0.8}
      disabled={loading}
      style={{ 
        backgroundColor: theme.colors.brand, 
        height: 56, 
        borderRadius: 12, 
        flexDirection: 'row', 
        justifyContent: 'center', 
        alignItems: 'center' 
      }}
    >
      {loading ? (
        <ActivityIndicator color={theme.colors.primary} />
      ) : (
        <>
          <Text style={{ color: theme.colors.primary, fontSize: 18, fontWeight: 'bold' }}>
            {title}
          </Text>
          {icon && (
            <Feather 
              name={icon as any} 
              size={20} 
              color={theme.colors.primary} 
              style={{ marginLeft: 8 }} 
            />
          )}
        </>
      )}
    </TouchableOpacity>
  );
};
