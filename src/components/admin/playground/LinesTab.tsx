"use client";

import { useCallback, useEffect, useState, type CSSProperties } from "react";
import { LANGS, THEMES, type Lang, type ThemeId } from "@/data/shayari";
import type { LineEntry, LineStatus } from "@/utils/lines";
import { AdminRequestError, EmptyState, Panel, Pill, Segmented, adminFetch, buttonStyle, colors, dangerButtonStyle, fmtAgo, inputStyle, primaryButtonStyle } from "./ui";

const json = (method: string, body: unknown): RequestInit => ({ method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
const FONT: Record<Lang, string> = { hi: "var(--font-body), 'Tiro Devanagari Hindi', serif", en: "var(--font-body), Georgia, serif", gu: "'Noto Serif Gujarati', var(--font-body), serif" };
const STATUS_TONE: Record<LineStatus, "good" | "warn" | "neutral"> = { published: "good", draft: "warn", archived: "neutral" };

type Draft = { lang: Lang; theme: ThemeId | ""; lines: string; author: string; source: string };
const toDraft = (l?: LineEntry): Draft => ({ lang: l?.lang ?? "en", theme: l?.theme ?? "", lines: l?.lines.join("\n") ?? "", author: l?.author ?? "", source: l?.source ?? "" });
const toFields = (d: Draft) => ({ lang: d.lang, theme: d.theme, lines: d.lines.split("\n"), author: d.author, source: d.source });

const verseBox = (lang: Lang): CSSProperties => ({
    margin: 0,
    padding: "1rem 1.1rem",
    background: "#fffdf7",
    border: "1px solid #111",
    boxShadow: `3px 3px 0 ${colors.accentSoft}`,
    textAlign: "center",
    fontFamily: FONT[lang],
    fontStyle: lang === "en" ? "italic" : "normal",
    fontSize: "1.08rem",
    lineHeight: 1.6,
});

/** The form used to add a line and to edit one (drafts included). */
function LineForm({ initial, submitLabel, onSubmit, onCancel }: { initial: Draft; submitLabel: string; onSubmit: (d: Draft) => Promise<void>; onCancel?: () => void }) {
    const [d, setD] = useState(initial);
    const [busy, setBusy] = useState(false);
    const set = (patch: Partial<Draft>) => setD((prev) => ({ ...prev, ...patch }));
    return (
        <form
            onSubmit={async (e) => {
                e.preventDefault();
                setBusy(true);
                try {
                    await onSubmit(d);
                } finally {
                    setBusy(false);
                }
            }}
            style={{ display: "grid", gap: "0.6rem" }}
        >
            <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem" }}>
                <select aria-label="Notebook" value={d.lang} onChange={(e) => set({ lang: e.target.value as Lang })} style={inputStyle}>
                    {LANGS.map((l) => <option key={l.id} value={l.id}>{l.title} · {l.label}</option>)}
                </select>
                <select aria-label="Theme" value={d.theme} onChange={(e) => set({ theme: e.target.value as ThemeId | "" })} style={inputStyle}>
                    <option value="">No theme</option>
                    {Object.entries(THEMES).map(([id, t]) => <option key={id} value={id}>{t.en} · {t[d.lang]}</option>)}
                </select>
            </div>
            <textarea aria-label="Lines, one per row" required rows={3} value={d.lines} onChange={(e) => set({ lines: e.target.value })} placeholder="One line per row" style={{ ...inputStyle, fontFamily: FONT[d.lang], fontWeight: 500, fontSize: "1rem", resize: "vertical" }} />
            <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem" }}>
                <input aria-label="Author" value={d.author} onChange={(e) => set({ author: e.target.value })} placeholder="~ Author (leave empty if yours)" style={{ ...inputStyle, flex: "1 1 200px" }} />
                <input aria-label="Source link" value={d.source} onChange={(e) => set({ source: e.target.value })} placeholder="Source link (optional)" style={{ ...inputStyle, flex: "1 1 200px" }} />
            </div>
            <div style={{ display: "flex", gap: "0.5rem" }}>
                <button type="submit" disabled={busy} style={primaryButtonStyle}>{busy ? "Saving…" : submitLabel}</button>
                {onCancel && <button type="button" onClick={onCancel} style={buttonStyle}>Cancel</button>}
            </div>
        </form>
    );
}

function LineCard({ line, number, onAction }: { line: LineEntry; number?: number; onAction: (action: string, payload?: unknown) => Promise<void> }) {
    const [editing, setEditing] = useState(false);
    const theme = line.theme ? THEMES[line.theme] : null;
    if (editing) {
        return (
            <li style={{ listStyle: "none", padding: "0.9rem", border: `1px dashed ${colors.accent}` }}>
                <LineForm initial={toDraft(line)} submitLabel="Save" onCancel={() => setEditing(false)} onSubmit={async (d) => { await onAction("edit", toFields(d)); setEditing(false); }} />
            </li>
        );
    }
    return (
        <li style={{ listStyle: "none", display: "grid", gap: "0.55rem" }}>
            <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "0.4rem", fontSize: "0.78rem", color: colors.ink3 }}>
                {number !== undefined && <b style={{ color: colors.accent, fontFamily: "var(--font-mono, monospace)" }}>No. {String(number).padStart(2, "0")}</b>}
                <Pill label={LANGS.find((l) => l.id === line.lang)!.title} tone="accent" />
                {theme && <Pill label={`${theme.en} · ${theme[line.lang]}`} />}
                <Pill label={line.status} tone={STATUS_TONE[line.status]} />
                {line.origin && (/^https?:/.test(line.origin) ? <a href={line.origin} target="_blank" rel="noreferrer">from reel ↗</a> : <span>from {line.origin}</span>)}
                <span>· {fmtAgo(line.updatedAt)}</span>
            </div>
            <blockquote lang={line.lang} style={verseBox(line.lang)}>
                {line.lines.map((l, i) => <p key={i} style={{ margin: 0 }}>{l}</p>)}
                {line.author && <p style={{ margin: "0.5rem 0 0", fontStyle: "normal", fontSize: "0.85rem", color: colors.ink3 }}>~ {line.author}</p>}
            </blockquote>
            {line.note && <p style={{ margin: 0, fontSize: "0.82rem", color: colors.ink2 }}>Why: {line.note}</p>}
            <div style={{ display: "flex", flexWrap: "wrap", gap: "0.4rem" }}>
                {line.status === "draft" && <button type="button" style={primaryButtonStyle} onClick={() => onAction("status", "published")}>Publish</button>}
                <button type="button" style={buttonStyle} onClick={() => setEditing(true)}>Edit</button>
                {line.status === "published" && (
                    <>
                        <button type="button" style={buttonStyle} aria-label="Move up" onClick={() => onAction("move", "up")}>↑</button>
                        <button type="button" style={buttonStyle} aria-label="Move down" onClick={() => onAction("move", "down")}>↓</button>
                        <button type="button" style={buttonStyle} onClick={() => onAction("status", "draft")}>Unpublish</button>
                    </>
                )}
                {line.status === "archived" && <button type="button" style={buttonStyle} onClick={() => onAction("status", "draft")}>Restore as draft</button>}
                {line.status === "draft" && <button type="button" style={buttonStyle} onClick={() => onAction("status", "archived")}>Archive</button>}
                {line.status !== "published" && (
                    <button type="button" style={dangerButtonStyle} onClick={() => confirm("Delete this line for good?") && onAction("delete")}>Delete</button>
                )}
            </div>
        </li>
    );
}

