declare module 'react-native-ble-plx' {
  export class BleManager {
    constructor(): void;
    startDeviceScan(
      uuids: string[] | null,
      options: any | null,
      listener: (error: any, device: any) => void
    ): void;
    stopDeviceScan(): void;
  }
}
