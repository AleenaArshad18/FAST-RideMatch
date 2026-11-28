import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';

import { useAuth } from '@/contexts/AuthContext';
import { isFastIslamabadStudentEmail } from './studentEmail';
import { AuthScreenFrame } from './AuthScreenFrame';

export default function RegisterScreen() {
  const auth = useAuth();
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (auth.isLoading || !auth.user) {
      return;
    }

    router.replace(
      isFastIslamabadStudentEmail(auth.user.email) &&
        auth.isEmailVerified
        ? '/(tabs)/explore'
        : '/verify-email'
    );
  }, [
    auth.isEmailVerified,
    auth.isLoading,
    auth.user,
    router,
  ]);

  const handleRegistration = async () => {
    setError('');

    if (!isFastIslamabadStudentEmail(email)) {
      setError('Registration is limited to email addresses ending in @isb.nu.edu.pk.');
      return;
    }
    if (password.length < 6) {
      setError('Choose a password with at least 6 characters.');
      return;
    }
    if (password !== confirmPassword) {
      setError('The passwords do not match.');
      return;
    }
    if (!auth.isConfigured) {
      setError(auth.configurationError ?? 'Firebase sign-up is not configured.');
      return;
    }

    setIsSubmitting(true);
    try {
      await auth.signUpWithEmail(email, password);
      router.replace('/verify-email');
    } catch (registrationError) {
      setError(
        registrationError instanceof Error
          ? registrationError.message
          : 'Unable to create your account.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AuthScreenFrame
      title="Create your account"
      subtitle="Use your FAST Islamabad student email. We’ll ask you to verify it before you continue."
    >
      {!auth.isConfigured ? (
        <View style={styles.notice}>
          <Text style={styles.noticeText}>
            {auth.configurationError ?? 'Firebase sign-up is not configured.'}
          </Text>
        </View>
      ) : null}

      <Text style={styles.domainNotice}>
        Registration is only available to verified @isb.nu.edu.pk accounts.
      </Text>

      <Text style={styles.label}>STUDENT EMAIL</Text>
      <TextInput
        accessibilityLabel="Student email"
        autoCapitalize="none"
        autoComplete="email"
        autoCorrect={false}
        editable={!isSubmitting}
        keyboardType="email-address"
        onChangeText={setEmail}
        placeholder="name@isb.nu.edu.pk"
        placeholderTextColor="#A0A79F"
        style={styles.input}
        value={email}
      />

      <Text style={styles.label}>PASSWORD</Text>
      <TextInput
        accessibilityLabel="Password"
        autoCapitalize="none"
        autoComplete="new-password"
        editable={!isSubmitting}
        onChangeText={setPassword}
        placeholder="At least 6 characters"
        placeholderTextColor="#A0A79F"
        secureTextEntry
        style={styles.input}
        value={password}
      />

      <Text style={styles.label}>CONFIRM PASSWORD</Text>
      <TextInput
        accessibilityLabel="Confirm password"
        autoCapitalize="none"
        autoComplete="new-password"
        editable={!isSubmitting}
        onChangeText={setConfirmPassword}
        onSubmitEditing={() => void handleRegistration()}
        placeholder="Re-enter your password"
        placeholderTextColor="#A0A79F"
        secureTextEntry
        style={styles.input}
        value={confirmPassword}
      />

      {error ? (
        <View accessibilityRole="alert" style={styles.errorNotice}>
          <Text style={styles.errorText}>{error}</Text>
        </View>
      ) : null}

      <Pressable
        accessibilityRole="button"
        disabled={!auth.isConfigured || auth.isLoading || isSubmitting}
        onPress={() => void handleRegistration()}
        style={({ pressed }) => [
          styles.primaryButton,
          pressed && styles.pressed,
          (!auth.isConfigured || auth.isLoading || isSubmitting) &&
            styles.disabledButton,
        ]}
      >
        {isSubmitting ? (
          <ActivityIndicator color="#FFFFFF" />
        ) : (
          <Text style={styles.primaryButtonText}>Create account</Text>
        )}
      </Pressable>

      <View style={styles.footerRow}>
        <Text style={styles.footerText}>Already registered?</Text>
        <Pressable
          accessibilityRole="button"
          onPress={() => router.replace('/login')}
        >
          <Text style={styles.link}>Sign in</Text>
        </Pressable>
      </View>
    </AuthScreenFrame>
  );
}

const styles = StyleSheet.create({
  label: {
    color: '#778078',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.2,
    marginBottom: 7,
    marginTop: 12,
  },
  input: {
    backgroundColor: '#FAFAF7',
    borderColor: '#E4E8E1',
    borderRadius: 12,
    borderWidth: 1,
    color: '#28332D',
    fontSize: 15,
    minHeight: 50,
    paddingHorizontal: 14,
  },
  domainNotice: {
    backgroundColor: '#EEF4EB',
    borderRadius: 11,
    color: '#405A43',
    fontSize: 12,
    lineHeight: 18,
    marginBottom: 6,
    padding: 12,
  },
  primaryButton: {
    alignItems: 'center',
    backgroundColor: '#354B3B',
    borderRadius: 13,
    justifyContent: 'center',
    marginTop: 20,
    minHeight: 52,
  },
  primaryButtonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '800',
  },
  disabledButton: {
    opacity: 0.5,
  },
  pressed: {
    opacity: 0.8,
  },
  footerRow: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: 22,
  },
  footerText: {
    color: '#778078',
    fontSize: 13,
    marginRight: 5,
  },
  link: {
    color: '#3E6548',
    fontSize: 13,
    fontWeight: '800',
  },
  notice: {
    backgroundColor: '#FFF4CE',
    borderRadius: 11,
    marginBottom: 8,
    padding: 12,
  },
  noticeText: {
    color: '#66551F',
    fontSize: 13,
    lineHeight: 18,
  },
  errorNotice: {
    backgroundColor: '#FCE8E8',
    borderRadius: 11,
    marginTop: 14,
    padding: 12,
  },
  errorText: {
    color: '#923C3C',
    fontSize: 13,
    lineHeight: 18,
  },
});
