import { useTheme } from '@/contexts/ThemeContext';
import { DeviceStatus } from '@/types/profile';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import React from 'react';
import { ActivityIndicator, Switch, Text, TouchableOpacity, View } from 'react-native';

interface DeviceStatusCardProps {
  device: DeviceStatus;
  onToggleConnection: (connected: boolean) => void;
  onUnbind: () => void;
}

/**
 * DeviceStatusCard Component
 * Displays hardware device connection status and controls
 */
export const DeviceStatusCard: React.FC<DeviceStatusCardProps> = ({
  device,
  onToggleConnection,
  onUnbind
}) => {
  const { theme } = useTheme();
  
  return (
    <View style={{ paddingHorizontal: 24, marginBottom: 32 }}>
      <Text style={{ 
        color: theme.colors.textMuted, 
        fontWeight: 'bold', 
        fontSize: 12, 
        textTransform: 'uppercase', 
        marginBottom: 12, 
        marginLeft: 4 
      }}>
        Device Status
      </Text>
      <View style={{ 
        backgroundColor: theme.colors.card, 
        borderRadius: 16, 
        padding: 20, 
        borderWidth: 1, 
        borderColor: theme.colors.border 
      }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <View style={{ 
              width: 40, 
              height: 40, 
              borderRadius: 20, 
              justifyContent: 'center', 
              alignItems: 'center', 
              marginRight: 12,
              backgroundColor: device.isConnected ? `${theme.colors.safe}20` : 
                           device.isScanning ? `${theme.colors.brand}20` : `${theme.colors.danger}20`
            }}>
              {device.isScanning ? (
                <ActivityIndicator size="small" color={theme.colors.brand} />
              ) : (
                <MaterialCommunityIcons 
                  name={device.isConnected ? "bluetooth-connect" : "bluetooth-off"} 
                  size={20} 
                  color={device.isConnected ? theme.colors.safe : theme.colors.danger} 
                />
              )}
            </View>
            <View>
              <Text style={{ color: theme.colors.text, fontWeight: 'bold', fontSize: 18 }}>{device.name}</Text>
              <Text style={{ 
                color: device.isConnected ? theme.colors.safe : 
                       device.isScanning ? theme.colors.brand : theme.colors.danger, 
                fontSize: 12 
              }}>
                {device.isScanning ? 'Scanning for devices...' :
                 device.isConnected ? 
                   `Connected${device.batteryLevel ? ` • Battery ${device.batteryLevel}%` : ''}` :
                   device.lastSeen ? 'Disconnected' : "No device found"
                }
              </Text>
            </View>
          </View>
          <Switch 
            value={device.isConnected} 
            onValueChange={onToggleConnection}
            trackColor={{ false: theme.colors.border, true: theme.colors.safe }}
            thumbColor={theme.colors.background}
            disabled={device.isScanning}
          />
        </View>
        {(device.isConnected || device.id) && (
          <TouchableOpacity 
            style={{ 
              marginTop: 16, 
              backgroundColor: `${theme.colors.background}80`, 
              paddingVertical: 12, 
              borderRadius: 12, 
              alignItems: 'center', 
              borderWidth: 1, 
              borderColor: theme.colors.border 
            }}
            onPress={onUnbind}
            accessibilityLabel="Unbind device"
            disabled={device.isScanning}
          >
            <Text style={{ 
              color: device.isScanning ? theme.colors.border : theme.colors.textMuted, 
              fontWeight: '500', 
              fontSize: 14 
            }}>
              {device.isConnected ? 'Unbind Device' : 'Remove Device'}
            </Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
};
