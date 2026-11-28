import type { UserCredential } from 'firebase/auth';

export async function signInWithVerifiedEmail(
  signIn: () => Promise<UserCredential>,
  signOut: () => Promise<void>
): Promise<UserCredential> {
  const credential = await signIn();
  if (!credential.user.emailVerified) {
    await signOut();
    throw new Error(
      'Please verify your email using the link sent to your inbox before signing in.'
    );
  }

  return credential;
}
