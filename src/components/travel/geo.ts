"use client";

import { useEffect, useMemo, useState } from 'react';
import { feature } from 'topojson-client';
import { geoArea } from 'd3-geo';
import type { GeometryCollection, Topology } from 'topojson-specification';
import type { Feature, Geometry } from 'geojson';
import { COUNTRIES, totalRegions, type Country } from '@/data/travel';
import { useTravelData } from './TravelDataContext';

export type Named = Feature<Geometry, { name: string; country?: string }>;
export type TravelGeo = { countries: Named[]; regions: Named[]; lit: Named[] };

type BaseGeo = { countries: Named[]; regions: Named[] };
let cache: Promise<BaseGeo> | null = null;

/** Which shapes are lit for a list of visited countries. */
export function withLit(base: BaseGeo, countries: Country[]): TravelGeo {
    const litRegions = new Set(countries.flatMap((c) => c.regions?.visited ?? []));
    const whole = new Set(countries.filter((c) => !c.regions).map((c) => c.name));
    return { ...base, lit: [...base.regions.filter((r) => litRegions.has(r.properties.name)), ...base.countries.filter((c) => whole.has(c.properties.name))] };
}

/** Simplifying can turn a tiny shape inside-out, so it covers the whole globe. Flip those rings back. */
function rewind(f: Named): Named {
    if (geoArea(f) <= 2 * Math.PI) return f;
    const g = f.geometry;
    const rev = (poly: number[][][]) => poly.map((ring) => [...ring].reverse());
    if (g.type === 'Polygon') return { ...f, geometry: { ...g, coordinates: rev(g.coordinates) } };
    if (g.type === 'MultiPolygon') return { ...f, geometry: { ...g, coordinates: g.coordinates.map(rev) } };
    return f;
}

/** Loads world countries plus US, India, Canada and Australia regions once. */
function loadBaseGeo(): Promise<BaseGeo> {
    if (!cache) {
        cache = Promise.all(['/geo/countries.json', '/geo/states-10m.json', '/geo/regions.json'].map((u) => fetch(u).then((r) => r.json())))
            .then(([world, us, regions]: Topology[]) => {
                const pick = (t: Topology, key: string) => (feature(t, t.objects[key] as GeometryCollection<{ name: string }>).features as Named[]).map(rewind);
                const countries = pick(world, 'countries');
                const usStates = pick(us, 'states').map((f) => ({ ...f, properties: { ...f.properties, country: 'USA' } }));
                return { countries, regions: [...usStates, ...pick(regions, 'regions')] };
            });
    }
    return cache;
}

/** Loads the shapes and works out what is lit for `countries` (default: the seed list, used by the design lab). */
export function loadTravelGeo(countries: Country[] = COUNTRIES): Promise<TravelGeo> {
    return loadBaseGeo().then((base) => withLit(base, countries));
}

/** The shapes, lit for the live travel data from <TravelDataProvider>. */
export function useTravelGeo() {
    const { countries } = useTravelData();
    const [base, setBase] = useState<BaseGeo | null>(null);
    useEffect(() => {
        let alive = true;
        loadBaseGeo().then((g) => alive && setBase(g)).catch(() => {});
        return () => { alive = false; };
    }, []);
    return useMemo(() => (base ? withLit(base, countries) : null), [base, countries]);
}

/** Seed count, for the design lab. Live pages use totalRegions(countries). */
export const TOTAL_REGIONS = totalRegions(COUNTRIES);
