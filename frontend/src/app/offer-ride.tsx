
import OfferRideScreen from "../features/driverListing/OfferRideScreen";
import { RequireVerifiedStudent } from '@/features/auth/RequireVerifiedStudent';

export default function OfferRidePage() {
  return (
    <RequireVerifiedStudent>
      <OfferRideScreen />
    </RequireVerifiedStudent>
  );
}
