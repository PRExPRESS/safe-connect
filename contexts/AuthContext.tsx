import { auth } from '@/services/firebaseConfig';
import { AuthContextType, AuthState, AuthUser } from '@/types/auth';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
    User,
    createUserWithEmailAndPassword,
    sendEmailVerification as firebaseSendEmailVerification,
    signOut as firebaseSignOut,
    updateProfile as firebaseUpdateProfile,
    onAuthStateChanged,
    reload,
    sendPasswordResetEmail,
    signInWithEmailAndPassword,
} from 'firebase/auth';
import React, { createContext, useCallback, useContext, useEffect, useReducer } from 'react';

// Storage keys
const STORAGE_KEYS = {
  USER: '@safeconnect_user',
  TOKEN: '@safeconnect_token',
  REFRESH_TOKEN: '@safeconnect_refresh_token',
} as const;

// Auth Actions
type AuthAction =
  | { type: 'SET_LOADING'; payload: boolean }
  | { type: 'SET_USER'; payload: AuthUser | null }
  | { type: 'SET_ERROR'; payload: string | null }
  | { type: 'SET_INITIALIZED'; payload: boolean }
  | { type: 'CLEAR_ERROR' };

// Auth Reducer
const authReducer = (state: AuthState, action: AuthAction): AuthState => {
  switch (action.type) {
    case 'SET_LOADING':
      return { ...state, isLoading: action.payload };
    case 'SET_USER':
      return { ...state, user: action.payload, error: null };
    case 'SET_ERROR':
      return { ...state, error: action.payload, isLoading: false };
    case 'SET_INITIALIZED':
      return { ...state, isInitialized: action.payload };
    case 'CLEAR_ERROR':
      return { ...state, error: null };
    default:
      return state;
  }
};

// Initial state
const initialState: AuthState = {
  user: null,
  isLoading: true,
  isInitialized: false,
  error: null,
};

// Auth Context
const AuthContext = createContext<AuthContextType | null>(null);

// Helper function to convert Firebase User to AuthUser
const transformFirebaseUser = (user: User): AuthUser => ({
  uid: user.uid,
  email: user.email,
  displayName: user.displayName,
  photoURL: user.photoURL,
  emailVerified: user.emailVerified,
  phoneNumber: user.phoneNumber,
  isAnonymous: user.isAnonymous,
  metadata: {
    creationTime: user.metadata.creationTime,
    lastSignInTime: user.metadata.lastSignInTime,
  },
});

// Error handler
const getErrorMessage = (error: any): string => {
  switch (error.code) {
    case 'auth/user-not-found':
      return 'No account found with this email address.';
    case 'auth/wrong-password':
      return 'Invalid password. Please try again.';
    case 'auth/email-already-in-use':
      return 'An account with this email already exists.';
    case 'auth/weak-password':
      return 'Password should be at least 6 characters.';
    case 'auth/invalid-email':
      return 'Please enter a valid email address.';
    case 'auth/too-many-requests':
      return 'Too many failed attempts. Please try again later.';
    case 'auth/network-request-failed':
      return 'Network error. Please check your connection.';
    default:
      return error.message || 'An unexpected error occurred.';
  }
};

