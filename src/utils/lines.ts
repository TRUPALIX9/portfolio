import type { Db } from 'mongodb';
import { LANGS, SHAYARI, THEMES, type Lang, type Sher, type ThemeId } from '@/data/shayari';

/**
 * Lines (lines.trupalpatel.com) live in MongoDB so they can be managed from /playground and over MCP.
 * The first read seeds the collection from src/data/shayari.ts; if the database can't be reached
 * the public page falls back to that file.
 */

export const LINES = 'lines_entries';
export type LineStatus = 'draft' | 'published' | 'archived';
export const STATUSES: LineStatus[] = ['draft', 'published', 'archived'];

export type LineEntry = Sher & {
    lang: Lang;
    status: LineStatus;
    /** Higher shows first. */
    order: number;
    /** Where a proposal came from (a reel URL, "chat", ...). */
    origin?: string;
    /** Why the assistant suggested it, shown in the admin review. */
    note?: string;
    createdAt: string;
    updatedAt: string;
};

export const isLang = (v: unknown): v is Lang => LANGS.some((l) => l.id === v);
export const isTheme = (v: unknown): v is ThemeId => typeof v === 'string' && v in THEMES;

async function db(): Promise<Db> {
    // Imported lazily: utils/mongodb throws at import time when MONGODB_URI is missing.
    const { getDb } = await import('./mongodb');
    return getDb();
}

let seeded = false;

/** Fills an empty collection with the lines from shayari.ts (once per server). */
async function ensureSeeded(database: Db) {
    if (seeded) return;
    const col = database.collection<LineEntry>(LINES);
    if ((await col.estimatedDocumentCount()) === 0) {
        const now = new Date().toISOString();
        const docs: LineEntry[] = [];
        for (const { id: lang } of LANGS) {
            const list = SHAYARI[lang];
            list.forEach((s, i) => docs.push({ ...s, lang, status: 'published', order: list.length - i, createdAt: now, updatedAt: now }));
        }
        if (docs.length) await col.insertMany(docs);
    }
    await col.createIndex({ id: 1 }, { unique: true });
    seeded = true;
}

export async function linesCollection() {
    const database = await db();
    await ensureSeeded(database);
    return database.collection<LineEntry>(LINES);
}

const strip = <T extends { _id?: unknown }>({ _id, ...rest }: T) => rest;

export async function listLines(filter: { lang?: Lang; status?: LineStatus; theme?: ThemeId } = {}) {
    const col = await linesCollection();
    const docs = await col.find(filter).sort({ lang: 1, order: -1 }).toArray();
    return docs.map(strip) as LineEntry[];
}

/** Published lines per notebook, for the public page. Falls back to shayari.ts if the database is unavailable. */
export async function getPublishedLines(): Promise<Record<Lang, Sher[]>> {
    try {
        const docs = await listLines({ status: 'published' });
        const out = { hi: [], en: [], gu: [] } as Record<Lang, Sher[]>;
        for (const d of docs) {
            const { id, lines, roman, theme, author, source, written, sample } = d;
            out[d.lang].push(Object.fromEntries(Object.entries({ id, lines, roman, theme, author, source, written, sample }).filter(([, v]) => v !== undefined)) as Sher);
        }
        return out;
    } catch (error) {
        console.error('Lines: database unavailable, using shayari.ts', error);
        return SHAYARI;
    }
}

const clean = (v: unknown) => (typeof v === 'string' && v.trim() ? v.trim() : undefined);
const cleanLines = (v: unknown) =>
    Array.isArray(v) ? v.map((x) => (typeof x === 'string' ? x.trim() : '')).filter(Boolean).slice(0, 12) : [];

function slugify(text: string) {
    const ascii = text.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 32);
    return ascii || 'line';
}

export type LineInput = {
    id?: string;
    lang?: unknown;
    lines?: unknown;
    roman?: unknown;
    theme?: unknown;
    author?: unknown;
    source?: unknown;
    written?: unknown;
    origin?: unknown;
    note?: unknown;
    status?: unknown;
};

