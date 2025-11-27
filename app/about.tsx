import { Feather } from '@expo/vector-icons';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React from 'react';
import { ScrollView, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AboutContent, AppInfo } from '../constants/AppTexts';

export default function AboutScreen() {
  
  const handleContact = () => {
    // Implement actual Linking.openURL(`mailto:${AppInfo.contactEmail}`) here later
    console.log(`Opening mail client for support: ${AppInfo.contactEmail}`);
  }
  
  return (
    <SafeAreaView className="flex-1 bg-primary">
      <StatusBar style="light" />

      {/* Header */}
      <View className="px-6 pt-4 pb-4 border-b border-card flex-row items-center">
        <TouchableOpacity 
          onPress={() => router.back()}
          className="w-10 h-10 bg-card rounded-full justify-center items-center border border-slate-700 mr-4"
        >
          <Feather name="arrow-left" size={20} color="#94a3b8" />
        </TouchableOpacity>
        <Text className="text-white text-xl font-bold">About SafeConnect</Text>
      </View>

      <ScrollView contentContainerStyle={{ padding: 24, paddingBottom: 40 }} className="flex-1">
        
        {/* App Logo & Version */}
        <View className="items-center mb-10 mt-4">
          <View className="w-20 h-20 bg-card rounded-2xl justify-center items-center mb-3 border border-slate-700">
            <Feather name="shield" size={40} color="#10b981" />
          </View>
          <Text className="text-white text-3xl font-bold">{AppInfo.appName}</Text>
          <Text className="text-slate-500 text-sm mt-1">{AppInfo.version}</Text>
        </View>

        {/* Content Sections mapped from AppTexts.ts */}
        {AboutContent.map((section, index) => (
          <View key={index} className="mb-8 p-4 bg-card/50 rounded-xl border border-slate-700">
            <Text className="text-brand text-lg font-bold mb-2">
              {section.title}
            </Text>
            <Text className="text-slate-300 text-base leading-6">
              {section.content}
            </Text>
          </View>
        ))}
        
        {/* Contact Button */}
        <View className="mt-4">
          <TouchableOpacity 
            onPress={handleContact}
            className="flex-row items-center justify-center bg-card py-4 rounded-xl border border-slate-700 mb-4"
          >
            <Feather name="mail" size={20} color="#cbd5e1" />
            <Text className="text-slate-200 font-bold text-base ml-2">Contact Support</Text>
          </TouchableOpacity>
        </View>

        {/* Footer */}
        <View className="items-center mt-6">
          <Text className="text-slate-500 text-xs">
            A Final Year Thesis Project by {AppInfo.developer}
          </Text>
          <View className="flex-row items-center mt-1">
            <Text className="text-slate-500 text-xs">
                Made with 
            </Text>
            <Feather name="heart" size={12} color="#ef4444" className="mx-1" />
            <Text className="text-slate-500 text-xs">
                in {AppInfo.year}
            </Text>
          </View>
        </View>

      </ScrollView>
    </SafeAreaView>
  );
}