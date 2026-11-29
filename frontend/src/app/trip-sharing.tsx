import { useLocalSearchParams } from 'expo-router';

import { RequireVerifiedStudent } from '@/features/auth/RequireVerifiedStudent';
import TripSharingScreen from '@/features/tripSharing/TripSharingScreen';

export default function TripSharingRoute() {
  const { listingId } = useLocalSearchParams<{
    listingId?: string;
  }>();

  return (
    <RequireVerifiedStudent>
      <TripSharingScreen initialListingId={listingId} />
    </RequireVerifiedStudent>
  );
}
