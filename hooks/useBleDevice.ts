import {
    connectToDevice,
    disconnectDevice,
    getConnectedDeviceInfo,
    isBleAvailable,
    loadSavedDevice,
    scanForDevices,
    setBleCallbacks,
    unbindDevice,
    type BLEDevice
} from '@/services/bleService';
import { DeviceStatus } from '@/types/profile';
import { useEffect, useState } from 'react';
import { Alert } from 'react-native';

interface UseBleDeviceResult {
  device: DeviceStatus;
  isScanning: boolean;
  foundDevices: BLEDevice[];
  connectToFoundDevice: (deviceId: string) => Promise<void>;
  toggleConnection: (shouldConnect: boolean) => Promise<void>;
  unbindCurrentDevice: () => Promise<void>;
  startScan: () => Promise<void>;
  refreshDeviceStatus: () => void;
}

export function useBleDevice(): UseBleDeviceResult {
  const [device, setDevice] = useState<DeviceStatus>({
    name: "No Device",
    isConnected: false,
    isScanning: false
  });
  
  const [isScanning, setIsScanning] = useState(false);
  const [foundDevices, setFoundDevices] = useState<BLEDevice[]>([]);
  const [bleAvailable, setBleAvailable] = useState(false);

  // Initialize BLE and load saved device
  useEffect(() => {
    const initializeBle = async () => {
      try {
        const available = await isBleAvailable();
        setBleAvailable(available);

        if (!available) {
          setDevice(prev => ({
            ...prev,
            name: "BLE Not Available"
          }));
          return;
        }

        // Setup BLE callbacks
        setBleCallbacks({
          onDeviceFound: (foundDevice) => {
            console.log('Device found:', foundDevice.name);
            setFoundDevices(prev => {
              // Avoid duplicates
              const exists = prev.some(d => d.id === foundDevice.id);
              if (!exists) {
                return [...prev, foundDevice];
              }
              return prev;
            });
          },
          
          onDeviceConnected: (connectedDevice) => {
            console.log('Device connected:', connectedDevice.name);
            setDevice(prev => ({
              ...prev,
              id: connectedDevice.id,
              name: connectedDevice.name || "Unknown Device",
              isConnected: true,
              isScanning: false
            }));
            setIsScanning(false);
          },
          
          onDeviceDisconnected: (disconnectedDevice) => {
            console.log('Device disconnected:', disconnectedDevice.name);
            setDevice(prev => ({
              ...prev,
              isConnected: false
            }));
          },
          
          onBatteryUpdate: (batteryLevel) => {
            console.log('Battery level updated:', batteryLevel);
            setDevice(prev => ({
              ...prev,
              batteryLevel
            }));
          },
          
          onConnectionStateChange: (connected) => {
            console.log('Connection state changed:', connected);
            setDevice(prev => ({
              ...prev,
              isConnected: connected
            }));
          },
          
          onSosTriggered: () => {
            console.log('SOS triggered from device');
            Alert.alert(
              'Emergency Alert',
              'SOS signal received from your device!',
              [{ text: 'OK' }]
            );
          }
        });

        // Check for saved device and current connection state
        await loadSavedDeviceState();
        
      } catch (error) {
        console.error('Failed to initialize BLE:', error);
        setDevice(prev => ({
          ...prev,
          name: "BLE Error"
        }));
      }
    };

    initializeBle();
  }, []);

  const loadSavedDeviceState = async () => {
    try {
      // Check if there's a currently connected device
      const currentDevice = getConnectedDeviceInfo();
      if (currentDevice.isConnected) {
        setDevice(prev => ({
          ...prev,
          id: currentDevice.id,
          name: currentDevice.name || "Connected Device",
          isConnected: true
        }));
        return;
      }

      // Load previously saved device info
      const savedDevice = await loadSavedDevice();
      if (savedDevice) {
        setDevice(prev => ({
          ...prev,
          id: savedDevice.id,
          name: savedDevice.name || "Saved Device",
          isConnected: false,
          lastSeen: savedDevice.lastSeen
        }));
      }
    } catch (error) {
      console.error('Failed to load saved device state:', error);
    }
  };

  const startScan = async () => {
    if (!bleAvailable) {
      Alert.alert('Bluetooth Not Available', 'Please check your Bluetooth settings.');
      return;
    }

    try {
      setIsScanning(true);
      setFoundDevices([]);
      setDevice(prev => ({ ...prev, isScanning: true }));
      
      await scanForDevices();
      
      // Auto-stop scanning after 30 seconds
      setTimeout(() => {
        setIsScanning(false);
        setDevice(prev => ({ ...prev, isScanning: false }));
      }, 30000);
      
    } catch (error) {
      console.error('Failed to start scan:', error);
      setIsScanning(false);
      setDevice(prev => ({ ...prev, isScanning: false }));
      Alert.alert('Scan Error', 'Failed to start scanning for devices.');
    }
  };

  const connectToFoundDevice = async (deviceId: string) => {
    try {
      setIsScanning(false);
      setDevice(prev => ({ ...prev, isScanning: false }));
      
      const success = await connectToDevice(deviceId);
      
      if (!success) {
        Alert.alert('Connection Failed', 'Unable to connect to the selected device.');
      }
    } catch (error) {
      console.error('Failed to connect to device:', error);
      Alert.alert('Connection Error', 'An error occurred while connecting to the device.');
    }
  };

  const toggleConnection = async (shouldConnect: boolean) => {
    if (!bleAvailable) {
      Alert.alert('Bluetooth Not Available', 'Please check your Bluetooth settings.');
      return;
    }

    try {
      if (shouldConnect) {
        // If we have a saved device, try to reconnect
        if (device.id) {
          await connectToFoundDevice(device.id);
        } else {
          // Start scanning for devices
          await startScan();
          Alert.alert(
            'Scanning for Devices', 
            'Looking for SafeConnect devices. Make sure your device is powered on and nearby.',
            [{ text: 'OK' }]
          );
        }
      } else {
        // Disconnect current device
        await disconnectDevice();
      }
    } catch (error) {
      console.error('Failed to toggle connection:', error);
      Alert.alert('Connection Error', 'Failed to change connection state.');
    }
  };

  const unbindCurrentDevice = async () => {
    try {
      Alert.alert(
        'Unbind Device',
        `Are you sure you want to unbind "${device.name}"? This will remove the device pairing and you'll need to reconnect manually.`,
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Unbind',
            style: 'destructive',
            onPress: async () => {
              try {
                await unbindDevice();
                setDevice({
                  name: "No Device",
                  isConnected: false,
                  isScanning: false
                });
                setFoundDevices([]);
                Alert.alert('Device Unbound', 'The device has been successfully unbound.');
              } catch (error) {
                console.error('Failed to unbind device:', error);
                Alert.alert('Unbind Error', 'Failed to unbind the device.');
              }
            }
          }
        ]
      );
    } catch (error) {
      console.error('Error in unbind process:', error);
    }
  };

  const refreshDeviceStatus = () => {
    loadSavedDeviceState();
  };

  return {
    device,
    isScanning,
    foundDevices,
    connectToFoundDevice,
    toggleConnection,
    unbindCurrentDevice,
    startScan,
    refreshDeviceStatus
  };
}