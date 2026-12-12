import { NextResponse } from 'next/server';
import { safeEqual } from '@/utils/admin';
import { allowRequest } from '@/utils/binge';
import { LINES_RULES } from '@/data/lines-rules';
import { ABOUT_RULES, aboutModule } from '@/utils/mcp/about';
import { bingeModule } from '@/utils/mcp/binge';
import { EXPLORE_RULES, exploreModule } from '@/utils/mcp/explore';
import { linesModule } from '@/utils/mcp/lines';
import { toolError, type ToolArgs } from '@/utils/mcp/shared';
import { travelModule } from '@/utils/mcp/travel';

/**
 * Trupal's personal portfolio MCP server (Streamable HTTP, stateless JSON responses).
 * Manages Lines, True TV (Binge), the Travel map and the Explore list. The token is the playground KEY:
 *   https://<site>/api/mcp/<KEY>                          (claude.ai custom connector)
 *   https://<site>/api/mcp  + Authorization: Bearer <KEY>  (Claude Code, other clients)
 */

export const dynamic = 'force-dynamic';

const SUPPORTED_VERSIONS = ['2025-06-18', '2025-03-26', '2024-11-05'];
const SERVER_INFO = { name: 'trupal-portfolio', title: 'Trupal Patel · Portfolio', version: '2.0.0' };
const MODULES = [linesModule, bingeModule, travelModule, exploreModule, aboutModule];
const TOOLS = MODULES.flatMap((m) => m.tools);

const INSTRUCTIONS = `This is Trupal Patel's personal portfolio admin (trupalpatel.com). It manages:
- Lines (lines.trupalpatel.com): tools lines_guide, list_lines, propose_lines, update_line, set_line_status, delete_line.
- True TV, the watch list (/binge): binge_* tools. Search before adding; mark progress with seasons_done or watched_up_to.
- Travel (/travel): travel_overview, then travel_add_country / travel_update_country / travel_save_place to edit the visited map; travel_suggestions and travel_review_suggestions for visitor ideas.
- Explore, the someday list (/travel/explore): explore_list, explore_add, explore_update, explore_remove.
- About (/about): about_overview, then about_save_game / about_save_sport / about_save_adventure / about_set_profile (and the remove tools).
Ask before deleting or removing anything.

${LINES_RULES}

${EXPLORE_RULES}

${ABOUT_RULES}`;

type RpcRequest = { jsonrpc: '2.0'; id?: string | number | null; method: string; params?: Record<string, unknown> };

function clientIp(request: Request) {
    return (request.headers.get('x-forwarded-for') ?? '').split(',')[0].trim() || request.headers.get('x-real-ip') || 'unknown';
}

function authorized(request: Request, pathToken?: string) {
    const expected = process.env.KEY;
    if (!expected) return false;
    const bearer = request.headers.get('authorization')?.replace(/^Bearer\s+/i, '') ?? '';
    const given = pathToken ? decodeURIComponent(pathToken) : bearer;
    return Boolean(given) && safeEqual(given, expected);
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
                instructions: INSTRUCTIONS,
            });
        }
        case 'ping':
            return reply({});
        case 'tools/list':
            return reply({ tools: TOOLS });
        case 'tools/call': {
            const name = String(msg.params?.name ?? '');
            const args = (msg.params?.arguments ?? {}) as ToolArgs;
            try {
                for (const m of MODULES) {
                    const result = await m.call(name, args);
                    if (result) return reply(result);
                }
                return fail(-32602, `Unknown tool: ${name}`);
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
    const ip = clientIp(request);
    if (!authorized(request, token?.[0])) {
        // Slow down guessing: 10 bad tries per IP per 15 minutes.
        const status = allowRequest(`mcp-fail:${ip}`, 10, 15 * 60 * 1000) ? 401 : 429;
        return NextResponse.json({ jsonrpc: '2.0', id: null, error: { code: -32001, message: status === 429 ? 'Too many attempts' : 'Unauthorized' } }, { status });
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
