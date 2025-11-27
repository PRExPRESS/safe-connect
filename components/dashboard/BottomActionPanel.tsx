import React from 'react';
import { View } from 'react-native';
import { SOSButton } from './SOSButton';
import { SafetyStatusCard } from './SafetyStatusCard';

interface BottomActionPanelProps {
  onSOSTrigger?: () => void;
  safetyStatus?: 'active' | 'inactive' | 'warning';
}

export const BottomActionPanel: React.FC<BottomActionPanelProps> = ({ 
  onSOSTrigger,
  safetyStatus = 'active'
}) => {
  return (
    <View className="absolute bottom-5 left-5 right-5 z-10 items-center">
      <SOSButton onTrigger={onSOSTrigger} />
      <SafetyStatusCard status={safetyStatus} />
    </View>
  );
};
