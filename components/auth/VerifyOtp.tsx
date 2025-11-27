import { Feather } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, ScrollView, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AuthHeader } from './AuthHeader';

interface Props { 
  email?: string;
  onBack?: () => void;
  onVerifySuccess?: () => void;
}

// Pure component unaware of navigation params; safe to use anywhere.
export function VerifyOtp({ email = 'your email', onBack, onVerifySuccess }: Props) {
  const [code, setCode] = useState('');
  const [timer, setTimer] = useState(60);
  const inputRef = useRef<TextInput>(null);

  useEffect(() => {
    const interval = setInterval(() => setTimer(prev => prev > 0 ? prev - 1 : 0), 1000);
    return () => clearInterval(interval);
  }, []);

  const handleVerify = useCallback(() => {
    if (code === '123456') {
      Alert.alert('Success', 'Password reset verified!', [
        { text: 'OK', onPress: onVerifySuccess }
      ]);
    } else {
      // You can add error UI here later
    }
  }, [code, onVerifySuccess]);

  useEffect(() => { if (code.length === 6) handleVerify(); }, [code, handleVerify]);

  const renderDigitBox = (index: number) => {
    const digit = code[index] || '';
    const isFocused = index === code.length;
    const boxStyle = `w-12 h-14 rounded-xl border-2 justify-center items-center bg-card ${
      isFocused ? 'border-brand shadow-lg shadow-brand/20' : digit ? 'border-slate-600' : 'border-slate-700'
    }`;
    return (
      <View key={`digit-${index}`} className={boxStyle} style={{ minWidth: 48, height: 56 }}>
        <Text className="text-white text-2xl font-bold">{digit}</Text>
      </View>
    );
  };

  return (
    <SafeAreaView className="flex-1 bg-primary">
      <StatusBar style="light" />
      <View className="flex-1 px-6 pt-4">
        <AuthHeader
          title="Verify Code"
          subtitle={`We sent a code to ${email}`}
          showBackButton
          onBack={onBack}
        />
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} className="flex-1">
          <ScrollView contentContainerStyle={{ paddingBottom: 40 }} showsVerticalScrollIndicator={false}>
            <View className="items-center mb-8 mt-4">
              <View className="w-16 h-16 bg-brand/10 rounded-full justify-center items-center border border-brand/20 mb-4">
                <Feather name="check-circle" size={32} color="#38bdf8" />
              </View>
            </View>
            <View className="mb-8">
              <Text className="text-muted font-medium ml-1 mb-4">Enter verification code</Text>
              <View className="relative items-center">
                <TextInput
                  ref={inputRef}
                  value={code}
                  onChangeText={text => setCode(text.replace(/[^0-9]/g, '').slice(0, 6))}
                  keyboardType="number-pad"
                  returnKeyType="done"
                  textContentType="oneTimeCode"
                  className="absolute w-full h-14 opacity-0 z-20"
                  autoFocus
                  maxLength={6}
                  contextMenuHidden
                />
                <View className="flex-row justify-between w-full max-w-xs space-x-2">
                  {[0,1,2,3,4,5].map(renderDigitBox)}
                </View>
              </View>
            </View>
            <View className="items-center">
              {timer > 0 ? (
                <View className="flex-row items-center space-x-2">
                  <Feather name="clock" size={16} color="#64748b" />
                  <Text className="text-muted font-medium">Resend code in <Text className="text-brand">{timer}s</Text></Text>
                </View>
              ) : (
                <TouchableOpacity onPress={() => setTimer(60)}>
                  <Text className="text-white font-semibold text-base underline decoration-brand decoration-2 underline-offset-4">Resend Code</Text>
                </TouchableOpacity>
              )}
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </View>
    </SafeAreaView>
  );
}
