import Link from 'next/link';
import { PublicNav } from '@/components/layout/public-nav';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

export const metadata = { title: 'Forgot password' };

/**
 * The backend does not expose a /auth/forgot-password endpoint yet. We render
 * instructions and route back to login rather than inventing an API we can't call.
 */
export default function ForgotPasswordPage() {
  return (
    <>
      <PublicNav />
      <main className="container flex min-h-[calc(100vh-56px)] items-center justify-center py-10">
        <Card className="w-full max-w-md">
          <CardHeader>
            <CardTitle>Forgot password</CardTitle>
            <CardDescription>
              Password recovery is handled by a college admin while this feature is pending.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-sm text-muted-foreground">
            <p>
              Contact your college admin to request a password reset. They can deactivate your
              account temporarily and issue new credentials.
            </p>
            <p>
              <Link href="/login" className="text-accent underline-offset-4 hover:underline">
                Back to login
              </Link>
            </p>
          </CardContent>
        </Card>
      </main>
    </>
  );
}
