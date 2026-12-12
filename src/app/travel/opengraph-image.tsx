import { ogCard, OG_SIZE } from '@/utils/og';
import { totalRegions } from '@/data/travel';
import { inkOf } from '@/components/travel/lab/shared';
import { getTravelData } from '@/utils/travel-store';

export const revalidate = 300;
export const alt = 'Trupal Patel’s travel sticker map';
export const size = OG_SIZE;
export const contentType = 'image/png';

export default async function OpengraphImage() {
    const { countries: COUNTRIES } = await getTravelData();
    const REGIONS = totalRegions(COUNTRIES);
    return ogCard({ section: 'TRAVEL', title: `Collected ${COUNTRIES.length} countries.`, subtitle: 'A sticker map of every country and state visited. Tell me where to go next.', chips: COUNTRIES.map((c) => ({ label: c.label, color: inkOf(c.label, COUNTRIES) })), footer: `${COUNTRIES.length} countries · ${REGIONS} states, provinces and territories` });
}
