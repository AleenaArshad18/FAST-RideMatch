import RideLifecycleScreen from
  '../features/rideLifecycle/RideLifecycleScreen';
import { RequireVerifiedStudent } from '@/features/auth/RequireVerifiedStudent';

export default function RideLifecycleRoute() {
  return (
    <RequireVerifiedStudent>
      <RideLifecycleScreen />
    </RequireVerifiedStudent>
  );
}