/** Validates and normalises the editable fields. Returns an error string on bad input. */
export function parseFields(input: LineInput, partial = false): Partial<LineEntry> | string {
    const out: Partial<LineEntry> = {};
    if (!partial || input.lang !== undefined) {
        if (!isLang(input.lang)) return 'lang must be hi, en or gu.';
        out.lang = input.lang;
    }
    if (!partial || input.lines !== undefined) {
        const lines = cleanLines(input.lines);
        if (!lines.length) return 'lines must be a non-empty list of strings.';
        out.lines = lines;
    }
    if (input.theme !== undefined) {
        if (input.theme === null || input.theme === '') out.theme = undefined;
        else if (!isTheme(input.theme)) return `theme must be one of: ${Object.keys(THEMES).join(', ')}.`;
        else out.theme = input.theme;
    }
    if (input.roman !== undefined) {
        const roman = cleanLines(input.roman);
        out.roman = roman.length ? roman : undefined;
    }
    for (const key of ['author', 'written', 'origin', 'note'] as const) {
        if (input[key] !== undefined) out[key] = clean(input[key]);
    }
    if (input.source !== undefined) {
        const source = clean(input.source);
        if (source && !/^https?:\/\//.test(source)) return 'source must be an http(s) URL.';
        out.source = source;
    }
    if (input.status !== undefined) {
        if (!STATUSES.includes(input.status as LineStatus)) return 'status must be draft, published or archived.';
        out.status = input.status as LineStatus;
    }
    return out;
}

/** Splits fields into $set and $unset so clearing a field removes it. */
function toUpdate(fields: Partial<LineEntry>) {
    const $set: Record<string, unknown> = { updatedAt: new Date().toISOString() };
    const $unset: Record<string, ''> = {};
    for (const [k, v] of Object.entries(fields)) {
        if (v === undefined) $unset[k] = '';
        else $set[k] = v;
    }
    return Object.keys($unset).length ? { $set, $unset } : { $set };
}

export async function createLine(input: LineInput, defaultStatus: LineStatus = 'draft') {
    const fields = parseFields(input);
    if (typeof fields === 'string') throw new Error(fields);
    const col = await linesCollection();
    const lang = fields.lang!;
    const top = await col.find({ lang }).sort({ order: -1 }).limit(1).next();
    let id = clean(input.id) ? slugify(input.id!) : slugify(fields.lines![0]);
    while (await col.findOne({ id })) id = `${id.replace(/-\d+$/, '')}-${Math.floor(Math.random() * 9000 + 1000)}`;
    const now = new Date().toISOString();
    const doc = Object.fromEntries(
        Object.entries({ ...fields, id, status: fields.status ?? defaultStatus, order: (top?.order ?? 0) + 1, createdAt: now, updatedAt: now }).filter(([, v]) => v !== undefined),
    ) as LineEntry;
    await col.insertOne({ ...doc });
    return doc;
}

export async function updateLine(id: string, input: LineInput) {
    const fields = parseFields(input, true);
    if (typeof fields === 'string') throw new Error(fields);
    const col = await linesCollection();
    const res = await col.findOneAndUpdate({ id }, toUpdate(fields), { returnDocument: 'after' });
    if (!res) throw new Error(`No line with id "${id}".`);
    return strip(res) as LineEntry;
}

/** Swaps a line with its neighbour in the same notebook. */
export async function moveLine(id: string, direction: 'up' | 'down') {
    const col = await linesCollection();
    const line = await col.findOne({ id });
    if (!line) throw new Error(`No line with id "${id}".`);
    const neighbour = await col
        .find({ lang: line.lang, order: direction === 'up' ? { $gt: line.order } : { $lt: line.order } })
        .sort({ order: direction === 'up' ? 1 : -1 })
        .limit(1)
        .next();
    if (!neighbour) return;
    await col.updateOne({ id: line.id }, { $set: { order: neighbour.order } });
    await col.updateOne({ id: neighbour.id }, { $set: { order: line.order } });
}

/** Deletes a line for good. Published lines must be unpublished or archived first. */
export async function deleteLine(id: string) {
    const col = await linesCollection();
    const line = await col.findOne({ id });
    if (!line) throw new Error(`No line with id "${id}".`);
    if (line.status === 'published') throw new Error('Unpublish or archive a published line before deleting it.');
    await col.deleteOne({ id });
}

export async function revalidateLines() {
    try {
        const { revalidatePath } = await import('next/cache');
        revalidatePath('/lines');
        revalidatePath('/');
    } catch {
        // Outside a request (scripts); the page revalidates on its own timer.
    }
}
