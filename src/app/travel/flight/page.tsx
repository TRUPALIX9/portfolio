import type { Metadata } from 'next';
import FlightLog from '@/components/travel/FlightLog';
import { TravelDataProvider } from '@/components/travel/TravelDataContext';
import { getTravelData } from '@/utils/travel-store';

export const revalidate = 300;

export const metadata: Metadata = {
    title: 'Travel · Trupal Patel',
    description: 'Countries, states and places Trupal Patel has been to, on a 3D globe.',
    robots: { index: false },
};

export default async function Page() {
    const data = await getTravelData();
    return (
        <TravelDataProvider data={data}>
            <FlightLog />
        </TravelDataProvider>
    );
}
