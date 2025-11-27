import { useTheme } from '@/contexts/ThemeContext';
import { contactsStorage } from '@/utils/contactsStorage';
import { Feather } from '@expo/vector-icons';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { useState } from 'react';
import { ActivityIndicator, Alert, ScrollView, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function AddContactScreen() {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [relation, setRelation] = useState('');
  const [saving, setSaving] = useState(false);

  const { theme, isDark } = useTheme();

  const handleSave = async () => {
    if (!name || !phone) {
      Alert.alert("Missing Info", "Please enter a name and phone number.");
      return;
    }
    
    try {
      setSaving(true);
      // Add contact to Firestore via storage
      const newContact = await contactsStorage.addContact({
        name: name.trim(),
        phone: phone.trim(),
        relation: relation.trim() || 'Other'
      });

      console.log("Saving Contact:", newContact);

      // Show success message and navigate back
      Alert.alert("Contact Added", `${newContact.name} has been added to your emergency contacts.`, [
        { text: "OK", onPress: () => router.back() }
      ]);
    } catch (e: any) {
      console.error('Failed to add contact', e);
      Alert.alert('Error', e?.message || 'Failed to add contact. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const handleImport = () => {
    // Future: Use expo-contacts here
    Alert.alert("Contacts Permission", "This would open your device contacts list.");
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
        <Text style={{ color: theme.colors.text, fontSize: 18, fontWeight: 'bold' }}>Add Contact</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView style={{ flex: 1, paddingHorizontal: 24 }}>
        
        {/* Import Button Card */}
        <TouchableOpacity 
          onPress={handleImport}
          activeOpacity={0.8}
          style={{ backgroundColor: theme.colors.card, padding: 20, borderRadius: 16, borderWidth: 1, borderColor: theme.colors.border, flexDirection: 'row', alignItems: 'center', marginBottom: 32 }}
        >
          <View style={{ width: 48, height: 48, backgroundColor: `${theme.colors.brand}20`, borderRadius: 24, justifyContent: 'center', alignItems: 'center', marginRight: 16 }}>
            <Feather name="user" size={24} color={theme.colors.brand} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={{ color: theme.colors.text, fontWeight: 'bold', fontSize: 18 }}>Import from Device</Text>
            <Text style={{ color: theme.colors.textMuted, fontSize: 14 }}>Quickly select from your address book</Text>
          </View>
        </TouchableOpacity>

        <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 24 }}>
          <View style={{ height: 1, flex: 1, backgroundColor: theme.colors.border }} />
          <Text style={{ color: theme.colors.textMuted, paddingHorizontal: 16, fontSize: 12, fontWeight: 'bold', textTransform: 'uppercase' }}>Or Enter Manually</Text>
          <View style={{ height: 1, flex: 1, backgroundColor: theme.colors.border }} />
        </View>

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
              <Text style={{ color: theme.colors.primary, fontSize: 18, fontWeight: 'bold', marginRight: 8 }}>Save Contact</Text>
              <Feather name="save" size={20} color={theme.colors.primary} strokeWidth={2.5} />
            </>
          )}
        </TouchableOpacity>
      </View>

    </SafeAreaView>
  );
}