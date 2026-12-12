'use client';

import { useState } from 'react';
import { LANGS, POETS, POETS_TITLE, THEMES, type Lang, type Sher, type ThemeId } from '@/data/shayari';

// The "Poets I read" section is hidden for now; the data stays in shayari.ts.
const SHOW_POETS = false;

/** The shayari page: three separate collections (Hindi, English, Gujarati), one tab each. */
export default function ShayariBook({ data }: { data: Record<Lang, Sher[]> }) {
    const [lang, setLang] = useState<Lang>('hi');
    const [roman, setRoman] = useState(false);
    const [theme, setTheme] = useState<ThemeId | null>(null);
    const meta = LANGS.find((l) => l.id === lang)!;
    const all = data[lang];
    // Themes this language uses, most lines first: the popular ones lead.
    const counts = new Map<ThemeId, number>();
    all.forEach((s) => s.theme && counts.set(s.theme, (counts.get(s.theme) ?? 0) + 1));
    const themes = [...counts].sort((a, b) => b[1] - a[1] || Object.keys(THEMES).indexOf(a[0]) - Object.keys(THEMES).indexOf(b[0]));
    const active = theme && counts.has(theme) ? theme : null;
    const list = active ? all.filter((s) => s.theme === active) : all;
    const hasRoman = list.some((s) => s.roman);

    return (
        <main className="sh">
            <header className="sh-head">
                <p className="sh-kicker">lines.trupalpatel.com</p>
                <h1 className="sh-sr">शायरी, Lines, કવિતા</h1>
                <div role="tablist" aria-label="Language" className="sh-tabs">
                    {LANGS.map((l) => (
                        <button
                            key={l.id}
                            id={`sh-tab-${l.id}`}
                            role="tab"
                            type="button"
                            aria-selected={lang === l.id}
                            aria-controls="sh-panel"
                            title={l.label}
                            lang={l.id}
                            className={`sh-tab sh-tab--${l.id}`}
                            onClick={() => setLang(l.id)}
                        >
                            <span className="sh-tab__title">{l.title}</span>
                            <span className="sh-tab__sub" lang={l.id}>{l.native} · {data[l.id].length}</span>
                        </button>
                    ))}
                </div>
                <p className="sh-lede">Three notebooks, three languages. Each one has its own lines.</p>
            </header>

            <div className="sh-controls">
                {themes.length > 1 && (
                    <div className="sh-themes" role="group" aria-label="Filter by theme">
                        <button type="button" className="sh-chip" aria-pressed={!active} onClick={() => setTheme(null)} lang={lang}>
                            {lang === 'hi' ? 'सब' : lang === 'gu' ? 'બધી' : 'All'} <span>{all.length}</span>
                        </button>
                        {themes.map(([id, n]) => (
                            <button key={id} type="button" className="sh-chip" aria-pressed={active === id} onClick={() => setTheme(active === id ? null : id)} lang={lang}>
                                {THEMES[id][lang]} <span>{n}</span>
                            </button>
                        ))}
                    </div>
                )}
                {hasRoman && (
                    <label className="sh-roman-toggle">
                        <input type="checkbox" checked={roman} onChange={(e) => setRoman(e.target.checked)} />
                        Roman script
                    </label>
                )}
            </div>

            <section id="sh-panel" role="tabpanel" aria-labelledby={`sh-tab-${lang}`} lang={lang} className={`sh-panel sh-panel--${lang}`}>
                <h2 className="sh-sr">{meta.title}</h2>
                {list.length === 0 ? (
                    <p className="sh-empty" lang="en">Nothing here yet.</p>
                ) : (
                    <ol className="sh-list" key={`${lang}-${active}`}>
                        {list.map((sher, i) => (
                            <li key={sher.id} className="sh-card" style={{ ['--d' as string]: `${i * 50}ms` }}>
                                <div className="sh-card__meta" lang="en">
                                    <span className="sh-num">No. {String(all.length - all.indexOf(sher)).padStart(2, '0')}</span>
                                    {sher.theme && (
                                        <button type="button" className="sh-theme" lang={lang} onClick={() => setTheme(sher.theme!)} title="Show lines on this theme">
                                            {THEMES[sher.theme][lang]}
                                        </button>
                                    )}
                                    {sher.written && <span className="sh-date">{sher.written}</span>}
                                </div>
                                <blockquote className="sh-verse">
                                    {sher.lines.map((line, j) => <p key={j}>{line}</p>)}
                                </blockquote>
                                {sher.author && (
                                    <p className="sh-author">
                                        ~ {sher.source ? <a href={sher.source} target="_blank" rel="noreferrer">{sher.author}</a> : sher.author}
                                    </p>
                                )}
                                {roman && sher.roman && (
                                    <p className="sh-roman" lang="en">{sher.roman.map((r, j) => <span key={j}>{r}</span>)}</p>
                                )}
                            </li>
                        ))}
                    </ol>
                )}
            </section>

            {SHOW_POETS && POETS[lang].length > 0 && (
                <section className="sh-poets" aria-labelledby="sh-poets-title">
                    <h2 id="sh-poets-title" lang={lang}>{POETS_TITLE[lang]}</h2>
                    <ul>
                        {POETS[lang].map((p) => (
                            <li key={p.name} className="sh-poet">
                                {p.native && <b lang={lang}>{p.native}</b>}
                                <span className="sh-poets__name">{p.name}</span>
                                <small>{p.note}</small>
                                {p.books && p.books.length > 0 && (
                                    <p className="sh-poet__books" lang="en">
                                        <span>Books</span>
                                        {p.books.map((b, i) => (
                                            <span key={b.title}>
                                                {i > 0 && ' · '}
                                                {b.href ? <a href={b.href} target="_blank" rel="noreferrer"><i>{b.title}</i></a> : <i>{b.title}</i>}
                                                {b.year && ` (${b.year})`}
                                            </span>
                                        ))}
                                    </p>
                                )}
                                <ul className="sh-poet__links" lang="en">
                                    {p.links.map((l) => (
                                        <li key={l.href}><a href={l.href} target="_blank" rel="noreferrer">{l.label} ↗</a></li>
                                    ))}
                                </ul>
                            </li>
                        ))}
                    </ul>
                </section>
            )}
        </main>
    );
}
