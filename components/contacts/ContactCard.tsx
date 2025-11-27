import { useTheme } from '@/contexts/ThemeContext';
import { Contact } from '@/types/contact';
import { Feather } from '@expo/vector-icons';
import React from 'react';
import { ActivityIndicator, Text, TouchableOpacity, View } from 'react-native';

interface ContactCardProps {
  contact: Contact;
  onCall: () => void;
  onDelete: () => void;
  onEdit?: () => void;
  isDeleting?: boolean;
}

/**
 * ContactCard Component
 * Individual contact item with actions
 */
export const ContactCard: React.FC<ContactCardProps> = ({
  contact,
  onCall,
  onDelete,
  onEdit,
  isDeleting,
}) => {
  const { theme } = useTheme();
  
  return (
    <View style={{ 
      backgroundColor: theme.colors.card, 
      borderRadius: 12, 
      padding: 12, 
      borderWidth: 1, 
      borderColor: theme.colors.border, 
      flexDirection: 'row', 
      alignItems: 'center' 
    }}>
      {/* Avatar */}
      <View style={{ 
        width: 44, 
        height: 44, 
        backgroundColor: theme.colors.brand, 
        borderRadius: 22, 
        justifyContent: 'center', 
        alignItems: 'center' 
      }}>
        <Text style={{ color: theme.colors.primary, fontSize: 16, fontWeight: 'bold' }}>
          {contact.name.charAt(0).toUpperCase()}
        </Text>
      </View>

      {/* Contact Info */}
      <View style={{ flex: 1, marginLeft: 12 }}>
        <Text style={{ color: theme.colors.text, fontSize: 16, fontWeight: '600' }}>
          {contact.name}
        </Text>
        <Text style={{ color: theme.colors.textMuted, fontSize: 14 }}>
          {contact.phone}
        </Text>
        {contact.relation && (
          <View style={{ 
            backgroundColor: theme.colors.background, 
            alignSelf: 'flex-start', 
            paddingHorizontal: 8, 
            paddingVertical: 2, 
            borderRadius: 6, 
            marginTop: 2 
          }}>
            <Text style={{ color: theme.colors.textMuted, fontSize: 12 }}>
              {contact.relation}
            </Text>
          </View>
        )}
      </View>

      {/* Action Buttons */}
      <View style={{ flexDirection: 'row', gap: 8 }}>
        {onEdit && (
          <TouchableOpacity
            style={{ 
              width: 36, 
              height: 36, 
              backgroundColor: `${theme.colors.brand}20`, 
              borderRadius: 18, 
              justifyContent: 'center', 
              alignItems: 'center' 
            }}
            onPress={onEdit}
            accessibilityLabel={`Edit ${contact.name}`}
          >
            <Feather name="edit-2" size={16} color={theme.colors.brand} />
          </TouchableOpacity>
        )}
        <TouchableOpacity
          style={{ 
            width: 36, 
            height: 36, 
            backgroundColor: `${theme.colors.safe}20`, 
            borderRadius: 18, 
            justifyContent: 'center', 
            alignItems: 'center' 
          }}
          onPress={onCall}
          accessibilityLabel={`Call ${contact.name}`}
        >
          <Feather name="phone" size={16} color={theme.colors.safe} />
        </TouchableOpacity>
        <TouchableOpacity
          style={{ 
            width: 36, 
            height: 36, 
            backgroundColor: `${theme.colors.danger}20`, 
            borderRadius: 18, 
            justifyContent: 'center', 
            alignItems: 'center' 
          }}
          onPress={onDelete}
          disabled={!!isDeleting}
          accessibilityLabel={`Delete ${contact.name}`}
        >
          {isDeleting ? (
            <ActivityIndicator size="small" color={theme.colors.danger} />
          ) : (
            <Feather name="trash-2" size={16} color={theme.colors.danger} />
          )}
        </TouchableOpacity>
      </View>
    </View>
  );
};
