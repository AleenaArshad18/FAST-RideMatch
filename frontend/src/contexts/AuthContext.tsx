import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import {
  createUserWithEmailAndPassword,
  GoogleAuthProvider,
  onIdTokenChanged,
  reload,
  sendEmailVerification,
  signInWithCredential,
  signInWithEmailAndPassword,
  signOut as firebaseSignOut,
  type User,
  type UserCredential,
} from 'firebase/auth';

import {
  FIREBASE_CONFIGURATION_ERROR,
  getFirebaseAuth,
} from '@/services/firebase';
import { isFastIslamabadStudentEmail } from '@/features/auth/studentEmail';

export type AuthContextValue = {
  user: User | null;
  isLoading: boolean;
  isConfigured: boolean;
  isEmailVerified: boolean;
  configurationError: string | null;
  signUpWithEmail: (
    email: string,
    password: string
  ) => Promise<UserCredential>;
  signInWithEmail: (
    email: string,
    password: string
  ) => Promise<UserCredential>;
  signInWithGoogleCredential: (
    idToken: string,
    accessToken?: string
  ) => Promise<UserCredential>;
  sendVerificationEmail: () => Promise<void>;
  refreshUser: () => Promise<void>;
  getIdToken: (forceRefresh?: boolean) => Promise<string | null>;
  signOut: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function FirebaseAuthProvider({
  children,
}: {
  children: ReactNode;
}) {
  const [auth] = useState(getFirebaseAuth);
  const [user, setUser] = useState<User | null>(
    () => auth?.currentUser ?? null
  );
  const [isLoading, setIsLoading] = useState(auth !== null);
  const [isEmailVerified, setIsEmailVerified] = useState(
    auth?.currentUser?.emailVerified ?? false
  );

  useEffect(() => {
    if (!auth) {
      setIsLoading(false);
      return;
    }

    return onIdTokenChanged(auth, (currentUser) => {
      setUser(currentUser);
      setIsEmailVerified(currentUser?.emailVerified ?? false);
      setIsLoading(false);
    });
  }, [auth]);

  const requireAuth = useCallback(() => {
    if (!auth) {
      throw new Error(FIREBASE_CONFIGURATION_ERROR);
    }
    return auth;
  }, [auth]);

  const signUpWithEmail = useCallback(
    async (email: string, password: string) => {
      if (!isFastIslamabadStudentEmail(email)) {
        throw new Error(
          'Use your FAST Islamabad student email ending in @isb.nu.edu.pk.'
        );
      }

      const credential = await createUserWithEmailAndPassword(
        requireAuth(),
        email.trim(),
        password
      );
      await sendEmailVerification(credential.user);
      return credential;
    },
    [requireAuth]
  );

  const signInWithEmail = useCallback(
    (email: string, password: string) => {
      if (!isFastIslamabadStudentEmail(email)) {
        throw new Error(
          'Only FAST Islamabad student emails ending in @isb.nu.edu.pk can sign in.'
        );
      }

      return signInWithEmailAndPassword(
        requireAuth(),
        email.trim(),
        password
      );
    },
    [requireAuth]
  );

  const signInWithGoogleCredential = useCallback(
    async (idToken: string, accessToken?: string) => {
      const normalizedIdToken = idToken.trim();
      if (!normalizedIdToken) {
        throw new Error('A Google ID token is required.');
      }

      const credential = GoogleAuthProvider.credential(
        normalizedIdToken,
        accessToken?.trim() || undefined
      );

      const userCredential = await signInWithCredential(
        requireAuth(),
        credential
      );
      if (!isFastIslamabadStudentEmail(userCredential.user.email)) {
        await firebaseSignOut(requireAuth());
        throw new Error(
          'Only FAST Islamabad student emails ending in @isb.nu.edu.pk can sign in.'
        );
      }

      return userCredential;
    },
    [requireAuth]
  );

  const sendVerificationEmail = useCallback(async () => {
    const currentUser = requireAuth().currentUser;
    if (!currentUser) {
      throw new Error('Sign in before requesting an email verification link.');
    }
    await sendEmailVerification(currentUser);
  }, [requireAuth]);

  const refreshUser = useCallback(async () => {
    const currentUser = requireAuth().currentUser;
    if (!currentUser) {
      setUser(null);
      setIsEmailVerified(false);
      return;
    }

    await reload(currentUser);
    const refreshedUser = requireAuth().currentUser;
    setUser(refreshedUser);
    setIsEmailVerified(refreshedUser?.emailVerified ?? false);
  }, [requireAuth]);

  const getIdToken = useCallback(
    async (forceRefresh = false) => {
      const currentUser = requireAuth().currentUser;
      return currentUser
        ? currentUser.getIdToken(forceRefresh)
        : null;
    },
    [requireAuth]
  );

  const signOut = useCallback(
    () => firebaseSignOut(requireAuth()),
    [requireAuth]
  );

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      isLoading,
      isConfigured: auth !== null,
      isEmailVerified,
      configurationError:
        auth === null ? FIREBASE_CONFIGURATION_ERROR : null,
      signUpWithEmail,
      signInWithEmail,
      signInWithGoogleCredential,
      sendVerificationEmail,
      refreshUser,
      getIdToken,
      signOut,
    }),
    [
      auth,
      getIdToken,
      isEmailVerified,
      isLoading,
      refreshUser,
      sendVerificationEmail,
      signInWithEmail,
      signInWithGoogleCredential,
      signOut,
      signUpWithEmail,
      user,
    ]
  );

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within FirebaseAuthProvider.');
  }
  return context;
}
