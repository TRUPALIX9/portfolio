import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { Caveat, Fredoka } from 'next/font/google';
import { ArrowRight, Clapperboard, Compass, House, MapPin, MessageSquareQuote, Moon, Mountain, Plane } from 'lucide-react';
import { ADVENTURES, ADVENTURE_CATEGORIES } from '@/data/adventures';
import { GAMES, SPORTS, type Game } from '@/data/sports';
import SportIcon from '@/components/spec/SportIcon';
import { getTravelData } from '@/utils/travel-store';
import './about.css';

const round = Fredoka({ subsets: ['latin'], weight: ['400', '500', '600', '700'], variable: '--ab-round', display: 'swap' });
const hand = Caveat({ subsets: ['latin'], weight: ['500', '700'], variable: '--ab-hand', display: 'swap' });

export const metadata: Metadata = {
    title: 'About · Trupal Patel',
    description: 'The person behind the datasheet: adventures, travel, sports and the shows on repeat.',
    alternates: { canonical: '/about' },
};

const PLAYED = GAMES.filter((g) => !g.pending);
const PENDING = GAMES.filter((g) => g.pending);

const DONE = ADVENTURES.filter((a) => a.status === 'done');
const PLANNED = ADVENTURES.filter((a) => a.status === 'planned');

const JUMPS = [
    { id: 'adventures', label: 'Adventures' },
    { id: 'sports', label: 'Sports' },
    { id: 'opinions', label: 'Opinions' },
];

/** Quick facts about me, each one a doorway into the page. */
const facts = (countries: number) => [
    { icon: <MapPin size={18} aria-hidden="true" />, label: 'Lives in', value: 'Georgia, USA' },
    { icon: <House size={18} aria-hidden="true" />, label: 'Grew up in', value: 'Ahmedabad, India' },
    { icon: <Mountain size={18} aria-hidden="true" />, label: 'Adventures', value: `${DONE.length} done, ${PLANNED.length} next`, href: '#adventures' },
    { icon: <Plane size={18} aria-hidden="true" />, label: 'Travel', value: `${countries} countries`, href: '/travel' },
    { icon: <Clapperboard size={18} aria-hidden="true" />, label: 'Watches', value: 'Way too many series', href: '/binge' },
    { icon: <Moon size={18} aria-hidden="true" />, label: 'Favourite Marvel hero', value: 'Moon Knight', href: '/binge?mode=marvel' },
];

function Head({ no, title, kicker }: { no: number; title: string; kicker?: string }) {
    return (
        <header className="ab-head">
            <span className="ab-head__no">{no}.</span>
            <div>
                <h2>{title}</h2>
                {kicker && <p className="ab-head__kicker">{kicker}</p>}
            </div>
        </header>
    );
}

/** A hand-drawn checkbox: ticked in red ink when done, empty when it's still on the list. */
function Check({ done }: { done: boolean }) {
    return (
        <svg className="ab-check" viewBox="0 0 28 28" aria-hidden="true">
            <path className="ab-check__box" d="M4.5 5.2c6-.6 12.6-.9 19-.3.5 6 .7 12.2.2 18.4-6.3.6-12.7.5-19 .1-.4-6-.6-12.1-.2-18.2Z" />
            {done && <path className="ab-check__tick" d="M7 14.5c2 1.6 3.6 3.6 5 6 3.1-6.4 7.6-11.8 13.5-16" />}
        </svg>
    );
}


/** One game row on the pad. */
function GameRow({ g, done, label }: { g: Game; done: boolean; label?: string }) {
    return (
        <li data-status={done ? 'done' : 'planned'}>
            <Check done={done} />
            <span className="ab-played__icon">{g.icon ? <Image src={g.icon} alt="" width={26} height={26} className="ab-played__app" unoptimized /> : <SportIcon name="games" />}</span>
            <b>{g.href ? <a href={g.href} className="ab-played__link">{label ?? g.name} ↗</a> : (label ?? g.name)}</b>
        </li>
    );
}

/** A list of games where a series (Assassin's Creed, Resident Evil…) sits together under one heading. */
function GameList({ games, done }: { games: Game[]; done: boolean }) {
    const groups: { key: string; series?: string; items: Game[] }[] = [];
    for (const g of games) {
        const hit = g.series && groups.find((x) => x.series === g.series);
        if (hit) hit.items.push(g);
        else groups.push({ key: g.series ?? g.name, series: g.series, items: [g] });
    }
    return (
        <ul className="ab-played ab-played--one">
            {groups.map((grp) => grp.items.length === 1 ? <GameRow key={grp.key} g={grp.items[0]} done={done} /> : (
                <li key={grp.key} className="ab-series">
                    <p className="ab-series__head">{grp.series} <span>{grp.items.length}</span></p>
                    <ul>
                        {grp.items.map((g) => {
                            const short = g.name.replace(new RegExp(`^(${grp.series}|AC|COD|GTA)[: ]*`), '').trim();
                            return <GameRow key={g.name} g={g} done={done} label={short || g.name} />;
                        })}
                    </ul>
                </li>
            ))}
        </ul>
    );
}

const NOTE_TINTS = ['#fff3a3', '#ffd6e4', '#cfeaff', '#d8f5c9', '#ffe2bf', '#e6dcff', '#fff3a3'];

export const revalidate = 300;

