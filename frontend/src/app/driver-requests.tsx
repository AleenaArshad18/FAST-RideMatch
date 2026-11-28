import DriverRequestsScreen from
  '../features/driverRequests/DriverRequestsScreen';
import { RequireVerifiedStudent } from '@/features/auth/RequireVerifiedStudent';

export default function DriverRequestsRoute() {
  return (
    <RequireVerifiedStudent>
      <DriverRequestsScreen />
    </RequireVerifiedStudent>
  );
}