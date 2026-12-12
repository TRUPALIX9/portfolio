import type { Metadata } from 'next';
import Link from 'next/link';
import Explore from '@/components/travel/Explore';
import { getExploreSpots } from '@/utils/explore-store';
import '@/components/travel/travel.css';

// The list is edited over MCP; edits revalidate this page, and it refreshes every 5 minutes anyway.
export const revalidate = 300;

export const metadata: Metadata = {
    title: 'Explore · Trupal Patel',
    description: 'The someday list: places Trupal Patel still wants to go, on a globe, with things to do in each country.',
    alternates: { canonical: '/travel/explore' },
};

export default async function ExplorePage({ searchParams }: { searchParams: Promise<{ country?: string }> }) {
    const [spots, { country }] = await Promise.all([getExploreSpots(), searchParams]);
    const initial = country && spots.some((s) => s.country === country) ? country : null;
    return (
        <div className="tv-xpage">
            <nav className="tv-xpage__nav" aria-label="Travel">
                <Link href="/travel">← Where I&apos;ve been</Link>
                <Link href="/travel/flight">Globe view</Link>
            </nav>
            <Explore key={initial ?? 'all'} spots={spots} initialCountry={initial} />
        </div>
    );
}
