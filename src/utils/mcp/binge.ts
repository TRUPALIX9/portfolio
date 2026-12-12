import { ObjectId } from 'mongodb';
import {
    SUGGESTIONS,
    TITLES,
    bingeDb,
    cleanSeasons,
    searchFilms,
    searchSeries,
    seriesStatus,
    str,
    toSuggestion,
    toTitle,
    tvmazeSeasons,
    type BingeSeason,
    type BingeStatus,
    type BingeTitle,
} from '@/utils/binge';
import { UPDATES, applyUpdate, type BingeUpdate } from '@/utils/binge-sync';
import { ids, text, toolError, type McpModule } from './shared';

/** True TV (/binge): the watch list, visitor suggestions and the weekly sync's findings. */

const STATUSES: BingeStatus[] = ['watchlist', 'watching', 'seen', 'left'];
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const asTitle = (doc: any) => toTitle(doc);
const brief = (t: BingeTitle) => ({
    id: t.id,
    kind: t.kind,
    title: t.title,
    year: t.year,
    status: t.status,
    recommended: t.recommended,
    shelf: t.shelf,
    note: t.note || undefined,
    seasons: t.kind === 'series' ? t.seasons.map((s) => `S${s.number}: ${s.complete ? 'done' : `${s.seenEpisodes.length}/${s.episodes ?? '?'}`}`).join(', ') : undefined,
});

async function findTitle(id: unknown) {
    if (typeof id !== 'string' || !ObjectId.isValid(id)) throw new Error('A valid title id is required (from binge_list).');
    const db = await bingeDb();
    const doc = await db.collection(TITLES).findOne({ _id: new ObjectId(id) });
    if (!doc) throw new Error('No title with that id.');
    return { db, doc: asTitle(doc) };
}

/** Marks seasons watched: whole seasons, or a season up to an episode. */
function markWatched(seasons: BingeSeason[], args: Record<string, unknown>): BingeSeason[] {
    let next = seasons.map((s) => ({ ...s }));
    const whole = Array.isArray(args.seasons_done) ? (args.seasons_done as unknown[]).filter((n): n is number => Number.isInteger(n)) : [];
    for (const n of whole) {
        const s = next.find((x) => x.number === n);
        if (s) Object.assign(s, { complete: true, seenEpisodes: s.episodes ? Array.from({ length: s.episodes }, (_, k) => k + 1) : s.seenEpisodes });
        else next.push({ number: n, episodes: null, seenEpisodes: [], complete: true });
    }
    const upTo = args.watched_up_to as { season?: unknown; episode?: unknown } | undefined;
    if (upTo && Number.isInteger(upTo.season) && Number.isInteger(upTo.episode)) {
        const season = upTo.season as number;
        const episode = upTo.episode as number;
        next = next.map((s) => {
            if (s.number < season) return { ...s, complete: true, seenEpisodes: s.episodes ? Array.from({ length: s.episodes }, (_, k) => k + 1) : s.seenEpisodes };
            if (s.number === season) {
                const seen = Array.from({ length: episode }, (_, k) => k + 1);
                return { ...s, seenEpisodes: seen, complete: s.episodes !== null && episode >= s.episodes };
            }
            return s;
        });
    }
    return cleanSeasons(next.sort((a, b) => a.number - b.number));
}

