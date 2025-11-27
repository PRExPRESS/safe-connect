import {
  DeviceScanModal,
  DeviceStatusCard,
  LogoutButton,
  ProfileHeader,
  SettingsItem,
  SettingsSection,
} from "@/components/profile";
import { useAuth } from "@/contexts/AuthContext";
import { useTheme } from "@/contexts/ThemeContext";
import { useBleDevice } from "@/hooks/useBleDevice";
import { UserProfile } from "@/types/profile";
import { router } from "expo-router";
import { StatusBar } from "expo-status-bar";
import React, { useState } from "react";
import { Alert, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export default function ProfileScreen() {
  const { user, signOut } = useAuth();
  const { isDark, toggleTheme, theme } = useTheme();
  const { 
    device, 
    isScanning, 
    foundDevices, 
    connectToFoundDevice, 
    toggleConnection, 
    unbindCurrentDevice, 
    startScan 
  } = useBleDevice();
  
  const [showScanModal, setShowScanModal] = useState(false);

  // Transform AuthUser to UserProfile
  const userProfile: UserProfile | null = user ? {
    name: user.displayName || user.email?.split('@')[0] || 'User',
    email: user.email || '',
    isPremium: false // TODO: Determine premium status from user data or database
  } : null;

  const handleToggleConnection = async (connected: boolean) => {
    if (connected && !device.isConnected && !device.id) {
      // Show scan modal if no device is paired
      setShowScanModal(true);
    } else {
      await toggleConnection(connected);
    }
  };

  const handleUnbind = async () => {
    await unbindCurrentDevice();
  };

  const handleConnectToDevice = async (deviceId: string) => {
    setShowScanModal(false);
    await connectToFoundDevice(deviceId);
  };

  const handleStartScan = async () => {
    await startScan();
  };

  const handleLogout = async () => {
    Alert.alert(
      "Log Out", 
      "Are you sure you want to log out?", 
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Log Out",
          style: "destructive",
          onPress: async () => {
            try {
              await signOut();
              router.replace("/login");
            } catch {
              Alert.alert(
                "Logout Failed",
                "Unable to log out. Please try again."
              );
            }
          },
        },
      ]
    );
  };

  // Show loading state while user data is loading
  if (!user || !userProfile) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: theme.colors.background }} edges={["top"]}>
        <StatusBar style={isDark ? "light" : "dark"} />
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
          <Text style={{ fontSize: 18, color: theme.colors.text }}>Loading profile...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: theme.colors.background }} edges={["top"]}>
      <StatusBar style={isDark ? "light" : "dark"} />

      <ScrollView contentContainerStyle={{ paddingBottom: 40 }}>
        {/* Profile Header */}
        <ProfileHeader user={userProfile} />

        {/* Device Status */}
        <DeviceStatusCard
          device={device}
          onToggleConnection={handleToggleConnection}
          onUnbind={handleUnbind}
        />

        {/* Settings Sections */}
        <View style={{ paddingHorizontal: 16 }}>
          <SettingsSection title="Preferences">
            <SettingsItem
              iconName="droplet"
              iconFamily="feather"
              label="Theme"
              subLabel={isDark ? "Dark Mode" : "Light Mode"}
              showSwitch
              switchValue={isDark}
              onSwitchChange={() => toggleTheme()}
            />

            <SettingsItem
              iconName="bell"
              iconFamily="feather"
              label="Notifications"
              subLabel="SOS Alerts & Updates"
              onPress={() => router.push('/notifications')}
            />
            <SettingsItem
              iconName="shield-check"
              iconFamily="material"
              label="Privacy & Security"
              onPress={() => router.push('/privacy')}
            />
          </SettingsSection>

          <SettingsSection title="Support">
            <SettingsItem
              iconName="help-circle"
              iconFamily="feather"
              label="Help & Support"
              onPress={() => {}}
            />
            <SettingsItem
              iconName="smartphone"
              iconFamily="feather"
              label="About SafeConnect"
              subLabel="v2.0.0 (Premium)"
              onPress={() => router.push('/about')}
            />
          </SettingsSection>

          {/* Logout */}
          <LogoutButton onLogout={handleLogout} />
        </View>
      </ScrollView>

      {/* Device Scan Modal */}
      <DeviceScanModal
        visible={showScanModal}
        isScanning={isScanning}
        foundDevices={foundDevices}
        onClose={() => setShowScanModal(false)}
        onConnectToDevice={handleConnectToDevice}
        onStartScan={handleStartScan}
      />
    </SafeAreaView>
  );
}
