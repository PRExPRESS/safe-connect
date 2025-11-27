import { AuthButton, AuthFooter, AuthHeader, AuthInput, PublicRoute, SocialAuthButton } from '@/components/auth';
import { useAuth } from '@/contexts/AuthContext';
import { useTheme } from '@/contexts/ThemeContext';
import { showValidationErrors, SignupFormData, validateSignupForm } from '@/utils/validation';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, ScrollView, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function SignupScreen() {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [acceptTerms, setAcceptTerms] = useState(false);

  const { signUp, isLoading, clearError } = useAuth();
  const { theme, isDark } = useTheme();

  const handleSignup = async () => {
    try {
      // Clear any previous errors
      clearError();

      // Validate all inputs using Zod
      const formData: Partial<SignupFormData> = {
        fullName,
        email,
        phone,
        password,
        confirmPassword,
        acceptTerms
      };

      const validation = validateSignupForm(formData);
      
      if (!validation.success) {
        showValidationErrors(validation.errors!, 'Please Fix These Issues');
        return;
      }

      // Parse name into first and last
      const nameParts = fullName.trim().split(' ');
      const firstName = nameParts[0] || '';
      const lastName = nameParts.slice(1).join(' ') || '';

      // Create user profile data
      const userProfile = {
        firstName,
        lastName,
        email: email.trim().toLowerCase(),
        displayName: fullName.trim(),
        phoneNumber: phone.trim() || null,
        profileImageUrl: null,
        emergencyContacts: [],
        settings: {
          notifications: true,
          locationSharing: true,
          emergencyMode: false
        }
      };

      // Attempt sign up
      await signUp(email.trim(), password, userProfile);
      
      // Success - show verification message
      Alert.alert(
        'Account Created Successfully! 🎉',
        'Your account has been created. Please check your email for a verification link, then you can sign in.',
        [
          {
            text: 'Sign In Now',
            onPress: () => router.replace('/login')
          }
        ]
      );
      
    } catch (error: any) {
      // Handle specific errors with user-friendly messages
      if (error?.code === 'auth/email-already-in-use') {
        Alert.alert(
          'Account Already Exists',
          'An account with this email address already exists. Would you like to sign in instead?',
          [
            { text: 'Cancel', style: 'cancel' },
            { text: 'Sign In', onPress: () => router.replace('/login') }
          ]
        );
      } else if (error?.code === 'auth/network-request-failed') {
        Alert.alert(
          'Connection Problem',
          'Please check your internet connection and try again.'
        );
      } else if (error?.code === 'auth/weak-password') {
        Alert.alert(
          'Weak Password',
          'Please choose a stronger password with at least 8 characters, including uppercase, lowercase, numbers, and special characters.'
        );
      } else if (error?.code === 'auth/invalid-email') {
        Alert.alert(
          'Invalid Email',
          'Please enter a valid email address.'
        );
      } else if (error?.code === 'auth/operation-not-allowed') {
        Alert.alert(
          'Account Creation Disabled',
          'Account creation is currently disabled. Please contact support.'
        );
      } else {
        Alert.alert(
          'Account Creation Failed',
          'Unable to create your account. Please try again or contact support if the problem persists.'
        );
      }
    }
  };

  const handleGoogleSignup = () => {
    Alert.alert('Coming Soon', 'Google authentication will be implemented in the next update');
    // TODO: Implement Google authentication
  };

  return (
    <PublicRoute>
      <SafeAreaView style={{ flex: 1, backgroundColor: theme.colors.background }}>
        <StatusBar style={isDark ? "light" : "dark"} />
        
        <KeyboardAvoidingView 
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={{ flex: 1 }}
        >
        <ScrollView 
          contentContainerStyle={{ paddingBottom: 40, paddingHorizontal: 24, paddingTop: 16 }} 
          showsVerticalScrollIndicator={false}
        >
          <AuthHeader
            badge="New Account"
            title="Join SafeConnect"
            subtitle="Create your profile to start building your safety circle."
            showBackButton={true}
            onBack={() => router.back()}
          />

          {/* Form */}
          <View style={{ marginBottom: 24 }}>
            <AuthInput
              iconName="user"
              placeholder="Full Name"
              value={fullName}
              onChangeText={setFullName}
            />
            
            <AuthInput
              iconName="mail"
              placeholder="Email Address"
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
            />
            
            <AuthInput
              iconName="phone"
              placeholder="Phone Number (Optional)"
              value={phone}
              onChangeText={setPhone}
              keyboardType="phone-pad"
            />
            
            <AuthInput
              iconName="lock"
              placeholder="Password"
              value={password}
              onChangeText={setPassword}
              secureTextEntry
            />

            <AuthInput
              iconName="lock"
              placeholder="Confirm Password"
              value={confirmPassword}
              onChangeText={setConfirmPassword}
              secureTextEntry
            />

            {/* Password Requirements */}
            <View style={{ backgroundColor: `${theme.colors.card}80`, borderRadius: 12, padding: 16, marginTop: 8 }}>
              <Text style={{ color: theme.colors.text, fontSize: 12, fontWeight: '600', marginBottom: 8 }}>Password Requirements:</Text>
              <Text style={{ color: theme.colors.textMuted, fontSize: 12 }}>• At least 8 characters long</Text>
              <Text style={{ color: theme.colors.textMuted, fontSize: 12 }}>• Include uppercase and lowercase letters</Text>
              <Text style={{ color: theme.colors.textMuted, fontSize: 12 }}>• Include at least one number</Text>
              <Text style={{ color: theme.colors.textMuted, fontSize: 12 }}>• Include at least one special character</Text>
            </View>

            {/* Terms Acceptance */}
            <TouchableOpacity 
              style={{ flexDirection: 'row', alignItems: 'center', marginTop: 16 }}
              onPress={() => setAcceptTerms(!acceptTerms)}
            >
              <View style={{
                width: 20,
                height: 20,
                borderRadius: 4,
                borderWidth: 2,
                borderColor: acceptTerms ? theme.colors.brand : theme.colors.border,
                backgroundColor: acceptTerms ? theme.colors.brand : 'transparent',
                justifyContent: 'center',
                alignItems: 'center',
                marginRight: 12
              }}>
                {acceptTerms && <Text style={{ color: theme.colors.primary, fontSize: 12, fontWeight: 'bold' }}>✓</Text>}
              </View>
              <Text style={{ color: theme.colors.textMuted, fontSize: 14, flex: 1 }}>
                I agree to the{' '}
                <Text style={{ color: theme.colors.brand, fontWeight: '600' }}>Terms of Service</Text>
                {' '}and{' '}
                <Text style={{ color: theme.colors.brand, fontWeight: '600' }}>Privacy Policy</Text>
              </Text>
            </TouchableOpacity>
          </View>

          {/* Signup Button */}
          <AuthButton
            title="Create Account"
            onPress={handleSignup}
            loading={isLoading}
            icon="arrow-right"
          />

          {/* Divider */}
          <View style={{ flexDirection: 'row', alignItems: 'center', marginVertical: 24 }}>
            <View style={{ flex: 1, height: 1, backgroundColor: theme.colors.border }} />
            <Text style={{ color: theme.colors.textMuted, fontSize: 14, paddingHorizontal: 16 }}>or continue with</Text>
            <View style={{ flex: 1, height: 1, backgroundColor: theme.colors.border }} />
          </View>

          {/* Google SSO */}
          <SocialAuthButton
            provider="google"
            onPress={handleGoogleSignup}
          />

          {/* Footer */}
          <AuthFooter
            text="Already have an account?"
            linkText="Sign In"
            onLinkPress={() => router.push('/login')}
          />
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
    </PublicRoute>
  );
}