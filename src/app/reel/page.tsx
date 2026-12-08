import type { Metadata } from 'next';
import { Reel } from '@/components/reel/reel';

// A stage for recording the launch video, not a page for visitors: no links point here and search engines are asked to skip it.
export const metadata: Metadata = { title: 'Reel', robots: { index: false, follow: false } };

export default function ReelPage() {
  return <Reel />;
}
