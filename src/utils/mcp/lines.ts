import { LANGS, THEMES } from '@/data/shayari';
import { LINES_RULES } from '@/data/lines-rules';
import { STATUSES, createLine, deleteLine, isLang, isTheme, listLines, revalidateLines, updateLine, type LineInput, type LineStatus } from '@/utils/lines';
import { ids, text, toolError, type McpModule } from './shared';

const lineSchema = {
    type: 'object',
    properties: {
        lang: { type: 'string', enum: LANGS.map((l) => l.id), description: 'Notebook: hi (Hindi), en (English), gu (Gujarati).' },
        lines: { type: 'array', items: { type: 'string' }, description: 'The verse, one line per item (1 to 4).' },
        theme: { type: 'string', enum: Object.keys(THEMES) },
        author: { type: 'string', description: "Only for public-domain poets or verified film/series one-liners. Omit for the user's own lines." },
        source: { type: 'string', description: 'Optional http(s) link for the author credit.' },
        roman: { type: 'array', items: { type: 'string' }, description: 'Optional Roman-script transliteration, one per line.' },
        written: { type: 'string', description: 'Optional date or place it was written.' },
        origin: { type: 'string', description: 'Where it came from, e.g. the reel URL or "chat".' },
        note: { type: 'string', description: 'One-line reason it is worth keeping, shown in the admin review.' },
    },
    required: ['lang', 'lines'],
} as const;

export const linesModule: McpModule = {
    tools: [
        {
            name: 'lines_guide',
            title: 'Lines: how to add lines',
            description: 'Read before adding lines. Rules for turning a reel, post or text into Lines: notebooks, themes, credits, copyright and the depth bar.',
            inputSchema: { type: 'object', properties: {} },
            annotations: { readOnlyHint: true },
        },
        {
            name: 'list_lines',
            title: 'Lines: list',
            description: 'List lines on lines.trupalpatel.com, newest first per notebook. Use it to check for duplicates.',
            inputSchema: {
                type: 'object',
                properties: {
                    lang: { type: 'string', enum: LANGS.map((l) => l.id) },
                    theme: { type: 'string', enum: Object.keys(THEMES) },
                    status: { type: 'string', enum: STATUSES, description: 'Default: all statuses.' },
                },
            },
            annotations: { readOnlyHint: true },
        },
        {
            name: 'propose_lines',
            title: 'Lines: save',
            description: 'Save approved lines. By default they are drafts reviewed in /playground → Lines; set publish: true only when the user said to publish.',
            inputSchema: {
                type: 'object',
                properties: { items: { type: 'array', items: lineSchema, minItems: 1, maxItems: 20 }, publish: { type: 'boolean' } },
                required: ['items'],
            },
        },
        {
            name: 'update_line',
            title: 'Lines: edit',
            description: 'Change fields of one line by id. Pass an empty string to clear author, source, theme, written or note.',
            inputSchema: { type: 'object', properties: { id: { type: 'string' }, ...lineSchema.properties }, required: ['id'] },
        },
        {
            name: 'set_line_status',
            title: 'Lines: publish, unpublish or archive',
            description: 'Set the status of one or more lines: published (live), draft (hidden, awaiting review) or archived.',
            inputSchema: {
                type: 'object',
                properties: { ids: { type: 'array', items: { type: 'string' }, minItems: 1 }, status: { type: 'string', enum: STATUSES } },
                required: ['ids', 'status'],
            },
        },
        {
            name: 'delete_line',
            title: 'Lines: delete',
            description: 'Permanently delete a draft or archived line. Ask the user first.',
            inputSchema: { type: 'object', properties: { id: { type: 'string' } }, required: ['id'] },
            annotations: { destructiveHint: true },
        },
    ],

    async call(name, args) {
        switch (name) {
            case 'lines_guide':
                return text(LINES_RULES);
            case 'list_lines': {
                const filter: Parameters<typeof listLines>[0] = {};
                if (isLang(args.lang)) filter.lang = args.lang;
                if (isTheme(args.theme)) filter.theme = args.theme;
                if (STATUSES.includes(args.status as LineStatus)) filter.status = args.status as LineStatus;
                const rows = await listLines(filter);
                return text(rows.map(({ id, lang, status, theme, author, lines }) => ({ id, lang, status, theme, author, lines })));
            }
            case 'propose_lines': {
                const items = Array.isArray(args.items) ? (args.items as LineInput[]) : [];
                if (!items.length) return toolError('items is required.');
                const status: LineStatus = args.publish === true ? 'published' : 'draft';
                const saved = [];
                const failed = [];
                for (const item of items.slice(0, 20)) {
                    try {
                        const doc = await createLine({ ...item, status }, status);
                        saved.push({ id: doc.id, lang: doc.lang, status: doc.status, lines: doc.lines });
                    } catch (err) {
                        failed.push({ lines: item.lines, error: err instanceof Error ? err.message : 'Failed.' });
                    }
                }
                if (status === 'published') await revalidateLines();
                return text({ saved, failed, review: status === 'draft' ? 'Drafts are waiting in /playground → Lines.' : 'Live on lines.trupalpatel.com.' });
            }
            case 'update_line': {
                const { id, ...rest } = args;
                if (typeof id !== 'string') return toolError('id is required.');
                const doc = await updateLine(id, rest as LineInput);
                await revalidateLines();
                return text(doc);
            }
            case 'set_line_status': {
                const list = ids(args.ids);
                if (!list.length || !STATUSES.includes(args.status as LineStatus)) return toolError('ids and a valid status are required.');
                const results = [];
                for (const id of list) {
                    try {
                        await updateLine(id, { status: args.status });
                        results.push({ id, ok: true });
                    } catch (err) {
                        results.push({ id, ok: false, error: err instanceof Error ? err.message : 'Failed.' });
                    }
                }
                await revalidateLines();
                return text(results);
            }
            case 'delete_line': {
                if (typeof args.id !== 'string') return toolError('id is required.');
                await deleteLine(args.id);
                return text(`Deleted ${args.id}.`);
            }
            default:
                return null;
        }
    },
};