export const bingeModule: McpModule = {
    tools: [
        {
            name: 'binge_list',
            title: 'True TV: list titles',
            description: 'Series and films on the True TV watch list (/binge). Filter by status, kind or a text query.',
            inputSchema: {
                type: 'object',
                properties: {
                    status: { type: 'string', enum: STATUSES },
                    kind: { type: 'string', enum: ['series', 'film'] },
                    query: { type: 'string', description: 'Case-insensitive match on the title.' },
                    recommended: { type: 'boolean' },
                },
            },
            annotations: { readOnlyHint: true },
        },
        {
            name: 'binge_search',
            title: 'True TV: search catalogues',
            description: 'Search TVMaze (series) and Wikidata (films) before adding, to get the right title, year, poster and source id.',
            inputSchema: { type: 'object', properties: { query: { type: 'string' }, kind: { type: 'string', enum: ['series', 'film'] } }, required: ['query', 'kind'] },
            annotations: { readOnlyHint: true },
        },
        {
            name: 'binge_add',
            title: 'True TV: add a title',
            description: 'Add a series or film. Pass source and sourceId from binge_search so seasons and the poster load; series seasons come from TVMaze automatically.',
            inputSchema: {
                type: 'object',
                properties: {
                    kind: { type: 'string', enum: ['series', 'film'] },
                    title: { type: 'string' },
                    year: { type: 'integer' },
                    source: { type: 'string', enum: ['tvmaze', 'wikidata', 'manual'] },
                    sourceId: { type: 'string' },
                    image: { type: 'string', description: 'https poster URL from binge_search.' },
                    genres: { type: 'array', items: { type: 'string' } },
                    status: { type: 'string', enum: STATUSES },
                    shelf: { type: 'string', description: 'Grouping, e.g. "Comedy" or "Marvel & comics".' },
                    note: { type: 'string', description: "Trupal's short take, shown on the site." },
                    recommended: { type: 'boolean' },
                },
                required: ['kind', 'title'],
            },
        },
        {
            name: 'binge_update',
            title: 'True TV: update a title',
            description:
                'Change status, recommended, shelf or note, or mark progress: seasons_done (whole seasons) or watched_up_to {season, episode}. Series status follows progress unless status is given.',
            inputSchema: {
                type: 'object',
                properties: {
                    id: { type: 'string' },
                    status: { type: 'string', enum: STATUSES },
                    recommended: { type: 'boolean' },
                    shelf: { type: 'string' },
                    note: { type: 'string' },
                    seasons_done: { type: 'array', items: { type: 'integer' } },
                    watched_up_to: { type: 'object', properties: { season: { type: 'integer' }, episode: { type: 'integer' } }, required: ['season', 'episode'] },
                },
                required: ['id'],
            },
        },
        {
            name: 'binge_remove',
            title: 'True TV: remove a title',
            description: 'Remove a title from the list for good. Ask the user first.',
            inputSchema: { type: 'object', properties: { id: { type: 'string' } }, required: ['id'] },
            annotations: { destructiveHint: true },
        },
        {
            name: 'binge_suggestions',
            title: 'True TV: visitor suggestions',
            description: 'Titles visitors suggested. Default: only new ones.',
            inputSchema: { type: 'object', properties: { status: { type: 'string', enum: ['new', 'added', 'dismissed', 'all'] } } },
            annotations: { readOnlyHint: true },
        },
        {
            name: 'binge_review_suggestions',
            title: 'True TV: mark suggestions',
            description: 'Mark visitor suggestions added, dismissed or new. Adding the title itself is a separate binge_add.',
            inputSchema: {
                type: 'object',
                properties: { ids: { type: 'array', items: { type: 'string' } }, status: { type: 'string', enum: ['new', 'added', 'dismissed'] } },
                required: ['ids', 'status'],
            },
        },
        {
            name: 'binge_updates',
            title: 'True TV: sync findings',
            description: 'What the weekly sync found: new seasons, coming-soon dates, fixes. Default: only new ones.',
            inputSchema: { type: 'object', properties: { status: { type: 'string', enum: ['new', 'all'] } } },
            annotations: { readOnlyHint: true },
        },
        {
            name: 'binge_review_updates',
            title: 'True TV: apply or dismiss findings',
            description: 'Apply or dismiss sync findings by id.',
            inputSchema: {
                type: 'object',
                properties: { ids: { type: 'array', items: { type: 'string' } }, action: { type: 'string', enum: ['apply', 'dismiss'] } },
                required: ['ids', 'action'],
            },
        },
    ],

    async call(name, args) {
        switch (name) {
            case 'binge_list': {
                const db = await bingeDb();
                const filter: Record<string, unknown> = {};
                if (STATUSES.includes(args.status as BingeStatus)) filter.status = args.status;
                if (args.kind === 'series' || args.kind === 'film') filter.kind = args.kind;
                if (typeof args.recommended === 'boolean') filter.recommended = args.recommended;
                if (typeof args.query === 'string' && args.query.trim()) filter.title = { $regex: args.query.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), $options: 'i' };
                const docs = await db.collection(TITLES).find(filter).sort({ updatedAt: -1 }).limit(500).toArray();
                return text(docs.map((d) => brief(asTitle(d))));
            }
            case 'binge_search': {
                const q = str(args.query, 100);
                if (q.length < 2) return toolError('query is required.');
                const hits = args.kind === 'film' ? await searchFilms(q) : await searchSeries(q);
                return text(hits.map(({ blurb, ...h }) => ({ ...h, blurb: blurb.slice(0, 160) })));
            }
            case 'binge_add': {
                const kind = args.kind === 'film' ? 'film' : 'series';
                const title = str(args.title, 200);
                if (!title) return toolError('title is required.');
                const source = args.source === 'tvmaze' || args.source === 'wikidata' ? args.source : 'manual';
                const sourceId = str(args.sourceId, 40) || null;
                const db = await bingeDb();
                if (sourceId && (await db.collection(TITLES).findOne({ source, sourceId }))) return toolError(`${title} is already on the list.`);
                const seasons = kind === 'series' && source === 'tvmaze' && sourceId ? await tvmazeSeasons(sourceId).catch(() => []) : [];
                const status: BingeStatus = STATUSES.includes(args.status as BingeStatus) ? (args.status as BingeStatus) : kind === 'series' ? seriesStatus(seasons) : 'watchlist';
                const now = new Date().toISOString();
                const doc: Omit<BingeTitle, 'id'> = {
                    kind,
                    source,
                    sourceId,
                    title,
                    year: Number.isInteger(args.year) ? (args.year as number) : null,
                    image: typeof args.image === 'string' && args.image.startsWith('https://') ? args.image.slice(0, 500) : null,
                    genres: Array.isArray(args.genres) ? (args.genres as unknown[]).filter((g): g is string => typeof g === 'string').slice(0, 8) : [],
                    shelf: str(args.shelf, 60),
                    status,
                    recommended: args.recommended === true,
                    seasons: status === 'seen' ? markWatched(seasons, { seasons_done: seasons.map((s) => s.number) }) : seasons,
                    note: str(args.note, 600),
                    addedAt: now,
                    updatedAt: now,
                };
                const result = await db.collection(TITLES).insertOne(doc);
                return text(brief({ id: result.insertedId.toString(), ...doc }));
            }
            case 'binge_update': {
                const { db, doc } = await findTitle(args.id);
                const set: Record<string, unknown> = { updatedAt: new Date().toISOString() };
                if (typeof args.recommended === 'boolean') set.recommended = args.recommended;
                if (typeof args.note === 'string') set.note = str(args.note, 600);
                if (typeof args.shelf === 'string') set.shelf = str(args.shelf, 60);
                if (args.seasons_done !== undefined || args.watched_up_to !== undefined) {
                    const seasons = markWatched(doc.seasons, args);
                    set.seasons = seasons;
                    if (doc.status !== 'left') set.status = seriesStatus(seasons);
                }
                if (STATUSES.includes(args.status as BingeStatus)) set.status = args.status;
                const after = await db.collection(TITLES).findOneAndUpdate({ _id: new ObjectId(doc.id) }, { $set: set }, { returnDocument: 'after' });
                return text(brief(asTitle(after)));
            }
            case 'binge_remove': {
                const { db, doc } = await findTitle(args.id);
                await db.collection(TITLES).deleteOne({ _id: new ObjectId(doc.id) });
                return text(`Removed ${doc.title}.`);
            }
            case 'binge_suggestions': {
                const db = await bingeDb();
                const status = typeof args.status === 'string' && args.status !== 'all' ? args.status : args.status === 'all' ? undefined : 'new';
                const docs = await db.collection(SUGGESTIONS).find(status ? { status } : {}).sort({ createdAt: -1 }).limit(200).toArray();
                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                return text(docs.map((d) => toSuggestion(d as any)));
            }
            case 'binge_review_suggestions': {
                const list = ids(args.ids).filter((id) => ObjectId.isValid(id));
                if (!list.length || !['new', 'added', 'dismissed'].includes(args.status as string)) return toolError('ids and a valid status are required.');
                const db = await bingeDb();
                const res = await db.collection(SUGGESTIONS).updateMany({ _id: { $in: list.map((id) => new ObjectId(id)) } }, { $set: { status: args.status } });
                return text(`Marked ${res.modifiedCount} suggestion(s) ${args.status}.`);
            }
            case 'binge_updates': {
                const db = await bingeDb();
                const docs = await db.collection(UPDATES).find(args.status === 'all' ? {} : { status: 'new' }).sort({ date: 1, createdAt: -1 }).limit(200).toArray();
                return text(docs.map(({ _id, title, kind, detail, date, status }) => ({ id: String(_id), title, kind, detail, date, status })));
            }
            case 'binge_review_updates': {
                const list = ids(args.ids).filter((id) => ObjectId.isValid(id));
                if (!list.length || !['apply', 'dismiss'].includes(args.action as string)) return toolError('ids and action (apply or dismiss) are required.');
                const db = await bingeDb();
                const results = [];
                for (const id of list) {
                    const doc = await db.collection(UPDATES).findOne({ _id: new ObjectId(id) });
                    if (!doc) { results.push({ id, ok: false, error: 'Not found.' }); continue; }
                    try {
                        if (args.action === 'apply') await applyUpdate(db, { ...(doc as unknown as BingeUpdate), id });
                        await db.collection(UPDATES).updateOne({ _id: doc._id }, { $set: { status: args.action === 'apply' ? 'applied' : 'dismissed', reviewedAt: new Date().toISOString() } });
                        results.push({ id, ok: true });
                    } catch (err) {
                        results.push({ id, ok: false, error: err instanceof Error ? err.message : 'Failed.' });
                    }
                }
                return text(results);
            }
            default:
                return null;
        }
    },
};
