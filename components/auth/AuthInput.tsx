import { useTheme } from '@/contexts/ThemeContext';
import { AuthInputProps } from '@/types/auth';
import { Feather } from '@expo/vector-icons';
import React from 'react';
import { Text, TextInput, View } from 'react-native';

/**
 * AuthInput Component
 * Reusable input field with icon and label for authentication forms
 */
export const AuthInput: React.FC<AuthInputProps> = ({
  iconName,
  placeholder,
  value,
  onChangeText,
  secureTextEntry = false,
  keyboardType = 'default',
  autoCapitalize = 'none'
}) => {
  const { theme } = useTheme();
  
  return (
    <View style={{ marginBottom: 16 }}>
      <Text style={{ color: theme.colors.text, fontSize: 14, fontWeight: '500', marginBottom: 8 }}>
        {placeholder}
      </Text>
      <View style={{ 
        flexDirection: 'row', 
        alignItems: 'center', 
        backgroundColor: theme.colors.card, 
        borderWidth: 1, 
        borderColor: theme.colors.border, 
        borderRadius: 12, 
        paddingHorizontal: 16, 
        height: 56 
      }}>
        <Feather name={iconName as any} size={20} color={theme.colors.textMuted} />
        <TextInput
          style={{ flex: 1, color: theme.colors.text, fontSize: 16, marginLeft: 12 }}
          placeholder={placeholder}
          placeholderTextColor={theme.colors.textMuted}
          value={value}
          onChangeText={onChangeText}
          secureTextEntry={secureTextEntry}
          keyboardType={keyboardType}
          autoCapitalize={autoCapitalize}
        />
      </View>
    </View>
  );
};
