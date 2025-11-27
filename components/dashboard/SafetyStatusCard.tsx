import React from 'react';
import { Text, View } from 'react-native';

interface SafetyStatusCardProps {
  status: 'active' | 'inactive' | 'warning';
  title?: string;
  description?: string;
}

export const SafetyStatusCard: React.FC<SafetyStatusCardProps> = ({ 
  status = 'active',
  title = 'Your Safety Circle',
  description = 'Monitoring active. Wristband connected. Hold the red button for 3 seconds to trigger an emergency alert.'
}) => {
  const statusConfig = {
    active: {
      bgColor: 'bg-safe/20',
      borderColor: 'border-safe/30',
      textColor: 'text-safe',
      label: 'Active'
    },
    inactive: {
      bgColor: 'bg-muted/20',
      borderColor: 'border-muted/30',
      textColor: 'text-muted',
      label: 'Inactive'
    },
    warning: {
      bgColor: 'bg-amber-500/20',
      borderColor: 'border-amber-500/30',
      textColor: 'text-amber-400',
      label: 'Warning'
    }
  };

  const config = statusConfig[status];

  return (
    <View className="w-full bg-primary/95 border border-card rounded-3xl p-5 shadow-2xl">
      <View className="flex-row justify-between items-center mb-3">
        <Text className="text-white font-bold text-lg">{title}</Text>
        <View className={`${config.bgColor} px-3 py-1 rounded-full border ${config.borderColor}`}>
          <Text className={`${config.textColor} text-xs font-bold uppercase`}>
            {config.label}
          </Text>
        </View>
      </View>
      
      <Text className="text-muted text-sm leading-5">
        {description}
      </Text>
    </View>
  );
};
