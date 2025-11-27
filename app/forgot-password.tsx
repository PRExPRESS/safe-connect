import { AuthButton, AuthHeader, AuthInput, PublicRoute } from '@/components/auth';
import { useAuth } from '@/contexts/AuthContext';
import { useTheme } from '@/contexts/ThemeContext';
import { ForgotPasswordFormData, showValidationErrors, validateForgotPasswordForm } from '@/utils/validation';
import { MaterialIcons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function ForgotPasswordScreen() {
  const [email, setEmail] = useState('');
  const [emailSent, setEmailSent] = useState(false);

  const { resetPassword, isLoading, clearError } = useAuth();
  const { theme, isDark } = useTheme();

  const handleRequestReset = async () => {
    try {
      // Clear any previous errors
      clearError();

      // Validate input using Zod
      const formData: Partial<ForgotPasswordFormData> = {
        email
      };

      const validation = validateForgotPasswordForm(formData);
      
      if (!validation.success) {
        showValidationErrors(validation.errors!, 'Please Fix These Issues');
        return;
      }

      // Send password reset email
      await resetPassword(email.trim());
      
      setEmailSent(true);
      
      Alert.alert(
        'Password Reset Email Sent! 📧',
        'Please check your email for instructions to reset your password. Don\'t forget to check your spam folder.',
        [
          {
            text: 'Back to Login',
            onPress: () => router.push('/login')
          }
        ]
      );
      
    } catch (error: any) {
      // Handle specific errors with user-friendly messages
      if (error?.code === 'auth/user-not-found') {
        Alert.alert(
          'Email Not Found',
          'No account found with this email address. Please check the email or create a new account.',
          [
            { text: 'Try Again', style: 'cancel' },
            { text: 'Sign Up', onPress: () => router.replace('/signup') }
          ]
        );
      } else if (error?.code === 'auth/invalid-email') {
        Alert.alert(
          'Invalid Email',
          'Please enter a valid email address.'
        );
      } else if (error?.code === 'auth/network-request-failed') {
        Alert.alert(
          'Connection Problem',
          'Please check your internet connection and try again.'
        );
      } else if (error?.code === 'auth/too-many-requests') {
        Alert.alert(
          'Too Many Requests',
          'Too many password reset attempts. Please wait a few minutes before trying again.'
        );
      } else {
        Alert.alert(
          'Reset Failed',
          'Unable to send password reset email. Please try again or contact support.'
        );
      }
    }
  };

  return (
    <PublicRoute>
      <SafeAreaView style={{ flex: 1, backgroundColor: theme.colors.background }}>
        <StatusBar style={isDark ? "light" : "dark"} />
        
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} className="flex-1">
        <ScrollView contentContainerStyle={{ padding: 24 }}>
          
          <AuthHeader
            title="Forgot Password?"
            subtitle={emailSent 
              ? "We've sent a password reset link to your email address."
              : "No worries! Enter your email address and we will send you a code to reset it."
            }
            showBackButton={true}
            onBack={() => router.back()}
          />

          <View className="items-center mb-8">
            <View className="w-20 h-20 bg-brand/10 rounded-full justify-center items-center border border-brand/20 mb-6">
              <MaterialIcons name={emailSent ? "mark-email-read" : "lock-reset"} size={40} color="#38bdf8" />
            </View>
          </View>

          {!emailSent && (
            <>
              <View className="mb-6">
                <AuthInput
                  iconName="mail"
                  placeholder="name@example.com"
                  value={email}
                  onChangeText={setEmail}
                  keyboardType="email-address"
                  autoCapitalize="none"
                />
              </View>

              <AuthButton
                title="Send Reset Link"
                onPress={handleRequestReset}
                loading={isLoading}
                icon="arrow-right"
              />
            </>
          )}

          {emailSent && (
            <View style={{
              backgroundColor: `${theme.colors.brand}20`,
              borderColor: `${theme.colors.brand}40`,
              borderWidth: 1,
              borderRadius: 12,
              padding: 16
            }}>
              <Text style={{
                color: theme.colors.brand,
                fontSize: 14,
                textAlign: 'center'
              }}>
                Password reset instructions have been sent to{'\n'}
                <Text style={{ fontWeight: '600' }}>{email}</Text>
              </Text>
            </View>
          )}

        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
    </PublicRoute>
  );
}