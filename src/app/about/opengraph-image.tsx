import { ogCard, OG_SIZE } from '@/utils/og';
import { getTravelData } from '@/utils/travel-store';
import { getAboutData } from '@/utils/about-store';

export const alt = 'About Trupal Patel: adventures, travel, sports';
export const size = OG_SIZE;
export const contentType = 'image/png';

export const revalidate = 300;

export default async function OpengraphImage() {
    const [{ countries: COUNTRIES }, { adventures, sports }] = await Promise.all([getTravelData(), getAboutData()]);
    const DONE = adventures.filter((a) => a.status === 'done').length;
    const SPORTS = sports;
    return ogCard({ section: 'ABOUT', title: 'Hi, I’m Trupal.', subtitle: 'Adventures, travel, the games I play, and what I think.', footer: `${DONE} adventures done · ${COUNTRIES.length} countries · ${SPORTS.length} sports` });
}
