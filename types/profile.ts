export interface SettingsItemProps {
  iconName: string;
  iconFamily?: 'feather' | 'material';
  label: string;
  subLabel?: string;
  onPress?: () => void;
  isDestructive?: boolean;
  showSwitch?: boolean;
  switchValue?: boolean;
  onSwitchChange?: (value: boolean) => void;
}

export interface DeviceStatus {
  id?: string;
  name: string;
  isConnected: boolean;
  batteryLevel?: number;
  rssi?: number;
  lastSeen?: string;
  isScanning?: boolean;
}

export interface UserProfile {
  name: string;
  email: string;
  isPremium?: boolean;
}