// AuthProvider Component
export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, dispatch] = useReducer(authReducer, initialState);

  // Save user to AsyncStorage
  const saveUserToStorage = useCallback(async (user: AuthUser | null) => {
    try {
      if (user) {
        await AsyncStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(user));
      } else {
        await AsyncStorage.removeItem(STORAGE_KEYS.USER);
      }
    } catch (error) {
      console.error('Error saving user to storage:', error);
    }
  }, []);

  // Load user from AsyncStorage
  const loadUserFromStorage = useCallback(async (): Promise<AuthUser | null> => {
    try {
      const userData = await AsyncStorage.getItem(STORAGE_KEYS.USER);
      return userData ? JSON.parse(userData) : null;
    } catch (error) {
      console.error('Error loading user from storage:', error);
      return null;
    }
  }, []);

  // Save token to AsyncStorage
  const saveTokenToStorage = useCallback(async (token: string) => {
    try {
      await AsyncStorage.setItem(STORAGE_KEYS.TOKEN, token);
    } catch (error) {
      console.error('Error saving token to storage:', error);
    }
  }, []);

  // Get ID Token
  const getIdToken = useCallback(async (forceRefresh = false): Promise<string | null> => {
    try {
      if (!auth.currentUser) return null;
      
      const token = await auth.currentUser.getIdToken(forceRefresh);
      if (token) {
        await saveTokenToStorage(token);
      }
      return token;
    } catch (error) {
      console.error('Error getting ID token:', error);
      return null;
    }
  }, [saveTokenToStorage]);

  // Refresh token
  const refreshToken = useCallback(async (): Promise<void> => {
    try {
      if (!auth.currentUser) return;
      
      await auth.currentUser.getIdToken(true);
      console.log('Token refreshed successfully');
    } catch (error) {
      console.error('Error refreshing token:', error);
      dispatch({ type: 'SET_ERROR', payload: getErrorMessage(error) });
    }
  }, []);

  // Sign In
  const signIn = useCallback(async (email: string, password: string): Promise<void> => {
    try {
      dispatch({ type: 'SET_LOADING', payload: true });
      dispatch({ type: 'CLEAR_ERROR' });

      const userCredential = await signInWithEmailAndPassword(auth, email, password);
      const authUser = transformFirebaseUser(userCredential.user);
      
      await saveUserToStorage(authUser);
      await getIdToken();
      
      dispatch({ type: 'SET_USER', payload: authUser });
    } catch (error) {
      dispatch({ type: 'SET_ERROR', payload: getErrorMessage(error) });
      throw error;
    } finally {
      dispatch({ type: 'SET_LOADING', payload: false });
    }
  }, [saveUserToStorage, getIdToken]);

  // Sign Up
  const signUp = useCallback(async (email: string, password: string, userProfile?: any): Promise<void> => {
    try {
      dispatch({ type: 'SET_LOADING', payload: true });
      dispatch({ type: 'CLEAR_ERROR' });

      const userCredential = await createUserWithEmailAndPassword(auth, email, password);
      
      // Update profile if userProfile provided
      if (userProfile?.displayName) {
        await firebaseUpdateProfile(userCredential.user, { displayName: userProfile.displayName });
      }

      // Store additional profile data in Firestore if needed
      if (userProfile) {
        // TODO: Save userProfile to Firestore database
        console.log('User profile to save:', userProfile);
      }

      // Send email verification
      await firebaseSendEmailVerification(userCredential.user);

      const authUser = transformFirebaseUser(userCredential.user);
      await saveUserToStorage(authUser);
      await getIdToken();
      
      dispatch({ type: 'SET_USER', payload: authUser });
    } catch (error) {
      dispatch({ type: 'SET_ERROR', payload: getErrorMessage(error) });
      throw error;
    } finally {
      dispatch({ type: 'SET_LOADING', payload: false });
    }
  }, [saveUserToStorage, getIdToken]);

  // Sign Out
  const signOut = useCallback(async (): Promise<void> => {
    try {
      dispatch({ type: 'SET_LOADING', payload: true });
      
      await firebaseSignOut(auth);
      await AsyncStorage.multiRemove([
        STORAGE_KEYS.USER,
        STORAGE_KEYS.TOKEN,
        STORAGE_KEYS.REFRESH_TOKEN,
      ]);
      
      dispatch({ type: 'SET_USER', payload: null });
    } catch (error) {
      dispatch({ type: 'SET_ERROR', payload: getErrorMessage(error) });
      throw error;
    } finally {
      dispatch({ type: 'SET_LOADING', payload: false });
    }
  }, []);

  // Reset Password
  const resetPassword = useCallback(async (email: string): Promise<void> => {
    try {
      dispatch({ type: 'SET_LOADING', payload: true });
      dispatch({ type: 'CLEAR_ERROR' });
      
      await sendPasswordResetEmail(auth, email);
    } catch (error) {
      dispatch({ type: 'SET_ERROR', payload: getErrorMessage(error) });
      throw error;
    } finally {
      dispatch({ type: 'SET_LOADING', payload: false });
    }
  }, []);

  // Update Profile
  const updateProfile = useCallback(async (data: Partial<Pick<AuthUser, 'displayName' | 'photoURL'>>): Promise<void> => {
    try {
      if (!auth.currentUser) throw new Error('No authenticated user');
      
      dispatch({ type: 'SET_LOADING', payload: true });
      dispatch({ type: 'CLEAR_ERROR' });

      await firebaseUpdateProfile(auth.currentUser, data);
      const updatedUser = transformFirebaseUser(auth.currentUser);
      
      await saveUserToStorage(updatedUser);
      dispatch({ type: 'SET_USER', payload: updatedUser });
    } catch (error) {
      dispatch({ type: 'SET_ERROR', payload: getErrorMessage(error) });
      throw error;
    } finally {
      dispatch({ type: 'SET_LOADING', payload: false });
    }
  }, [saveUserToStorage]);

  // Check Email Verification
  const checkEmailVerification = useCallback(async (): Promise<boolean> => {
    try {
      if (!auth.currentUser) return false;
      
      await reload(auth.currentUser);
      return auth.currentUser.emailVerified;
    } catch (error) {
      console.error('Error checking email verification:', error);
      return false;
    }
  }, []);

  // Send Email Verification
  const sendEmailVerification = useCallback(async (): Promise<void> => {
    try {
      if (!auth.currentUser) throw new Error('No authenticated user');
      
      await firebaseSendEmailVerification(auth.currentUser);
    } catch (error) {
      dispatch({ type: 'SET_ERROR', payload: getErrorMessage(error) });
      throw error;
    }
  }, []);

  // Clear Error
  const clearError = useCallback(() => {
    dispatch({ type: 'CLEAR_ERROR' });
  }, []);

  // Initialize auth state
  useEffect(() => {
    const initializeAuth = async () => {
      try {
        // Try to load user from storage first for immediate UI update
        const storedUser = await loadUserFromStorage();
        if (storedUser) {
          dispatch({ type: 'SET_USER', payload: storedUser });
        }
      } catch {
        // Silently handle storage initialization error
      }
    };

    initializeAuth();
  }, [loadUserFromStorage]);

  // Listen to auth state changes
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      try {
        if (user) {
          const authUser = transformFirebaseUser(user);
          await saveUserToStorage(authUser);
          await getIdToken();
          dispatch({ type: 'SET_USER', payload: authUser });
        } else {
          await saveUserToStorage(null);
          dispatch({ type: 'SET_USER', payload: null });
        }
      } catch (error) {
        // Silently handle auth state change error to avoid console spam
        dispatch({ type: 'SET_ERROR', payload: getErrorMessage(error) });
      } finally {
        dispatch({ type: 'SET_INITIALIZED', payload: true });
        dispatch({ type: 'SET_LOADING', payload: false });
      }
    });

    return unsubscribe;
  }, [saveUserToStorage, getIdToken]);

  // Auto-refresh token every 50 minutes (Firebase tokens expire in 1 hour)
  useEffect(() => {
    const interval = setInterval(() => {
      if (auth.currentUser) {
        refreshToken();
      }
    }, 50 * 60 * 1000); // 50 minutes

    return () => clearInterval(interval);
  }, [refreshToken]);

  const value: AuthContextType = {
    ...state,
    signIn,
    signUp,
    signOut,
    resetPassword,
    updateProfile,
    getIdToken,
    refreshToken,
    clearError,
    checkEmailVerification,
    sendEmailVerification,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};

// Hook to use auth context
export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};