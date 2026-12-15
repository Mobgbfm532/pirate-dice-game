// The places, the fifteen opponents and their abilities. Spoilers: the Yawning Portal's people are 'portal', the ship's 'ship'.
(function () {
    const bust = src => ({ src: 'art/' + src, kind: 'bust' });
    const paint = src => ({ src: 'art/' + src, kind: 'ability' });
    const opp = (o) => Object.assign({ cat: 'opponents' }, o);
    const ab = (o) => Object.assign({ cat: 'abilities' }, o);

    window.WIKI = (window.WIKI || []).concat([
        // ================= PLACES =================
        {
            id: 'ghoul-and-gourd', cat: 'places', title: 'The Ghoul and Gourd',
            summary: 'The tavern where every crawl begins: five fights at the house game, with Martha/Mystery waiting at the end.',
            img: { src: 'art/tavern.webp', kind: 'wide' },
            facts: [['Fights', '1 to 5'], ['Boss', '[[martha]]'], ['Prices', '×1'], ['Spots', '[[thom]], [[shrine]], [[hot-tub]], [[johnny-elf-bar]]'], ['Events', '[[thief]], [[hooded-stranger]], [[darren]]']],
            body: `
<p>A low, warm tavern of dark beams, firelight and noise. Its doorman lets no one into the tournament who doesn't know the house game, and its high-roller table is run by a crowd of oddballs, each with a trick, and a boss nobody can quite name.</p>
<h2>The fights</h2>
<p>Everyone here plays simply: they keep what most people would keep. That makes this the place to learn, and to build up gold and hearts' worth of keepsakes before the tougher rooms.</p>
<h2>Between fights</h2>
<p>Thom's cart, the Lady's shrine, the [[hot-tub|Wild Magic Hot Tub]] (found only here) and Johnny Elf Bar. Darren Snakehands, the barman, is this tavern's own event. No thief strikes until Danhausen is beaten, giving you time to build up a purse.</p>
<h2>Leaving</h2>
<p>Beat [[martha]] and an invitation arrives by flying snake: as champion of the Ghoul and Gourd you may go on to the Yawning Portal. She also offers you her own Elf Bar, [[mystery-flavour]].</p>
{{img:art/ghoul-gourd-outside.webp|Outside the Ghoul and Gourd at dusk.}}`,
            list: ['mcgrath', 'frak', 'danhausen', 'duke-morrigan', 'martha']
        },
        {
            id: 'yawning-portal', cat: 'places', title: 'The Yawning Portal',
            summary: 'A famous inn built around a glowing well. Five tougher opponents who play their best, and a goblin-mania champion at the end.',
            img: { src: 'art/yawning-portal.webp', kind: 'wide' },
            facts: [['Fights', '6 to 10'], ['Boss', '[[brodor]]'], ['Prices', '×1.5'], ['Spots', '[[thom]], [[shrine]], [[bard]], [[johnny-elf-bar]]'], ['Events', '[[thief]], [[hooded-stranger]], [[cult-of-kram]]']],
            body: `
<p>Qualify at the Ghoul and Gourd and you walk across the city at night to the Yawning Portal: through the streets, up to its great doors, and into a hall lit by the well at its heart. "The CAWKs resurface to quench the challenger."</p>
{{img:art/portal/front.webp|The doors of the Yawning Portal.}}
<h2>The fights</h2>
<p>From here on, opponents play their best: they work out the odds of every keep against the score you've set, or the score you're likely to set. Their abilities wait for the moment that hurts most. Expect closer fights.</p>
<h2>Between fights</h2>
<p>Thom, the Shrine and Johnny Elf Bar are here too, joined by the Portal's own [[bard|Bard]]. The [[cult-of-kram|Cult of Kram]] recruits in the crowd. Prices are half as much again as at the Ghoul and Gourd.</p>
<h2>Leaving</h2>
<p>Beat the boss and word comes from the docks: the Salty Swallow is soon to set sail, and its crew are some of the finest players in the realm. "The Five Gallon Jugs request your presence."</p>`,
            list: ['sylvester', 'vaelin', 'stason', 'ridgeler', 'brodor']
        },
        {
            id: 'salty-swallow', cat: 'places', title: 'The Salty Swallow',
            summary: 'A ship and her crew: the last five fights, played at sea, where the sea die decides the weather every round.',
            img: { src: 'art/salty-swallow-sets-sail.webp', kind: 'wide' },
            facts: [['Fights', '11 to 15'], ['Final boss', '[[jaguar]]'], ['Prices', '×2'], ['Spots', '[[thom]], [[shrine]], [[jorvash]], [[yvesil]]'], ['Events', 'None aboard'], ['Master', '[[skipper-bren]]']],
            body: `
<p>On the quay, [[skipper-bren|Skipper Bren]] welcomes you aboard. The bell rings twice, the lines are cast off, and the Salty Swallow sets sail.</p>
{{img:art/salty-swallow-quay.webp|The Salty Swallow at the quay.}}
<h2>The sea</h2>
<p>From the second round of every fight aboard, the [[sea-die]] is rolled before anyone throws. Its face, read off the leg's dial, sets the round's weather: [[calm-seas|calm]], [[listing|listing to port or starboard]] (every die one lower or higher), or one of the storms. See [[sea]].</p>
<h2>Between fights</h2>
<p>No events aboard: straight to the spots. Thom has stowed away ("keep your voice down, I'm not on the manifest"), the Lady has a shrine below decks, and the ship's own [[jorvash|manservant]] and [[yvesil|oracle]] offer their services. Johnny Elf Bar stays ashore. Prices are double the Ghoul and Gourd's.</p>
{{img:art/salty-swallow-at-sea.webp|The gun deck at sea, where you play.}}`,
            list: ['klarg', 'rokr', 'aed', 'the-hangman', 'jaguar']
        },

        // ================= OPPONENTS: THE GHOUL AND GOURD =================
        opp({
            id: 'mcgrath', title: 'Sperm McGrath', aka: 'the molar doorman',
            summary: 'The Ghoul and Gourd\'s doorman. Your first opponent, and your teacher.',
            img: bust('mcgrath.webp'),
            facts: [['Place', '[[ghoul-and-gourd]]'], ['Fight', '1 of 15'], ['Hearts', '1'], ['Ability', 'None'], ['Plays', 'Simply'], ['Win', '10 gold · 100 points']],
            body: `
<blockquote>Sperm McGrath, the Ghoul and Gourd's doorman, lets no one into the tournament who doesn't know the house game: find a 2, find a 4, then chase 24.</blockquote>
<p>Big, bald and unimpressed, McGrath stands between you and the tournament. He has no tricks and a single heart: one round decides it. He plays like a teacher, keeping the obvious dice, and throws plain ivory dice.</p>
<p>Beat him and he waves you in: "Alright then, in you go." Lose to him and he has a word for you on the way out ("Nah, not tonight pal." or "Go take a walk up the street and have a coffee.").</p>
<h2>How to beat him</h2>
<p>Play the basics: keep your 2 and 4 when they show, chase 6s. A score in the high teens usually does it. Don't dust: with one heart each, a dust hand ends your crawl before it starts.</p>`,
            related: ['how-to-play', 'frak']
        }),
        opp({
            id: 'frak', title: 'Frak',
            summary: 'A repugnant ne\'er-do-well who reaches into your head and makes you keep a die.',
            img: bust('frak.webp'),
            facts: [['Place', '[[ghoul-and-gourd]]'], ['Fight', '2 of 15'], ['Hearts', '2'], ['Ability', '[[mind-whip]] (once a fight)'], ['Plays', 'Simply'], ['Win', '12 gold · 200 points']],
            dice: 'frak', diceLabel: 'Frak\'s dice: green, violet pips, yellow 6s',
            body: `
<blockquote>Frak, a repugnant ne'er-do-well, slimes into place.</blockquote>
<p>Cigar smouldering, Frak squelches into his seat. His trick is [[mind-whip]]: once a fight, on your first throw of a hand, he makes you keep one of your dice, chosen at random. He saves it for a throw that's poor already (at least half 1s and 3s), or any throw when the round decides the fight.</p>
<h2>How to beat him</h2>
<ul><li>Mind Whip forces one keep, but you can keep more as usual. Take your 2 or 4 alongside it if they're there.</li>
<li>With two hearts, he's the first fight where a [[healing]] can matter.</li>
<li>Johnny Elf Bar, one of Frak's street urchins, sells [[elfbars|Elf Bars]] between fights.</li></ul>
<p>After you beat Frak, [[thom|Thom's cart]] is always one of your two spots.</p>`,
            related: ['mind-whip', 'johnny-elf-bar']
        }),
        opp({
            id: 'danhausen', title: 'Danhausen',
            summary: 'Very nice, very evil, and possibly Mayor of Waterdeep. He curses the first two rounds: lowest score wins.',
            img: bust('danhausen.webp'),
            facts: [['Place', '[[ghoul-and-gourd]]'], ['Fight', '3 of 15'], ['Hearts', '2'], ['Ability', '[[you-are-cursed]] (rounds 1 and 2)'], ['Plays', 'Simply'], ['Win', '14 gold · 300 points']],
            dice: 'danhausen', diceLabel: 'Danhausen\'s dice: purple',
            body: `
<blockquote>Danhausen: Very Nice, Very Evil and Mayor of Waterdeep?</blockquote>
<p>Danhausen's [[you-are-cursed|curse]] turns the game upside down: for the round, the <strong>lowest valid score wins</strong>. He curses the fight's first two rounds. You still need your 2 and 4; dust still loses.</p>
<h2>How to beat him</h2>
<ul><li>In a cursed round, keep 1s, not 6s. A 2 and 4 with four 1s is a [[perfect-4]], which wins and heals.</li>
<li>Don't forget to switch back when the curse lifts in round 3.</li>
<li>The thief can strike from the walk after this fight on: spend or protect your gold.</li></ul>`,
            related: ['you-are-cursed', 'perfect-4', 'martha']
        }),
        opp({
            id: 'duke-morrigan', title: 'Duke Morrigan',
            summary: 'Noble, roguish and scion of Avernus. Once a fight his throw comes up three 6s.',
            img: bust('duke.webp'),
            facts: [['Place', '[[ghoul-and-gourd]]'], ['Fight', '4 of 15'], ['Hearts', '2'], ['Ability', '[[sympathy-for-the-devil]] (once a fight)'], ['Heals on 24', 'Never'], ['Plays', 'Simply'], ['Win', '16 gold · 400 points']],
            dice: 'duke', diceLabel: 'The Duke\'s dice: red with gold pips',
            body: `
<blockquote>Duke Morrigan, noble, roguish and scion of Avernus.</blockquote>
<p>The Duke has the Devil on his side. With [[sympathy-for-the-devil]], once he has kept a 2 and a 4 and has three or more dice still to throw, his next throw lands three 6s. He keeps it for when he needs it: always when it makes a Perfect 24, never when you've dusted, and when you've played, only if your score is hard to beat without it.</p>
<p>His 24s never win him a heart back.</p>
<h2>How to beat him</h2>
<ul><li>His Devil is worth up to 18 points, so assume he can reach the 20s once a fight.</li>
<li>A [[clear-eye]] cancels it.</li>
<li>Playing first, a high score forces him to spend it.</li></ul>`,
            related: ['sympathy-for-the-devil', 'devils-sixes']
        }),
        opp({
            id: 'martha', title: 'Martha/Mystery', aka: 'martha mystery boss',
            summary: 'The Ghoul and Gourd\'s boss. Martha? Mystery? Who knows? She wears the others\' faces and plays their tricks.',
            img: bust('martha.webp'),
            facts: [['Place', '[[ghoul-and-gourd]] (boss)'], ['Fight', '5 of 15'], ['Hearts', '3'], ['Ability', '[[disguise-self]] (twice a fight)'], ['Heals on 24', 'Never'], ['Drops', '[[mystery-flavour]]'], ['Win', '18 gold · 500 points']],
            dice: 'martha', diceLabel: 'Martha\'s dice: mother-of-pearl, purple pips',
            gallery: [{ src: 'art/martha-frak.webp', kind: 'bust', caption: 'As Frak' }, { src: 'art/martha-danhausen.webp', kind: 'bust', caption: 'As Danhausen' }, { src: 'art/martha-duke.webp', kind: 'bust', caption: 'As Duke Morrigan' }],
            body: `
<blockquote>Martha? Mystery? Who knows?</blockquote>
<p>Wreathed in violet vape smoke, Martha/Mystery is the Ghoul and Gourd's champion. Twice a fight she uses [[disguise-self]]: she holds up the face of [[frak]], [[danhausen]] or [[duke-morrigan]] as a mask, at random, and plays their trick: [[mind-whip]], [[you-are-cursed]] or [[sympathy-for-the-devil]]. Her bust and chip show the face she's wearing.</p>
<h2>How to beat her</h2>
<ul><li>You've seen all three tricks already. Watch which face she puts on and play that round accordingly.</li>
<li>Three hearts, and her 24s never heal her.</li>
<li>Arrive with a [[healing]], and a [[clear-eye]] if you can afford one.</li></ul>
<h2>Her reward</h2>
<p>"You can always come back here for refills, it's not addictive." She presses her own Elf Bar, [[mystery-flavour]], into your hand (yours to take or leave), and a flying snake brings your invitation to the [[yawning-portal|Yawning Portal]].</p>`,
            related: ['disguise-self', 'mystery-flavour', 'yawning-portal']
        }),

        // ================= OPPONENTS: THE YAWNING PORTAL =================
        opp({
            id: 'sylvester', title: 'Sylvester Stonefist', spoiler: 'portal',
            summary: 'A Master Monk, if you can imagine that. Just as you finish, he knocks your best die loose.',
            img: bust('sylvester.webp'),
            facts: [['Place', '[[yawning-portal]]'], ['Fight', '6 of 15'], ['Hearts', '3'], ['Ability', '[[back-of-the-head]] (once a fight)'], ['Plays', 'His best'], ['Win', '20 gold · 600 points']],
            dice: 'sylvester', diceLabel: 'Sylvester\'s dice: pale granite',
            body: `
<blockquote>Sylvester Stonefist, a Master Monk – if you can imagine that.</blockquote>
<p>The Yawning Portal's first opponent, and the first to play his best. His [[back-of-the-head]] lands as you keep your last die on a hand that counts: your best kept die is knocked back onto the felt and you must roll it again before you can keep it. The screen shakes with the punch. He only throws it when it really improves his chances.</p>
<h2>How to beat him</h2>
<ul><li>The die he knocks loose is your best one, usually a 6: expect to lose a few points once in the fight.</li>
<li>A [[clear-eye]] stops the punch.</li>
<li>Thom is at least once one of your spots after Sylvester or after Vaelin.</li></ul>`,
            related: ['back-of-the-head', 'yawning-portal']
        }),
        opp({
            id: 'vaelin', title: 'Vaelin Inkhand', spoiler: 'portal',
            summary: 'Honourable son of Brazenthrone and unwilling apprentice to Halaster. For a round, the 6s burn on your dice.',
            img: bust('vaelin-inkhand.webp'),
            facts: [['Place', '[[yawning-portal]]'], ['Fight', '7 of 15'], ['Hearts', '3'], ['Ability', '[[inkfire-blast]] (once a fight)'], ['Plays', 'His best'], ['Win', '22 gold · 700 points']],
            dice: 'vaelin', diceLabel: 'Vaelin\'s dice: inky black, bone-white pips',
            body: `
<blockquote>Vaelin Inkhand, honourable son of Brazenthrone and unwilling apprentice to Halaster.</blockquote>
<p>Dark flame curls between Vaelin's ink-stained hands. His [[inkfire-blast]] sets a round alight: your dice that land on 6 roll again, so you can't throw a 6 at all. Violet flames lick at the corners of the screen while it lasts.</p>
<h2>How to beat him</h2>
<ul><li>In an Inkfire round, 5s are your best dice. A score around 17-19 is a good result.</li>
<li>Your [[loaded-die]] still works (its high faces become 4 and 5).</li></ul>`,
            related: ['inkfire-blast']
        }),
        opp({
            id: 'stason', title: 'Stason Jatham', spoiler: 'portal',
            summary: 'Action hero, beekeeper. Twice a fight, every one of his dice rolls twice.',
            img: bust('stason.webp'),
            facts: [['Place', '[[yawning-portal]]'], ['Fight', '8 of 15'], ['Hearts', '3'], ['Ability', '[[vexing-rapier]] (twice a fight)'], ['Plays', 'His best'], ['Win', '24 gold · 800 points']],
            dice: 'stason', diceLabel: 'Stason\'s dice: filigreed steel',
            body: `
<blockquote>Stason Jatham, action hero, beekeeper.</blockquote>
<p>Rapier flashing, Stason gives himself advantage. With [[vexing-rapier]], for one whole turn each of his dice is rolled twice and he keeps the better (a 2 or 4 he needs, else the higher); the losing rolls rise off the table as ghost dice. Going first he always uses it; going second, only if he needs it.</p>
<h2>How to beat him</h2>
<ul><li>A Vexing Rapier turn usually lands 20 or more. Expect it twice.</li>
<li>Going first, put up a high score: he'll have to spend his rapier to beat it.</li>
<li>[[clear-eye]] cancels one use.</li></ul>`,
            related: ['vexing-rapier']
        }),
        opp({
            id: 'ridgeler', title: 'The Ridgeler', spoiler: 'portal',
            summary: 'Dragonborn paladin and a War Daddy. If he wins a smiting round, you lose two hearts.',
            img: bust('ridgeler.webp'),
            facts: [['Place', '[[yawning-portal]]'], ['Fight', '9 of 15'], ['Hearts', '3'], ['Ability', '[[divine-smite]] (once a fight)'], ['Plays', 'His best'], ['Win', '26 gold · 900 points']],
            dice: 'ridgeler', diceLabel: 'The Ridgeler\'s dice: silver',
            body: `
<blockquote>The Ridgeler, dragonborn paladin and a War Daddy.</blockquote>
<p>His hammer glows with holy light. Once a fight he calls a [[divine-smite]] on a round: if he wins it, you lose <strong>two</strong> hearts, and the hammer comes down with an earth-shattering quake. He uses it when the second heart would count, and always on his last life.</p>
<h2>How to beat him</h2>
<ul><li>In a smiting round, play safe: dust or a low score costs two hearts.</li>
<li>Each heart is caught separately by the [[shield-of-fuckery]], [[ladys-grace]] or [[last-gasp]].</li>
<li>Arrive with three hearts and a Healing on the shelf.</li></ul>`,
            related: ['divine-smite', 'shield-of-fuckery']
        }),
        opp({
            id: 'brodor', title: 'Brodor', spoiler: 'portal',
            summary: 'Goblin-mania champion and the Yawning Portal\'s boss. Wounded, he floods the table with light, heals and takes a heart of yours.',
            img: bust('brodor.webp'),
            facts: [['Place', '[[yawning-portal]] (boss)'], ['Fight', '10 of 15'], ['Hearts', '4'], ['Ability', '[[astral-flood]] (once a fight)'], ['Drops', '[[brodors-sunglasses]]'], ['Win', '28 gold · 1,000 points']],
            dice: 'brodor', diceLabel: 'Brodor\'s dice: plain gold, big black pips',
            body: `
<blockquote>Brodor, Goblin-mania champion, will send you to the Mezzanine.</blockquote>
<p>Fists and ribbons, sunglasses, and four hearts. Once he has lost a heart, Brodor's [[astral-flood]] pours aurora light over the whole screen: he heals one heart and takes one of yours. It never takes your last heart, and the Shield catches it.</p>
<h2>How to beat him</h2>
<ul><li>Count on him effectively having five hearts and you two and a bit.</li>
<li>A [[clear-eye]] cancels the flood; the [[shield-of-fuckery]] blocks the stolen heart.</li>
<li>Bring Healing Thonics.</li></ul>
<h2>His reward</h2>
<blockquote>UH-HUH, YEAH! I want you to have these sunglasses. You'll need them when you're soaring high with the griffins! OOH YEAH!</blockquote>
<p>[[brodors-sunglasses]]: a finished 23 restores a heart. And a flying snake brings word from the docks.</p>`,
            related: ['astral-flood', 'brodors-sunglasses', 'salty-swallow']
        }),

        // ================= OPPONENTS: THE SALTY SWALLOW =================
        opp({
            id: 'klarg', title: 'Klarg', spoiler: 'ship',
            summary: 'Bugbear paladin and sworn enemy of Kram. His paw snatches the 2 or 4 you need.',
            img: bust('klarg.webp'),
            facts: [['Place', '[[salty-swallow]]'], ['Fight', '11 of 15'], ['Hearts', '3'], ['Ability', '[[reach-around]] (twice a fight, three times if you swore to Kram)'], ['Plays', 'His best'], ['Win', '30 gold · 1,100 points']],
            dice: 'klarg', diceLabel: 'Klarg\'s dice: carved wood',
            body: `
<blockquote>Klarg, bugbear paladin and sworn enemy of Kram.</blockquote>
<p>The first of the ship's crew. Twice a fight his [[reach-around]] waits for a throw of yours showing a 2 or 4 you still need, and his huge paw sweeps it off the felt. He keeps it: his next turn starts with it already kept, sitting orange on his nameplate meanwhile. At most once a round.</p>
<p>If you ever swore fealty to the [[cult-of-kram]] in this run, Klarg knows, and reaches around one time more.</p>
<h2>How to beat him</h2>
<ul><li>When a throw shows two of the 2 or 4 you need, keep both before he can pounce on the next one.</li>
<li>A stolen die leaves you five dice to finish with: play safe for a valid hand.</li>
<li>His leg of the voyage is the calmest: 2 to 5 on the sea die are calm seas.</li></ul>`,
            related: ['reach-around', 'cult-of-kram', 'sea-die']
        }),
        opp({
            id: 'rokr', title: 'Røkr', spoiler: 'ship', aka: 'rokr',
            summary: 'A druid of the stars who charts his own destiny. Twice a fight you keep your dice blind.',
            img: bust('rokr.webp'),
            facts: [['Place', '[[salty-swallow]]'], ['Fight', '12 of 15'], ['Hearts', '3'], ['Ability', '[[starry-form]] (twice a fight)'], ['Plays', 'His best'], ['Win', '32 gold · 1,200 points']],
            dice: 'rokr', diceLabel: 'Røkr\'s dice: ivory with swirling pips',
            body: `
<blockquote>Røkr, a druid of the stars who charts his own destiny.</blockquote>
<p>Twice a fight, with [[starry-form]], your dice land hidden under twinkling constellations. You must keep blind, and they show at your next throw.</p>
<h2>How to beat him</h2>
<ul><li>Keep just one blind die if you can: it's a gamble either way, so risk as little as possible.</li>
<li>His leg brings [[becalmed]] seas on 2 and 3: three throws only.</li></ul>`,
            related: ['starry-form', 'becalmed']
        }),
        opp({
            id: 'aed', title: 'Áéd', spoiler: 'ship', aka: 'aed dragon sorcerer',
            summary: 'Dragon sorcerer of unlimited power. Just ask Jorvash. Six spells a fight bend the dice his way.',
            img: bust('aed.webp'),
            facts: [['Place', '[[salty-swallow]]'], ['Fight', '13 of 15'], ['Hearts', '3'], ['Ability', '[[unlimited-power]] (six uses a fight)'], ['Plays', 'His best'], ['Win', '34 gold · 1,300 points']],
            dice: 'aed', diceLabel: 'Áéd\'s dice: violet scales',
            body: `
<blockquote>Áéd, dragon sorcerer of unlimited power. Just ask Jorvash.</blockquote>
<p>Violet heart, violet wisps. Áéd's [[unlimited-power]] is metamagic: six uses a fight, shown as violet gems on his nameplate, and every one of his four tricks comes out at least once:</p>
<ul>
<li><strong>Heightened Dice</strong>: your next throw is at disadvantage. Each die rolls twice and you keep the worse.</li>
<li><strong>Quickened Dice</strong>: he throws again without keeping a die.</li>
<li><strong>Empowered Dice</strong>: he rolls one of his own dice again.</li>
<li><strong>Twinned Dice</strong>: a die he keeps is copied onto one of his loose dice.</li>
</ul>
<h2>How to beat him</h2>
<ul><li>Heightened Dice never comes in the first round, and only once a round.</li>
<li>A [[clear-eye]] cancels one trick (the use is still spent).</li>
<li>His leg has a [[squall]] on 3.</li></ul>`,
            related: ['unlimited-power', 'jorvash']
        }),
        opp({
            id: 'the-hangman', title: 'The Hangman', spoiler: 'ship',
            summary: 'He seals your fate with the Ace of Spades, a revolver. A stare that shrinks your score, and a shot on his last heart.',
            img: bust('hangman.webp'),
            facts: [['Place', '[[salty-swallow]]'], ['Fight', '14 of 15'], ['Hearts', '3'], ['Abilities', '[[penitent-stare]] (once), [[ace-of-spades]] (his last heart)'], ['Heals on 24', 'Never'], ['Plays', 'His best'], ['Win', '36 gold · 1,400 points']],
            dice: 'hangman', diceLabel: 'The Hangman\'s dice: black wood, a bone-ringed 1',
            body: `
<blockquote>The Hangman seals your fate with the Ace of Spades.</blockquote>
<p>The Ace of Spades is no card: it's his revolver. He has two abilities:</p>
<ul>
<li>[[penitent-stare]]: once a fight, after he's lost a heart, at the end of a round he would otherwise lose: your finished hand scores 2 less for every heart you've taken from him. On his last heart he stares whenever he's behind.</li>
<li>[[ace-of-spades]]: on his last heart he shoots one of his dice into a 6, and his own hand of 18 or more becomes a perfect 24.</li>
</ul>
<p>His 24s never win him a heart back.</p>
<h2>How to beat him</h2>
<ul><li>The more hearts you've taken, the bigger the margin you need: aim high once he's down.</li>
<li>His leg is the stormiest: [[squall]] on 2, [[heavy-seas]] on 3, [[fog-bank]] on 4.</li></ul>`,
            related: ['penitent-stare', 'ace-of-spades', 'fog-bank']
        }),
        opp({
            id: 'jaguar', title: 'Jaguar Cantona', spoiler: 'ship',
            summary: 'Captain of the Salty Swallow and finest rogue in the realm. The final boss, with three phases.',
            img: bust('jaguar.webp'),
            facts: [['Place', '[[salty-swallow]] (final boss)'], ['Fight', '15 of 15'], ['Hearts', '4'], ['On 3-4 hearts', '[[smooth-talker]]'], ['On 2', '[[the-cloak]]'], ['On 1', '[[all-in]]'], ['Win', '38 gold · 1,500 points + 2,000 for the crawl']],
            dice: 'jaguar', diceLabel: 'Jaguar\'s dice: gold with rosettes',
            body: `
<blockquote>Jaguar Cantona, Captain of the Salty Swallow and finest rogue in the realm.</blockquote>
<p>The last fight of the crawl, with music of its own. Jaguar changes as he loses hearts:</p>
<ol>
<li><strong>[[smooth-talker]]</strong> (3 hearts and up): twice a fight, after a round he loses a heart, he demands one of your Thonics as the next round begins and drinks it: a Healing first (it heals him), else a Steady (his dust that round scores as it lies), else any other. Never an Elf Bar. If your shelf is empty, he talks you into scoring 3 less at a round's end, when that saves him.</li>
<li><strong>[[the-cloak]]</strong> (2 hearts): he throws after you, his dice hidden.</li>
<li><strong>[[all-in]]</strong> (his last heart): whoever loses the round loses two hearts.</li>
</ol>
<p>His sea follows his phase: fog while he talks, squalls and rogue waves under the Cloak, rogue waves everywhere for All In. See [[sea-dials]].</p>
<h2>How to beat him</h2>
<ul><li>Drink your Healing before he can take it, or carry Thonics you don't mind losing.</li>
<li>All In cuts both ways: one good round finishes him.</li>
<li>Bring everything: a full shelf, the [[shield-of-fuckery]], and every heart you can.</li></ul>`,
            related: ['smooth-talker', 'the-cloak', 'all-in', 'finale']
        }),

        // ================= ABILITIES =================
        ab({
            id: 'mind-whip', title: 'Mind Whip',
            summary: 'Frak\'s. On your first throw of a hand, he makes you keep one of your dice, at random.',
            img: paint('ability-mind-whip.webp'),
            facts: [['Used by', '[[frak]], [[martha]] (disguised)'], ['Uses', 'Once a fight'], ['Lasts', 'One throw'], ['Cancelled by', '[[clear-eye]]']],
            body: `
<p>A green-violet mist creeps over the table. On your first throw of the hand, Frak picks one of your dice at random and it glows green-violet: it's kept, it counts as that throw's keep, and you can't put it back. You may keep other dice as usual.</p>
<p>Frak waits for a throw that's already poor, at least half 1s and 3s, or uses it on any throw in a round that decides the fight.</p>
<h2>Playing through it</h2>
<p>If the forced die is a 1 or 3, it's only one die of six: keep your best dice too, and chase the rest. If you were going to keep a 2 or 4, keep it as well.</p>`,
            related: ['frak', 'disguise-self']
        }),
        ab({
            id: 'you-are-cursed', title: 'You are Cursed!', aka: 'curse cursed lowest',
            summary: 'Danhausen\'s. For a round, the lowest valid score wins.',
            img: paint('ability-cursed.webp'),
            facts: [['Used by', '[[danhausen]] (the fight\'s first two rounds), [[martha]] (disguised)'], ['Lasts', 'One round'], ['Best hand', '[[perfect-4]]'], ['Cancelled by', '[[clear-eye]]']],
            body: `
<p>The screen's edges glow violet and the plaque under Roll reads <em>Cursed round: the lowest valid score wins</em>. Both sides play upside down:</p>
<ul><li>You still need a 2 and a 4. Dust still loses a heart.</li>
<li>Of the valid hands, the <strong>lower</strong> score wins.</li>
<li>Keep 1s! {{dice:2k,4k,|,1k,1k,1k,1k}} is a [[perfect-4]]: it wins and heals.</li>
<li>A 24 in a cursed round gets no celebration, only a sigh.</li></ul>
<p>A few later abilities, and [[cutting-words]], don't work in a cursed round.</p>`,
            related: ['danhausen', 'perfect-4']
        }),
        ab({
            id: 'sympathy-for-the-devil', title: 'Sympathy for the Devil', aka: 'devil three sixes',
            summary: 'Duke Morrigan\'s. His throw comes up three 6s.',
            img: paint('ability-devil.webp'),
            facts: [['Used by', '[[duke-morrigan]], [[martha]] (disguised)'], ['Uses', 'Once a fight'], ['Cancelled by', '[[clear-eye]]']],
            body: `
<p>Smouldering edges, rising embers. Once the Duke has kept a 2 and a 4 with three or more dice still to throw, the Devil answers: his next throw lands three 6s, worth 18 points.</p>
<p>He's careful with it: he always uses it when a 6 is also kept (that makes a Perfect 24); never when you've dusted; when you've already played, only when your score would be hard to beat without it; and when he goes first, always. If he never gets his 2 and 4 with three dice left, it doesn't fire at all.</p>
<p>(These forced 6s don't bring the [[devils-sixes|Devil's painting]]; only natural three 6s do.)</p>`,
            related: ['duke-morrigan', 'devils-sixes']
        }),
        ab({
            id: 'disguise-self', title: 'Disguise Self',
            summary: 'Martha/Mystery\'s. She takes the face of Frak, Danhausen or the Duke, and plays their trick.',
            img: paint('ability-disguises.webp'),
            facts: [['Used by', '[[martha]]'], ['Uses', 'Twice a fight'], ['Copies', '[[mind-whip]], [[you-are-cursed]], [[sympathy-for-the-devil]]'], ['Cancelled by', '[[clear-eye]]']],
            body: `
<p>A violet shimmer: Martha holds up a mask of one of the Ghoul and Gourd's tricksters, chosen at random, and her bust and chip change to match. The "Disguise Self" moment plays first, then the trick she copies with its own painting and sound.</p>`,
            related: ['martha', 'mind-whip', 'you-are-cursed', 'sympathy-for-the-devil']
        }),
        ab({
            id: 'back-of-the-head', title: 'Back of the Head', spoiler: 'portal', aka: 'punch sucker',
            summary: 'Sylvester\'s. As you keep your last die, he knocks your best die loose and you roll it again.',
            img: paint('ability-back-of-the-head.webp'),
            facts: [['Used by', '[[sylvester]]'], ['Uses', 'Once a fight'], ['When', 'As you keep your last die, on a hand that counts'], ['Cancelled by', '[[clear-eye]]']],
            body: `
<p>Thwack, and the screen shakes. As you keep the sixth die of a valid hand, Sylvester knocks your best kept die back onto the felt. Your hand is open again: that die must be rolled before it can be kept.</p>
<p>He only punches when it raises his chance of winning the round by a fair margin (or at all, when either of you is on a last heart). He never punches when he's dusted or you're already behind.</p>`,
            related: ['sylvester']
        }),
        ab({
            id: 'inkfire-blast', title: 'Inkfire Blast', spoiler: 'portal', aka: 'inkfire brand',
            summary: 'Vaelin\'s. For a round, the 6s burn on your dice: any that land on 6 roll again.',
            img: paint('ability-inkfire.webp'),
            facts: [['Used by', '[[vaelin]]'], ['Uses', 'Once a fight'], ['Lasts', 'One round'], ['Cancelled by', '[[clear-eye]]']],
            body: `
<p>Violet flames in the bottom corners, and the plaque: <em>Inkfire round: your dice can't land on 6</em>. Every die of yours that lands on 6 is thrown again, so 5 is your best face. A perfect 24 is out of reach that round.</p>
<p>A [[scalding-die]] from the hot tub still lands 6; the [[loaded-die]]'s high faces become 4 and 5.</p>`,
            related: ['vaelin']
        }),
        ab({
            id: 'vexing-rapier', title: 'Vexing Rapier', spoiler: 'portal', aka: 'flourish',
            summary: 'Stason\'s. For one whole turn, each of his dice rolls twice and he keeps the better.',
            img: paint('ability-flourish.webp'),
            facts: [['Used by', '[[stason]]'], ['Uses', 'Twice a fight'], ['Lasts', 'His whole turn'], ['Cancelled by', '[[clear-eye]]']],
            body: `
<p>Every die Stason throws that turn is rolled twice. He keeps a 2 or 4 he needs, else the higher; the losing rolls rise as ivory ghost dice. Going first, he always uses it; going second, only when his chances without it are under about 70%.</p>`,
            related: ['stason']
        }),
        ab({
            id: 'divine-smite', title: 'Divine Smite', spoiler: 'portal',
            summary: 'The Ridgeler\'s. For a round: if he wins it, you lose two hearts.',
            img: paint('ability-divine-smite.webp'),
            facts: [['Used by', '[[ridgeler]]'], ['Uses', 'Once a fight'], ['Lasts', 'One round'], ['Costs', '2 hearts if he wins'], ['Cancelled by', '[[clear-eye]]']],
            body: `
<p>The round glows gold: a shaft of light, sparks down the sides, the plaque <em>Divine Smite: lose this round, lose two hearts</em>. If he wins it, the hammer comes down: a white-gold flash, the screen quakes, cracks of light run to its edges. "You lose 2 hearts."</p>
<p>Each heart is caught separately: the [[shield-of-fuckery]], [[ladys-grace]] or [[last-gasp]] can each save one. He calls it when the second heart counts, and always on his last life.</p>`,
            related: ['ridgeler', 'shield-of-fuckery']
        }),
        ab({
            id: 'astral-flood', title: 'Astral Flood', spoiler: 'portal',
            summary: 'Brodor\'s. Once he\'s lost a heart, he floods the table with light, heals one and takes one of yours.',
            img: paint('ability-astral-flood.webp'),
            facts: [['Used by', '[[brodor]]'], ['Uses', 'Once a fight'], ['When', 'As a round begins, once he\'s lost a heart'], ['Cancelled by', '[[clear-eye]]']],
            body: `
<p>Aurora light pours down over the whole screen, rings spread from the felt, stars fall. Brodor heals a heart and one of yours breaks. It never takes your last heart, and the [[shield-of-fuckery]] blocks it. He uses it only when it can actually take a heart, or anyway once he's on his last.</p>`,
            related: ['brodor']
        }),
        ab({
            id: 'reach-around', title: 'Reach Around', spoiler: 'ship', aka: 'steal paw',
            summary: 'Klarg\'s. His paw snatches a 2 or 4 you need, and he keeps it for his own hand.',
            img: paint('ability-reach-around.webp'),
            facts: [['Used by', '[[klarg]]'], ['Uses', 'Twice a fight (three times if you swore to Kram)'], ['Limit', 'Once a round'], ['Cancelled by', '[[clear-eye]]']],
            body: `
<p>Claw marks, the banner, then his paw swoops in from his side of the table, closes on the die and carries it off. He waits for a throw of yours showing a 2 or 4 you still need. The die sits on his nameplate until his next turn, which starts with it already kept.</p>
<p>Your hand goes on with five dice, so the most it can score is 18.</p>`,
            related: ['klarg', 'cult-of-kram']
        }),
        ab({
            id: 'starry-form', title: 'Starry Form', spoiler: 'ship',
            summary: 'Røkr\'s. Your dice land hidden under constellations: keep blind.',
            img: paint('ability-starry-form.webp'),
            facts: [['Used by', '[[rokr]]'], ['Uses', 'Twice a fight'], ['Lasts', 'One throw'], ['Cancelled by', '[[clear-eye]]']],
            body: `
<p>As you throw, constellations twinkle over your dice and they land as night-sky faces: {{dice:h,h,h,h,h,h}}. You must keep at least one without knowing what it is. They're revealed at your next throw.</p>
<p>Three 6s landing hidden don't bring the Devil's moment: it would give them away.</p>`,
            related: ['rokr']
        }),
        ab({
            id: 'unlimited-power', title: 'Unlimited Power', spoiler: 'ship', aka: 'metamagic heightened quickened empowered twinned',
            summary: 'Áéd\'s metamagic: six uses a fight, four tricks, each at least once.',
            img: paint('ability-unlimited-power.webp'),
            facts: [['Used by', '[[aed]]'], ['Uses', 'Six a fight (violet gems)'], ['Tricks', 'Heightened, Quickened, Empowered, Twinned Dice'], ['Cancelled by', '[[clear-eye]] (one trick)']],
            body: `
<table><tr><th>Trick</th><th>What it does</th><th>When</th></tr>
<tr><td><strong>Heightened Dice</strong></td><td>Your next throw is at disadvantage: each die rolls twice and you keep the worse (if only one of the two rolls is a 2 or 4 you need, you get the other one). The lost rolls are ghosts.</td><td>As your hand's first throw begins; once a round; never in the first round; once he's lost a heart or from round 2.</td></tr>
<tr><td><strong>Quickened Dice</strong></td><td>He throws his whole throw again without keeping.</td><td>On his turn, when it clearly improves his chances.</td></tr>
<tr><td><strong>Empowered Dice</strong></td><td>He rolls one of his loose dice again.</td><td>On his turn.</td></tr>
<tr><td><strong>Twinned Dice</strong></td><td>A face he keeps is copied onto one of his loose dice.</td><td>On his turn, as he keeps.</td></tr></table>
<p>One trick a throw. Every trick comes out at least once in a fight. None in a becalmed round.</p>`,
            related: ['aed']
        }),
        ab({
            id: 'penitent-stare', title: 'Penitent Stare', spoiler: 'ship',
            summary: 'The Hangman\'s. Your finished hand scores 2 less for each heart you\'ve taken from him.',
            img: paint('ability-penitent-stare.webp'),
            facts: [['Used by', '[[the-hangman]]'], ['Uses', 'Once a fight'], ['When', 'At a round\'s end, once he\'s lost a heart'], ['Cancelled by', '[[clear-eye]]']],
            body: `
<p>No warning: with both hands done, he stares, and your score shrinks before your eyes ("20 → 16"). It takes 2 points for every heart you've taken from him. He uses it only when it wins or ties him the round, and never on a dust hand; on his last heart, whenever he's behind.</p>
<h2>Playing around it</h2>
<p>He plays his hand knowing he holds it. Once you've taken two hearts, add 4 to the score you think you need.</p>`,
            related: ['the-hangman']
        }),
        ab({
            id: 'ace-of-spades', title: 'The Ace of Spades', spoiler: 'ship', aka: 'revolver gun',
            summary: 'The Hangman\'s revolver. On his last heart he shoots a die into a 6: his 18 or more becomes a perfect 24.',
            img: paint('ability-ace-of-spades.webp'),
            facts: [['Used by', '[[the-hangman]]'], ['When', 'His last heart'], ['Cancelled by', '[[clear-eye]]']],
            body: `
<p>A muzzle flash, a recoil, a bullet hole by a "24". On his last heart, if his own finished hand is 18 or more, he shoots it up to a perfect 24. It doesn't heal him. It doesn't fire in a cursed round.</p>`,
            related: ['the-hangman', 'penitent-stare']
        }),
        ab({
            id: 'smooth-talker', title: 'Smooth Talker', spoiler: 'ship', aka: 'smooth talk',
            summary: 'Jaguar\'s first phase: he talks a Thonic off your shelf, or 3 points off your hand.',
            img: paint('ability-smooth-talk.webp'),
            facts: [['Used by', '[[jaguar]] (3 or 4 hearts)'], ['Uses', 'Twice a fight'], ['Cancelled by', '[[clear-eye]]']],
            body: `
<p>After a round in which Jaguar loses a heart, as the next round begins, he demands one of your Thonics and drinks it: your bottle flies across the table to him.</p>
<ul><li>A [[healing]] first: it heals <em>him</em>.</li><li>Else a [[steady]]: his dust that round scores as it lies.</li><li>Else any other Thonic. Never an Elf Bar.</li></ul>
<p>With nothing on your shelf, he talks you into scoring 3 less at a round's end, but only when that wins or ties him the round (and never in a cursed round).</p>`,
            related: ['jaguar', 'the-cloak']
        }),
        ab({
            id: 'the-cloak', title: 'The Cloak', spoiler: 'ship',
            summary: 'Jaguar\'s second phase: on two hearts he throws after you, his dice hidden.',
            img: paint('ability-the-cloak.webp'),
            facts: [['Used by', '[[jaguar]] (2 hearts)']],
            body: `<p>Jaguar always throws second, knowing your score, and his dice land hidden until his hand is done. Put up the best score you can.</p>`,
            related: ['jaguar', 'all-in']
        }),
        ab({
            id: 'all-in', title: 'All In', spoiler: 'ship',
            summary: 'Jaguar\'s last stand: whoever loses the round loses two hearts.',
            img: paint('ability-all-in.webp'),
            facts: [['Used by', '[[jaguar]] (his last heart)']],
            body: `<p>The table lands with a heavy thud. On Jaguar's last heart, every round costs its loser two hearts. One more won round ends the crawl in your favour; one lost round could end it the other way. Each heart is caught separately by your saves.</p>`,
            related: ['jaguar', 'finale']
        })
    ]);
})();
