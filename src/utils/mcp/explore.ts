import { ACTIVITIES, CONTINENTS, KINDS } from '@/data/explore';
import { addSpot, listSpots, removeSpot, updateSpot } from '@/utils/explore-store';
import { text, toolError, type McpModule } from './shared';

/** Explore (/travel/explore): the someday list of places and what to do there. */

const spotProps = {
    name: { type: 'string', description: 'The place, e.g. "Hallstatt" or "Kedarkantha trek".' },
    where: { type: 'string', description: 'Town, park or state shown under the name, e.g. "Salzkammergut, Austria".' },
    country: { type: 'string', description: 'English country name, e.g. "Austria", "United States".' },
    kind: { type: 'string', enum: Object.keys(KINDS), description: 'What sort of place it is.' },
    lat: { type: 'number' },
    lon: { type: 'number' },
    activities: { type: 'array', items: { type: 'string', enum: Object.keys(ACTIVITIES) }, description: 'Things to do there.' },
    note: { type: 'string', description: 'One line on why it is worth going, in Trupal\'s voice.' },
    source: { type: 'string', description: 'The reel or post URL the idea came from.' },
    continent: { type: 'string', enum: [...CONTINENTS], description: 'Needed only the first time a country appears.' },
    code: { type: 'string', description: 'Two-letter ISO country code; needed only the first time a country appears.' },
} as const;

export const EXPLORE_RULES = `Explore (/travel/explore) is Trupal's someday list: places he wants to go and what to do there.
When the user shares a reel or post about a place:
1. Read it (caption, on-screen text, location tag). If you can't open it, ask for a screenshot or the caption.
2. Work out each real, specific place shown (not "Europe", but "Lauterbrunnen"). Find its coordinates from a reliable
   source; never guess. Pick kind and activities from the allowed lists.
3. Call explore_list for that country to avoid duplicates.
4. Show the user a short visual list (place, where, kind, activities, one-line note) and ask which to add.
5. Add the approved ones with explore_add, source = the reel URL. Places he has already been go on the visited map
   instead (travel_save_place).`;

export const exploreModule: McpModule = {
    tools: [
        {
            name: 'explore_list',
            title: 'Explore: list someday places',
            description: 'Places on the someday list. Filter by country, kind or activity.',
            inputSchema: {
                type: 'object',
                properties: { country: { type: 'string' }, kind: { type: 'string', enum: Object.keys(KINDS) }, activity: { type: 'string', enum: Object.keys(ACTIVITIES) } },
            },
            annotations: { readOnlyHint: true },
        },
        {
            name: 'explore_add',
            title: 'Explore: add places',
            description: 'Add places to the someday list (after the user approves them).',
            inputSchema: {
                type: 'object',
                properties: { items: { type: 'array', minItems: 1, maxItems: 20, items: { type: 'object', properties: spotProps, required: ['name', 'where', 'country', 'kind', 'lat', 'lon'] } } },
                required: ['items'],
            },
        },
        {
            name: 'explore_update',
            title: 'Explore: edit a place',
            description: 'Change fields of one place by id (from explore_list). Empty string clears note or source; activities replaces the list.',
            inputSchema: { type: 'object', properties: { id: { type: 'string' }, ...spotProps }, required: ['id'] },
        },
        {
            name: 'explore_remove',
            title: 'Explore: remove a place',
            description: 'Remove a place from the someday list. Ask the user first.',
            inputSchema: { type: 'object', properties: { id: { type: 'string' } }, required: ['id'] },
            annotations: { destructiveHint: true },
        },
    ],

    async call(name, args) {
        switch (name) {
            case 'explore_list': {
                const spots = await listSpots({
                    country: typeof args.country === 'string' ? args.country : undefined,
                    kind: typeof args.kind === 'string' ? args.kind : undefined,
                    activity: typeof args.activity === 'string' ? args.activity : undefined,
                });
                return text(spots.map(({ id, name, where, country, kind, activities, note }) => ({ id, name, where, country, kind, activities, note })));
            }
            case 'explore_add': {
                const items = Array.isArray(args.items) ? (args.items as Record<string, unknown>[]) : [];
                if (!items.length) return toolError('items is required.');
                const added = [];
                const failed = [];
                for (const item of items.slice(0, 20)) {
                    try {
                        const s = await addSpot(item);
                        added.push({ id: s.id, name: s.name, country: s.country });
                    } catch (err) {
                        failed.push({ name: item.name, error: err instanceof Error ? err.message : 'Failed.' });
                    }
                }
                return text({ added, failed, page: '/travel/explore' });
            }
            case 'explore_update': {
                const { id, ...rest } = args;
                if (typeof id !== 'string') return toolError('id is required.');
                return text(await updateSpot(id, rest));
            }
            case 'explore_remove': {
                if (typeof args.id !== 'string') return toolError('id is required.');
                await removeSpot(args.id);
                return text(`Removed ${args.id}.`);
            }
            default:
                return null;
        }
    },
};
