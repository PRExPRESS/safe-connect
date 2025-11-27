import { useTheme } from '@/contexts/ThemeContext';
import React, { ReactNode } from 'react';
import { Text, View } from 'react-native';

interface SettingsSectionProps {
  title: string;
  children: ReactNode;
}

/**
 * SettingsSection Component
 * Wrapper for grouped settings items with section title
 */
export const SettingsSection: React.FC<SettingsSectionProps> = ({
  title,
  children
}) => {
  const { theme } = useTheme();
  
  return (
    <View style={{ marginBottom: 24 }}>
      <Text style={{ 
        color: theme.colors.textMuted, 
        fontWeight: 'bold', 
        fontSize: 12, 
        textTransform: 'uppercase', 
        marginBottom: 8, 
        marginLeft: 12 
      }}>
        {title}
      </Text>
      <View style={{ 
        backgroundColor: `${theme.colors.card}80`, 
        borderRadius: 16, 
        overflow: 'hidden' 
      }}>
        {children}
      </View>
    </View>
  );
};
