import { useTheme } from '@/contexts/ThemeContext';
import { UserProfile } from '@/types/profile';
import { Feather } from '@expo/vector-icons';
import React from 'react';
import { Text, TouchableOpacity, View } from 'react-native';

interface ProfileHeaderProps {
  user: UserProfile;
  onEditProfile?: () => void;
}

/**
 * ProfileHeader Component
 * Displays user avatar, name, email, and premium status
 */
export const ProfileHeader: React.FC<ProfileHeaderProps> = ({
  user,
  onEditProfile
}) => {
  const { theme } = useTheme();
  
  return (
    <View style={{ paddingHorizontal: 24, paddingTop: 16, paddingBottom: 32, alignItems: 'center' }}>
      <View style={{ 
        width: 96, 
        height: 96, 
        backgroundColor: theme.colors.card, 
        borderRadius: 48, 
        justifyContent: 'center', 
        alignItems: 'center', 
        marginBottom: 16, 
        borderWidth: 4, 
        borderColor: theme.colors.border, 
        position: 'relative' 
      }}>
        <Feather name="user" size={40} color={theme.colors.textMuted} />
        {user.isPremium && (
          <View style={{ 
            position: 'absolute', 
            bottom: 0, 
            right: 0, 
            backgroundColor: theme.colors.brand, 
            width: 24, 
            height: 24, 
            borderRadius: 12, 
            borderWidth: 2, 
            borderColor: theme.colors.background, 
            justifyContent: 'center', 
            alignItems: 'center' 
          }}>
            <Feather name="check" size={12} color={theme.colors.primary} />
          </View>
        )}
      </View>
      
      <Text style={{ color: theme.colors.text, fontSize: 24, fontWeight: 'bold' }}>{user.name}</Text>
      <Text style={{ color: theme.colors.textMuted, fontSize: 14 }}>{user.email}</Text>
      
      {user.isPremium && (
        <View style={{ flexDirection: 'row', marginTop: 16 }}>
          <TouchableOpacity style={{ 
            backgroundColor: `${theme.colors.brand}20`, 
            paddingHorizontal: 16, 
            paddingVertical: 8, 
            borderRadius: 20, 
            borderWidth: 1, 
            borderColor: `${theme.colors.brand}30` 
          }}>
            <Text style={{ 
              color: theme.colors.brand, 
              fontWeight: 'bold', 
              fontSize: 12, 
              textTransform: 'uppercase' 
            }}>
              Premium Member
            </Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
};
