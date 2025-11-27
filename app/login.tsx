import { AuthButton, AuthFooter, AuthHeader, AuthInput, PublicRoute, SocialAuthButton } from '@/components/auth';
import { useAuth } from '@/contexts/AuthContext';
import { useTheme } from '@/contexts/ThemeContext';
import { AuthStorage } from '@/utils/auth';
import { LoginFormData, showValidationErrors, validateLoginForm } from '@/utils/validation';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect, useState } from 'react';
import { Alert, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function LoginScreen() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberEmail, setRememberEmail] = useState(false);
  
  const { signIn, isLoading, clearError } = useAuth();
  const { theme, isDark } = useTheme();

  // Load remembered email on mount
  useEffect(() => {
    loadRememberedEmail();
  }, []);

  const loadRememberedEmail = async () => {
    try {
      const rememberedEmail = await AuthStorage.getRememberedEmail();
      if (rememberedEmail) {
        setEmail(rememberedEmail);
        setRememberEmail(true);
      }
    } catch {
      // Silently handle storage error
    }
  };

  const handleLogin = async () => {
    try {
      // Clear any previous errors
      clearError();

      // Validate inputs using Zod
      const formData: Partial<LoginFormData> = {
        email,
        password
      };

      const validation = validateLoginForm(formData);
      
      if (!validation.success) {
        showValidationErrors(validation.errors!, 'Please Fix These Issues');
        return;
      }

      // Remember email if checked
      if (rememberEmail) {
        await AuthStorage.rememberEmail(email.trim());
      } else {
        await AuthStorage.forgetEmail();
      }

      // Attempt sign in
      await signIn(email.trim(), password);
      
      // Success - navigation handled by auth state change
      
    } catch (error: any) {
      // Handle specific errors with user-friendly messages
      if (error?.code === 'auth/network-request-failed') {
        Alert.alert(
          'Connection Problem', 
          'Please check your internet connection and try again.'
        );
      } else if (error?.code === 'auth/user-not-found') {
        Alert.alert(
          'Account Not Found',
          'No account found with this email address. Would you like to create a new account?',
          [
            { text: 'Cancel', style: 'cancel' },
            { text: 'Sign Up', onPress: () => router.replace('/signup') }
          ]
        );
      } else if (error?.code === 'auth/wrong-password' || error?.code === 'auth/invalid-credential') {
        Alert.alert(
          'Incorrect Password',
          'The password you entered is incorrect. Please try again or reset your password.',
          [
            { text: 'Try Again', style: 'cancel' },
            { text: 'Reset Password', onPress: () => router.push('/forgot-password') }
          ]
        );
      } else if (error?.code === 'auth/invalid-email') {
        Alert.alert('Invalid Email', 'Please enter a valid email address.');
      } else if (error?.code === 'auth/too-many-requests') {
        Alert.alert(
          'Too Many Attempts',
          'Too many failed login attempts. Please wait a few minutes before trying again.'
        );
      } else {
        Alert.alert(
          'Login Failed',
          'Unable to sign in. Please check your credentials and try again.'
        );
      }
    }
  };

  const handleGoogleLogin = () => {
    Alert.alert('Coming Soon', 'Google authentication will be implemented in the next update');
    // TODO: Implement Google authentication
  };

  return (
    <PublicRoute>
      <SafeAreaView style={{ flex: 1, backgroundColor: theme.colors.background }}>
        <StatusBar style={isDark ? "light" : "dark"} />
        
        <View style={{ flex: 1, paddingHorizontal: 24, paddingTop: 16 }}>
        <AuthHeader
          title="Welcome back"
          subtitle="Sign in to continue to SafeConnect"
          showBackButton={true}
          onBack={() => router.back()}
        />

        {/* Form */}
        <View style={{ marginBottom: 24 }}>
          <AuthInput
            iconName="mail"
            placeholder="Email Address"
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            autoCapitalize="none"
          />
          
          <AuthInput
            iconName="lock"
            placeholder="Password"
            value={password}
            onChangeText={setPassword}
            secureTextEntry
          />

          {/* Remember Email & Forgot Password */}
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 8 }}>
            <TouchableOpacity 
              style={{ flexDirection: 'row', alignItems: 'center' }}
              onPress={() => setRememberEmail(!rememberEmail)}
            >
              <View style={{
                width: 20,
                height: 20,
                borderRadius: 4,
                borderWidth: 2,
                borderColor: rememberEmail ? theme.colors.brand : theme.colors.border,
                backgroundColor: rememberEmail ? theme.colors.brand : 'transparent',
                justifyContent: 'center',
                alignItems: 'center',
                marginRight: 8
              }}>
                {rememberEmail && <Text style={{ color: theme.colors.primary, fontSize: 12, fontWeight: 'bold' }}>✓</Text>}
              </View>
              <Text style={{ color: theme.colors.textMuted, fontSize: 14 }}>Remember email</Text>
            </TouchableOpacity>

            <TouchableOpacity onPress={() => router.push('/forgot-password')}>
              <Text style={{ color: theme.colors.brand, fontSize: 14, fontWeight: '600' }}>
                Forgot Password?
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Login Button */}
        <AuthButton
          title="Sign In"
          onPress={handleLogin}
          loading={isLoading}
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
          onPress={handleGoogleLogin}
        />

        {/* Footer */}
        <AuthFooter
          text="Don't have an account?"
          linkText="Sign Up"
          onLinkPress={() => router.push('/signup')}
        />
      </View>
    </SafeAreaView>
    </PublicRoute>
  );
}
