import Image from 'next/image';
import Link from 'next/link';
import { Caveat, Fredoka } from 'next/font/google';
import BingeButton from '@/components/binge/BingeButton';
import { STICKER_PATHS } from '@/data/travel-stickers';
import { totalRegions } from '@/data/travel';
import { getTravelData } from '@/utils/travel-store';
import { getAboutData } from '@/utils/about-store';
import { getPublishedLines } from '@/utils/lines';
import { LANGS } from '@/data/shayari';
import { subdomainUrl } from '@/data/site';
import { INK } from '@/components/travel/shared';

const round = Fredoka({ subsets: ['latin'], weight: ['500', '600'], variable: '--rd-round', display: 'swap' });
const hand = Caveat({ subsets: ['latin'], weight: ['600'], variable: '--rd-hand', display: 'swap' });

/** Where each sticker sits on the little travel card: [x, y, size, tilt]. */
const STICKERS: [string, number, number, number, number][] = [
    ['United States', 6, 20, 96, -8],
    ['Canada', 70, 2, 72, 6],
    ['India', 150, 28, 88, -4],
    ['Nepal', 210, 6, 34, 10],
    ['Australia', 218, 62, 78, 7],
];

/** Related documents: each card dressed in the look of the page it opens. */
export default async function RelatedDocs() {
    const [{ countries }, about, book] = await Promise.all([getTravelData(), getAboutData(), getPublishedLines()]);
    const pick = (['en', 'hi', 'gu'] as const).map((id) => ({ id, sher: book[id]?.find((x) => !x.sample) ?? book[id]?.[0] })).find((p) => p.sher);
    const lineCount = Object.values(book).reduce((n, l) => n + l.length, 0);
    const done = about.adventures.filter((a) => a.status === 'done').length;
    const next = about.adventures.find((a) => a.status === 'planned');
    const played = about.games.filter((g) => !g.pending).length;
    const ticks: [boolean, string][] = [
        [true, `${done} adventures done`],
        [true, `${about.sports.length} sports, ${played} video games`],
        [false, next ? `${next.activity}, next` : 'Something new'],
    ];
    return (
        <div className={`rd ${round.variable} ${hand.variable}`}>
            {/* About: a page from the notepad, with a taped polaroid and red-ink ticks */}
            <Link href="/about" className="rd-card rd-about">
                <span className="rd-no">DOC-01 · PERSONAL</span>
                <div className="rd-about__polaroid">
                    <div className="rd-about__img"><Image src="/social.jpeg" alt="" fill sizes="96px" style={{ objectFit: 'cover', objectPosition: '50% 44%' }} /></div>
                    <span>me ✌</span>
                </div>
                <h3>Hi, I’m Trupal.</h3>
                <ul className="rd-about__list">
                    {ticks.map(([ok, label]) => (
                        <li key={label}>
                            <svg viewBox="0 0 28 28" aria-hidden="true">
                                <path className="rd-about__box" d="M4.5 5.2c6-.6 12.6-.9 19-.3.5 6 .7 12.2.2 18.4-6.3.6-12.7.5-19 .1-.4-6-.6-12.1-.2-18.2Z" />
                                {ok && <path className="rd-about__tick" d="M7 14.5c2 1.6 3.6 3.6 5 6 3.1-6.4 7.6-11.8 13.5-16" />}
                            </svg>
                            <span>{label}</span>
                        </li>
                    ))}
                </ul>
                <span className="rd-go">Read my notepad →</span>
            </Link>

            {/* Binge: a little CRT set on legs */}
            <div className="rd-card rd-binge">
                <span className="rd-no">DOC-02 · WATCH LOG</span>
                <div className="rd-tv" aria-hidden="true">
                    <span className="rd-tv__ant rd-tv__ant--l" /><span className="rd-tv__ant rd-tv__ant--r" />
                    <div className="rd-tv__body">
                        <div className="rd-tv__screen">
                            <span className="rd-binge__scan" />
                            <span className="rd-binge__live"><i />On air</span>
                            <span className="rd-binge__ch">CH 02</span>
                            <b>BINGE</b>
                            <small>Now playing · {about.profile.marvelHero}</small>
                            <span className="rd-binge__bar"><i /></span>
                        </div>
                        <div className="rd-tv__panel"><i /><i /><span /><span /><span /></div>
                    </div>
                    <span className="rd-tv__leg rd-tv__leg--l" /><span className="rd-tv__leg rd-tv__leg--r" />
                </div>
                <p>Series and films I’ve watched, season by season, plus a Marvel timeline. Suggestions welcome.</p>
                <BingeButton />
            </div>

            {/* Travel: sea blue, glossy country stickers */}
            <Link href="/travel" className="rd-card rd-travel">
                <span className="rd-no">DOC-03 · TRAVEL</span>
                <svg viewBox="0 0 300 150" className="rd-travel__map" aria-hidden="true">
                    <defs>
                        <filter id="rdLift" x="-20%" y="-20%" width="140%" height="150%"><feDropShadow dx="0" dy="2" stdDeviation="2" floodColor="#1d2b4a" floodOpacity="0.3" /></filter>
                        <linearGradient id="rdGloss" x1="0" y1="0" x2="0.4" y2="1"><stop offset="0" stopColor="#fff" stopOpacity="0.5" /><stop offset="0.45" stopColor="#fff" stopOpacity="0" /></linearGradient>
                    </defs>
                    {STICKERS.map(([name, x, y, size, r]) => (
                        <g key={name} transform={`translate(${x} ${y}) rotate(${r} ${size / 2} ${size / 2}) scale(${size / 100})`} filter="url(#rdLift)" className="rd-travel__sticker">
                            <path d={STICKER_PATHS[name]} fill="#fff" stroke="#fff" strokeWidth={8} strokeLinejoin="round" />
                            <path d={STICKER_PATHS[name]} fill={INK[name]} />
                            <path d={STICKER_PATHS[name]} fill="url(#rdGloss)" />
                        </g>
                    ))}
                </svg>
                <h3>{countries.length} countries, {totalRegions(countries)} regions</h3>
                <p>A sticker map of where I’ve been. Tell me where to go next.</p>
                <span className="rd-go">Open the map →</span>
            </Link>

            {/* Lines: a page torn from the poetry notebook */}
            <a href={subdomainUrl('lines')} className="rd-card rd-lines">
                <span className="rd-no">DOC-04 · LINES</span>
                <div className="rd-lines__langs" aria-hidden="true">{LANGS.map((l) => <span key={l.id}>{l.title}</span>)}</div>
                {pick?.sher && (
                    <blockquote lang={pick.id} className="rd-lines__quote">
                        <span className="rd-lines__mark rd-lines__mark--open" aria-hidden="true">“</span>
                        {pick.sher.lines.map((line, i) => <p key={i}>{line}</p>)}
                        <span className="rd-lines__mark rd-lines__mark--close" aria-hidden="true">”</span>
                        {pick.sher.author && <small>~ {pick.sher.author}</small>}
                    </blockquote>
                )}
                <p className="rd-lines__about">“{lineCount} lines I live by, in Hindi, English and Gujarati.”</p>
                <span className="rd-go">Open the notebooks →</span>
            </a>
        </div>
    );
}
