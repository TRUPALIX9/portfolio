import type { Db } from 'mongodb';
import { ADVENTURES, type Adventure, type AdventureCategory } from '@/data/adventures';
import { GAMES, SPORTS, type Game, type Sport } from '@/data/sports';

/**
 * The About page's lists (profile facts, sports, video games, bucket list) live in one MongoDB document
 * so they can be edited over MCP. The first read seeds it from src/data; if the database is down, pages use those files.
 */

export type Profile = { livesIn: string; grewUp: string; watches: string; marvelHero: string };
export type AboutData = { profile: Profile; sports: Sport[]; games: Game[]; adventures: Adventure[] };

export const PROFILE_SEED: Profile = { livesIn: 'Georgia, USA', grewUp: 'Ahmedabad, India', watches: 'Way too many series', marvelHero: 'Moon Knight' };
export const ABOUT_SEED: AboutData = { profile: PROFILE_SEED, sports: SPORTS, games: GAMES, adventures: ADVENTURES };

export const PLATFORMS: Game['platform'][] = ['PC', 'Mobile', 'Console', 'Mobile & PC'];
export const SPORT_KINDS: Sport['kind'][] = ['Team', 'Racket', 'Indian classic', 'Combat', 'Track', 'Field', 'Fun', 'Screen'];
export const CATEGORIES: AdventureCategory[] = ['Air', 'Water', 'Land'];
/** Icons SportIcon can draw. Anything else falls back to a generic one. */
export const SPORT_ICONS = ['soccer', 'cricket', 'volleyball', 'badminton', 'tennis', 'pickleball', 'bowling', 'paintball', 'khokho', 'kabaddi', 'wrestling', 'track', 'highjump', 'longjump', 'discus', 'hammer', 'shotput', 'javelin', 'games'];

const COLLECTION = 'about_profile';
const DOC_ID = 'about';
type AboutDoc = AboutData & { _id: string; updatedAt: string };

async function db(): Promise<Db> {
    const { getDb } = await import('./mongodb');
    return getDb();
}

async function readDoc(): Promise<AboutData> {
    const col = (await db()).collection<AboutDoc>(COLLECTION);
    const doc = await col.findOne({ _id: DOC_ID });
    if (doc) return { profile: { ...PROFILE_SEED, ...doc.profile }, sports: doc.sports ?? [], games: doc.games ?? [], adventures: doc.adventures ?? [] };
    await col.updateOne({ _id: DOC_ID }, { $setOnInsert: { ...ABOUT_SEED, updatedAt: new Date().toISOString() } }, { upsert: true });
    return structuredClone(ABOUT_SEED);
}

/** The live About data, or the seed files if the database is unavailable. */
export async function getAboutData(): Promise<AboutData> {
    try {
        return await readDoc();
    } catch (error) {
        console.error('About: database unavailable, using src/data', error);
        return ABOUT_SEED;
    }
}

/** Reads, changes and saves in one step, then refreshes /about. `change` returns a string to refuse. */
export async function editAbout(change: (data: AboutData) => void | string): Promise<AboutData> {
    const data = await readDoc();
    const problem = change(data);
    if (typeof problem === 'string') throw new Error(problem);
    await (await db()).collection<AboutDoc>(COLLECTION).updateOne({ _id: DOC_ID }, { $set: { ...data, updatedAt: new Date().toISOString() } }, { upsert: true });
    try {
        const { revalidatePath } = await import('next/cache');
        revalidatePath('/about');
    } catch {
        // Outside a request; the page refreshes on its own timer.
    }
    return data;
}

const s = (v: unknown, max = 120) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
const key = (v: unknown) => s(v).toLowerCase();
const list = (v: unknown) => (Array.isArray(v) ? v.map((x) => s(x)).filter(Boolean).slice(0, 12) : undefined);

