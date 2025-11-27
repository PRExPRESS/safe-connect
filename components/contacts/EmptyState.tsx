import { Feather } from '@expo/vector-icons';
import React from 'react';
import { Text, View } from 'react-native';

interface EmptyStateProps {
  icon?: keyof typeof Feather.glyphMap;
  title: string;
  subtitle?: string;
}

/**
 * EmptyState Component
 * Displays when no contacts are found
 */
export const EmptyState: React.FC<EmptyStateProps> = ({
  icon = 'users',
  title,
  subtitle
}) => {
  return (
    <View className="flex-1 justify-center items-center py-12">
      <View className="w-20 h-20 bg-card rounded-full justify-center items-center mb-4">
        <Feather name={icon} size={32} color="#64748b" />
      </View>
      <Text className="text-slate-300 text-lg font-semibold mb-2">
        {title}
      </Text>
      {subtitle && (
        <Text className="text-slate-500 text-center px-8">
          {subtitle}
        </Text>
      )}
    </View>
  );
};
