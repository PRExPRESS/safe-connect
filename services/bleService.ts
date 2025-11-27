// Enhanced BLE service for SafeConnect ESP32 device management
import AsyncStorage from '@react-native-async-storage/async-storage';
import { ToastAndroid } from 'react-native';

export interface BLEDevice {
  id: string;
  name: string | null;
  isConnected: boolean;
  batteryLevel?: number;
  rssi?: number;
  lastSeen?: string;
}

export interface BLEServiceCallbacks {
  onDeviceFound?: (device: BLEDevice) => void;
  onDeviceConnected?: (device: BLEDevice) => void;
  onDeviceDisconnected?: (device: BLEDevice) => void;
  onBatteryUpdate?: (batteryLevel: number) => void;
  onConnectionStateChange?: (isConnected: boolean) => void;
  onSosTriggered?: () => void;
}

export type BleOptions = {
  serviceUUID: string;
  characteristicUUID: string;
  batteryCharacteristicUUID?: string;
  onTrigger: () => void;
  deviceNamePrefix?: string;
};

let manager: any = null;
let stopScanTimeout: any = null;
let characteristicSubscription: any = null;
let batterySubscription: any = null;
let connectedDevice: any = null;
let scanning = false;
let callbacks: BLEServiceCallbacks = {};
let batteryCheckInterval: any = null;

// Default UUIDs for SafeConnect ESP32 device
const DEFAULT_SERVICE_UUID = "4fafc201-1fb5-459e-8fcc-c5c9c331914b";
const DEFAULT_SOS_CHARACTERISTIC_UUID = "beb5483e-36e1-4688-b7f5-ea07361b26a8";
const DEFAULT_BATTERY_CHARACTERISTIC_UUID = "11111111-2222-3333-4444-555555555555";

async function getBleManager(): Promise<any | null> {
  if (manager) return manager;
  try {
    const mod = await import('react-native-ble-plx');
    const BleManagerCtor = (mod as any)?.BleManager;
    if (!BleManagerCtor) throw new Error('BleManager not available');
    manager = new BleManagerCtor();
    return manager;
  } catch {
    console.warn('[BLE] react-native-ble-plx is not installed. BLE is disabled.');
    ToastAndroid.show('BLE functionality is unavailable. Please install react-native-ble-plx.', ToastAndroid.LONG);
    return null;
  }
}

export async function isBleAvailable(): Promise<boolean> {
  return !!(await getBleManager());
}

export function setBleCallbacks(newCallbacks: BLEServiceCallbacks): void {
  callbacks = { ...callbacks, ...newCallbacks };
}

function decodeBase64ToAscii(value?: string): string {
  if (!value) return '';
  try {
    // @ts-ignore
    if (global && typeof global.atob === 'function') {
      // @ts-ignore
      return global.atob(value);
    }
  } catch {}
  // Minimal fast-path for common '1'/'0'
  if (value === 'MQ==') return '1';
  if (value === 'MA==') return '0';
  return '';
}

function decodeBase64ToBatteryLevel(value?: string): number | null {
  if (!value) return null;
  try {
    // @ts-ignore
    if (global && typeof global.atob === 'function') {
      // @ts-ignore
      const decoded = global.atob(value);
      return parseInt(decoded) || null;
    }
  } catch {}
  return null;
}

