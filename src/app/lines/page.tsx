import type { Metadata } from 'next';
import { Noto_Serif_Gujarati, Tiro_Devanagari_Hindi } from 'next/font/google';
import ShayariBook from '@/components/shayari/ShayariBook';
import { getPublishedLines } from '@/utils/lines';
import '@/components/shayari/shayari.css';

// Lines are edited from /playground and over MCP; edits revalidate this page, and it refreshes every 5 minutes anyway.
export const revalidate = 300;

const deva = Tiro_Devanagari_Hindi({ subsets: ['devanagari', 'latin'], weight: '400', style: ['normal', 'italic'], display: 'swap', variable: '--sh-deva' });
const guj = Noto_Serif_Gujarati({ subsets: ['gujarati', 'latin'], weight: ['400', '600'], display: 'swap', variable: '--sh-guj' });

export const metadata: Metadata = {
    title: 'Lines · Trupal Patel',
    description: 'Lines by Trupal Patel: short poems and shayari in Hindi, English and Gujarati, each language with its own verses.',
    alternates: { canonical: '/lines' },
};

export default async function LinesPage() {
    const data = await getPublishedLines();
    return (
        <div className={`sp-page ${deva.variable} ${guj.variable}`}>
            <ShayariBook data={data} />
        </div>
    );
}
