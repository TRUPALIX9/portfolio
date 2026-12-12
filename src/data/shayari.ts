/**
 * Shayari for lines.trupalpatel.com (/lines). Hindi, English and Gujarati are three separate
 * collections: each sher belongs to one language and is not a translation of another.
 * Add a new sher at the top of its language's list. `lines` are the misre (usually two); `roman` is an
 * optional transliteration for Hindi and Gujarati, shown when the reader turns it on.
 *
 * Entries marked `sample: true` are starter verses: replace them with your own and drop the flag.
 */
export type Lang = 'hi' | 'en' | 'gu';

export type Sher = {
    id: string;
    lines: string[];
    roman?: string[];
    /** What it's about; one of THEMES, used for the filter chips and the tag. */
    theme?: ThemeId;
    /** Who wrote it, when it isn't mine. Shown as "~ Author" under the lines. */
    author?: string;
    /** Link to where it was posted, shown on the author's name. */
    source?: string;
    /** YYYY-MM, optional. */
    written?: string;
    sample?: boolean;
};

export const LANGS: { id: Lang; label: string; native: string; title: string }[] = [
    { id: 'hi', label: 'Hindi', native: 'हिंदी', title: 'शायरी' },
    { id: 'en', label: 'English', native: 'English', title: 'Lines' },
    { id: 'gu', label: 'Gujarati', native: 'ગુજરાતી', title: 'કવિતા' },
];

/** Shared themes: one id, a label in each language. The chips list them by how many lines use them. */
export const THEMES = {
    pain: { hi: 'दर्द', en: 'Pain', gu: 'દર્દ' },
    reality: { hi: 'हक़ीक़त', en: 'Reality check', gu: 'હકીકત' },
    love: { hi: 'प्रेम', en: 'Love', gu: 'પ્રેમ' },
    heartbreak: { hi: 'जुदाई', en: 'Heartbreak', gu: 'જુદાઈ' },
    home: { hi: 'घर', en: 'Home', gu: 'ઘર' },
    night: { hi: 'रात', en: 'Night', gu: 'રાત' },
    waiting: { hi: 'इंतज़ार', en: 'Waiting', gu: 'રાહ' },
    friends: { hi: 'दोस्ती', en: 'Friends', gu: 'દોસ્તી' },
    growing: { hi: 'उम्र', en: 'Growing up', gu: 'ઉંમર' },
    truth: { hi: 'सच', en: 'Truth', gu: 'સત્ય' },
    life: { hi: 'ज़िंदगी', en: 'Life', gu: 'જિંદગી' },
} as const satisfies Record<string, Record<Lang, string>>;
export type ThemeId = keyof typeof THEMES;

