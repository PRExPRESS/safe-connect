import { ContactCard, ContactSearchBar, ContactsHeader, EmptyState, InfoBanner } from '@/components/contacts';
import { useTheme } from '@/contexts/ThemeContext';
import { Contact } from '@/types/contact';
import { contactsStorage } from '@/utils/contactsStorage';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect, useState } from 'react';
import { Alert, FlatList, Linking, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function ContactsScreen() {
  const { theme, isDark } = useTheme();
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [deletingId, setDeletingId] = useState<string | null>(null);

  // Load contacts on mount and subscribe to changes
  useEffect(() => {
    setContacts(contactsStorage.getContacts());
    
    const unsubscribe = contactsStorage.subscribe((updatedContacts) => {
      setContacts(updatedContacts);
    });

    return unsubscribe;
  }, []);

  const filteredContacts = contacts.filter(contact =>
    contact.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    contact.phone.includes(searchQuery)
  );

  const handleAddContact = () => {
    router.push('/add-contact');
  };

  const handleCall = (phone: string) => {
    Linking.openURL(`tel:${phone}`);
  };

  const handleDelete = (id: string, name: string) => {
    Alert.alert(
      "Remove Contact",
      `Remove ${name}? They will no longer receive your SOS alerts.`,
      [
        { text: "Cancel", style: "cancel" },
        { 
          text: "Remove", 
          style: "destructive", 
          onPress: async () => {
            try {
              setDeletingId(id);
              await contactsStorage.removeContact(id);
            } catch (e: any) {
              Alert.alert('Error', e?.message || 'Failed to remove contact.');
            } finally {
              setDeletingId((curr) => (curr === id ? null : curr));
            }
          }
        }
      ]
    );
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: theme.colors.background }}>
      <StatusBar style={isDark ? 'light' : 'dark'} />

      {/* Header Section */}
      <View style={{ paddingHorizontal: 24, paddingTop: 16, paddingBottom: 8, borderBottomWidth: 1, borderBottomColor: theme.colors.card, marginTop: 4 }}>
        <ContactsHeader onAddContact={handleAddContact} />
        <ContactSearchBar 
          value={searchQuery}
          onChangeText={setSearchQuery}
        />
      </View>

      {/* Contacts List */}
      <FlatList
        data={filteredContacts}
        keyExtractor={item => item.id}
        contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 22, paddingBottom: 50 }}
        ItemSeparatorComponent={() => <View style={{ height: 8 }} />}
        ListHeaderComponent={() => (
          <View className="mb-6">
            <InfoBanner 
              type="warning"
              icon="shield-check"
              message="These contacts will receive your location during SOS."
            />
          </View>
        )}
        renderItem={({ item }) => (
          <ContactCard
            contact={item}
            onCall={() => handleCall(item.phone)}
            onEdit={() => router.push({ pathname: '/edit-contact', params: { id: item.id } })}
            onDelete={() => handleDelete(item.id, item.name)}
            isDeleting={deletingId === item.id}
          />
        )}
        ListEmptyComponent={() => (
          <EmptyState
            icon="users"
            title="No contacts found"
            subtitle={searchQuery ? "Try a different search term" : "Tap the + button to add someone"}
          />
        )}
      />
    </SafeAreaView>
  );
}