import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import * as Google from 'expo-auth-session/providers/google';
import * as WebBrowser from 'expo-web-browser';

import { useAuth } from '@/contexts/AuthContext';
import { signInWithVerifiedEmail } from './emailLogin';
import { isFastIslamabadStudentEmail } from './studentEmail';
import { AuthScreenFrame } from './AuthScreenFrame';\nimport { BrandColors } from '@/constants/theme';

WebBrowser.maybeCompleteAuthSession();

const GOOGLE_WEB_CLIENT_ID =
  process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID?.trim();
const GOOGLE_IOS_CLIENT_ID =
  process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID?.trim();
const GOOGLE_ANDROID_CLIENT_ID =
  process.env.EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID?.trim();

function validGoogleClientId(
  clientId: string | undefined
): string | undefined {
  return clientId?.endsWith('.apps.googleusercontent.com')
    ? clientId
    : undefined;
}

function getGoogleClientId(): string | undefined {
  if (Platform.OS === 'web') {
    return validGoogleClientId(GOOGLE_WEB_CLIENT_ID);
  }
  if (Platform.OS === 'ios') {
    return validGoogleClientId(GOOGLE_IOS_CLIENT_ID);
  }
  if (Platform.OS === 'android') {
    return validGoogleClientId(GOOGLE_ANDROID_CLIENT_ID);
  }
  return undefined;
}

function errorMessage(error: unknown, fallback: string): string {
  return error instanceof Error && error.message
    ? error.message
    : fallback;
}

function GoogleSignInOption({
  clientId,
  disabled,
  onToken,
  onError,
}: {
  clientId?: string;
  disabled: boolean;
  onToken: (idToken: string, accessToken?: string) => Promise<void>;
  onError: (message: string) => void;
}) {
  if (!clientId) {
    return (
      <>
        <Pressable
          accessibilityRole="button"
          disabled
          style={[styles.googleButton, styles.disabledButton]}
        >
          <Text style={styles.googleButtonText}>Continue with Google</Text>
        </Pressable>
        <Text style={styles.helperText}>
          Google sign-in needs an OAuth client ID for this platform.
        </Text>
      </>
    );
  }

  return (
    <GoogleSignInFlow
      clientId={clientId}
      disabled={disabled}
      onToken={onToken}
      onError={onError}
    />
  );
}

function GoogleSignInFlow({
  clientId,
  disabled,
  onToken,
  onError,
}: {
  clientId: string;
  disabled: boolean;
  onToken: (idToken: string, accessToken?: string) => Promise<void>;
  onError: (message: string) => void;
}) {
  const [request, response, promptAsync] = Google.useIdTokenAuthRequest(
    {
      clientId,
      scopes: ['openid', 'email', 'profile'],
    },
    { native: 'frontend:/oauthredirect' }
  );
  const [isPrompting, setIsPrompting] = useState(false);

  useEffect(() => {
    if (response?.type !== 'success') {
      return;
    }

    const idToken = response.params.id_token;
    if (!idToken) {
      onError('Google did not return an ID token. Check its OAuth setup.');
      return;
    }

    void onToken(idToken, response.params.access_token);
  }, [onError, onToken, response]);

  const startGoogleSignIn = async () => {
    if (!request || disabled || isPrompting) {
      return;
    }

    setIsPrompting(true);
    try {
      const result = await promptAsync();
      if (result.type === 'error') {
        onError(
          result.error?.message ??
            'Google sign-in could not be completed.'
        );
      }
    } catch (error) {
      onError(errorMessage(error, 'Google sign-in could not be completed.'));
    } finally {
      setIsPrompting(false);
    }
  };

  return (
    <Pressable
      accessibilityRole="button"
      disabled={!request || disabled || isPrompting}
      onPress={() => void startGoogleSignIn()}
      style={({ pressed }) => [
        styles.googleButton,
        pressed && styles.pressed,
        (!request || disabled || isPrompting) && styles.disabledButton,
      ]}
    >
      {isPrompting ? (
        <ActivityIndicator color="#2B2925" />
      ) : (
        <Text style={styles.googleButtonText}>Continue with Google</Text>
      )}
    </Pressable>
  );
}

