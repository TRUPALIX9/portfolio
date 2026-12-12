import type { Metadata } from 'next';
import { Noto_Serif_Gujarati, Tiro_Devanagari_Hindi } from 'next/font/google';
import ShayariBook from '@/components/shayari/ShayariBook';
import '@/components/shayari/shayari.css';

// Script faces for this page only; English verses use the site's Newsreader italic (--font-body).
const deva = Tiro_Devanagari_Hindi({ subsets: ['devanagari', 'latin'], weight: '400', style: ['normal', 'italic'], display: 'swap', variable: '--sh-deva' });
const guj = Noto_Serif_Gujarati({ subsets: ['gujarati', 'latin'], weight: ['400', '600'], display: 'swap', variable: '--sh-guj' });

export const metadata: Metadata = {
    title: 'Lines · Trupal Patel',
    description: 'Lines by Trupal Patel: short poems and shayari in Hindi, English and Gujarati, each language with its own verses.',
    alternates: { canonical: '/lines' },
};

export default function LinesPage() {
    return (
        <div className={`sp-page ${deva.variable} ${guj.variable}`}>
            <ShayariBook />
        </div>
    );
}
