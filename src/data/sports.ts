/** Sports and games Trupal plays. Only what Trupal has told us. */
export type Sport = {
    name: string;
    kind: 'Team' | 'Racket' | 'Indian classic' | 'Combat' | 'Track' | 'Field' | 'Screen' | 'Fun';
    icon: string;
    /** Played on a field or court, or on a screen. */
    world: 'real' | 'virtual';
};

export const SPORTS: Sport[] = [
    { name: 'Soccer', kind: 'Team', icon: 'soccer', world: 'real' },
    { name: 'Cricket', kind: 'Team', icon: 'cricket', world: 'real' },
    { name: 'Volleyball', kind: 'Team', icon: 'volleyball', world: 'real' },
    { name: 'Badminton', kind: 'Racket', icon: 'badminton', world: 'real' },
    { name: 'Tennis', kind: 'Racket', icon: 'tennis', world: 'real' },
    { name: 'Pickleball', kind: 'Racket', icon: 'pickleball', world: 'real' },
    { name: 'Bowling', kind: 'Fun', icon: 'bowling', world: 'real' },
    { name: 'Paintball', kind: 'Fun', icon: 'paintball', world: 'real' },
    { name: 'Kho kho', kind: 'Indian classic', icon: 'khokho', world: 'real' },
    { name: 'Kabaddi', kind: 'Indian classic', icon: 'kabaddi', world: 'real' },
    { name: 'Wrestling', kind: 'Combat', icon: 'wrestling', world: 'real' },
    { name: 'Track running', kind: 'Track', icon: 'track', world: 'real' },
    { name: 'High jump', kind: 'Field', icon: 'highjump', world: 'real' },
    { name: 'Long jump', kind: 'Field', icon: 'longjump', world: 'real' },
    { name: 'Discus throw', kind: 'Field', icon: 'discus', world: 'real' },
    { name: 'Hammer throw', kind: 'Field', icon: 'hammer', world: 'real' },
    { name: 'Shot put', kind: 'Field', icon: 'shotput', world: 'real' },
    { name: 'Javelin throw', kind: 'Field', icon: 'javelin', world: 'real' },
];

/** Video games Trupal has played: mobile and PC in one list, tagged by platform. Only what Trupal has told us. */
export type Game = { name: string; platform: 'Mobile' | 'PC' | 'Mobile & PC' | 'Console'; genre?: string; /** Icon in /public/games. */ icon?: string; /** Not played yet, on the to-play list. */ pending?: boolean; /** Link out, e.g. a game I made. */ href?: string; /** Franchise, so the About page can group a series together. */ series?: string };

