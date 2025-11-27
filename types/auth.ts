export interface AuthInputProps {
  iconName: string;
  placeholder: string;
  value: string;
  onChangeText: (text: string) => void;
  secureTextEntry?: boolean;
  keyboardType?: 'default' | 'email-address' | 'phone-pad';
  autoCapitalize?: 'none' | 'sentences' | 'words' | 'characters';
}

export interface AuthButtonProps {
  title: string;
  onPress: () => void;
  icon?: string;
  loading?: boolean;
}

export interface SocialAuthButtonProps {
  provider: 'google' | 'apple' | 'facebook';
  onPress: () => void;
  loading?: boolean;
}

export interface AuthHeaderProps {
  title: string;
  subtitle?: string;
  badge?: string;
  showBackButton?: boolean;
  onBack?: () => void;
}

export interface AuthFooterProps {
  text: string;
  linkText: string;
  onLinkPress: () => void;
}

// Auth Context Types
export interface AuthUser {
  uid: string;
  email: string | null;
  displayName: string | null;
  photoURL: string | null;
  emailVerified: boolean;
  phoneNumber: string | null;
  isAnonymous: boolean;
  metadata: {
    creationTime?: string;
    lastSignInTime?: string;
  };
}

export interface AuthState {
  user: AuthUser | null;
  isLoading: boolean;
  isInitialized: boolean;
  error: string | null;
}

export interface AuthContextType extends AuthState {
  // Authentication methods
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (email: string, password: string, userProfile?: any) => Promise<void>;
  signOut: () => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  updateProfile: (data: Partial<Pick<AuthUser, 'displayName' | 'photoURL'>>) => Promise<void>;
  
  // Token management
  getIdToken: (forceRefresh?: boolean) => Promise<string | null>;
  refreshToken: () => Promise<void>;
  
  // Utility methods
  clearError: () => void;
  checkEmailVerification: () => Promise<boolean>;
  sendEmailVerification: () => Promise<void>;
}

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface SignUpCredentials extends LoginCredentials {
  displayName?: string;
}

export interface AuthError {
  code: string;
  message: string;
}
