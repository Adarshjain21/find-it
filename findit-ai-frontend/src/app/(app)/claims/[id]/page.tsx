import { ClaimDetail } from '@/features/claims/claim-detail';

export default function Page({ params }: { params: { id: string } }) {
  return <ClaimDetail id={params.id} />;
}
