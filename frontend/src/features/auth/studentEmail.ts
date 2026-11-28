export const FAST_ISLAMABAD_EMAIL_DOMAIN = 'isb.nu.edu.pk';

export function isFastIslamabadStudentEmail(
  email: string | null | undefined
): boolean {
  if (!email) {
    return false;
  }

  const parts = email.trim().toLowerCase().split('@');
  return (
    parts.length === 2 &&
    parts[0].length > 0 &&
    parts[1] === FAST_ISLAMABAD_EMAIL_DOMAIN
  );
}
