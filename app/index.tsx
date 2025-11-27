import { PublicRoute } from '@/components/auth';
import { useTheme } from '@/contexts/ThemeContext';
import { Feather } from '@expo/vector-icons';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React from 'react';
import { Image, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function WelcomeScreen() {
  const { theme, isDark } = useTheme();

  const handleGetStarted = () => {
    // This will navigate to the login route
    router.push('/login'); 
  };

  return (
    <PublicRoute>
      <SafeAreaView style={{ flex: 1, backgroundColor: theme.colors.background }}>
        <StatusBar style={isDark ? "light" : "dark"} />

        {/* Top Section: Branding */}
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 24 }}>
          
          {/* Logo Container with Glow Effect */}
          <View style={{
            width: 128,
            height: 128,
            backgroundColor: theme.colors.card,
            borderRadius: 24,
            justifyContent: 'center',
            alignItems: 'center',
            marginBottom: 32,
            borderWidth: 1,
            borderColor: theme.colors.border,
            shadowColor: theme.colors.primary,
            shadowOffset: { width: 0, height: 8 },
            shadowOpacity: 0.1,
            shadowRadius: 16,
            elevation: 8
          }}>
            <Image 
              source={require('@/assets/images/SafeConnect_Logo.png')}
              style={{ width: 80, height: 80 }}
              resizeMode="contain"
            />
          </View>

          <Text style={{
            color: theme.colors.text,
            fontSize: 36,
            fontWeight: 'bold',
            textAlign: 'center',
            marginBottom: 8,
            letterSpacing: -0.5
          }}>
            SafeConnect
          </Text>
          
          <Text style={{
            color: theme.colors.textMuted,
            fontSize: 18,
            textAlign: 'center',
            fontWeight: '500',
            lineHeight: 24
          }}>
            Proactive safety for the modern world.
          </Text>
        </View>

        {/* Bottom Section: Actions */}
        <View style={{ paddingHorizontal: 24, marginBottom: 48 }}>
          
          {/* Primary Button - Sign Up */}
          <TouchableOpacity 
            onPress={() => router.push('/signup')}
            activeOpacity={0.8}
            style={{
              backgroundColor: theme.colors.brand,
              height: 56,
              borderRadius: 16,
              flexDirection: 'row',
              justifyContent: 'center',
              alignItems: 'center',
              marginBottom: 16,
              shadowColor: theme.colors.brand,
              shadowOffset: { width: 0, height: 4 },
              shadowOpacity: 0.2,
              shadowRadius: 8,
              elevation: 4
            }}
          >
            <Text style={{
              color: theme.colors.background,
              fontSize: 18,
              fontWeight: 'bold',
              marginRight: 8
            }}>
              Get Started
            </Text>
            <Feather name="arrow-right" size={20} color={theme.colors.background} />
          </TouchableOpacity>

          {/* Secondary Link - Login */}
          <TouchableOpacity 
            onPress={handleGetStarted}
            activeOpacity={0.7}
            style={{
              height: 56,
              borderRadius: 16,
              flexDirection: 'row',
              justifyContent: 'center',
              alignItems: 'center',
              borderWidth: 1,
              borderColor: theme.colors.border,
              backgroundColor: theme.colors.card
            }}
          >
            <Text style={{
              color: theme.colors.text,
              fontSize: 18,
              fontWeight: '600'
            }}>
              I already have an account
            </Text>
          </TouchableOpacity>

          <Text style={{
            color: theme.colors.textMuted,
            fontSize: 12,
            textAlign: 'center',
            marginTop: 24
          }}>
            By continuing, you agree to our Terms of Service & Privacy Policy.
          </Text>
        </View>
      </SafeAreaView>
    </PublicRoute>
  );
}