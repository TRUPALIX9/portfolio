import { NextResponse } from 'next/server';
import { isAuthorizedRequest } from '@/utils/admin';
import { createLine, deleteLine, listLines, moveLine, revalidateLines, updateLine, type LineInput } from '@/utils/lines';

export const dynamic = 'force-dynamic';

const unauthorized = () => NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
const failed = (err: unknown) => NextResponse.json({ error: err instanceof Error ? err.message : 'Failed.' }, { status: 400 });

/** Admin: every line (all statuses), plus whether the MCP connector is configured. */
export async function GET(request: Request) {
    if (!(await isAuthorizedRequest(request))) return unauthorized();
    try {
        const lines = await listLines();
        const key = process.env.KEY;
        return NextResponse.json({ lines, mcp: key ? { url: `/api/mcp/${encodeURIComponent(key)}` } : null });
    } catch (err) {
        return failed(err);
    }
}

/** Admin: add a line. */
export async function POST(request: Request) {
    if (!(await isAuthorizedRequest(request))) return unauthorized();
    try {
        const body = (await request.json()) as LineInput;
        const doc = await createLine(body, 'published');
        await revalidateLines();
        return NextResponse.json(doc);
    } catch (err) {
        return failed(err);
    }
}

/** Admin: edit fields (`fields`), change status, or move (`move: 'up' | 'down'`). */
export async function PATCH(request: Request) {
    if (!(await isAuthorizedRequest(request))) return unauthorized();
    try {
        const body = await request.json();
        if (typeof body.id !== 'string') return NextResponse.json({ error: 'id is required.' }, { status: 400 });
        if (body.move === 'up' || body.move === 'down') await moveLine(body.id, body.move);
        else await updateLine(body.id, (body.fields ?? {}) as LineInput);
        await revalidateLines();
        return NextResponse.json({ ok: true });
    } catch (err) {
        return failed(err);
    }
}

/** Admin: delete a draft or archived line for good. */
export async function DELETE(request: Request) {
    if (!(await isAuthorizedRequest(request))) return unauthorized();
    try {
        const id = new URL(request.url).searchParams.get('id') ?? '';
        await deleteLine(id);
        return NextResponse.json({ ok: true });
    } catch (err) {
        return failed(err);
    }
}