export const SHAYARI: Record<Lang, Sher[]> = {
    hi: [
        {
            id: 'do-kadam',
            theme: 'home',
            sample: true,
            lines: ['माँ के कमरे से बस दो कदम पर मेरा कमरा है,', 'फिर भी ये फ़ासला कुछ शहरों जितना गहरा है।'],
            roman: ['Maa ke kamre se bas do kadam par mera kamra hai,', 'phir bhi ye faasla kuch shehron jitna gehra hai.'],
        },
        {
            id: 'jodna',
            theme: 'heartbreak',
            sample: true,
            lines: ['मैंने आवाज़ देना छोड़ा, तुमने मुड़ना छोड़ दिया,', 'रिश्ता किसी ने तोड़ा नहीं, बस दोनों ने जोड़ना छोड़ दिया।'],
            roman: ['Maine aawaaz dena chhoda, tumne mudna chhod diya,', 'rishta kisi ne toda nahin, bas dono ne jodna chhod diya.'],
        },
        {
            id: 'sach-jhooth',
            theme: 'truth',
            sample: true,
            lines: ['सच और झूठ में बस इतना सा फ़र्क़ है यारो,', 'झूठ याद रखना पड़ता है, सच याद रह जाता है।'],
            roman: ['Sach aur jhooth mein bas itna sa farq hai yaaro,', 'jhooth yaad rakhna padta hai, sach yaad reh jaata hai.'],
        },
        {
            id: 'ghalib-hazaron',
            theme: 'pain',
            author: 'मिर्ज़ा ग़ालिब',
            lines: ['हज़ारों ख़्वाहिशें ऐसी कि हर ख़्वाहिश पे दम निकले,', 'बहुत निकले मिरे अरमान लेकिन फिर भी कम निकले।'],
            roman: ['Hazaaron khwaahishen aisi ki har khwaahish pe dam nikle,', 'bahut nikle mire armaan lekin phir bhi kam nikle.'],
        },
        {
            id: 'ghalib-jannat',
            theme: 'reality',
            author: 'मिर्ज़ा ग़ालिब',
            lines: ['हम को मालूम है जन्नत की हक़ीक़त लेकिन,', 'दिल के ख़ुश रखने को ‘ग़ालिब’ ये ख़याल अच्छा है।'],
            roman: ['Hum ko maaloom hai jannat ki haqeeqat lekin,', 'dil ke khush rakhne ko ‘Ghalib’ ye khayaal achchha hai.'],
        },
        {
            id: 'kabir-bura',
            theme: 'reality',
            author: 'कबीर',
            lines: ['बुरा जो देखन मैं चला, बुरा न मिलिया कोय,', 'जो दिल खोजा आपना, मुझसा बुरा न कोय।'],
            roman: ['Bura jo dekhan main chala, bura na miliya koy,', 'jo dil khoja aapna, mujhsa bura na koy.'],
        },
    ],
    en: [
        {
            id: 'my-loss',
            theme: 'heartbreak',
            lines: ['Everything I did for you, I’d count as my loss;', 'not because you didn’t deserve it, because I forgot me in the cost.'],
        },
        {
            id: 'court',
            theme: 'truth',
            lines: ['In a court, both parties know what they did;', 'it’s the judge who is on trial.'],
        },
        {
            id: 'lucifer-leftover',
            theme: 'heartbreak',
            author: 'Dr. Linda Martin, Lucifer (S4 E5)',
            lines: ['Sometimes, when someone has real feelings for someone and it doesn’t work out,', 'they shut down to anything new until they can deal with those leftover feelings.'],
        },
        {
            id: 'lucifer-good-enough',
            theme: 'love',
            author: 'Lucifer',
            lines: ['Deciding if I’m good enough or not, that’s up to her.', 'So all I can do is open up and let her in,', 'and then she can judge for herself.'],
        },
        {
            id: 'iron-fist-truth',
            theme: 'reality',
            author: 'a Zen saying, quoted in Iron Fist',
            lines: ['If you wish to see the truth,', 'then hold no opinions.'],
        },
        {
            id: 'rearranged',
            theme: 'growing',
            sample: true,
            lines: ['It didn’t break me; it just rearranged the rooms.', 'I still live here. I just know where the exits are.'],
        },
        {
            id: 'quiet-friends',
            theme: 'friends',
            sample: true,
            lines: ['The friends who stayed were never loud about it;', 'like stars, they only showed up once it got dark.'],
        },
        {
            id: 'new-roads',
            theme: 'heartbreak',
            sample: true,
            lines: ['I kept taking new roads to get away from you;', 'every one of them knew the way back.'],
        },
        {
            id: 'caesar-stars',
            theme: 'reality',
            author: 'William Shakespeare, Julius Caesar',
            lines: ['The fault, dear Brutus, is not in our stars,', 'But in ourselves, that we are underlings.'],
        },
        {
            id: 'wilde-kills',
            theme: 'pain',
            author: 'Oscar Wilde, The Ballad of Reading Gaol',
            lines: ['Yet each man kills the thing he loves,', 'By each let this be heard,', 'Some do it with a bitter look,', 'Some with a flattering word,', 'The coward does it with a kiss,', 'The brave man with a sword!'],
        },
    ],
    gu: [
        {
            id: 'shokh',
            theme: 'growing',
            sample: true,
            lines: ['હવે રવિવાર પણ સોમવાર જેવો લાગે છે,', 'શોખ તો હતા, બસ સમયે એનું નામ બદલી નાખ્યું.'],
            roman: ['Have ravivaar pan somvaar jevo laage chhe,', 'shokh to hata, bas samaye enu naam badli naakhyu.'],
        },
        {
            id: 'hasvanu',
            theme: 'life',
            sample: true,
            lines: ['હસતો ચહેરો જોઈને બધા ખુશ થઈ ગયા,', 'કોઈએ પૂછ્યું નહીં કે હસવાનું શીખ્યો ક્યાંથી.'],
            roman: ['Hasto chahero joine badha khush thai gaya,', 'koie puchhyu nahi ke hasvaanu shikhyo kyaathi.'],
        },
        {
            id: 'ghar',
            theme: 'home',
            sample: true,
            lines: ['શહેર બદલાયાં, નકશા બદલાયા, બદલાયા બધા રસ્તા,', 'ઘર તો ત્યાં જ રહ્યું, જ્યાં માનો અવાજ હતો.'],
            roman: ['Shaher badlaayaa, naksha badlaaya, badlaaya badha rasta,', 'ghar to tyaa j rahyu, jyaa maa no avaaj hato.'],
        },
        {
            id: 'kalapi-yaadi',
            theme: 'pain',
            author: 'કલાપી',
            lines: ['જ્યાં જ્યાં નજર મારી ઠરે, યાદી ભરી ત્યાં આપની,', 'આંસુ મહીં એ આંખથી યાદી ઝરે છે આપની.'],
            roman: ['Jyaan jyaan najar maari thare, yaadi bhari tyaan aapni,', 'aansu mahi e aankh thi yaadi jhare chhe aapni.'],
        },
        {
            id: 'akho-murakh',
            theme: 'reality',
            author: 'અખો',
            lines: ['એક મૂરખને એવી ટેવ, પથ્થર એટલા પૂજે દેવ,', 'પાણી દેખી કરે સ્નાન, તુલસી દેખી તોડે પાન.'],
            roman: ['Ek moorakh ne evi tev, paththar etla pooje dev,', 'paani dekhi kare snaan, tulsi dekhi tode paan.'],
        },
        {
            id: 'narsinh-vaishnav',
            theme: 'life',
            author: 'નરસિંહ મહેતા',
            lines: ['વૈષ્ણવ જન તો તેને કહીએ, જે પીડ પરાઈ જાણે રે,', 'પર દુઃખે ઉપકાર કરે તોયે, મન અભિમાન ન આણે રે.'],
            roman: ['Vaishnav jan to tene kahiye, je peed paraai jaane re,', 'par dukhe upkaar kare toye, man abhimaan na aane re.'],
        },
    ],
};

