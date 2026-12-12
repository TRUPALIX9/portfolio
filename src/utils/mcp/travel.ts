import { ObjectId } from 'mongodb';
import { COUNTRIES, HOMES, PLACES } from '@/data/travel';
import { bingeDb } from '@/utils/binge';
import { ids, text, toolError, type McpModule } from './shared';

/**
 * Travel (/travel). Visitor suggestions live in MongoDB and are fully managed here.
 * The visited map (countries, regions, places) is code in src/data/travel.ts, so this module reads it only.
 */

const SUGGESTIONS = 'travel_suggestions';

export const travelModule: McpModule = {
    tools: [
        {
            name: 'travel_overview',
            title: 'Travel: where Trupal has been',
            description: 'Countries, states/provinces, cities and named places on the travel map. Read-only: the map is edited in code (src/data/travel.ts).',
            inputSchema: { type: 'object', properties: {} },
            annotations: { readOnlyHint: true },
        },
        {
            name: 'travel_suggestions',
            title: 'Travel: visitor suggestions',
            description: 'Places visitors suggested. Default: only new ones. Approved ones show on /travel as "visitors say go here".',
            inputSchema: { type: 'object', properties: { status: { type: 'string', enum: ['new', 'approved', 'dismissed', 'all'] } } },
            annotations: { readOnlyHint: true },
        },
        {
            name: 'travel_review_suggestions',
            title: 'Travel: approve or dismiss suggestions',
            description: 'Approve (shows on /travel), dismiss, or reset to new.',
            inputSchema: {
                type: 'object',
                properties: { ids: { type: 'array', items: { type: 'string' } }, status: { type: 'string', enum: ['new', 'approved', 'dismissed'] } },
                required: ['ids', 'status'],
            },
        },
    ],

    async call(name, args) {
        switch (name) {
            case 'travel_overview':
                return text({
                    countries: COUNTRIES.map((c) => ({
                        country: c.label,
                        regions: c.regions ? { visited: c.regions.visited, of: `${c.regions.visited.length} of ${c.regions.total} ${c.regions.noun}` } : undefined,
                        cities: c.cities,
                    })),
                    homes: HOMES.map((h) => h.name),
                    places: PLACES.map(({ name, country, note }) => ({ name, country, note })),
                    edit: 'To change the map, edit src/data/travel.ts in the portfolio repo.',
                });
            case 'travel_suggestions': {
                const db = await bingeDb();
                const status = args.status === 'all' ? undefined : typeof args.status === 'string' ? args.status : 'new';
                const docs = await db.collection(SUGGESTIONS).find(status ? { status } : {}, { projection: { ipHash: 0 } }).sort({ createdAt: -1 }).limit(200).toArray();
                return text(docs.map(({ _id, ...d }) => ({ id: String(_id), ...d })));
            }
            case 'travel_review_suggestions': {
                const list = ids(args.ids).filter((id) => ObjectId.isValid(id));
                if (!list.length || !['new', 'approved', 'dismissed'].includes(args.status as string)) return toolError('ids and a valid status are required.');
                const db = await bingeDb();
                const res = await db
                    .collection(SUGGESTIONS)
                    .updateMany({ _id: { $in: list.map((id) => new ObjectId(id)) } }, { $set: { status: args.status, reviewedAt: new Date().toISOString() } });
                try {
                    const { revalidatePath } = await import('next/cache');
                    revalidatePath('/api/travel/wishlist');
                } catch {
                    // The wishlist refreshes on its own every 5 minutes.
                }
                return text(`Marked ${res.modifiedCount} suggestion(s) ${args.status}.`);
            }
            default:
                return null;
        }
    },
};
