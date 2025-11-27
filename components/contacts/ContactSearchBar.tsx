import { Feather } from '@expo/vector-icons';
import React from 'react';
import { TextInput, View } from 'react-native';

interface ContactSearchBarProps {
  value: string;
  onChangeText: (text: string) => void;
  placeholder?: string;
}

/**
 * ContactSearchBar Component
 * Search input for filtering contacts
 */
export const ContactSearchBar: React.FC<ContactSearchBarProps> = ({
  value,
  onChangeText,
  placeholder = 'Search contacts...'
}) => {
  return (
    <View className="flex-row items-center bg-card h-12 rounded-xl px-4 border border-slate-700 mt-1">
      <Feather name="search" size={18} color="#94a3b8" />
      <TextInput 
        placeholder={placeholder}
        placeholderTextColor="#64748b"
        value={value}
        onChangeText={onChangeText}
        className="flex-1 text-white ml-3 font-medium"
        accessibilityLabel="Search contacts"
      />
    </View>
  );
};
