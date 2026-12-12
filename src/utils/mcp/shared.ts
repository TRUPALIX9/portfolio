/** Shared pieces for the portfolio MCP server (src/app/api/mcp). */

export type McpTool = {
    name: string;
    title: string;
    description: string;
    inputSchema: Record<string, unknown>;
    annotations?: { readOnlyHint?: boolean; destructiveHint?: boolean };
};

export type ToolResult = { content: { type: 'text'; text: string }[]; isError?: boolean };
export type ToolArgs = Record<string, unknown>;

/** A group of tools (Lines, True TV, Travel). `call` returns null for a tool it doesn't own. */
export type McpModule = {
    tools: McpTool[];
    call: (name: string, args: ToolArgs) => Promise<ToolResult | null>;
};

export const text = (value: unknown): ToolResult => ({
    content: [{ type: 'text', text: typeof value === 'string' ? value : JSON.stringify(value, null, 2) }],
});
export const toolError = (message: string): ToolResult => ({ content: [{ type: 'text', text: message }], isError: true });

export const ids = (value: unknown) => (Array.isArray(value) ? value.filter((x): x is string => typeof x === 'string') : []);
