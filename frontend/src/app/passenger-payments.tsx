import PassengerPaymentsScreen from '../features/payments/PassengerPaymentsScreen';
import { RequireVerifiedStudent } from '@/features/auth/RequireVerifiedStudent';

export default function PassengerPaymentsRoute() {
  return (
    <RequireVerifiedStudent>
      <PassengerPaymentsScreen />
    </RequireVerifiedStudent>
  );
}
