import type { ReactNode } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { Redirect } from 'expo-router';

import { useAuth } from '@/contexts/AuthContext';
import { isFastIslamabadStudentEmail } from './studentEmail';

export function RequireVerifiedStudent({
  children,
}: {
  children: ReactNode;
}) {
  const auth = useAuth();

  if (auth.isLoading) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator size="large" color="#647D69" />
      </View>
    );
  }

  if (!auth.isConfigured || !auth.user) {
    return <Redirect href="/login" />;
  }

  if (
    !auth.isEmailVerified ||
    !isFastIslamabadStudentEmail(auth.user.email)
  ) {
    return <Redirect href="/verify-email" />;
  }

  return <>{children}</>;
}

const styles = StyleSheet.create({
  loading: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FAFAF7',
  },
});
