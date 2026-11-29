import Link from 'next/link';
import { AuthLayout } from '@/components/layout/auth-layout';
import { Button } from '@/components/ui/button';

export const metadata = { title: 'Password help' };

export default function ForgotPasswordPage() {
  return (
    <AuthLayout title="Password help" description="Contact your college administrator for help regaining access to your FindIt account.">
      <Button asChild variant="outline"><Link href="/login">Back to log in</Link></Button>
    </AuthLayout>
  );
}
