import { ObjectId } from 'mongodb';
import { bingeDb } from '@/utils/binge';
import { REGION_COUNTRIES, addCountry, editTravel, getTravelData, removeCountry, removePlace, savePlace, updateCountry } from '@/utils/travel-store';
import { ids, text, toolError, type McpModule, type ToolArgs } from './shared';

/** Travel (/travel, /travel/flight): the visited map and visitor suggestions, both in MongoDB. */

const SUGGESTIONS = 'travel_suggestions';

export const travelModule: McpModule = {
    tools: [
        {
            name: 'travel_overview',
            title: 'Travel: where Trupal has been',
            description: 'Countries, states/provinces, cities and named places on the travel map. Read this before editing to get exact names.',
            inputSchema: { type: 'object', properties: {} },
            annotations: { readOnlyHint: true },
        },
        {
            name: 'travel_add_country',
            title: 'Travel: add a visited country',
            description: 'Add a country Trupal has visited. name must match the world map (Natural Earth / world-atlas English name, e.g. "Japan", "United Kingdom", "United Arab Emirates"); center is [longitude, latitude] near its middle.',
            inputSchema: {
                type: 'object',
                properties: {
                    name: { type: 'string' },
                    label: { type: 'string', description: 'Display name if different, e.g. "UK".' },
                    center: { type: 'array', items: { type: 'number' }, minItems: 2, maxItems: 2 },
                    cities: { type: 'array', items: { type: 'string' } },
                    color: { type: 'string', description: 'Optional sticker colour, #rrggbb.' },
                },
                required: ['name', 'center'],
            },
        },
        {
            name: 'travel_update_country',
            title: 'Travel: update a country',
            description: `Add/remove visited states or provinces (only for ${REGION_COUNTRIES.join(', ')}; use the map's official English names, e.g. "Tamil Nadu", "British Columbia"), add/remove cities, or change label, center or colour.`,
            inputSchema: {
                type: 'object',
                properties: {
                    country: { type: 'string', description: 'Label or map name.' },
                    add_regions: { type: 'array', items: { type: 'string' } },
                    remove_regions: { type: 'array', items: { type: 'string' } },
                    add_cities: { type: 'array', items: { type: 'string' } },
                    remove_cities: { type: 'array', items: { type: 'string' } },
                    label: { type: 'string' },
                    center: { type: 'array', items: { type: 'number' }, minItems: 2, maxItems: 2 },
                    color: { type: 'string' },
                },
                required: ['country'],
            },
        },
        {
            name: 'travel_remove_country',
            title: 'Travel: remove a country',
            description: 'Remove a country and its named places from the map. Ask the user first.',
            inputSchema: { type: 'object', properties: { country: { type: 'string' } }, required: ['country'] },
            annotations: { destructiveHint: true },
        },
        {
            name: 'travel_save_place',
            title: 'Travel: add or edit a place',
            description: 'Add a named place (city, trek, park, theme park) shown as a pin and flight arc, or update the one with the same name. The country must already be on the map.',
            inputSchema: {
                type: 'object',
                properties: {
                    name: { type: 'string' },
                    country: { type: 'string' },
                    coords: { type: 'array', items: { type: 'number' }, minItems: 2, maxItems: 2, description: '[longitude, latitude]' },
                    note: { type: 'string', description: 'Short note, e.g. "White-water rafting · Jul 2025". Empty string clears it.' },
                },
                required: ['name'],
            },
        },
        {
            name: 'travel_remove_place',
            title: 'Travel: remove a place',
            description: 'Remove a named place. Ask the user first.',
            inputSchema: { type: 'object', properties: { name: { type: 'string' } }, required: ['name'] },
            annotations: { destructiveHint: true },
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
            case 'travel_add_country':
            case 'travel_update_country':
            case 'travel_remove_country':
            case 'travel_save_place':
            case 'travel_remove_place': {
                const edit = {
                    travel_add_country: addCountry,
                    travel_update_country: updateCountry,
                    travel_remove_country: (d: Parameters<typeof addCountry>[0], a: ToolArgs) => removeCountry(d, a.country),
                    travel_save_place: savePlace,
                    travel_remove_place: (d: Parameters<typeof addCountry>[0], a: ToolArgs) => removePlace(d, a.name),
                }[name];
                const data = await editTravel((d) => edit(d, args));
                return text({ ok: true, countries: data.countries.length, places: data.places.length });
            }
            case 'travel_overview': {
                const { countries: COUNTRIES, homes: HOMES, places: PLACES } = await getTravelData();
                return text({
                    countries: COUNTRIES.map((c) => ({
                        country: c.label,
                        regions: c.regions ? { visited: c.regions.visited, of: `${c.regions.visited.length} of ${c.regions.total} ${c.regions.noun}` } : undefined,
                        cities: c.cities,
                    })),
                    homes: HOMES.map((h) => h.name),
                    places: PLACES.map(({ name, country, note }) => ({ name, country, note })),
                });
            }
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
