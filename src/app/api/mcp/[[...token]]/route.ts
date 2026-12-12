import { NextResponse } from 'next/server';
import { safeEqual } from '@/utils/admin';
import { LANGS, THEMES } from '@/data/shayari';
import { LINES_RULES } from '@/data/lines-rules';
import { STATUSES, createLine, deleteLine, isLang, isTheme, listLines, revalidateLines, updateLine, type LineInput, type LineStatus } from '@/utils/lines';

/**
 * Portfolio MCP server (Streamable HTTP, stateless JSON responses).
 *
 * Connect with either:
 *   https://<site>/api/mcp/<LINES_MCP_TOKEN>           (token in the URL, for claude.ai custom connectors)
 *   https://<site>/api/mcp  + Authorization: Bearer <LINES_MCP_TOKEN>   (Claude Code, other clients)
 */

export const dynamic = 'force-dynamic';

const SUPPORTED_VERSIONS = ['2025-06-18', '2025-03-26', '2024-11-05'];
const SERVER_INFO = { name: 'trupal-portfolio', title: 'Trupal Patel · Portfolio', version: '1.0.0' };

type RpcRequest = { jsonrpc: '2.0'; id?: string | number | null; method: string; params?: Record<string, unknown> };

function authorized(request: Request, pathToken?: string) {
    const expected = process.env.LINES_MCP_TOKEN;
    if (!expected) return false;
    const bearer = request.headers.get('authorization')?.replace(/^Bearer\s+/i, '') ?? '';
    return (Boolean(pathToken) && safeEqual(pathToken!, expected)) || (Boolean(bearer) && safeEqual(bearer, expected));
}

const lineSchema = {
    type: 'object',
    properties: {
        lang: { type: 'string', enum: LANGS.map((l) => l.id), description: 'Notebook: hi (Hindi), en (English), gu (Gujarati).' },
        lines: { type: 'array', items: { type: 'string' }, description: 'The verse, one line per item (1 to 4).' },
        theme: { type: 'string', enum: Object.keys(THEMES) },
        author: { type: 'string', description: 'Only for public-domain poets or verified film/series one-liners. Omit for the user\'s own lines.' },
        source: { type: 'string', description: 'Optional http(s) link for the author credit.' },
        roman: { type: 'array', items: { type: 'string' }, description: 'Optional Roman-script transliteration, one per line.' },
        written: { type: 'string', description: 'Optional date or place it was written.' },
        origin: { type: 'string', description: 'Where it came from, e.g. the reel URL or "chat".' },
        note: { type: 'string', description: 'One-line reason it is worth keeping, shown in the admin review.' },
    },
    required: ['lang', 'lines'],
} as const;

const TOOLS = [
    {
        name: 'lines_guide',
        title: 'How to add lines',
        description: 'Read first. Rules for turning a reel, post or text into Lines: notebooks, themes, credits, copyright and the depth bar.',
        inputSchema: { type: 'object', properties: {} },
        annotations: { readOnlyHint: true },
    },
    {
        name: 'list_lines',
        title: 'List lines',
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
        title: 'Save lines',
        description: 'Save approved lines. By default they are drafts the owner reviews in /playground → Lines; set publish: true only when the user said to publish.',
        inputSchema: {
            type: 'object',
            properties: { items: { type: 'array', items: lineSchema, minItems: 1, maxItems: 20 }, publish: { type: 'boolean' } },
            required: ['items'],
        },
    },
    {
        name: 'update_line',
        title: 'Edit a line',
        description: 'Change fields of one line by id. Pass an empty string to clear author, source, theme, written or note.',
        inputSchema: {
            type: 'object',
            properties: { id: { type: 'string' }, ...lineSchema.properties },
            required: ['id'],
        },
    },
    {
        name: 'set_status',
        title: 'Publish, unpublish or archive',
        description: 'Set the status of one or more lines: published (live), draft (hidden, awaiting review) or archived.',
        inputSchema: {
            type: 'object',
            properties: { ids: { type: 'array', items: { type: 'string' }, minItems: 1 }, status: { type: 'string', enum: STATUSES } },
            required: ['ids', 'status'],
        },
    },
    {
        name: 'delete_line',
        title: 'Delete a line',
        description: 'Permanently delete a draft or archived line. Ask the user first.',
        inputSchema: { type: 'object', properties: { id: { type: 'string' } }, required: ['id'] },
        annotations: { destructiveHint: true },
    },
];