/** Icons are a path under /public or an https image URL (App Store / Steam artwork). */
function icon(v: unknown): string | undefined | null {
    const val = s(v, 400);
    if (!val) return undefined;
    if (val.startsWith('/games/') || /^https:\/\/[^\s"'<>]+$/.test(val)) return val;
    return null;
}

function apply<T extends object>(target: T, fields: Partial<Record<keyof T, unknown>>) {
    for (const [k, v] of Object.entries(fields)) {
        if (v === undefined) continue;
        if (v === '' || v === null) delete (target as Record<string, unknown>)[k];
        else (target as Record<string, unknown>)[k] = v;
    }
}

/** Adds a game, or updates it when one with this name (or `rename_from`) exists. */
export function saveGame(data: AboutData, args: Record<string, unknown>): string | void {
    const name = s(args.name);
    if (!name) return 'name is required.';
    const from = key(args.rename_from) || key(name);
    const existing = data.games.find((g) => key(g.name) === from);
    const platform = args.platform === undefined ? undefined : PLATFORMS.find((p) => p === args.platform);
    if (args.platform !== undefined && !platform) return `platform must be one of ${PLATFORMS.join(', ')}.`;
    if (!existing && !platform) return 'platform is required for a new game.';
    const ic = icon(args.icon);
    if (ic === null) return 'icon must be an https image URL or a /games/... path.';
    const href = args.href === undefined ? undefined : s(args.href, 300);
    if (href && !/^https:\/\//.test(href)) return 'href must be an https URL.';
    if (existing && key(args.rename_from) && key(name) !== key(args.rename_from) && data.games.some((g) => key(g.name) === key(name))) return `${name} already exists.`;
    const fields: Partial<Record<keyof Game, unknown>> = {
        name,
        platform,
        genre: args.genre === undefined ? undefined : s(args.genre, 60),
        icon: args.icon === undefined ? undefined : ic ?? '',
        series: args.series === undefined ? undefined : s(args.series, 60),
        href,
        pending: args.pending === undefined ? undefined : args.pending === true ? true : '',
    };
    if (existing) apply(existing, fields);
    else {
        const game = { name, platform: platform! } as Game;
        apply(game, fields);
        data.games.push(game);
    }
}

export function removeGame(data: AboutData, name: unknown): string | void {
    const i = data.games.findIndex((g) => key(g.name) === key(name));
    if (i < 0) return `No game called ${s(name)}.`;
    data.games.splice(i, 1);
}

export function saveSport(data: AboutData, args: Record<string, unknown>): string | void {
    const name = s(args.name);
    if (!name) return 'name is required.';
    const existing = data.sports.find((x) => key(x.name) === key(name));
    const kind = args.kind === undefined ? undefined : SPORT_KINDS.find((k) => k === args.kind);
    if (args.kind !== undefined && !kind) return `kind must be one of ${SPORT_KINDS.join(', ')}.`;
    if (!existing && !kind) return 'kind is required for a new sport.';
    const ic = args.icon === undefined ? undefined : SPORT_ICONS.includes(s(args.icon)) ? s(args.icon) : 'games';
    if (existing) apply(existing, { kind, icon: ic });
    else data.sports.push({ name, kind: kind!, icon: ic ?? 'games', world: 'real' });
}

export function removeSport(data: AboutData, name: unknown): string | void {
    const i = data.sports.findIndex((x) => key(x.name) === key(name));
    if (i < 0) return `No sport called ${s(name)}.`;
    data.sports.splice(i, 1);
}

export function saveAdventure(data: AboutData, args: Record<string, unknown>): string | void {
    const activity = s(args.activity);
    if (!activity) return 'activity is required.';
    const existing = data.adventures.find((a) => key(a.activity) === key(activity));
    const category = args.category === undefined ? undefined : CATEGORIES.find((c) => c === args.category);
    if (args.category !== undefined && !category) return `category must be one of ${CATEGORIES.join(', ')}.`;
    const status = args.status === undefined ? undefined : args.status === 'done' || args.status === 'planned' ? args.status : null;
    if (status === null) return 'status must be done or planned.';
    if (!existing && (!category || !status)) return 'category and status are required for a new activity.';
    const fields: Partial<Record<keyof Adventure, unknown>> = {
        category,
        status,
        note: args.note === undefined ? undefined : s(args.note, 80),
        items: args.items === undefined ? undefined : list(args.items)?.length ? list(args.items) : '',
    };
    if (existing) apply(existing, fields);
    else {
        const adv = { activity, category: category!, status: status! } as Adventure;
        apply(adv, fields);
        data.adventures.push(adv);
    }
}

export function removeAdventure(data: AboutData, activity: unknown): string | void {
    const i = data.adventures.findIndex((a) => key(a.activity) === key(activity));
    if (i < 0) return `No activity called ${s(activity)}.`;
    data.adventures.splice(i, 1);
}

export function setProfile(data: AboutData, args: Record<string, unknown>): string | void {
    const keys: (keyof Profile)[] = ['livesIn', 'grewUp', 'watches', 'marvelHero'];
    let changed = false;
    for (const k of keys) {
        const v = s(args[k], 60);
        if (v) {
            data.profile[k] = v;
            changed = true;
        }
    }
    if (!changed) return `Give at least one of ${keys.join(', ')}.`;
}
