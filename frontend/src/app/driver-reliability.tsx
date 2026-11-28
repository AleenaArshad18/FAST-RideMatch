import DriverReliabilityScreen from
  '../features/driverReliability/DriverReliabilityScreen';
import { RequireVerifiedStudent } from '@/features/auth/RequireVerifiedStudent';

export default function DriverReliabilityRoute() {
  return (
    <RequireVerifiedStudent>
      <DriverReliabilityScreen />
    </RequireVerifiedStudent>
  );
}