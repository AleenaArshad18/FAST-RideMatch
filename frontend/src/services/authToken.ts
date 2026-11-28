import type { AuthContextValue } from '@/contexts/AuthContext';
import { isFastIslamabadStudentEmail } from '@/features/auth/studentEmail';

type AuthTokenContext = Pick<
  AuthContextValue,
  | 'user'
  | 'isLoading'
  | 'isConfigured'
  | 'isEmailVerified'
  | 'getIdToken'
>;

export async function requireVerifiedStudentToken(
  auth: AuthTokenContext
): Promise<string> {
  if (auth.isLoading) {
    throw new Error('Checking your sign-in status. Please try again.');
  }

  if (!auth.isConfigured) {
    throw new Error('Sign-in is unavailable on this app right now.');
  }

  if (!auth.user) {
    throw new Error('Sign in with your student account to continue.');
  }

  if (!auth.isEmailVerified) {
    throw new Error('Verify your student email before continuing.');
  }

  if (!isFastIslamabadStudentEmail(auth.user.email)) {
    throw new Error(
      'Only FAST Islamabad student accounts ending in @isb.nu.edu.pk can continue.'
    );
  }

  const token = await auth.getIdToken();
  if (!token?.trim()) {
    throw new Error(
      'Your secure sign-in session is unavailable. Please sign in again.'
    );
  }

  return token;
}
