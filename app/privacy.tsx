import { Feather } from '@expo/vector-icons';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React from 'react';
import { ScrollView, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AppInfo, PrivacyPolicyContent } from '../constants/AppTexts';

export default function PrivacyPolicyScreen() {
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
        <Text className="text-white text-xl font-bold">Privacy Policy</Text>
      </View>

      <ScrollView contentContainerStyle={{ padding: 24, paddingBottom: 40 }} className="flex-1">
        
        <View className="flex-row items-center mb-6">
          <Feather name="shield" size={24} color="#38bdf8" />
          <Text className="text-brand font-bold text-lg ml-3">Your Data is Secure</Text>
        </View>

        {/* Content mapped from AppTexts.ts */}
        {PrivacyPolicyContent.map((section, index) => (
          <View key={index} className="mb-8">
            <Text className="text-white text-xl font-bold mb-2">
              {section.title}
            </Text>
            <Text className="text-slate-400 text-base leading-6">
              {section.content}
            </Text>
          </View>
        ))}

        <Text className="text-slate-500 text-sm italic mt-4 text-center">
          Last Updated: {AppInfo.lastUpdate}
        </Text>

      </ScrollView>
    </SafeAreaView>
  );
}