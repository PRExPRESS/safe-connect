import { Feather } from '@expo/vector-icons';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { useState } from 'react';
import { FlatList, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

// Types of notifications based on Thesis Requirements
type NotificationType = 'SOS' | 'HARDWARE' | 'SAFETY' | 'INFO';

interface NotificationItem {
  id: string;
  type: NotificationType;
  title: string;
  message: string;
  time: string;
  read: boolean;
}

// Dummy Data mimicking real scenarios described in the thesis
const MOCK_NOTIFICATIONS: NotificationItem[] = [
  {
    id: '1',
    type: 'HARDWARE',
    title: 'Wristband Disconnected',
    message: 'Connection to your ESP32 Safety Band was lost. Please reconnect.',
    time: '2 mins ago',
    read: false,
  },
  {
    id: '2',
    type: 'SOS',
    title: 'Emergency Alert Sent',
    message: 'Your location was successfully sent to 3 contacts via SMS (Offline Mode).',
    time: '1 hr ago',
    read: false,
  },
  {
    id: '3',
    type: 'SAFETY',
    title: 'High Risk Zone Detected',
    message: 'You are approaching an area with reported poor lighting. Suggested alternate route available.',
    time: 'Yesterday',
    read: true,
  },
  {
    id: '4',
    type: 'INFO',
    title: 'Rate Your Journey',
    message: 'You arrived at "Home". How safe did you feel on this route?',
    time: 'Yesterday',
    read: true,
  },
  {
    id: '5',
    type: 'HARDWARE',
    title: 'Low Battery',
    message: 'Wristband battery is below 15%. Please charge soon.',
    time: '2 days ago',
    read: true,
  },
];

export default function NotificationsScreen() {
  const [notifications, setNotifications] = useState(MOCK_NOTIFICATIONS);

  const getIcon = (type: NotificationType) => {
    switch (type) {
      case 'SOS': return { icon: 'check-circle', color: '#38bdf8', bg: 'bg-brand/10', border: 'border-brand' };
      case 'HARDWARE': return { icon: 'wifi-off', color: '#ef4444', bg: 'bg-rose-500/10', border: 'border-rose-500' };
      case 'SAFETY': return { icon: 'alert-triangle', color: '#f59e0b', bg: 'bg-amber-500/10', border: 'border-amber-500' };
      default: return { icon: 'map-pin', color: '#3b82f6', bg: 'bg-blue-500/10', border: 'border-blue-500' };
    }
  };

  const markAllRead = () => {
    setNotifications(prev => prev.map(n => ({ ...n, read: true })));
  };

  return (
    <SafeAreaView className="flex-1 bg-primary">
      <StatusBar style="light" />

      {/* Header */}
      <View className="px-6 pt-4 pb-6 border-b border-card flex-row items-center justify-between">
        <View className="flex-row items-center">
          <TouchableOpacity 
            onPress={() => router.back()}
            className="w-10 h-10 bg-card rounded-full justify-center items-center border border-slate-700 mr-4"
          >
            <Feather name="arrow-left" size={20} color="#94a3b8" />
          </TouchableOpacity>
          <Text className="text-white text-xl font-bold">Notifications</Text>
        </View>
        
        <TouchableOpacity onPress={markAllRead}>
          <Text className="text-brand font-semibold text-sm">Mark all read</Text>
        </TouchableOpacity>
      </View>

      {/* List */}
      <FlatList
        data={notifications}
        keyExtractor={item => item.id}
        contentContainerStyle={{ padding: 24 }}
        ListEmptyComponent={() => (
          <View className="items-center justify-center mt-20 opacity-50">
            <Feather name="bell" size={48} color="#94a3b8" />
            <Text className="text-slate-400 mt-4 text-base">No notifications yet</Text>
          </View>
        )}
        renderItem={({ item }) => {
          const style = getIcon(item.type);

          return (
            <TouchableOpacity 
              activeOpacity={0.9}
              className={`mb-4 bg-card rounded-2xl border border-slate-700 p-4 flex-row items-start shadow-sm ${item.read ? 'opacity-60' : 'opacity-100'}`}
            >
              {/* Colored Left Indicator for Priority */}
              <View className={`absolute left-0 top-4 bottom-4 w-1 rounded-r-full ${style.bg.replace('/10', '')}`} />

              {/* Icon Box */}
              <View className={`w-10 h-10 ${style.bg} rounded-full justify-center items-center mr-4 mt-1`}>
                <Feather name={style.icon as any} size={20} color={style.color} />
              </View>

              {/* Content */}
              <View className="flex-1">
                <View className="flex-row justify-between items-center mb-1">
                  <Text className="text-white font-bold text-base flex-1 mr-2" numberOfLines={1}>
                    {item.title}
                  </Text>
                  <Text className="text-slate-500 text-xs font-medium">{item.time}</Text>
                </View>
                <Text className="text-slate-400 text-sm leading-5">
                  {item.message}
                </Text>
              </View>

              {/* Unread Dot */}
              {!item.read && (
                <View className="w-2 h-2 bg-brand rounded-full absolute top-4 right-4" />
              )}
            </TouchableOpacity>
          );
        }}
      />
    </SafeAreaView>
  );
}