export async function startBleSosListening(opts: BleOptions): Promise<void> {
  const ble = await getBleManager();
  if (!ble || scanning) return;
  scanning = true;

  // Cleanup any previous state
  await cleanupConnections();

  const serviceArray = [opts.serviceUUID];

  ble.startDeviceScan(serviceArray, null, async (error: any, device: any) => {
    if (error) {
      console.warn('[BLE] Scan error:', error?.message || error);
      return;
    }
    if (!device) return;

    const name: string | undefined = device.name || device.localName;
    if (opts.deviceNamePrefix && name && !name.startsWith(opts.deviceNamePrefix)) {
      return; // filter by name prefix if provided
    }

    // Notify about found device
    const bleDevice: BLEDevice = {
      id: device.id,
      name: name || null,
      isConnected: false,
      rssi: device.rssi || undefined,
      lastSeen: new Date().toISOString()
    };
    callbacks.onDeviceFound?.(bleDevice);

    try {
      // Found a matching device; stop scanning and connect
      ble.stopDeviceScan();
      scanning = false;

      const connected = await device.connect();
      connectedDevice = connected;
      await connected.discoverAllServicesAndCharacteristics();

      // Setup disconnect handler
      connected.onDisconnected((error: any, disconnectedDevice: any) => {
        console.log('[BLE] Device disconnected:', disconnectedDevice?.name);
        handleDisconnection();
      });

      // Monitor SOS characteristic
      characteristicSubscription = connected.monitorCharacteristicForService(
        opts.serviceUUID,
        opts.characteristicUUID,
        (charError: any, characteristic: any) => {
          if (charError) {
            console.warn('[BLE] SOS Characteristic error:', charError?.message || charError);
            return;
          }
          const val = decodeBase64ToAscii(characteristic?.value);
          if (val === '1') {
            try {
              opts.onTrigger();
              callbacks.onSosTriggered?.();
            } catch (e) {
              console.warn('[BLE] onTrigger handler error:', e);
            }
          }
        }
      );

      // Monitor battery characteristic if available
      if (opts.batteryCharacteristicUUID) {
        try {
          batterySubscription = connected.monitorCharacteristicForService(
            opts.serviceUUID,
            opts.batteryCharacteristicUUID,
            (batteryError: any, characteristic: any) => {
              if (batteryError) {
                console.warn('[BLE] Battery characteristic error:', batteryError?.message || batteryError);
                return;
              }
              const batteryLevel = decodeBase64ToBatteryLevel(characteristic?.value);
              if (batteryLevel !== null) {
                callbacks.onBatteryUpdate?.(batteryLevel);
              }
            }
          );
        } catch (e) {
          console.warn('[BLE] Battery monitoring not available');
        }
      }

      // Start periodic battery checks if no subscription available
      if (!opts.batteryCharacteristicUUID) {
        startBatteryMonitoring(connected, opts.serviceUUID);
      }

      // Save connected device
      await saveConnectedDevice(bleDevice);

      // Notify connection
      const connectedBleDevice: BLEDevice = {
        ...bleDevice,
        isConnected: true
      };
      callbacks.onDeviceConnected?.(connectedBleDevice);
      callbacks.onConnectionStateChange?.(true);

      console.log('[BLE] Successfully connected to device:', name);

    } catch (e) {
      console.warn('[BLE] Connection/monitor error:', e);
      handleDisconnection();
    }
  });

  // Safety stop after 30s if nothing found
  stopScanTimeout = setTimeout(() => {
    try { ble.stopDeviceScan(); } catch {}
    scanning = false;
  }, 30000);
}

async function startBatteryMonitoring(device: any, serviceUUID: string): Promise<void> {
  // Check battery every 30 seconds
  batteryCheckInterval = setInterval(async () => {
    try {
      const characteristic = await device.readCharacteristicForService(
        serviceUUID,
        DEFAULT_BATTERY_CHARACTERISTIC_UUID
      );
      
      if (characteristic.value) {
        const batteryLevel = decodeBase64ToBatteryLevel(characteristic.value);
        if (batteryLevel !== null) {
          callbacks.onBatteryUpdate?.(batteryLevel);
        }
      }
    } catch (error) {
      console.warn('[BLE] Failed to read battery level:', error);
    }
  }, 30000);
}

async function cleanupConnections(): Promise<void> {
  if (characteristicSubscription) {
    try { characteristicSubscription.remove(); } catch {}
    characteristicSubscription = null;
  }
  if (batterySubscription) {
    try { batterySubscription.remove(); } catch {}
    batterySubscription = null;
  }
  if (batteryCheckInterval) {
    clearInterval(batteryCheckInterval);
    batteryCheckInterval = null;
  }
  if (connectedDevice) {
    try { await connectedDevice.cancelConnection(); } catch {}
    connectedDevice = null;
  }
}

function handleDisconnection(): void {
  const deviceInfo = getConnectedDeviceInfo();
  
  cleanupConnections();
  callbacks.onDeviceDisconnected?.(deviceInfo);
  callbacks.onConnectionStateChange?.(false);
}

