import { notFound } from 'next/navigation';
import { MatchCompare } from '@/features/matches/match-compare';

export default function Page({ params }: { params: { kind: string; id: string } }) {
  if (params.kind !== 'lost' && params.kind !== 'found') notFound();
  return <MatchCompare otherKind={params.kind as 'lost' | 'found'} otherId={params.id} />;
}
