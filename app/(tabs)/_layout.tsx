import { ProtectedRoute } from "@/components/auth";
import { useTheme } from "@/contexts/ThemeContext";
import { Feather, MaterialCommunityIcons } from "@expo/vector-icons";
import { Tabs } from "expo-router";
import React from "react";
import { SafeAreaProvider } from "react-native-safe-area-context";
import "../../global.css";

export default function TabLayout() {
  const { theme } = useTheme();
  
  return (
    <ProtectedRoute>
      <SafeAreaProvider>
        <Tabs
          screenOptions={{
            headerShown: false, // We will make our own custom glass headers
            tabBarStyle: {
              backgroundColor: theme.colors.background, // Dynamic background
              borderTopWidth: 0,
              height: 60,
              paddingBottom: 10,
            },
            tabBarActiveTintColor: theme.colors.brand, // Dynamic brand color
            tabBarInactiveTintColor: theme.colors.textMuted, // Dynamic muted text
            tabBarShowLabel: false, // Premium look: Icons only
          }}
        >
          <Tabs.Screen
            name="index"
            options={{
              title: "Home",
              tabBarIcon: ({ color }) => <MaterialCommunityIcons name="map" size={24} color={color} />,
            }}
          />
          <Tabs.Screen
            name="contacts"
            options={{
              title: "Contacts",
              tabBarIcon: ({ color }) => <Feather name="users" size={24} color={color} />,
            }}
          />
          <Tabs.Screen
            name="emergency-directory"
            options={{
              title: "Emergency",
              tabBarIcon: ({ color }) => <Feather name="phone-call" size={24} color={color} />,
            }}
          />
          <Tabs.Screen
            name="profile"
            options={{
              title: "Profile",
              tabBarIcon: ({ color }) => <Feather name="user" size={24} color={color} />,
            }}
          />
        </Tabs>
      </SafeAreaProvider>
    </ProtectedRoute>
  );
}
