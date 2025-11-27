import { useTheme } from '@/contexts/ThemeContext';
import { Feather } from '@expo/vector-icons';
import React from 'react';
import { Text, TouchableOpacity, View } from 'react-native';

interface ContactsHeaderProps {
  onAddContact: () => void;
  title?: string;
  subtitle?: string;
}

/**
 * ContactsHeader Component
 * Displays the title, subtitle, and add contact button
 */
export const ContactsHeader: React.FC<ContactsHeaderProps> = ({
  onAddContact,
  title = 'Safety Circle',
  subtitle = 'Emergency Network'
}) => {
  const { theme } = useTheme();
  
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
      <View>
        <Text style={{ color: theme.colors.brand, fontWeight: 'bold', fontSize: 14, textTransform: 'uppercase', letterSpacing: 1 }}>
          {subtitle}
        </Text>
        <Text style={{ color: theme.colors.text, fontSize: 30, fontWeight: 'bold' }}>
          {title}
        </Text>
      </View>
      
      {/* Add Button */}
      <TouchableOpacity 
        style={{ 
          width: 48, 
          height: 48, 
          backgroundColor: theme.colors.brand, 
          borderRadius: 24, 
          justifyContent: 'center', 
          alignItems: 'center',
          shadowColor: theme.colors.brand,
          shadowOffset: { width: 0, height: 2 },
          shadowOpacity: 0.2,
          shadowRadius: 8,
          elevation: 8
        }}
        onPress={onAddContact}
        accessibilityLabel="Add new contact"
        accessibilityRole="button"
      >
        <Feather name="user-plus" size={24} color={theme.colors.primary} />
      </TouchableOpacity>
    </View>
  );
};
