import { MaterialCommunityIcons } from '@expo/vector-icons';
import React from 'react';
import { Text, View } from 'react-native';

interface InfoBannerProps {
  message: string;
  type?: 'info' | 'warning' | 'success';
  icon?: keyof typeof MaterialCommunityIcons.glyphMap;
}

/**
 * InfoBanner Component
 * Displays contextual information or warnings
 */
export const InfoBanner: React.FC<InfoBannerProps> = ({
  message,
  type = 'info',
  icon = 'information-outline'
}) => {
  const getBannerStyle = () => {
    switch (type) {
      case 'warning':
        return 'bg-amber-500/10 border-amber-500/30';
      case 'success':
        return 'bg-safe/10 border-safe/30';
      default:
        return 'bg-card border-slate-700';
    }
  };

  const getIconColor = () => {
    switch (type) {
      case 'warning':
        return '#f59e0b';
      case 'success':
        return '#10b981';
      default:
        return '#64748b';
    }
  };

  return (
    <View className={`flex-row items-start p-4 rounded-xl border ${getBannerStyle()}`}>
      <MaterialCommunityIcons 
        name={icon} 
        size={20} 
        color={getIconColor()} 
        style={{ marginTop: 2 }} 
      />
      <Text className="text-slate-300 text-sm ml-3 flex-1 leading-5">
        {message}
      </Text>
    </View>
  );
};
