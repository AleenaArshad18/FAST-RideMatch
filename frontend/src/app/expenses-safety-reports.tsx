import ExpensesSafetyReportsScreen from '@/features/expenses/ExpensesSafetyReportsScreen';
import { RequireVerifiedStudent } from '@/features/auth/RequireVerifiedStudent';

export default function ExpensesSafetyReportsRoute() {
  return (
    <RequireVerifiedStudent>
      <ExpensesSafetyReportsScreen />
    </RequireVerifiedStudent>
  );
}
