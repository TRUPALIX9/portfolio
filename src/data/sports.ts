/** Sports and games Trupal plays. Only what Trupal has told us. */
export type Sport = {
    name: string;
    kind: 'Team' | 'Racket' | 'Indian classic' | 'Combat' | 'Track' | 'Field' | 'Screen';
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
export type Game = { name: string; platform: 'Mobile' | 'PC' | 'Mobile & PC' | 'Console'; genre?: string; /** Icon in /public/games. */ icon?: string };

export const GAMES: Game[] = [
    { name: 'Counter-Strike 2', platform: 'PC', genre: 'Tactical shooter', icon: '/games/cs2.svg' },
    { name: 'Valorant', platform: 'PC', genre: 'Tactical shooter', icon: '/games/valorant.svg' },
    { name: 'PUBG Mobile', platform: 'Mobile', genre: 'Battle royale', icon: '/games/pubg.png' },
    { name: 'Critical Ops', platform: 'Mobile', genre: 'Tactical shooter', icon: '/games/critical-ops.png' },
    { name: 'Half-Life 2', platform: 'PC', genre: 'Shooter', icon: '/games/half-life-2.svg' },
    { name: 'N.O.V.A. 3', platform: 'Mobile', genre: 'Online shooter', icon: '/games/nova-3.svg' },
    { name: 'Clash of Clans', platform: 'Mobile', genre: 'Strategy', icon: '/games/clash-of-clans.png' },
    { name: 'Clash Royale', platform: 'Mobile', genre: 'Strategy', icon: '/games/clash-royale.png' },
    { name: 'Hay Day', platform: 'Mobile', genre: 'Farming', icon: '/games/hay-day.png' },
    { name: 'Chess.com', platform: 'Mobile & PC', genre: 'Chess', icon: '/games/chess-com.png' },
];
