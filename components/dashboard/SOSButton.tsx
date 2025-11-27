import React from 'react';
import { Alert, Text, TouchableOpacity, View } from 'react-native';

interface SOSButtonProps {
  onTrigger?: () => void;
  holdDuration?: number; // milliseconds to hold before triggering
}

export const SOSButton: React.FC<SOSButtonProps> = ({ 
  onTrigger,
  holdDuration = 5000 // default 5s hold
}) => {
  const handleSOSTrigger = () => {
    Alert.alert("SOS Triggered", "Your SOS alert has been sent.");
    onTrigger?.();
  };

  return (
    <TouchableOpacity 
      activeOpacity={0.8}
      className="w-20 h-20 bg-danger rounded-full justify-center items-center shadow-2xl shadow-danger/50 border-4 border-primary mb-6"
      onLongPress={handleSOSTrigger}
      delayLongPress={holdDuration}
    >
      {/* Inner subtle ring */}
      <View className="absolute w-16 h-16 rounded-full border-2 border-white/20" />
      {/* SOS label */}
      <Text className="text-white text-2xl font-extrabold tracking-widest">SOS</Text>
    </TouchableOpacity>
  );
};
