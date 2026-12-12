import type { Db } from 'mongodb';
import { ACTIVITIES, CONTINENTS, EXPLORE, KINDS, knownCountry, registerCountries, type Continent, type ExploreKind, type ExploreSpot } from '@/data/explore';

/**
 * The someday list (/travel/explore) lives in MongoDB so it can be edited over MCP.
 * The first read seeds it from src/data/explore.ts; if the database can't be reached, the page uses that file.
 */

const COLLECTION = 'travel_explore';
type SpotDoc = ExploreSpot & { id: string; createdAt: string; updatedAt: string };

async function col() {
    const { getDb } = await import('./mongodb');
    const db: Db = await getDb();
    return db.collection<SpotDoc>(COLLECTION);
}

function slug(text: string) {
    return text.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'spot';
}

let seeded = false;
async function seededCol() {
    const c = await col();
    if (seeded) return c;
    if ((await c.estimatedDocumentCount()) === 0) {
        const now = new Date().toISOString();
        const used = new Set<string>();
        const docs = EXPLORE.map((s) => {
            let id = slug(`${s.name}-${s.country}`);
            while (used.has(id)) id += '-2';
            used.add(id);
            return { ...s, id, createdAt: now, updatedAt: now };
        });
        await c.insertMany(docs);
    }
    await c.createIndex({ id: 1 }, { unique: true });
    seeded = true;
    return c;
}

const strip = ({ _id, createdAt: _c, updatedAt: _u, ...s }: SpotDoc & { _id?: unknown }) => s as ExploreSpot;

/** All spots, or the seed file if the database is unavailable. */
export async function getExploreSpots(): Promise<ExploreSpot[]> {
    try {
        const docs = await (await seededCol()).find({}).sort({ createdAt: 1 }).toArray();
        const spots = docs.map(strip);
        registerCountries(spots);
        return spots;
    } catch (error) {
        console.error('Explore: database unavailable, using data/explore.ts', error);
        return EXPLORE;
    }
}

const str = (v: unknown, max = 160) => (typeof v === 'string' ? v.trim().slice(0, max) : '');

/** Validates spot fields. `partial` allows updates that change only some of them. */
export function parseSpot(args: Record<string, unknown>, partial = false): Partial<ExploreSpot> | string {
    const out: Partial<ExploreSpot> = {};
    for (const key of ['name', 'where', 'country'] as const) {
        if (args[key] !== undefined || !partial) {
            const v = str(args[key], 120);
            if (!v) return `${key} is required.`;
            out[key] = v;
        }
    }
    if (args.kind !== undefined || !partial) {
        if (!(typeof args.kind === 'string' && args.kind in KINDS)) return `kind must be one of: ${Object.keys(KINDS).join(', ')}.`;
        out.kind = args.kind as ExploreKind;
    }
    if (args.lat !== undefined || args.lon !== undefined || !partial) {
        const lat = Number(args.lat);
        const lon = Number(args.lon);
        if (!Number.isFinite(lat) || !Number.isFinite(lon) || Math.abs(lat) > 90 || Math.abs(lon) > 180) return 'lat and lon are required numbers.';
        out.at = [lat, lon];
    }
    if (args.activities !== undefined) {
        const list = Array.isArray(args.activities) ? args.activities.filter((a): a is string => typeof a === 'string' && a in ACTIVITIES) : [];
        out.activities = [...new Set(list)];
    }
    if (args.note !== undefined) out.note = str(args.note, 240) || undefined;
    if (args.source !== undefined) {
        const source = str(args.source, 400);
        if (source && !/^https?:\/\//.test(source)) return 'source must be an http(s) URL.';
        out.source = source || undefined;
    }
    if (args.continent !== undefined) {
        if (!CONTINENTS.includes(args.continent as Continent)) return `continent must be one of: ${CONTINENTS.join(', ')}.`;
        out.continent = args.continent as Continent;
    }
    if (args.code !== undefined) {
        const code = str(args.code, 2).toUpperCase();
        if (!/^[A-Z]{2}$/.test(code)) return 'code must be a two-letter ISO country code.';
        out.code = code;
    }
    return out;
}

async function refresh() {
    try {
        const { revalidatePath } = await import('next/cache');
        ['/travel', '/travel/explore'].forEach((p) => revalidatePath(p));
    } catch {
        // Pages refresh on their own timer.
    }
}

export async function listSpots(filter: { country?: string; kind?: string; activity?: string } = {}) {
    const q: Record<string, unknown> = {};
    if (filter.country) q.country = { $regex: `^${filter.country.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, $options: 'i' };
    if (filter.kind) q.kind = filter.kind;
    if (filter.activity) q.activities = filter.activity;
    return (await (await seededCol()).find(q).sort({ country: 1, name: 1 }).toArray()).map(strip);
}

export async function addSpot(args: Record<string, unknown>) {
    const fields = parseSpot(args);
    if (typeof fields === 'string') throw new Error(fields);
    if (!knownCountry(fields.country!) && !(fields.code && fields.continent)) {
        // A country the list hasn't seen needs its flag code and continent once.
        const c = await seededCol();
        const known = await c.findOne({ country: fields.country, code: { $exists: true } });
        if (!known) throw new Error(`${fields.country} is new to the list: pass code (ISO 2-letter) and continent.`);
    }
    const c = await seededCol();
    let id = slug(`${fields.name}-${fields.country}`);
    if (await c.findOne({ id })) {
        const dupe = await c.findOne({ id });
        if (dupe && Math.abs(dupe.at[0] - fields.at![0]) < 0.05 && Math.abs(dupe.at[1] - fields.at![1]) < 0.05) throw new Error(`${fields.name} is already on the list (id ${id}).`);
        id = `${id}-${Math.floor(Math.random() * 9000 + 1000)}`;
    }
    const now = new Date().toISOString();
    const doc = Object.fromEntries(Object.entries({ ...fields, id, createdAt: now, updatedAt: now }).filter(([, v]) => v !== undefined)) as SpotDoc;
    await c.insertOne({ ...doc });
    await refresh();
    return strip(doc);
}

export async function updateSpot(id: string, args: Record<string, unknown>) {
    const fields = parseSpot(args, true);
    if (typeof fields === 'string') throw new Error(fields);
    const $set: Record<string, unknown> = { updatedAt: new Date().toISOString() };
    const $unset: Record<string, ''> = {};
    for (const [k, v] of Object.entries(fields)) {
        if (v === undefined) $unset[k] = '';
        else $set[k] = v;
    }
    const res = await (await seededCol()).findOneAndUpdate({ id }, Object.keys($unset).length ? { $set, $unset } : { $set }, { returnDocument: 'after' });
    if (!res) throw new Error(`No spot with id "${id}".`);
    await refresh();
    return strip(res);
}

export async function removeSpot(id: string) {
    const res = await (await seededCol()).deleteOne({ id });
    if (!res.deletedCount) throw new Error(`No spot with id "${id}".`);
    await refresh();
}
