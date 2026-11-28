import { ClaimForm } from '@/features/claims/claim-form';

export const metadata = { title: 'New claim' };

export default function Page() {
  return (
    <div className="container py-8">
      <ClaimForm />
    </div>
  );
}
