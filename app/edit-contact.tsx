import { useTheme } from '@/contexts/ThemeContext';
import type { Contact } from '@/types/contact';
import { contactsStorage } from '@/utils/contactsStorage';
import { Feather } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Alert, ScrollView, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function EditContactScreen() {
  const params = useLocalSearchParams<{ id?: string }>();
  const contactId = useMemo(() => (Array.isArray(params.id) ? params.id[0] : params.id) || '', [params.id]);

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [relation, setRelation] = useState('');
  const [saving, setSaving] = useState(false);

  const { theme, isDark } = useTheme();

  useEffect(() => {
    // Subscribe and prefill when contact available
    const unsub = contactsStorage.subscribe((list: Contact[]) => {
      if (!contactId) return;
      const found = list.find(c => c.id === contactId);
      if (found) {
        setName(found.name);
        setPhone(found.phone);
        setRelation(found.relation || 'Other');
      }
    });

    // Also try initial snapshot
    if (contactId) {
      const initial = contactsStorage.getContacts().find(c => c.id === contactId);
      if (initial) {
        setName(initial.name);
        setPhone(initial.phone);
        setRelation(initial.relation || 'Other');
      }
    }

    return unsub;
  }, [contactId]);

  const handleSave = async () => {
    if (!contactId) {
      Alert.alert('Error', 'Missing contact id.');
      return;
    }

    if (!name || !phone) {
      Alert.alert('Missing Info', 'Please enter a name and phone number.');
      return;
    }

    try {
      setSaving(true);
      await contactsStorage.updateContact(contactId, {
        name: name.trim(),
        phone: phone.trim(),
        relation: (relation || 'Other').trim(),
      });

      Alert.alert('Contact Updated', `${name} has been updated.`, [
        { text: 'OK', onPress: () => router.back() },
      ]);
    } catch (e: any) {
      console.error('Failed to update contact', e);
      Alert.alert('Error', e?.message || 'Failed to update contact. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: theme.colors.background }}>
      <StatusBar style={isDark ? "light" : "dark"} />

      {/* Header */}
      <View style={{ paddingHorizontal: 24, paddingTop: 16, paddingBottom: 24, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <TouchableOpacity 
          onPress={() => router.back()}
          style={{ width: 40, height: 40, backgroundColor: theme.colors.card, borderRadius: 20, justifyContent: 'center', alignItems: 'center', borderWidth: 1, borderColor: theme.colors.border }}
        >
          <Feather name="arrow-left" size={20} color={theme.colors.textMuted} />
        </TouchableOpacity>
        <Text style={{ color: theme.colors.text, fontSize: 18, fontWeight: 'bold' }}>Edit Contact</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView style={{ flex: 1, paddingHorizontal: 24 }}>
        {/* Form Fields */}
        <View>
          {/* Name */}
          <View style={{ marginBottom: 24 }}>
            <Text style={{ color: theme.colors.text, fontWeight: '500', marginLeft: 4, marginBottom: 8 }}>Full Name</Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: theme.colors.card, height: 56, borderRadius: 12, paddingHorizontal: 16, borderWidth: 1, borderColor: theme.colors.border }}>
              <Feather name="user" size={20} color={theme.colors.textMuted} />
              <TextInput 
                placeholder="e.g. Mom, John Doe"
                placeholderTextColor={theme.colors.textMuted}
                value={name}
                onChangeText={setName}
                style={{ flex: 1, color: theme.colors.text, marginLeft: 12, fontWeight: '500', fontSize: 16 }}
              />
            </View>
          </View>

          {/* Phone */}
          <View style={{ marginBottom: 24 }}>
            <Text style={{ color: theme.colors.text, fontWeight: '500', marginLeft: 4, marginBottom: 8 }}>Phone Number</Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: theme.colors.card, height: 56, borderRadius: 12, paddingHorizontal: 16, borderWidth: 1, borderColor: theme.colors.border }}>
              <Feather name="phone" size={20} color={theme.colors.textMuted} />
              <TextInput 
                placeholder="+94 77 123 4567"
                placeholderTextColor={theme.colors.textMuted}
                value={phone}
                onChangeText={setPhone}
                keyboardType="phone-pad"
                style={{ flex: 1, color: theme.colors.text, marginLeft: 12, fontWeight: '500', fontSize: 16 }}
              />
            </View>
          </View>

          {/* Relationship (Optional) */}
          <View>
            <Text style={{ color: theme.colors.text, fontWeight: '500', marginLeft: 4, marginBottom: 8 }}>Relationship (Optional)</Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: theme.colors.card, height: 56, borderRadius: 12, paddingHorizontal: 16, borderWidth: 1, borderColor: theme.colors.border }}>
              <Feather name="users" size={20} color={theme.colors.textMuted} />
              <TextInput 
                placeholder="e.g. Parent, Sibling, Friend"
                placeholderTextColor={theme.colors.textMuted}
                value={relation}
                onChangeText={setRelation}
                style={{ flex: 1, color: theme.colors.text, marginLeft: 12, fontWeight: '500', fontSize: 16 }}
              />
            </View>
          </View>
        </View>
      </ScrollView>

      {/* Floating Save Button */}
      <View style={{ padding: 24 }}>
        <TouchableOpacity 
          onPress={handleSave}
          activeOpacity={0.8}
          disabled={saving}
          style={{ 
            backgroundColor: theme.colors.brand, 
            height: 56, 
            borderRadius: 12, 
            flexDirection: 'row', 
            justifyContent: 'center', 
            alignItems: 'center',
            opacity: saving ? 0.7 : 1 
          }}
        >
          {saving ? (
            <ActivityIndicator color={theme.colors.primary} />
          ) : (
            <>
              <Text style={{ color: theme.colors.primary, fontSize: 18, fontWeight: 'bold', marginRight: 8 }}>Save Changes</Text>
              <Feather name="save" size={20} color={theme.colors.primary} strokeWidth={2.5} />
            </>
          )}
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}