export const GAMES: Game[] = [
    // PC
    { name: 'Counter-Strike 2', platform: 'PC', genre: 'Tactical shooter', icon: '/games/cs2.svg', series: "Counter-Strike" },
    { name: 'Counter-Strike 1.6', platform: 'PC', genre: 'Tactical shooter', icon: '/games/cs-16.jpg', series: "Counter-Strike" },
    { name: 'Valorant', platform: 'PC', genre: 'Tactical shooter', icon: '/games/valorant.svg' },
    { name: 'Marvel Rivals', platform: 'PC', genre: 'Hero shooter', icon: '/games/marvel-rivals.jpg' },
    { name: 'COD MW', platform: 'PC', genre: 'Shooter', icon: '/games/cod-mw.jpg', series: "Call of Duty" },
    { name: 'Project IGI', platform: 'PC', genre: 'Stealth shooter', icon: '/games/igi.svg' },
    { name: 'Delta Force', platform: 'PC', genre: 'Shooter', icon: '/games/delta-force.jpg' },
    { name: 'Half-Life 2', platform: 'PC', genre: 'Shooter', icon: '/games/half-life-2.jpg' },
    { name: 'GTA III', platform: 'PC', genre: 'Open world', icon: '/games/gta-3.jpg', series: "Grand Theft Auto" },
    { name: 'GTA Vice City', platform: 'PC', genre: 'Open world', icon: '/games/gta-vc.jpg', series: "Grand Theft Auto" },
    { name: 'GTA San Andreas', platform: 'PC', genre: 'Open world', icon: '/games/gta-sa.jpg', series: "Grand Theft Auto" },
    { name: 'GTA IV', platform: 'PC', genre: 'Open world', icon: '/games/gta-4.jpg', series: "Grand Theft Auto" },
    { name: 'GTA V', platform: 'PC', genre: 'Open world', icon: '/games/gta-5.jpg', series: "Grand Theft Auto" },
    { name: 'Just Cause 3', platform: 'PC', genre: 'Open world', icon: '/games/just-cause-3.jpg' },
    { name: "AC Origins", platform: 'PC', genre: 'Action RPG', icon: '/games/ac-origins.jpg', series: "Assassin's Creed" },
    { name: 'Prince of Persia: The Sands of Time', platform: 'PC', genre: 'Action adventure', icon: '/games/pop-sands.jpg', series: "Prince of Persia" },
    { name: 'Prince of Persia: Warrior Within', platform: 'PC', genre: 'Action adventure', icon: '/games/pop-warrior.jpg', series: "Prince of Persia" },
    { name: 'Prince of Persia: The Two Thrones', platform: 'PC', genre: 'Action adventure', icon: '/games/pop-two-thrones.jpg', series: "Prince of Persia" },
    { name: 'Prince of Persia (2008)', platform: 'PC', genre: 'Action adventure', icon: '/games/pop-2008.jpg', series: "Prince of Persia" },
    { name: 'Prince of Persia: The Forgotten Sands', platform: 'PC', genre: 'Action adventure', icon: '/games/pop-forgotten.jpg', series: "Prince of Persia" },
    { name: 'Prince of Persia: The Lost Crown', platform: 'PC', genre: 'Action adventure', icon: '/games/pop-lost-crown.jpg', series: "Prince of Persia" },
    { name: 'Minecraft', platform: 'PC', genre: 'Sandbox', icon: '/games/minecraft.png' },
    { name: 'Rocket League', platform: 'PC', genre: 'Car football', icon: '/games/rocket-league.jpg' },
    // Mobile (my own game first)
    { name: 'LogicSprint (mine)', platform: 'Mobile', genre: 'Brain games', icon: '/games/logicsprint.png', href: 'https://logicsprint.trueorfalse.dev' },
    { name: 'COD Mobile', platform: 'Mobile', genre: 'Shooter', icon: '/games/cod-mobile.png', series: "Call of Duty" },
    { name: 'PUBG Mobile', platform: 'Mobile', genre: 'Battle royale', icon: '/games/pubg.png' },
    { name: 'Critical Ops', platform: 'Mobile', genre: 'Tactical shooter', icon: '/games/critical-ops.png' },
    { name: 'Brothers in Arms 2', platform: 'Mobile', genre: 'WWII shooter', icon: '/games/brothers-in-arms-2.svg' },
    { name: 'N.O.V.A. 3', platform: 'Mobile', genre: 'Online shooter', icon: '/games/nova-3.svg' },
    { name: 'Asphalt 6 to 9', platform: 'Mobile', genre: 'Racing', icon: '/games/asphalt.png' },
    { name: 'Clash of Clans', platform: 'Mobile', genre: 'Strategy', icon: '/games/clash-of-clans.png' },
    { name: 'Clash Royale', platform: 'Mobile', genre: 'Strategy', icon: '/games/clash-royale.png' },
    { name: 'Hearthstone', platform: 'Mobile', genre: 'Card strategy', icon: '/games/hearthstone.png' },
    { name: 'Hay Day', platform: 'Mobile', genre: 'Farming', icon: '/games/hay-day.png' },
    // Console
    { name: 'Mortal Kombat', platform: 'Console', genre: 'Fighting', icon: '/games/mortal-kombat.jpg' },
    { name: 'Metal Gear Solid 3', platform: 'Console', genre: 'Stealth', icon: '/games/mgs3.jpg' },
    { name: 'COD WWII', platform: 'Console', genre: 'Shooter', icon: '/games/cod-ww2.jpg', series: "Call of Duty" },
    { name: 'It Takes Two', platform: 'Console', genre: 'Co-op adventure', icon: '/games/it-takes-two.jpg' },
    { name: 'Forza Horizon 6', platform: 'Console', genre: 'Racing', icon: '/games/forza-horizon-6.jpg' },
    { name: 'Mario Kart', platform: 'Console', genre: 'Racing', icon: '/games/mario-kart.png' },
    // To play next
    { name: 'God of War', platform: 'Console', genre: 'Action', icon: '/games/god-of-war.jpg', pending: true },
    { name: "Uncharted: Drake's Fortune", platform: 'Console', genre: 'Action adventure', icon: '/games/uncharted-1.svg', pending: true, series: "Uncharted" },
    { name: 'Uncharted 2: Among Thieves', platform: 'Console', genre: 'Action adventure', icon: '/games/uncharted-2.svg', pending: true, series: "Uncharted" },
    { name: "Uncharted 3: Drake's Deception", platform: 'Console', genre: 'Action adventure', icon: '/games/uncharted-3.svg', pending: true, series: "Uncharted" },
    { name: "Uncharted 4: A Thief's End", platform: 'Console', genre: 'Action adventure', icon: '/games/uncharted-4.jpg', pending: true, series: "Uncharted" },
    { name: 'Resident Evil', platform: 'Console', genre: 'Survival horror', icon: '/games/re-1.jpg', pending: true, series: "Resident Evil" },
    { name: 'Resident Evil 2', platform: 'Console', genre: 'Survival horror', icon: '/games/re-2.jpg', pending: true, series: "Resident Evil" },
    { name: 'Resident Evil 3', platform: 'Console', genre: 'Survival horror', icon: '/games/re-3.jpg', pending: true, series: "Resident Evil" },
    { name: 'Resident Evil 4', platform: 'Console', genre: 'Survival horror', icon: '/games/re-4.jpg', pending: true, series: "Resident Evil" },
    { name: 'Resident Evil 5', platform: 'Console', genre: 'Survival horror', icon: '/games/re-5.jpg', pending: true, series: "Resident Evil" },
    { name: 'Resident Evil 6', platform: 'Console', genre: 'Survival horror', icon: '/games/re-6.jpg', pending: true, series: "Resident Evil" },
    { name: 'Resident Evil 7', platform: 'Console', genre: 'Survival horror', icon: '/games/re-7.jpg', pending: true, series: "Resident Evil" },
    { name: 'Resident Evil Village', platform: 'Console', genre: 'Survival horror', icon: '/games/re-village.jpg', pending: true, series: "Resident Evil" },
    { name: 'Resident Evil Requiem', platform: 'Console', genre: 'Survival horror', icon: '/games/re-requiem.jpg', pending: true, series: "Resident Evil" },
    { name: 'Red Dead Redemption 2', platform: 'Console', genre: 'Open world', icon: '/games/rdr2.jpg', pending: true },
    { name: "Assassin's Creed", platform: 'PC', genre: 'Action RPG', icon: '/games/ac-1.jpg', pending: true, series: "Assassin's Creed" },
    { name: "Assassin's Creed II", platform: 'PC', genre: 'Action RPG', icon: '/games/ac-2.jpg', pending: true, series: "Assassin's Creed" },
    { name: "AC Brotherhood", platform: 'PC', genre: 'Action RPG', icon: '/games/ac-brotherhood.jpg', pending: true, series: "Assassin's Creed" },
    { name: "AC Revelations", platform: 'PC', genre: 'Action RPG', icon: '/games/ac-revelations.jpg', pending: true, series: "Assassin's Creed" },
    { name: "Assassin's Creed III", platform: 'PC', genre: 'Action RPG', icon: '/games/ac-3.jpg', pending: true, series: "Assassin's Creed" },
    { name: "AC IV Black Flag", platform: 'PC', genre: 'Action RPG', icon: '/games/ac-black-flag.jpg', pending: true, series: "Assassin's Creed" },
    { name: "AC Rogue", platform: 'PC', genre: 'Action RPG', icon: '/games/ac-rogue.jpg', pending: true, series: "Assassin's Creed" },
    { name: "AC Unity", platform: 'PC', genre: 'Action RPG', icon: '/games/ac-unity.jpg', pending: true, series: "Assassin's Creed" },
    { name: "AC Syndicate", platform: 'PC', genre: 'Action RPG', icon: '/games/ac-syndicate.jpg', pending: true, series: "Assassin's Creed" },
    { name: "AC Odyssey", platform: 'PC', genre: 'Action RPG', icon: '/games/ac-odyssey.jpg', pending: true, series: "Assassin's Creed" },
    { name: "AC Valhalla", platform: 'PC', genre: 'Action RPG', icon: '/games/ac-valhalla.jpg', pending: true, series: "Assassin's Creed" },
    { name: "AC Mirage", platform: 'PC', genre: 'Action RPG', icon: '/games/ac-mirage.jpg', pending: true, series: "Assassin's Creed" },
    { name: "AC Shadows", platform: 'PC', genre: 'Action RPG', icon: '/games/ac-shadows.jpg', pending: true, series: "Assassin's Creed" },
    { name: 'Cyberpunk 2077', platform: 'PC', genre: 'Open world RPG', icon: '/games/cyberpunk.jpg', pending: true },
    { name: 'Just Cause 4', platform: 'PC', genre: 'Open world', icon: '/games/just-cause-4.jpg', pending: true },
    { name: 'Raft', platform: 'PC', genre: 'Survival', icon: '/games/raft.jpg', pending: true },
    // Both
    { name: 'Chess.com', platform: 'Mobile & PC', genre: 'Chess', icon: '/games/chess-com.png' },
];
