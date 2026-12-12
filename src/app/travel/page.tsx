import type { Metadata } from 'next';
import { Caveat, Fredoka } from 'next/font/google';
import StickerTravel from '@/components/travel/StickerTravel';
import { TravelDataProvider } from '@/components/travel/TravelDataContext';
import { getTravelData } from '@/utils/travel-store';

// The map is edited over MCP; edits revalidate this page, and it refreshes every 5 minutes anyway.
export const revalidate = 300;

const fredoka = Fredoka({ subsets: ['latin'], weight: ['400', '500', '600', '700'], variable: '--lab-round', display: 'swap' });
const caveat = Caveat({ subsets: ['latin'], weight: ['500', '700'], variable: '--lab-hand', display: 'swap' });

export const metadata: Metadata = {
    title: 'Travel · Trupal Patel',
    description: 'A sticker album of the countries, states and places Trupal Patel has been to.',
    alternates: { canonical: '/travel' },
};

export default async function TravelPage() {
    const data = await getTravelData();
    return (
        <div className={`${fredoka.variable} ${caveat.variable}`}>
            <TravelDataProvider data={data}>
                <StickerTravel />
            </TravelDataProvider>
        </div>
    );
}
