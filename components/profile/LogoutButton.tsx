import { useTheme } from '@/contexts/ThemeContext';
import { Feather } from '@expo/vector-icons';
import React from 'react';
import { Text, TouchableOpacity } from 'react-native';

interface LogoutButtonProps {
  onLogout: () => void;
}

/**
 * LogoutButton Component
 * Prominent logout action button
 */
export const LogoutButton: React.FC<LogoutButtonProps> = ({ onLogout }) => {
  const { theme } = useTheme();
  
  return (
    <TouchableOpacity 
      onPress={onLogout}
      style={{ 
        flexDirection: 'row', 
        alignItems: 'center', 
        justifyContent: 'center', 
        backgroundColor: `${theme.colors.danger}20`, 
        paddingVertical: 16, 
        borderRadius: 16, 
        borderWidth: 1, 
        borderColor: `${theme.colors.danger}30`, 
        marginBottom: 32 
      }}
      accessibilityLabel="Log out"
      accessibilityRole="button"
    >
      <Feather name="log-out" size={20} color={theme.colors.danger} />
      <Text style={{ color: theme.colors.danger, fontWeight: 'bold', fontSize: 16, marginLeft: 8 }}>Log Out</Text>
    </TouchableOpacity>
  );
};