export function LinesTab({ refreshKey, onUnauthorized }: { refreshKey: number; onUnauthorized: () => void }) {
    const [lines, setLines] = useState<LineEntry[]>([]);
    const [mcp, setMcp] = useState<{ url: string } | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [lang, setLang] = useState<Lang>("en");
    const [view, setView] = useState<"published" | "archived">("published");
    const [adding, setAdding] = useState(false);
    const [copied, setCopied] = useState(false);

    const handleError = useCallback((err: unknown) => {
        if (err instanceof AdminRequestError && err.unauthorized) onUnauthorized();
        else alert(err instanceof Error ? err.message : "Request failed.");
    }, [onUnauthorized]);

    const load = useCallback(async () => {
        try {
            const data = await adminFetch<{ lines: LineEntry[]; mcp: { url: string } | null }>("/api/lines");
            setLines(data.lines);
            setMcp(data.mcp);
            setError("");
        } catch (err) {
            if (err instanceof AdminRequestError && err.unauthorized) onUnauthorized();
            else setError(err instanceof Error ? err.message : "Could not load lines.");
        } finally {
            setLoading(false);
        }
    }, [onUnauthorized]);

    useEffect(() => { void load(); }, [load, refreshKey]);

    const act = (line: LineEntry) => async (action: string, payload?: unknown) => {
        try {
            if (action === "delete") await adminFetch(`/api/lines?id=${encodeURIComponent(line.id)}`, { method: "DELETE" });
            else if (action === "move") await adminFetch("/api/lines", json("PATCH", { id: line.id, move: payload }));
            else if (action === "status") await adminFetch("/api/lines", json("PATCH", { id: line.id, fields: { status: payload } }));
            else await adminFetch("/api/lines", json("PATCH", { id: line.id, fields: payload }));
            await load();
        } catch (err) {
            handleError(err);
        }
    };

    const drafts = lines.filter((l) => l.status === "draft");
    const shelf = lines.filter((l) => l.status === view && l.lang === lang);
    const fullUrl = mcp ? `${typeof window === "undefined" ? "" : window.location.origin}${mcp.url}` : "";

    if (loading) return <EmptyState label="Loading lines…" />;
    if (error) return <EmptyState label={error} />;

    return (
        <div style={{ display: "grid", gap: "1rem" }}>
            <Panel
                title={`Drafts to review (${drafts.length})`}
                description="Lines Claude proposed from reels and chats. Check the notebook and theme, edit if needed, then publish or archive."
            >
                {drafts.length === 0 ? (
                    <EmptyState label="Nothing waiting. Share a reel with Claude and its picks land here." />
                ) : (
                    <ul style={{ display: "grid", gap: "1.4rem", padding: 0, margin: 0 }}>
                        {drafts.map((l) => <LineCard key={l.id} line={l} onAction={act(l)} />)}
                    </ul>
                )}
            </Panel>

            <Panel
                title="Notebooks"
                description="What's on lines.trupalpatel.com. The top line shows first."
                actions={<button type="button" style={primaryButtonStyle} onClick={() => setAdding((v) => !v)}>{adding ? "Close" : "+ Add line"}</button>}
            >
                {adding && (
                    <div style={{ marginBottom: "1.2rem", padding: "0.9rem", border: `1px dashed ${colors.line}` }}>
                        <LineForm
                            initial={{ ...toDraft(), lang }}
                            submitLabel="Publish"
                            onSubmit={async (d) => {
                                try {
                                    await adminFetch("/api/lines", json("POST", toFields(d)));
                                    setAdding(false);
                                    setLang(d.lang);
                                    await load();
                                } catch (err) {
                                    handleError(err);
                                }
                            }}
                        />
                    </div>
                )}
                <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem", marginBottom: "1rem" }}>
                    <Segmented<Lang>
                        label="Notebook"
                        value={lang}
                        onChange={setLang}
                        options={LANGS.map((l) => ({ value: l.id as Lang, label: `${l.title} ${lines.filter((x) => x.lang === l.id && x.status === "published").length}` }))}
                    />
                    <Segmented<"published" | "archived"> label="Show" value={view} onChange={setView} options={[{ value: "published" as const, label: "Live" }, { value: "archived" as const, label: "Archived" }]} />
                </div>
                {shelf.length === 0 ? (
                    <EmptyState label="Nothing here." />
                ) : (
                    <ul style={{ display: "grid", gap: "1.4rem", padding: 0, margin: 0 }}>
                        {shelf.map((l, i) => <LineCard key={l.id} line={l} number={view === "published" ? shelf.length - i : undefined} onAction={act(l)} />)}
                    </ul>
                )}
            </Panel>

            <Panel title="Connect Claude (MCP)" description="Add this as a custom connector in Claude. Then share a reel or text in any chat and Claude follows the Lines rules, asks you what to keep, and saves drafts here.">
                {mcp ? (
                    <div style={{ display: "grid", gap: "0.6rem" }}>
                        <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
                            <input readOnly aria-label="MCP connector URL" value={fullUrl} onFocus={(e) => e.target.select()} style={{ ...inputStyle, flex: "1 1 320px", fontFamily: "var(--font-mono, monospace)", fontSize: "0.8rem" }} />
                            <button type="button" style={buttonStyle} onClick={async () => { await navigator.clipboard.writeText(fullUrl); setCopied(true); setTimeout(() => setCopied(false), 1500); }}>{copied ? "Copied" : "Copy"}</button>
                        </div>
                        <p style={{ margin: 0, fontSize: "0.82rem", color: colors.ink3 }}>The URL contains your secret token: keep it private. To revoke it, change LINES_MCP_TOKEN in Vercel and redeploy.</p>
                    </div>
                ) : (
                    <p style={{ margin: 0, color: colors.warn }}>Not set up: add a long random LINES_MCP_TOKEN environment variable (locally in .env.local, and in Vercel), then reload.</p>
                )}
            </Panel>
        </div>
    );
}
