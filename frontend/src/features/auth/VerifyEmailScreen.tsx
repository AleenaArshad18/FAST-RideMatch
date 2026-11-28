import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Redirect, useRouter } from 'expo-router';

import { useAuth } from '@/contexts/AuthContext';
import { AuthScreenFrame } from './AuthScreenFrame';
import { isFastIslamabadStudentEmail } from './studentEmail';

export default function VerifyEmailScreen() {
  const auth = useAuth();
  const router = useRouter();
  const [isSending, setIsSending] = useState(false);
  const [isChecking, setIsChecking] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [error, setError] = useState('');
  const user = auth.user;
  const eligibleEmail = isFastIslamabadStudentEmail(user?.email);

  useEffect(() => {
    if (auth.isLoading || !user) {
      return;
    }
    if (eligibleEmail && auth.isEmailVerified) {
      router.replace('/(tabs)/explore');
    }
  }, [
    auth.isEmailVerified,
    auth.isLoading,
    eligibleEmail,
    router,
    user,
  ]);

  if (auth.isLoading) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator size="large" color="#647D69" />
      </View>
    );
  }

  if (!user) {
    return <Redirect href="/login" />;
  }

  const resendVerification = async () => {
    setError('');
    setFeedback('');
    setIsSending(true);
    try {
      await auth.sendVerificationEmail();
      setFeedback(
        `A verification link was sent to ${user.email ?? 'your email'}.`
      );
    } catch (sendError) {
      setError(
        sendError instanceof Error
          ? sendError.message
          : 'Unable to send a verification email.'
      );
    } finally {
      setIsSending(false);
    }
  };

  const checkVerification = async () => {
    setError('');
    setFeedback('');
    setIsChecking(true);
    try {
      await auth.refreshUser();
      setFeedback('Still waiting for verification? Check your inbox and try again.');
    } catch (refreshError) {
      setError(
        refreshError instanceof Error
          ? refreshError.message
          : 'Unable to refresh your verification status.'
      );
    } finally {
      setIsChecking(false);
    }
  };

  const signOut = async () => {
    try {
      await auth.signOut();
      router.replace('/login');
    } catch (signOutError) {
      setError(
        signOutError instanceof Error
          ? signOutError.message
          : 'Unable to sign out.'
      );
    }
  };

  return (
    <AuthScreenFrame
      title={eligibleEmail ? 'Verify your email' : 'Account not eligible'}
      subtitle={
        eligibleEmail
          ? 'Confirm your student email before accessing RideMatch.'
          : 'FAST RideMatch is only available to FAST Islamabad student emails ending in @isb.nu.edu.pk.'
      }
    >
      {eligibleEmail ? (
        <>
          <View style={styles.notice}>
            <Text style={styles.noticeTitle}>Verification required</Text>
            <Text style={styles.noticeText}>
              We sent a verification link to {user.email}. Open it, then
              return here and check your status.
            </Text>
          </View>

          {feedback ? (
            <View style={styles.successNotice}>
              <Text style={styles.successText}>{feedback}</Text>
            </View>
          ) : null}
          {error ? (
            <View accessibilityRole="alert" style={styles.errorNotice}>
              <Text style={styles.errorText}>{error}</Text>
            </View>
          ) : null}

          <Pressable
            accessibilityRole="button"
            disabled={isSending || isChecking}
            onPress={() => void resendVerification()}
            style={({ pressed }) => [
              styles.secondaryButton,
              pressed && styles.pressed,
              (isSending || isChecking) && styles.disabledButton,
            ]}
          >
            {isSending ? (
              <ActivityIndicator color="#354B3B" />
            ) : (
              <Text style={styles.secondaryButtonText}>Resend verification email</Text>
            )}
          </Pressable>

          <Pressable
            accessibilityRole="button"
            disabled={isSending || isChecking}
            onPress={() => void checkVerification()}
            style={({ pressed }) => [
              styles.primaryButton,
              pressed && styles.pressed,
              (isSending || isChecking) && styles.disabledButton,
            ]}
          >
            {isChecking ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text style={styles.primaryButtonText}>I’ve verified my email</Text>
            )}
          </Pressable>
        </>
      ) : (
        <View style={styles.errorNotice}>
          <Text style={styles.errorText}>
            This account cannot access protected FAST RideMatch features.
            Sign out and use an @isb.nu.edu.pk account.
          </Text>
        </View>
      )}

      {error && !eligibleEmail ? (
        <View accessibilityRole="alert" style={styles.errorNotice}>
          <Text style={styles.errorText}>{error}</Text>
        </View>
      ) : null}

      <Pressable
        accessibilityRole="button"
        onPress={() => void signOut()}
        style={styles.signOutButton}
      >
        <Text style={styles.signOutText}>Sign out</Text>
      </Pressable>
    </AuthScreenFrame>
  );
}

const styles = StyleSheet.create({
  loading: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FAFAF7',
  },
  notice: {
    backgroundColor: '#EEF4EB',
    borderRadius: 12,
    marginBottom: 16,
    padding: 15,
  },
  noticeTitle: {
    color: '#354B3B',
    fontSize: 15,
    fontWeight: '800',
    marginBottom: 6,
  },
  noticeText: {
    color: '#56675A',
    fontSize: 13,
    lineHeight: 19,
  },
  primaryButton: {
    alignItems: 'center',
    backgroundColor: '#354B3B',
    borderRadius: 13,
    justifyContent: 'center',
    marginTop: 12,
    minHeight: 50,
  },
  primaryButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '800',
  },
  secondaryButton: {
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderColor: '#DDE3D9',
    borderRadius: 13,
    borderWidth: 1,
    justifyContent: 'center',
    marginTop: 6,
    minHeight: 50,
  },
  secondaryButtonText: {
    color: '#354B3B',
    fontSize: 14,
    fontWeight: '700',
  },
  signOutButton: {
    alignItems: 'center',
    marginTop: 20,
    padding: 10,
  },
  signOutText: {
    color: '#778078',
    fontSize: 13,
    fontWeight: '700',
  },
  successNotice: {
    backgroundColor: '#EEF4EB',
    borderRadius: 10,
    marginBottom: 12,
    padding: 12,
  },
  successText: {
    color: '#405A43',
    fontSize: 13,
    lineHeight: 18,
  },
  errorNotice: {
    backgroundColor: '#FCE8E8',
    borderRadius: 11,
    marginBottom: 12,
    padding: 12,
  },
  errorText: {
    color: '#923C3C',
    fontSize: 13,
    lineHeight: 18,
  },
  disabledButton: {
    opacity: 0.5,
  },
  pressed: {
    opacity: 0.8,
  },
});
