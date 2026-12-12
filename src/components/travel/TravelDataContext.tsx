"use client";

import { createContext, useContext, useMemo, type ReactNode } from 'react';
import { TRAVEL_SEED, totalRegions, type TravelData } from '@/data/travel';
import { inkOf, litOf } from './lab/shared';

/** Live travel data (from MongoDB) for the travel pages. Without a provider it falls back to the seed in data/travel.ts. */
const TravelDataContext = createContext<TravelData>(TRAVEL_SEED);

export function TravelDataProvider({ data, children }: { data: TravelData; children: ReactNode }) {
    return <TravelDataContext.Provider value={data}>{children}</TravelDataContext.Provider>;
}

export const useTravelData = () => useContext(TravelDataContext);

/** Live data plus what the map needs from it: lit region names, sticker colours and the region count. */
export function useTravelView() {
    const data = useTravelData();
    return useMemo(() => {
        const ink: Record<string, string> = Object.fromEntries(data.countries.map((c) => [c.label, inkOf(c.label, data.countries)]));
        return { ...data, lit: litOf(data.countries), ink, totalRegions: totalRegions(data.countries) };
    }, [data]);
}
