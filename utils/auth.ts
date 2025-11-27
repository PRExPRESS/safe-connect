import AsyncStorage from '@react-native-async-storage/async-storage';

// Storage utilities for auth
export const AuthStorage = {
  // Keys
  KEYS: {
    USER: '@safeconnect_user',
    TOKEN: '@safeconnect_token',
    REFRESH_TOKEN: '@safeconnect_refresh_token',
    REMEMBER_EMAIL: '@safeconnect_remember_email',
  },

  // Get stored token
  async getToken(): Promise<string | null> {
    try {
      return await AsyncStorage.getItem(this.KEYS.TOKEN);
    } catch (error) {
      console.error('Error getting token from storage:', error);
      return null;
    }
  },

  // Clear all auth data
  async clearAll(): Promise<void> {
    try {
      await AsyncStorage.multiRemove([
        this.KEYS.USER,
        this.KEYS.TOKEN,
        this.KEYS.REFRESH_TOKEN,
      ]);
    } catch (error) {
      console.error('Error clearing auth storage:', error);
    }
  },

  // Remember email for login
  async rememberEmail(email: string): Promise<void> {
    try {
      await AsyncStorage.setItem(this.KEYS.REMEMBER_EMAIL, email);
    } catch (error) {
      console.error('Error remembering email:', error);
    }
  },

  // Get remembered email
  async getRememberedEmail(): Promise<string | null> {
    try {
      return await AsyncStorage.getItem(this.KEYS.REMEMBER_EMAIL);
    } catch (error) {
      console.error('Error getting remembered email:', error);
      return null;
    }
  },

  // Forget email
  async forgetEmail(): Promise<void> {
    try {
      await AsyncStorage.removeItem(this.KEYS.REMEMBER_EMAIL);
    } catch (error) {
      console.error('Error forgetting email:', error);
    }
  },
};

// Validation utilities
export const AuthValidation = {
  // Email validation
  isValidEmail(email: string): boolean {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  },

  // Password validation
  isValidPassword(password: string): { isValid: boolean; errors: string[] } {
    const errors: string[] = [];
    
    if (password.length < 6) {
      errors.push('Password must be at least 6 characters long');
    }
    
    if (!/(?=.*[a-z])/.test(password)) {
      errors.push('Password must contain at least one lowercase letter');
    }
    
    if (!/(?=.*[A-Z])/.test(password)) {
      errors.push('Password must contain at least one uppercase letter');
    }
    
    if (!/(?=.*\d)/.test(password)) {
      errors.push('Password must contain at least one number');
    }

    return {
      isValid: errors.length === 0,
      errors,
    };
  },

  // Strong password validation for signup
  isStrongPassword(password: string): boolean {
    if (password.length < 8) return false;
    if (!/(?=.*[a-z])/.test(password)) return false;
    if (!/(?=.*[A-Z])/.test(password)) return false;
    if (!/(?=.*\d)/.test(password)) return false;
    if (!/(?=.*[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?])/.test(password)) return false;
    return true;
  },

  // Display name validation
  isValidDisplayName(name: string): boolean {
    return name.trim().length >= 2 && name.trim().length <= 50;
  },
};

// Auth utilities
export const AuthUtils = {
  // Get user initials for avatar
  getUserInitials(displayName?: string | null, email?: string | null): string {
    if (displayName) {
      const names = displayName.split(' ');
      return names.map(name => name.charAt(0).toUpperCase()).slice(0, 2).join('');
    }
    
    if (email) {
      return email.charAt(0).toUpperCase();
    }
    
    return 'U';
  },

  // Generate avatar background color based on user ID
  getAvatarColor(uid: string): string {
    const colors = [
      '#ef4444', '#f97316', '#f59e0b', '#eab308',
      '#84cc16', '#22c55e', '#10b981', '#14b8a6',
      '#06b6d4', '#0ea5e9', '#3b82f6', '#6366f1',
      '#8b5cf6', '#a855f7', '#d946ef', '#ec4899',
    ];
    
    const hash = uid.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
    return colors[hash % colors.length];
  },

  // Format user display name
  formatDisplayName(user: { displayName?: string | null; email?: string | null }): string {
    return user.displayName || user.email?.split('@')[0] || 'User';
  },

  // Check if user needs to verify email
  needsEmailVerification(user: { emailVerified: boolean; isAnonymous: boolean }): boolean {
    return !user.isAnonymous && !user.emailVerified;
  },
};