export default function LoginScreen() {
  const auth = useAuth();
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isEmailSubmitting, setIsEmailSubmitting] = useState(false);
  const googleClientId = getGoogleClientId();

  useEffect(() => {
    if (auth.isLoading || isEmailSubmitting || !auth.user) {
      return;
    }

    if (!isFastIslamabadStudentEmail(auth.user.email)) {
      router.replace('/verify-email');
      return;
    }

    router.replace(
      auth.isEmailVerified ? '/(tabs)/explore' : '/verify-email'
    );
  }, [
    auth.isEmailVerified,
    auth.isLoading,
    auth.user,
    isEmailSubmitting,
    router,
  ]);

  const handleGoogleToken = useCallback(
    async (idToken: string, accessToken?: string) => {
      setError('');
      setIsSubmitting(true);
      try {
        const credential = await auth.signInWithGoogleCredential(
          idToken,
          accessToken
        );
        router.replace(
          credential.user.emailVerified
            ? '/(tabs)/explore'
            : '/verify-email'
        );
      } catch (signInError) {
        setError(
          errorMessage(signInError, 'Google sign-in could not be completed.')
        );
      } finally {
        setIsSubmitting(false);
      }
    },
    [auth.signInWithGoogleCredential, router]
  );

  const handleEmailSignIn = async () => {
    setError('');

    if (!isFastIslamabadStudentEmail(email)) {
      setError('Use your FAST Islamabad email ending in @isb.nu.edu.pk.');
      return;
    }
    if (!password) {
      setError('Enter your password to continue.');
      return;
    }

    setIsSubmitting(true);
    setIsEmailSubmitting(true);
    try {
      const credential = await signInWithVerifiedEmail(
        () => auth.signInWithEmail(email, password),
        auth.signOut
      );
      if (!isFastIslamabadStudentEmail(credential.user.email)) {
        await auth.signOut();
        setError('Only FAST Islamabad student accounts can sign in.');
        return;
      }
      router.replace('/(tabs)/explore');
    } catch (signInError) {
      setError(errorMessage(signInError, 'Unable to sign in.'));
    } finally {
      setIsEmailSubmitting(false);
      setIsSubmitting(false);
    }
  };

  return (
    <AuthScreenFrame
      title="Welcome back"
      subtitle="Sign in with your verified FAST Islamabad student account."
    >
      {!auth.isConfigured ? (
        <View style={styles.notice}>
          <Text style={styles.noticeText}>
            {auth.configurationError ?? 'Firebase sign-in is not configured.'}
          </Text>
        </View>
      ) : null}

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
        placeholderTextColor="#9A9185"
        style={styles.input}
        value={email}
      />

      <Text style={styles.label}>PASSWORD</Text>
      <TextInput
        accessibilityLabel="Password"
        autoCapitalize="none"
        autoComplete="current-password"
        editable={!isSubmitting}
        onChangeText={setPassword}
        onSubmitEditing={() => void handleEmailSignIn()}
        placeholder="Enter your password"
        placeholderTextColor="#9A9185"
        secureTextEntry
        style={styles.input}
        value={password}
      />

      {error ? (
        <View accessibilityRole="alert" style={styles.errorNotice}>
          <Text style={styles.errorText}>{error}</Text>
        </View>
      ) : null}

      <Pressable
        accessibilityRole="button"
        disabled={!auth.isConfigured || auth.isLoading || isSubmitting}
        onPress={() => void handleEmailSignIn()}
        style={({ pressed }) => [
          styles.primaryButton,
          pressed && styles.pressed,
          (!auth.isConfigured || auth.isLoading || isSubmitting) &&
            styles.disabledButton,
        ]}
      >
        {isSubmitting ? (
          <ActivityIndicator color="#FFFDF3" />
        ) : (
          <Text style={styles.primaryButtonText}>Sign in</Text>
        )}
      </Pressable>

      <View style={styles.divider}>
        <View style={styles.dividerLine} />
        <Text style={styles.dividerText}>OR</Text>
        <View style={styles.dividerLine} />
      </View>

      <GoogleSignInOption
        clientId={googleClientId}
        disabled={!auth.isConfigured || auth.isLoading || isSubmitting}
        onError={setError}
        onToken={handleGoogleToken}
      />

      <View style={styles.footerRow}>
        <Text style={styles.footerText}>New to RideMatch?</Text>
        <Pressable
          accessibilityRole="button"
          onPress={() => router.push('/register')}
        >
          <Text style={styles.link}>Create account</Text>
        </Pressable>
      </View>
    </AuthScreenFrame>
  );
}

const styles = StyleSheet.create({
  label: {
    color: '#756B60',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.2,
    marginBottom: 7,
    marginTop: 12,
  },
  input: {
    backgroundColor: '#FFFAE2',
    borderColor: '#E8DDBE',
    borderRadius: 12,
    borderWidth: 1,
    color: '#2B2925',
    fontSize: 15,
    minHeight: 50,
    paddingHorizontal: 14,
  },
  primaryButton: {
    alignItems: 'center',
    backgroundColor: '#BA3801',
    borderRadius: 13,
    justifyContent: 'center',
    marginTop: 20,
    minHeight: 52,
  },
  primaryButtonText: {
    color: '#FFFDF3',
    fontSize: 15,
    fontWeight: '800',
  },
  googleButton: {
    alignItems: 'center',
    backgroundColor: '#FFFDF3',
    borderColor: '#E8DDBE',
    borderRadius: 13,
    borderWidth: 1,
    justifyContent: 'center',
    minHeight: 50,
  },
  googleButtonText: {
    color: '#2B2925',
    fontSize: 14,
    fontWeight: '700',
  },
  disabledButton: {
    opacity: 0.5,
  },
  pressed: {
    opacity: 0.8,
  },
  divider: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 12,
    marginVertical: 18,
  },
  dividerLine: {
    backgroundColor: '#E8DDBE',
    flex: 1,
    height: 1,
  },
  dividerText: {
    color: '#756B60',
    fontSize: 10,
    fontWeight: '700',
  },
  footerRow: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: 22,
  },
  footerText: {
    color: '#756B60',
    fontSize: 13,
    marginRight: 5,
  },
  link: {
    color: '#4A69B3',
    fontSize: 13,
    fontWeight: '800',
  },
  helperText: {
    color: '#756B60',
    fontSize: 11,
    lineHeight: 16,
    marginTop: 8,
    textAlign: 'center',
  },
  notice: {
    backgroundColor: '#FBE7E0',
    borderRadius: 11,
    marginBottom: 8,
    padding: 12,
  },
  noticeText: {
    color: '#74400F',
    fontSize: 13,
    lineHeight: 18,
  },
  errorNotice: {
    backgroundColor: '#F8E4E0',
    borderRadius: 11,
    marginTop: 14,
    padding: 12,
  },
  errorText: {
    color: '#A12E2E',
    fontSize: 13,
    lineHeight: 18,
  },
});
