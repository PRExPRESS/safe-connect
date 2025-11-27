import { useTheme } from '@/contexts/ThemeContext';
import { BLEDevice } from '@/services/bleService';
import { Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import React from 'react';
import {
    ActivityIndicator,
    Modal,
    ScrollView,
    Text,
    TouchableOpacity,
    View
} from 'react-native';

interface DeviceScanModalProps {
  visible: boolean;
  isScanning: boolean;
  foundDevices: BLEDevice[];
  onClose: () => void;
  onConnectToDevice: (deviceId: string) => void;
  onStartScan: () => void;
}

export const DeviceScanModal: React.FC<DeviceScanModalProps> = ({
  visible,
  isScanning,
  foundDevices,
  onClose,
  onConnectToDevice,
  onStartScan
}) => {
  const { theme } = useTheme();

  const renderDeviceItem = (device: BLEDevice) => (
    <TouchableOpacity
      key={device.id}
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        padding: 16,
        backgroundColor: theme.colors.card,
        marginBottom: 8,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: theme.colors.border
      }}
      onPress={() => onConnectToDevice(device.id)}
      disabled={isScanning}
    >
      <View style={{
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: `${theme.colors.safe}20`,
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 12
      }}>
        <MaterialCommunityIcons 
          name="bluetooth" 
          size={20} 
          color={theme.colors.safe} 
        />
      </View>
      
      <View style={{ flex: 1 }}>
        <Text style={{
          color: theme.colors.text,
          fontSize: 16,
          fontWeight: '600'
        }}>
          {device.name || 'Unknown Device'}
        </Text>
        <Text style={{
          color: theme.colors.textMuted,
          fontSize: 12,
          marginTop: 2
        }}>
          {device.rssi ? `Signal: ${device.rssi} dBm` : 'ID: ' + device.id.substring(0, 8)}
        </Text>
      </View>
      
      <Feather 
        name="chevron-right" 
        size={20} 
        color={theme.colors.textMuted} 
      />
    </TouchableOpacity>
  );

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onClose}
    >
      <View style={{ 
        flex: 1, 
        backgroundColor: theme.colors.background 
      }}>
        {/* Header */}
        <View style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          paddingHorizontal: 24,
          paddingVertical: 16,
          borderBottomWidth: 1,
          borderBottomColor: theme.colors.border
        }}>
          <Text style={{
            color: theme.colors.text,
            fontSize: 20,
            fontWeight: 'bold'
          }}>
            Find Device
          </Text>
          
          <TouchableOpacity
            onPress={onClose}
            style={{
              width: 32,
              height: 32,
              borderRadius: 16,
              backgroundColor: theme.colors.card,
              justifyContent: 'center',
              alignItems: 'center'
            }}
          >
            <Feather name="x" size={18} color={theme.colors.textMuted} />
          </TouchableOpacity>
        </View>

        {/* Content */}
        <View style={{ flex: 1, padding: 24 }}>
          {/* Scan Status */}
          <View style={{
            backgroundColor: theme.colors.card,
            padding: 16,
            borderRadius: 12,
            marginBottom: 24,
            borderWidth: 1,
            borderColor: theme.colors.border
          }}>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              {isScanning ? (
                <ActivityIndicator 
                  size="small" 
                  color={theme.colors.brand} 
                  style={{ marginRight: 12 }}
                />
              ) : (
                <View style={{
                  width: 40,
                  height: 40,
                  borderRadius: 20,
                  backgroundColor: `${theme.colors.brand}20`,
                  justifyContent: 'center',
                  alignItems: 'center',
                  marginRight: 12
                }}>
                  <MaterialCommunityIcons 
                    name="bluetooth" 
                    size={20} 
                    color={theme.colors.brand} 
                  />
                </View>
              )}
              
              <View style={{ flex: 1 }}>
                <Text style={{
                  color: theme.colors.text,
                  fontSize: 16,
                  fontWeight: '600'
                }}>
                  {isScanning ? 'Scanning...' : 'Ready to Scan'}
                </Text>
                <Text style={{
                  color: theme.colors.textMuted,
                  fontSize: 14,
                  marginTop: 2
                }}>
                  {isScanning 
                    ? 'Looking for SafeConnect devices nearby'
                    : 'Make sure your device is powered on and in pairing mode'
                  }
                </Text>
              </View>
            </View>
          </View>

          {/* Scan Button */}
          {!isScanning && (
            <TouchableOpacity
              style={{
                backgroundColor: theme.colors.brand,
                paddingVertical: 16,
                paddingHorizontal: 24,
                borderRadius: 12,
                alignItems: 'center',
                marginBottom: 24
              }}
              onPress={onStartScan}
            >
              <Text style={{
                color: theme.colors.primary,
                fontSize: 16,
                fontWeight: 'bold'
              }}>
                Start Scanning
              </Text>
            </TouchableOpacity>
          )}

          {/* Found Devices */}
          <Text style={{
            color: theme.colors.textMuted,
            fontSize: 14,
            fontWeight: '600',
            textTransform: 'uppercase',
            letterSpacing: 1,
            marginBottom: 12
          }}>
            Found Devices ({foundDevices.length})
          </Text>

          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ paddingBottom: 40 }}
          >
            {foundDevices.length > 0 ? (
              foundDevices.map(renderDeviceItem)
            ) : (
              <View style={{
                alignItems: 'center',
                paddingVertical: 40
              }}>
                <MaterialCommunityIcons 
                  name="bluetooth-off" 
                  size={48} 
                  color={theme.colors.textMuted} 
                />
                <Text style={{
                  color: theme.colors.textMuted,
                  fontSize: 16,
                  marginTop: 16,
                  textAlign: 'center'
                }}>
                  {isScanning ? 'Searching for devices...' : 'No devices found'}
                </Text>
                {!isScanning && (
                  <Text style={{
                    color: theme.colors.textMuted,
                    fontSize: 14,
                    marginTop: 8,
                    textAlign: 'center'
                  }}>
                    Tap &quot;Start Scanning&quot; to search for SafeConnect devices
                  </Text>
                )}
              </View>
            )}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
};