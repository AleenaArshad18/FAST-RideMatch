import AsyncStorage from '@react-native-async-storage/async-storage';
import { getApp, getApps, initializeApp } from 'firebase/app';
import {
  getAuth,
  getReactNativePersistence,
  initializeAuth,
  type Auth,
} from 'firebase/auth';
import { Platform } from 'react-native';

export const FIREBASE_CONFIGURATION_ERROR =
  'Firebase is not configured. Set EXPO_PUBLIC_FIREBASE_API_KEY, ' +
  'EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN, EXPO_PUBLIC_FIREBASE_PROJECT_ID, ' +
  'and EXPO_PUBLIC_FIREBASE_APP_ID.';

let authInstance: Auth | null = null;

function getFirebaseConfig() {
  const apiKey = process.env.EXPO_PUBLIC_FIREBASE_API_KEY?.trim();
  const authDomain = process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN?.trim();
  const projectId = process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID?.trim();
  const appId = process.env.EXPO_PUBLIC_FIREBASE_APP_ID?.trim();

  if (!apiKey || !authDomain || !projectId || !appId) {
    return null;
  }

  return {
    apiKey,
    authDomain,
    projectId,
    appId,
  };
}

function isAlreadyInitialized(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    error.code === 'auth/already-initialized'
  );
}

export function getFirebaseAuth(): Auth | null {
  if (authInstance) {
    return authInstance;
  }

  const config = getFirebaseConfig();
  if (!config) {
    return null;
  }

  const app = getApps().length > 0
    ? getApp()
    : initializeApp(config);

  if (Platform.OS === 'web') {
    authInstance = getAuth(app);
    return authInstance;
  }

  try {
    authInstance = initializeAuth(app, {
      persistence: getReactNativePersistence(AsyncStorage),
    });
  } catch (error) {
    if (!isAlreadyInitialized(error)) {
      throw error;
    }

    authInstance = getAuth(app);
  }

  return authInstance;
}