/** Poets I read, shown under each language's lines: names and links only, never their verses. */
export type Poet = {
    name: string;
    native?: string;
    note: string;
    /** Their collections, by title. */
    books?: { title: string; year?: number; href?: string }[];
    /** Where to read or hear their own work. */
    links: { label: string; href: string }[];
};
const youtube = (q: string) => `https://www.youtube.com/results?search_query=${encodeURIComponent(q)}`;

export const POETS: Record<Lang, Poet[]> = {
    hi: [],
    en: [],
    gu: [
        {
            name: 'Khalil Dhantejvi',
            native: 'ખલીલ ધનતેજવી',
            note: 'Ghazals from Vadodara (1938–2021) that sound like a conversation, not a recital.',
            books: [{ title: 'Saransh', year: 2008 }, { title: 'Sarovar', year: 2018 }],
            links: [
                { label: 'Hear him at mushairas', href: youtube('Khalil Dhantejvi ghazal mushaira') },
                { label: 'Wikipedia', href: 'https://en.wikipedia.org/wiki/Khalil_Dhantejvi' },
            ],
        },
        {
            name: 'Bhavesh Bhatt',
            native: 'ભાવેશ ભટ્ટ',
            note: 'Today’s Gujarati ghazal: short, sharp and very easy to carry around.',
            books: [
                { title: 'Chhe To Chhe', year: 2009 },
                { title: 'Bhitarno Shankhanaad', year: 2014, href: 'https://en.wikipedia.org/wiki/Bhitarno_Shankhanaad' },
            ],
            links: [
                { label: 'Instagram @bhaveshbhattkavi', href: 'https://www.instagram.com/bhaveshbhattkavi/' },
                { label: 'Hear him recite', href: youtube('Bhavesh Bhatt gazal') },
                { label: 'Wikipedia', href: 'https://en.wikipedia.org/wiki/Bhavesh_Bhatt' },
            ],
        },
    ],
};

export const POETS_TITLE: Record<Lang, string> = {
    hi: 'जिन्हें मैं पढ़ता हूँ',
    en: 'Poets I read',
    gu: 'જેમને હું વાંચું છું',
};