const text = (value: unknown) => ({ content: [{ type: 'text', text: typeof value === 'string' ? value : JSON.stringify(value, null, 2) }] });
const toolError = (message: string) => ({ content: [{ type: 'text', text: message }], isError: true });

async function callTool(name: string, args: Record<string, unknown>) {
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
        case 'set_status': {
            const ids = Array.isArray(args.ids) ? args.ids.filter((x): x is string => typeof x === 'string') : [];
            if (!ids.length || !STATUSES.includes(args.status as LineStatus)) return toolError('ids and a valid status are required.');
            const results = [];
            for (const id of ids) {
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
}

async function handle(msg: RpcRequest) {
    const reply = (result: unknown) => ({ jsonrpc: '2.0', id: msg.id ?? null, result });
    const fail = (code: number, message: string) => ({ jsonrpc: '2.0', id: msg.id ?? null, error: { code, message } });

    switch (msg.method) {
        case 'initialize': {
            const asked = String(msg.params?.protocolVersion ?? '');
            return reply({
                protocolVersion: SUPPORTED_VERSIONS.includes(asked) ? asked : SUPPORTED_VERSIONS[0],
                capabilities: { tools: { listChanged: false } },
                serverInfo: SERVER_INFO,
                instructions: LINES_RULES,
            });
        }
        case 'ping':
            return reply({});
        case 'tools/list':
            return reply({ tools: TOOLS });
        case 'tools/call': {
            const name = String(msg.params?.name ?? '');
            const args = (msg.params?.arguments ?? {}) as Record<string, unknown>;
            try {
                const result = await callTool(name, args);
                return result ? reply(result) : fail(-32602, `Unknown tool: ${name}`);
            } catch (err) {
                return reply(toolError(err instanceof Error ? err.message : 'Tool failed.'));
            }
        }
        default:
            return fail(-32601, `Method not found: ${msg.method}`);
    }
}

export async function POST(request: Request, { params }: { params: Promise<{ token?: string[] }> }) {
    const { token } = await params;
    if (!authorized(request, token?.[0])) {
        return NextResponse.json({ jsonrpc: '2.0', id: null, error: { code: -32001, message: 'Unauthorized' } }, { status: 401 });
    }

    let body: unknown;
    try {
        body = await request.json();
    } catch {
        return NextResponse.json({ jsonrpc: '2.0', id: null, error: { code: -32700, message: 'Parse error' } }, { status: 400 });
    }

    const messages = (Array.isArray(body) ? body : [body]) as RpcRequest[];
    const responses = [];
    for (const msg of messages) {
        if (!msg || typeof msg.method !== 'string') {
            responses.push({ jsonrpc: '2.0', id: null, error: { code: -32600, message: 'Invalid request' } });
            continue;
        }
        // Notifications (no id) get no response.
        if (msg.id === undefined || msg.id === null) continue;
        responses.push(await handle(msg));
    }

    if (!responses.length) return new Response(null, { status: 202 });
    return NextResponse.json(Array.isArray(body) ? responses : responses[0]);
}

// Stateless server: no server-initiated stream and no sessions to end.
export async function GET() {
    return new Response('Method Not Allowed', { status: 405, headers: { Allow: 'POST' } });
}

export async function DELETE() {
    return new Response('Method Not Allowed', { status: 405, headers: { Allow: 'POST' } });
}
