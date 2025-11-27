import { useTheme } from '@/contexts/ThemeContext';
import { Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React from 'react';
import { FlatList, Linking, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

// Official Sri Lanka Numbers (Based on your Thesis/Image)
const EMERGENCY_NUMBERS = [
  { 
    id: '1', 
    name: 'Police Emergency', 
    number: '119', 
    iconName: 'shield-account', 
    iconFamily: 'material' as const, 
    color: 'bg-blue-500' 
  },
  { 
    id: '2', 
    name: 'Medical / Ambulance', 
    number: '1990', 
    subLabel: '(Suwaseriya)', 
    iconName: 'heart-pulse', 
    iconFamily: 'material' as const, 
    color: 'bg-rose-500' 
  },
  { 
    id: '3', 
    name: 'Fire & Rescue', 
    number: '110', 
    iconName: 'fire', 
    iconFamily: 'material' as const, 
    color: 'bg-orange-500' 
  },
  { 
    id: '4', 
    name: 'Women\'s Help Line', 
    number: '1938', 
    iconName: 'shield-alert', 
    iconFamily: 'material' as const, 
    color: 'bg-purple-500' 
  },
  { 
    id: '5', 
    name: 'Childline', 
    number: '1929', 
    iconName: 'baby-face', 
    iconFamily: 'material' as const, 
    color: 'bg-pink-500' 
  },
  { 
    id: '6', 
    name: 'Disaster Management', 
    number: '117', 
    iconName: 'alert', 
    iconFamily: 'material' as const, 
    color: 'bg-amber-500' 
  },
];

// Helper function to get emergency service colors
const getEmergencyColor = (colorClass: string) => {
  switch (colorClass) {
    case 'bg-blue-500': return '#3b82f6';
    case 'bg-rose-500': return '#f43f5e';
    case 'bg-orange-500': return '#f97316';
    case 'bg-purple-500': return '#a855f7';
    case 'bg-pink-500': return '#ec4899';
    case 'bg-amber-500': return '#f59e0b';
    default: return '#3b82f6';
  }
};

export default function EmergencyDirectoryScreen() {
  const { theme, isDark } = useTheme();

  const handleCall = (number: string) => {
    Linking.openURL(`tel:${number}`);
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: theme.colors.background }}>
      <StatusBar style={isDark ? 'light' : 'dark'} />

      {/* Header */}
      <View style={{ 
        paddingHorizontal: 24, 
        paddingTop: 16, 
        paddingBottom: 16, 
        borderBottomWidth: 1, 
        borderBottomColor: theme.colors.border, 
        flexDirection: 'row', 
        alignItems: 'center' 
      }}>
        <TouchableOpacity 
          onPress={() => router.back()}
          style={{ 
            width: 40, 
            height: 40, 
            backgroundColor: theme.colors.card, 
            borderRadius: 20, 
            justifyContent: 'center', 
            alignItems: 'center', 
            borderWidth: 1, 
            borderColor: theme.colors.border, 
            marginRight: 16 
          }}
        >
          <Feather name="arrow-left" size={20} color={theme.colors.textMuted} />
        </TouchableOpacity>
        <View>
          <Text style={{ 
            color: theme.colors.brand, 
            fontWeight: 'bold', 
            fontSize: 12, 
            textTransform: 'uppercase', 
            letterSpacing: 2 
          }}>
            Public Services
          </Text>
          <Text style={{ color: theme.colors.text, fontSize: 20, fontWeight: 'bold' }}>
            Emergency Directory
          </Text>
        </View>
      </View>

      {/* List */}
      <FlatList
        data={EMERGENCY_NUMBERS}
        keyExtractor={item => item.id}
        contentContainerStyle={{ padding: 24 }}
        renderItem={({ item }) => (
          <TouchableOpacity 
            onPress={() => handleCall(item.number)}
            activeOpacity={0.9}
            style={{ 
              marginBottom: 16, 
              backgroundColor: theme.colors.card, 
              padding: 16, 
              borderRadius: 16, 
              borderWidth: 1, 
              borderColor: theme.colors.border, 
              flexDirection: 'row', 
              alignItems: 'center', 
              justifyContent: 'space-between' 
            }}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
              {/* Icon Box */}
              <View style={{ 
                width: 48, 
                height: 48, 
                backgroundColor: getEmergencyColor(item.color), 
                borderRadius: 12, 
                justifyContent: 'center', 
                alignItems: 'center', 
                marginRight: 16 
              }}>
                <MaterialCommunityIcons name={item.iconName as any} size={24} color="white" />
              </View>
              
              {/* Text Info */}
              <View>
                <Text style={{ color: theme.colors.text, fontSize: 18, fontWeight: 'bold' }}>{item.name}</Text>
                {item.subLabel && (
                  <Text style={{ color: theme.colors.textMuted, fontSize: 12 }}>{item.subLabel}</Text>
                )}
                <Text style={{ 
                  color: theme.colors.brand, 
                  fontSize: 16, 
                  fontWeight: 'bold', 
                  letterSpacing: 1, 
                  marginTop: 4 
                }}>
                  {item.number}
                </Text>
              </View>
            </View>

            {/* Call Icon */}
            <View style={{ 
              width: 40, 
              height: 40, 
              backgroundColor: theme.colors.background, 
              borderRadius: 20, 
              justifyContent: 'center', 
              alignItems: 'center' 
            }}>
              <Feather name="phone" size={20} color={theme.colors.safe} />
            </View>
          </TouchableOpacity>
        )}
      />
    </SafeAreaView>
  );
}