export async function connectToDevice(deviceId: string): Promise<boolean> {
  const ble = await getBleManager();
  if (!ble) return false;

  try {
    // Stop any current scanning
    if (scanning) {
      ble.stopDeviceScan();
      scanning = false;
    }

    // Cleanup previous connections
    await cleanupConnections();

    // Connect to specific device
    const device = await ble.connectToDevice(deviceId);
    connectedDevice = device;
    
    await device.discoverAllServicesAndCharacteristics();

    // Setup disconnect handler
    device.onDisconnected((error: any, disconnectedDevice: any) => {
      console.log('[BLE] Device disconnected:', disconnectedDevice?.name);
      handleDisconnection();
    });

    const bleDevice: BLEDevice = {
      id: device.id,
      name: device.name || device.localName || null,
      isConnected: true
    };

    await saveConnectedDevice(bleDevice);
    callbacks.onDeviceConnected?.(bleDevice);
    callbacks.onConnectionStateChange?.(true);

    return true;
  } catch (error) {
    console.error('[BLE] Failed to connect to device:', error);
    return false;
  }
}

export async function disconnectDevice(): Promise<void> {
  if (!connectedDevice) return;

  try {
    console.log('[BLE] Disconnecting device:', connectedDevice.name);
    await connectedDevice.cancelConnection();
    handleDisconnection();
  } catch (error) {
    console.error('[BLE] Failed to disconnect device:', error);
    handleDisconnection();
  }
}

export async function unbindDevice(): Promise<void> {
  try {
    // Disconnect if connected
    if (connectedDevice) {
      await disconnectDevice();
    }

    // Remove from storage
    await AsyncStorage.removeItem('connected_ble_device');
    
    console.log('[BLE] Device unbound successfully');
  } catch (error) {
    console.error('[BLE] Failed to unbind device:', error);
    throw error;
  }
}

export function getConnectedDeviceInfo(): BLEDevice {
  if (!connectedDevice) {
    return {
      id: '',
      name: null,
      isConnected: false
    };
  }

  return {
    id: connectedDevice.id,
    name: connectedDevice.name || connectedDevice.localName || null,
    isConnected: true
  };
}

export function isDeviceConnected(): boolean {
  return connectedDevice !== null;
}

async function saveConnectedDevice(device: BLEDevice): Promise<void> {
  try {
    const deviceData = {
      ...device,
      connectedAt: new Date().toISOString()
    };
    await AsyncStorage.setItem('connected_ble_device', JSON.stringify(deviceData));
  } catch (error) {
    console.error('[BLE] Failed to save connected device:', error);
  }
}

export async function loadSavedDevice(): Promise<BLEDevice | null> {
  try {
    const savedDevice = await AsyncStorage.getItem('connected_ble_device');
    if (savedDevice) {
      const deviceData = JSON.parse(savedDevice);
      return {
        id: deviceData.id,
        name: deviceData.name,
        isConnected: false, // Will be updated when reconnection is attempted
        lastSeen: deviceData.connectedAt
      };
    }
    return null;
  } catch (error) {
    console.error('[BLE] Failed to load saved device:', error);
    return null;
  }
}

export async function scanForDevices(): Promise<void> {
  const ble = await getBleManager();
  if (!ble) return;

  // Use default service UUID for scanning
  const opts: BleOptions = {
    serviceUUID: DEFAULT_SERVICE_UUID,
    characteristicUUID: DEFAULT_SOS_CHARACTERISTIC_UUID,
    batteryCharacteristicUUID: DEFAULT_BATTERY_CHARACTERISTIC_UUID,
    deviceNamePrefix: 'SafeConnect',
    onTrigger: () => {
      console.log('[BLE] SOS triggered during scan');
    }
  };

  await startBleSosListening(opts);
}

export async function stopBleSosListening(): Promise<void> {
  const ble = await getBleManager();
  if (!ble) return;
  
  try { ble.stopDeviceScan(); } catch {}
  scanning = false;
  
  if (stopScanTimeout) {
    clearTimeout(stopScanTimeout);
    stopScanTimeout = null;
  }
  
  await cleanupConnections();
}