export default async function AboutPage() {
    const { countries } = await getTravelData();
    const FACTS = facts(countries.length);
    return (
        <div className={`sp-page ab ${round.variable} ${hand.variable}`}>
            <div className="sp-about">
                {/* Hello */}
                <section id="profile" className="ab-hello">
                    <figure className="ab-polaroid">
                        <div className="ab-polaroid__img">
                            <Image src="/social.jpeg" alt="Trupal Patel smiling in a lavender hoodie" fill sizes="(max-width: 760px) 70vw, 320px" style={{ objectFit: 'cover', objectPosition: '50% 44%' }} priority />
                        </div>
                        <figcaption>that’s me ✌</figcaption>
                    </figure>
                    <div className="ab-hello__text">
                        <p className="ab-eyebrow">About me</p>
                        <h1>Hi, I’m <em>Trupal.</em></h1>
                        <p className="ab-lede">
                            I build software for a living. The rest of the time I’m rafting rivers, trekking up mountains, playing just about any sport going, and watching far too many series.
                        </p>
                        <ul className="ab-facts">
                            {FACTS.map((f, i) => {
                                const inner = (<><span className="ab-facts__icon">{f.icon}</span><span><small>{f.label}</small><b>{f.value}</b></span></>);
                                return (
                                    <li key={f.label} style={{ ['--tint' as string]: NOTE_TINTS[i % NOTE_TINTS.length], ['--tilt' as string]: `${((i * 37) % 7) - 3}deg` }}>
                                        {f.href ? (f.href.startsWith('/') ? <Link href={f.href}>{inner}</Link> : <a href={f.href}>{inner}</a>) : <div>{inner}</div>}
                                    </li>
                                );
                            })}
                        </ul>
                        <Link href="/" className="ab-work">Looking for the work side? The full datasheet is on the home page <ArrowRight size={15} aria-hidden="true" /></Link>
                    </div>
                </section>

                <nav className="ab-jump" aria-label="On this page">
                    {JUMPS.map((j, i) => <a key={j.id} href={`#${j.id}`}><span>{i + 1}</span>{j.label}</a>)}
                </nav>

                {/* 1 · Adventures */}
                <section id="adventures" className="sp-section">
                    <Head no={1} kicker={`${DONE.length} done · ${PLANNED.length} on the list`} title="Things I’ve jumped off, into and over" />

                    <div className="ab-pad">
                        <p className="ab-pad__title">Bucket list <span>{DONE.length} ticked off · {PLANNED.length} to go</span></p>
                        <div className="ab-bucket">
                            {ADVENTURE_CATEGORIES.map((cat) => {
                                const rows = ADVENTURES.filter((a) => a.category === cat.id);
                                const done = rows.filter((a) => a.status === 'done').length;
                                return (
                                    <div key={cat.id} className="ab-bucket__group">
                                        <h3>{cat.label} <span>{done}/{rows.length}</span></h3>
                                        <ul>
                                            {rows.map((a) => (
                                                <li key={a.activity} data-status={a.status}>
                                                    <Check done={a.status === 'done'} />
                                                    <span className="ab-bucket__text">
                                                        <b>{a.activity}</b>
                                                        {a.note && <i>{a.note}</i>}
                                                        {a.items && <small>{a.items.join(' · ')}</small>}
                                                    </span>
                                                    <span className="sr-only">{a.status === 'done' ? '(done)' : '(still to do)'}</span>
                                                </li>
                                            ))}
                                        </ul>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                </section>

                {/* 3 · Sports */}
                <section id="sports" className="sp-section">
                    <Head no={2} kicker={`${SPORTS.length + PLAYED.length} played · ${PENDING.length} up next`} title="Games I play" />
                    {/* Real: on a field or court */}
                    <div className="ab-world ab-pad" data-world="real">
                        <h3 className="ab-world__head"><b>Real</b><span>on the field, the court and the track</span><i>{SPORTS.length}</i></h3>
                        <ul className="ab-played">
                            {SPORTS.map((sp) => (
                                <li key={sp.name}>
                                    <Check done />
                                    <span className="ab-played__icon"><SportIcon name={sp.icon} /></span>
                                    <b>{sp.name}</b>
                                    <small>{sp.kind}</small>
                                </li>
                            ))}
                        </ul>
                    </div>

                    {/* Virtual: one list each for PC, mobile and console */}
                    <div className="ab-world ab-pad" data-world="virtual">
                        <h3 className="ab-world__head"><b>Virtual</b><span>on a screen</span><i>{PLAYED.length}</i></h3>
                        <div className="ab-screens">
                            {(['PC', 'Mobile', 'Console'] as const).map((screen) => {
                                const list = PLAYED.filter((g) => g.platform === screen || (screen !== 'Console' && g.platform === 'Mobile & PC'));
                                return (
                                    <div key={screen} className="ab-screens__col">
                                        <h4>{screen} <span>{list.length}</span></h4>
                                        {list.length ? <GameList games={list} done /> : (
                                            <ul className="ab-played ab-played--one"><li className="ab-played__empty"><Check done={false} /><b>Nothing yet</b></li></ul>
                                        )}
                                    </div>
                                );
                            })}
                        </div>
                        <div className="ab-screens__next">
                            <h4>Up next <span>{PENDING.length} still to play</span></h4>
                            <GameList games={PENDING} done={false} />
                        </div>
                    </div>
                </section>

                {/* 4 · Opinions */}
                <section id="opinions" className="sp-section">
                    <Head no={3} kicker="Still writing" title="What I think" />
                    <div className="ab-sticky" style={{ ['--tint' as string]: '#fff3a3' }}>
                        <span className="ab-sticky__title"><MessageSquareQuote size={18} aria-hidden="true" /> Opinions</span>
                        <p>Views on software, work and life, in my own words.</p>
                        <span className="ab-sticky__tag"><Compass size={13} aria-hidden="true" /> Coming soon</span>
                    </div>
                </section>
            </div>
        </div>
    );
}
