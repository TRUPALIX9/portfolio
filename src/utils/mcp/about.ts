import {
    CATEGORIES, PLATFORMS, SPORT_ICONS, SPORT_KINDS,
    editAbout, getAboutData, removeAdventure, removeGame, removeSport, saveAdventure, saveGame, saveSport, setProfile,
} from '@/utils/about-store';
import { text, toolError, type McpModule, type ToolArgs } from './shared';

/** About (/about): profile facts, sports, video games (played and up next) and the bucket list, all in MongoDB. */

export const ABOUT_RULES = `About page (/about): tools about_overview, about_save_game, about_remove_game, about_save_sport, about_remove_sport, about_save_adventure, about_remove_adventure, about_set_profile.
- Only add what Trupal says he has done or played. If you are guessing (platform, which edition), say so and ask before saving.
- Games: platform is PC, Mobile, Console or "Mobile & PC". pending: true puts it in "Up next" (not played yet); set pending: false when he finishes it.
- Group a franchise with series (e.g. "Assassin's Creed", "Resident Evil", "Uncharted", "Grand Theft Auto", "Prince of Persia", "Counter-Strike", "Call of Duty"). Inside a group the series name is dropped from each row, so name games so the rest still reads well ("AC Unity", "Resident Evil 4").
- Game icons: find the official one and pass its https URL.
  * Mobile: App Store search https://itunes.apple.com/search?term=<name>&entity=software&limit=3&country=us → artworkUrl512, with "512x512bb.jpg" replaced by "160x160bb.png".
  * PC/console: the Steam store page https://store.steampowered.com/app/<id>/ has <div class="apphub_AppIcon"><img src="…">; use that URL. Find the id with https://store.steampowered.com/api/storesearch/?term=<name>&cc=us.
  * If neither has it, leave icon out (a generic one shows).
- Bucket list (adventures): category Air, Water or Land; status done or planned. items are places or details, one per line (e.g. "Rishikesh"); note is a short aside ("Multiple times"). Things he does all the time are sports, not bucket-list items.
- Always read about_overview first to get exact names, then tell Trupal what changed.`;

const gameProps = {
    name: { type: 'string', description: 'Display name, e.g. "Hollow Knight" or "AC Unity".' },
    rename_from: { type: 'string', description: 'Current name, when renaming a game.' },
    platform: { type: 'string', enum: PLATFORMS },
    genre: { type: 'string' },
    icon: { type: 'string', description: 'https URL of the official icon (App Store / Steam), or a /games/... path. Empty string removes it.' },
    series: { type: 'string', description: 'Franchise to group under. Empty string removes it.' },
    href: { type: 'string', description: 'Optional https link, e.g. a game Trupal made.' },
    pending: { type: 'boolean', description: 'true = Up next (not played yet); false = played.' },
};

export const aboutModule: McpModule = {
    tools: [
        {
            name: 'about_overview',
            title: 'About: everything on the page',
            description: 'Profile facts, sports, games (played and up next) and the bucket list, with exact names. Read before editing.',
            inputSchema: { type: 'object', properties: {} },
            annotations: { readOnlyHint: true },
        },
        {
            name: 'about_save_game',
            title: 'About: add or update a video game',
            description: 'Adds a game, or updates the one with this name (or rename_from). New games need name and platform.',
            inputSchema: { type: 'object', properties: gameProps, required: ['name'] },
        },
        {
            name: 'about_remove_game',
            title: 'About: remove a video game',
            description: 'Removes a game by name.',
            inputSchema: { type: 'object', properties: { name: { type: 'string' } }, required: ['name'] },
            annotations: { destructiveHint: true },
        },
        {
            name: 'about_save_sport',
            title: 'About: add or update a sport',
            description: `Adds a real-world sport or game Trupal plays, or updates it. kind: ${SPORT_KINDS.join(', ')}. icon: one of ${SPORT_ICONS.join(', ')}.`,
            inputSchema: {
                type: 'object',
                properties: { name: { type: 'string' }, kind: { type: 'string', enum: SPORT_KINDS }, icon: { type: 'string', enum: SPORT_ICONS } },
                required: ['name'],
            },
        },
        {
            name: 'about_remove_sport',
            title: 'About: remove a sport',
            description: 'Removes a sport by name.',
            inputSchema: { type: 'object', properties: { name: { type: 'string' } }, required: ['name'] },
            annotations: { destructiveHint: true },
        },
        {
            name: 'about_save_adventure',
            title: 'About: add or update a bucket-list item',
            description: 'Adds an adventure, or updates the one with this activity name. New ones need category and status. items replaces the whole list; empty array clears it.',
            inputSchema: {
                type: 'object',
                properties: {
                    activity: { type: 'string' },
                    category: { type: 'string', enum: CATEGORIES },
                    status: { type: 'string', enum: ['done', 'planned'] },
                    note: { type: 'string', description: 'Short aside; empty string removes it.' },
                    items: { type: 'array', items: { type: 'string' }, description: 'Places or details, one per line.' },
                },
                required: ['activity'],
            },
        },
        {
            name: 'about_remove_adventure',
            title: 'About: remove a bucket-list item',
            description: 'Removes an adventure by activity name.',
            inputSchema: { type: 'object', properties: { activity: { type: 'string' } }, required: ['activity'] },
            annotations: { destructiveHint: true },
        },
        {
            name: 'about_set_profile',
            title: 'About: update the quick facts',
            description: 'Changes the sticky-note facts at the top: livesIn, grewUp, watches, marvelHero.',
            inputSchema: {
                type: 'object',
                properties: { livesIn: { type: 'string' }, grewUp: { type: 'string' }, watches: { type: 'string' }, marvelHero: { type: 'string' } },
            },
        },
    ],

    async call(name: string, args: ToolArgs) {
        const edit = async (change: Parameters<typeof editAbout>[0], done: string) => {
            try {
                await editAbout(change);
                return text(`${done} Live on /about.`);
            } catch (error) {
                return toolError(error instanceof Error ? error.message : 'Could not save.');
            }
        };
        switch (name) {
            case 'about_overview': {
                const d = await getAboutData();
                return text({
                    profile: d.profile,
                    sports: d.sports.map((x) => `${x.name} (${x.kind})`),
                    games_played: d.games.filter((g) => !g.pending).map((g) => ({ name: g.name, platform: g.platform, series: g.series })),
                    games_up_next: d.games.filter((g) => g.pending).map((g) => ({ name: g.name, platform: g.platform, series: g.series })),
                    bucket_list: d.adventures,
                });
            }
            case 'about_save_game': return edit((d) => saveGame(d, args), `Saved ${String(args.name)}.`);
            case 'about_remove_game': return edit((d) => removeGame(d, args.name), `Removed ${String(args.name)}.`);
            case 'about_save_sport': return edit((d) => saveSport(d, args), `Saved ${String(args.name)}.`);
            case 'about_remove_sport': return edit((d) => removeSport(d, args.name), `Removed ${String(args.name)}.`);
            case 'about_save_adventure': return edit((d) => saveAdventure(d, args), `Saved ${String(args.activity)}.`);
            case 'about_remove_adventure': return edit((d) => removeAdventure(d, args.activity), `Removed ${String(args.activity)}.`);
            case 'about_set_profile': return edit((d) => setProfile(d, args), 'Updated the quick facts.');
            default: return null;
        }
    },
};
