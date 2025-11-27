import { useAuth } from '@/contexts/AuthContext';
import { useTheme } from '@/contexts/ThemeContext';
import { Href, Redirect } from 'expo-router';
import React from 'react';
import { ActivityIndicator, Text, View } from 'react-native';

interface PublicRouteProps {
  children: React.ReactNode;
  fallback?: React.ReactNode;
  redirectTo?: Href;
}

export const PublicRoute: React.FC<PublicRouteProps> = ({
  children,
  fallback,
  redirectTo = '/(tabs)' as Href,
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

  // Redirect if user is already authenticated
  if (user) {
    return <Redirect href={redirectTo} />;
  }

  // Show public content for unauthenticated users
  return <>{children}</>;
};

// HOC version for wrapping components
export const withPublicAccess = <P extends object>(
  Component: React.ComponentType<P>,
  options?: Omit<PublicRouteProps, 'children'>
) => {
  const WrappedComponent = (props: P) => (
    <PublicRoute {...options}>
      <Component {...props} />
    </PublicRoute>
  );
  
  WrappedComponent.displayName = `withPublicAccess(${Component.displayName || Component.name})`;
  return WrappedComponent;
};