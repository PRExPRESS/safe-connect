import { useTheme } from '@/contexts/ThemeContext';
import { SettingsItemProps } from '@/types/profile';
import { Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import React from 'react';
import { Switch, Text, TouchableOpacity, View } from 'react-native';

/**
 * SettingsItem Component
 * Reusable settings row with icon, label, and optional switch or chevron
 */
export const SettingsItem: React.FC<SettingsItemProps> = ({ 
  iconName, 
  iconFamily = 'feather',
  label, 
  subLabel = '', 
  onPress, 
  isDestructive = false, 
  showSwitch = false, 
  switchValue = false, 
  onSwitchChange 
}) => {
  const { theme } = useTheme();
  const IconComponent = iconFamily === 'material' ? MaterialCommunityIcons : Feather;
  
  return (
    <TouchableOpacity 
      onPress={onPress}
      activeOpacity={0.7}
      style={{ 
        flexDirection: 'row', 
        alignItems: 'center', 
        justifyContent: 'space-between', 
        padding: 16, 
        borderBottomWidth: 1, 
        borderBottomColor: `${theme.colors.border}80` 
      }}
      disabled={showSwitch}
      accessibilityLabel={label}
      accessibilityHint={subLabel || undefined}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <View style={{ 
          width: 40, 
          height: 40, 
          borderRadius: 20, 
          justifyContent: 'center', 
          alignItems: 'center', 
          marginRight: 16,
          backgroundColor: isDestructive ? `${theme.colors.danger}20` : theme.colors.background
        }}>
          <IconComponent 
            name={iconName as any} 
            size={20} 
            color={isDestructive ? theme.colors.danger : theme.colors.textMuted} 
          />
        </View>
        <View>
          <Text style={{ 
            fontSize: 16, 
            fontWeight: '600',
            color: isDestructive ? theme.colors.danger : theme.colors.text
          }}>
            {label}
          </Text>
          {subLabel ? (
            <Text style={{ color: theme.colors.textMuted, fontSize: 12 }}>{subLabel}</Text>
          ) : null}
        </View>
      </View>

      {showSwitch ? (
        <Switch 
          trackColor={{ false: theme.colors.border, true: theme.colors.brand }}
          thumbColor={theme.colors.background}
          onValueChange={onSwitchChange}
          value={switchValue}
        />
      ) : (
        <Feather name="chevron-right" size={18} color={theme.colors.textMuted} />
      )}
    </TouchableOpacity>
  );
};
