import type { Db } from 'mongodb';
import { TRAVEL_SEED, type Country, type Place, type TravelData } from '@/data/travel';

/**
 * The travel map lives in one MongoDB document so it can be edited over MCP.
 * The first read seeds it from src/data/travel.ts; if the database can't be reached, pages use that file.
 */

const COLLECTION = 'travel_map';
const DOC_ID = 'map';
type MapDoc = TravelData & { _id: string; updatedAt: string };

/** Countries whose states/provinces exist on the map. Others can only be lit as a whole. */
export const REGION_COUNTRIES = ['India', 'United States', 'Canada', 'Australia'];

async function db(): Promise<Db> {
    const { getDb } = await import('./mongodb');
    return getDb();
}

async function readDoc(): Promise<TravelData> {
    const col = (await db()).collection<MapDoc>(COLLECTION);
    const doc = await col.findOne({ _id: DOC_ID });
    if (doc) return { countries: doc.countries, homes: doc.homes, places: doc.places };
    await col.updateOne({ _id: DOC_ID }, { $setOnInsert: { ...TRAVEL_SEED, updatedAt: new Date().toISOString() } }, { upsert: true });
    return structuredClone(TRAVEL_SEED);
}

/** The live map, or the seed file if the database is unavailable. */
export async function getTravelData(): Promise<TravelData> {
    try {
        return await readDoc();
    } catch (error) {
        console.error('Travel: database unavailable, using data/travel.ts', error);
        return TRAVEL_SEED;
    }
}

/** Reads, changes and saves the map in one step, then refreshes the pages that show it. */
export async function editTravel(change: (data: TravelData) => void | string): Promise<TravelData> {
    const data = await readDoc();
    const problem = change(data);
    if (typeof problem === 'string') throw new Error(problem);
    await (await db()).collection<MapDoc>(COLLECTION).updateOne({ _id: DOC_ID }, { $set: { ...data, updatedAt: new Date().toISOString() } });
    try {
        const { revalidatePath } = await import('next/cache');
        ['/travel', '/travel/flight', '/about'].forEach((p) => revalidatePath(p));
    } catch {
        // Pages refresh on their own timer.
    }
    return data;
}

const s = (v: unknown, max = 120) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
const list = (v: unknown) => (Array.isArray(v) ? v.map((x) => s(x)).filter(Boolean) : []);

export function parseCoords(v: unknown): [number, number] | null {
    if (!Array.isArray(v) || v.length !== 2) return null;
    const [lon, lat] = v.map(Number);
    return Number.isFinite(lon) && Number.isFinite(lat) && Math.abs(lon) <= 180 && Math.abs(lat) <= 90 ? [lon, lat] : null;
}

export function findCountry(data: TravelData, label: unknown) {
    const key = s(label).toLowerCase();
    return data.countries.find((c) => c.label.toLowerCase() === key || c.name.toLowerCase() === key);
}

/** Adds a visited country. `name` must match the world map (world-atlas), e.g. "United Kingdom", "Japan". */
export function addCountry(data: TravelData, args: Record<string, unknown>): string | void {
    const name = s(args.name);
    const label = s(args.label) || name;
    const center = parseCoords(args.center);
    if (!name || !center) return 'name and center [longitude, latitude] are required.';
    if (findCountry(data, label) || findCountry(data, name)) return `${label} is already on the map.`;
    const country: Country = { name, label, center };
    const cities = list(args.cities);
    if (cities.length) country.cities = cities;
    if (typeof args.color === 'string' && /^#[0-9a-f]{6}$/i.test(args.color)) country.color = args.color;
    data.countries.push(country);
}

/** Adds or removes regions and cities, or changes label, center or colour. */
export function updateCountry(data: TravelData, args: Record<string, unknown>): string | void {
    const c = findCountry(data, args.country);
    if (!c) return `No country "${s(args.country)}" on the map. Use travel_add_country first.`;
    const add = list(args.add_regions);
    const remove = list(args.remove_regions);
    if (add.length || remove.length) {
        if (!REGION_COUNTRIES.includes(c.label)) return `${c.label} has no states/provinces on the map; it is lit as a whole.`;
        const visited = new Set(c.regions?.visited ?? []);
        add.forEach((r) => visited.add(r));
        remove.forEach((r) => visited.delete(r));
        c.regions = { noun: c.regions?.noun ?? 'regions', total: c.regions?.total ?? visited.size, visited: [...visited] };
    }
    const addCities = list(args.add_cities);
    const removeCities = list(args.remove_cities).map((x) => x.toLowerCase());
    if (addCities.length || removeCities.length) {
        const cities = [...(c.cities ?? []).filter((x) => !removeCities.includes(x.toLowerCase())), ...addCities.filter((x) => !(c.cities ?? []).includes(x))];
        if (cities.length) c.cities = cities;
        else delete c.cities;
    }
    if (s(args.label)) c.label = s(args.label);
    const center = parseCoords(args.center);
    if (center) c.center = center;
    if (typeof args.color === 'string' && /^#[0-9a-f]{6}$/i.test(args.color)) c.color = args.color;
}

export function removeCountry(data: TravelData, label: unknown): string | void {
    const c = findCountry(data, label);
    if (!c) return `No country "${s(label)}" on the map.`;
    data.countries = data.countries.filter((x) => x !== c);
    data.places = data.places.filter((p) => p.country !== c.label);
}

/** Adds a named place (city, trek, park) or updates the one with the same name. */
export function savePlace(data: TravelData, args: Record<string, unknown>): string | void {
    const name = s(args.name);
    if (!name) return 'name is required.';
    const existing = data.places.find((p) => p.name.toLowerCase() === name.toLowerCase());
    const coords = parseCoords(args.coords) ?? existing?.coords ?? null;
    const country = findCountry(data, args.country)?.label ?? existing?.country;
    if (!coords) return 'coords [longitude, latitude] are required for a new place.';
    if (!country) return 'country must be one already on the map (add it with travel_add_country first).';
    const note = args.note === undefined ? existing?.note : s(args.note, 160) || undefined;
    const place: Place = { name, country, coords, ...(note ? { note } : {}) };
    if (existing) Object.assign(existing, place, note ? {} : { note: undefined });
    else data.places.push(place);
    if (existing && !note) delete existing.note;
}

export function removePlace(data: TravelData, name: unknown): string | void {
    const key = s(name).toLowerCase();
    const before = data.places.length;
    data.places = data.places.filter((p) => p.name.toLowerCase() !== key);
    if (data.places.length === before) return `No place "${s(name)}" on the map.`;
}
