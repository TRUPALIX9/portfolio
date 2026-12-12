import { ArrowUpRight, Feather } from 'lucide-react';
import { LANGS } from '@/data/shayari';
import { subdomainUrl } from '@/data/site';
import { getPublishedLines } from '@/utils/lines';

/** The newest line from each notebook (Hindi, English, Gujarati), as a sign-off at the end of the home page. */
export default async function HomeLines() {
    const book = await getPublishedLines();
    const picks = LANGS.map((l) => ({ lang: l, sher: book[l.id]?.find((s) => !s.sample) ?? book[l.id]?.[0] })).filter((p) => p.sher);
    if (!picks.length) return null;
    const href = subdomainUrl('lines');
    return (
        <div className="sp-lines">
            <div className="sp-lines__grid">
                {picks.map(({ lang, sher }) => (
                    <figure key={lang.id} className="sp-lines__card" lang={lang.id}>
                        <figcaption>{lang.title}</figcaption>
                        <blockquote>{sher!.lines.map((line, i) => <p key={i}>{line}</p>)}</blockquote>
                        {sher!.author && <small>~ {sher!.author}</small>}
                    </figure>
                ))}
            </div>
            <a href={href} className="sp-lines__more"><Feather size={16} aria-hidden="true" /> Read every line on lines.trupalpatel.com <ArrowUpRight size={14} aria-hidden="true" /></a>
        </div>
    );
}
