import { useTheme } from '@/contexts/ThemeContext';
import { AuthFooterProps } from '@/types/auth';
import React from 'react';
import { Text, TouchableOpacity, View } from 'react-native';

/**
 * AuthFooter Component
 * Footer with navigation link to alternate auth screen
 */
export const AuthFooter: React.FC<AuthFooterProps> = ({
  text,
  linkText,
  onLinkPress
}) => {
  const { theme } = useTheme();
  
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'center', alignItems: 'center', marginTop: 24 }}>
      <Text style={{ color: theme.colors.textMuted, fontSize: 14 }}>
        {text}{' '}
      </Text>
      <TouchableOpacity onPress={onLinkPress}>
        <Text style={{ color: theme.colors.brand, fontSize: 14, fontWeight: '600' }}>
          {linkText}
        </Text>
      </TouchableOpacity>
    </View>
  );
};
