import { useAuth } from '@/contexts/AuthContext';
import { useTheme } from '@/contexts/ThemeContext';
import { Href, Redirect } from 'expo-router';
import React from 'react';
import { ActivityIndicator, Text, View } from 'react-native';

interface ProtectedRouteProps {
  children: React.ReactNode;
  fallback?: React.ReactNode;
  redirectTo?: Href;
  requireEmailVerification?: boolean;
}

export const ProtectedRoute: React.FC<ProtectedRouteProps> = ({
  children,
  fallback,
  redirectTo = '/login' as Href,
  requireEmailVerification = false,
}) => {
  const { user, isLoading, isInitialized } = useAuth();
  const { theme } = useTheme();

  // Show loading while auth is being initialized
  if (!isInitialized || isLoading) {
    return (
      fallback || (
        <View style={{ 
          flex: 1, 
          justifyContent: 'center', 
          alignItems: 'center', 
          backgroundColor: theme.colors.background 
        }}>
          <ActivityIndicator size="large" color={theme.colors.primary} />
          <Text style={{ color: theme.colors.text, marginTop: 16 }}>Loading...</Text>
        </View>
      )
    );
  }

  // Redirect if not authenticated
  if (!user) {
    return <Redirect href={redirectTo} />;
  }

  // Check email verification if required
  if (requireEmailVerification && !user.emailVerified && !user.isAnonymous) {
    return <Redirect href={'/verify-email' as Href} />;
  }

  return <>{children}</>;
};

// HOC version for wrapping components
export const withAuth = <P extends object>(
  Component: React.ComponentType<P>,
  options?: Omit<ProtectedRouteProps, 'children'>
) => {
  const WrappedComponent = (props: P) => (
    <ProtectedRoute {...options}>
      <Component {...props} />
    </ProtectedRoute>
  );
  
  WrappedComponent.displayName = `withAuth(${Component.displayName || Component.name})`;
  return WrappedComponent;
};

// Hook for checking authentication status
export const useAuthGuard = () => {
  const { user, isLoading, isInitialized } = useAuth();

  return {
    isAuthenticated: !!user,
    isLoading: !isInitialized || isLoading,
    user,
    needsEmailVerification: user && !user.emailVerified && !user.isAnonymous,
  };
};