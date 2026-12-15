// The Tavern Crawl: how a run works, gold and prices, points, saving, the flow between fights, the finale.
window.WIKI = (window.WIKI || []).concat([
    {
        id: 'tavern-crawl', cat: 'crawl', title: 'The Tavern Crawl',
        aka: 'single player solo tournament run',
        summary: 'The single-player tournament: fifteen opponents across two taverns and a ship, each with a trick of their own.',
        img: { src: 'art/ghoul-gourd-outside.webp', kind: 'wide' }, caption: 'Outside the Ghoul and Gourd, where every crawl begins.',
        facts: [['Fights', '15, one after another'], ['Places', '[[ghoul-and-gourd|The Ghoul and Gourd]], [[yawning-portal|the Yawning Portal]], [[salty-swallow|the Salty Swallow]]'], ['Your hearts', '3 at the start of each fight'], ['Lose', 'Run out of hearts in any fight'], ['Win', 'Beat all fifteen']],
        body: `
<p>The Tavern Crawl is a run: one opponent after another, and if you lose a fight, the crawl is over. Beat all fifteen and you're the champion.</p>
<h2>How a run goes</h2>
<ol>
<li><strong>A fight.</strong> Your opponent sits down behind the table and their entrance card tells you who they are and what trick they play. Tap it to begin. You and they take turns throwing, a round at a time, until one of you is out of hearts. See [[fights]].</li>
<li><strong>The win.</strong> A summary counts your gold: the win, interest on your purse, and 2 for every heart left. See [[gold]].</li>
<li><strong>Between fights.</strong> Sometimes an event finds you (a thief, a hooded stranger...). Then two spots catch your eye and you visit one: Thom's cart, the Lady's shrine, the hot tub... See [[between-fights]].</li>
<li><strong>The next fight</strong>, and so on. Beating a place's boss brings an invitation onwards.</li>
</ol>
<h2>The three places</h2>
<div class="gallery">{{img:art/tavern.webp|[[ghoul-and-gourd|The Ghoul and Gourd]]: fights 1 to 5}}{{img:art/yawning-portal.webp|[[yawning-portal|The Yawning Portal]]: fights 6 to 10}}{{img:art/salty-swallow-sets-sail.webp|[[salty-swallow|The Salty Swallow]]: fights 11 to 15}}</div>
<h2>What you carry</h2>
<ul>
<li>A <strong>purse</strong> of gold, spent between fights.</li>
<li>A <strong>shelf</strong> of two [[thonics]] or [[elfbars|Elf Bars]] (three with a [[potion-belt]]).</li>
<li>Up to five [[keepsakes]].</li>
<li>Effects for the next fight: [[boons|blessings, songs and omens]].</li>
</ul>
<h2>The score</h2>
<p>A run is scored in points: opponents beaten, hearts spared, perfect hands, how far you got and the gold left over. The best runs go up in the [[hall-of-legends]]. See [[points]].</p>
<div class="note"><strong>The crawl saves itself.</strong> Leave whenever you like: <em>Continue</em> on the start screen brings you back. See [[saving]].</div>`,
        list: ['fights', 'opponent-abilities', 'gold', 'prices', 'points', 'between-fights', 'saving', 'opponents-list']
    },
    {
        id: 'fights', cat: 'crawl', title: 'Fights and rounds',
        summary: 'How a fight against a Tavern Crawl opponent plays out, round by round.',
        glyph: '⚔️',
        body: `
<h2>The entrance</h2>
<p>Each opponent's bust rises behind the table and their entrance card shows: where you are, who they are, their hearts, and each of their abilities with its painting and what it does. The card waits for your tap. Afterwards the <strong>i</strong> on their nameplate shows it again.</p>
<h2>Rounds</h2>
<ul>
<li>You throw first in odd rounds, your opponent in even rounds.</li>
<li>Dust loses a heart; otherwise the lower score loses a heart.</li>
<li><strong>A tie costs no one a heart.</strong></li>
<li>A finished 24 restores a heart (yours up to 3, or more with [[ladys-favour]]; theirs up to what they started the fight with). A few opponents never heal: see [[perfect-24]].</li>
</ul>
<h2>Your hearts and theirs</h2>
<p>You start every fight on 3 hearts. Opponents start with between 1 and 4: see [[opponents-list]]. A fight ends when either side runs out.</p>
<h2>How opponents play</h2>
<p>The whole of the [[ghoul-and-gourd|Ghoul and Gourd]] plays simply, the way most people play at the table. From the [[yawning-portal|Yawning Portal]] on, opponents play their best: they work out, for every keep, the chance of beating your score (or, going first, of leaving a score you'll struggle to beat). They still play like people, though: a 2 or 4 they need is always kept when it shows. Once a round can't be won, they stop playing it out.</p>
<h2>Moments come one at a time</h2>
<p>Abilities, Thonics, keepsakes and round results each have their moment, one after another, and dice are never thrown under one. Wait for a banner to leave before tapping on.</p>`,
        related: ['opponent-abilities', 'opponents-list', 'hearts']
    },
    {
        id: 'opponent-abilities', cat: 'crawl', title: 'How abilities work',
        summary: 'Every opponent from Frak on has a trick. Here is how they are used, counted and cancelled.',
        img: { src: 'art/ability-mind-whip.webp', kind: 'ability' },
        body: `
<p>Every opponent except the doorman has at least one [[abilities|ability]]. When one fires, its painting fills the screen on a stage of its own colours and its name flies up; then the effect plays out.</p>
<h2>How many, and when</h2>
<ul>
<li>Each ability has a number of uses a fight, shown as ✦ marks on the opponent's nameplate. A spent use goes dark.</li>
<li>Most are ready from a random round between 1 and 3. Some judge their moment and wait for the best one, so they won't waste it.</li>
<li>Some last a whole round: the plaque under Roll says so, and the screen's edges glow in the ability's colour. Tap the plaque to read what it does.</li>
</ul>
<h2>Fighting back</h2>
<ul>
<li>[[clear-eye]]: drink it before rolling and it cancels the opponent's next ability, whenever it comes.</li>
<li>[[shield-of-fuckery]], [[ladys-grace]] and [[last-gasp]] save hearts that abilities would take.</li>
<li>Each ability's page has tips.</li>
</ul>`,
        related: ['clear-eye', 'fights']
    },
    {
        id: 'opponents-list', cat: 'opponents', title: 'All opponents',
        summary: 'The fifteen rivals of the Tavern Crawl, in order, with their hearts and gold.',
        img: { src: 'art/mcgrath.webp', kind: 'bust' }, caption: 'Sperm McGrath, the doorman',
        body: `
<p>Fifteen fights, in this order. Gold is what the win pays (before interest and hearts left); points are what beating them adds to your run.</p>
<div class="table-wrap"><table>
<tr><th>#</th><th>Opponent</th><th>Hearts</th><th>Ability</th><th>Gold</th><th>Points</th></tr>
<tr><td colspan="6"><strong>The Ghoul and Gourd</strong></td></tr>
<tr><td>1</td><td>[[mcgrath]]</td><td>1</td><td>none</td><td>10</td><td>100</td></tr>
<tr><td>2</td><td>[[frak]]</td><td>2</td><td>[[mind-whip]]</td><td>12</td><td>200</td></tr>
<tr><td>3</td><td>[[danhausen]]</td><td>2</td><td>[[you-are-cursed]]</td><td>14</td><td>300</td></tr>
<tr><td>4</td><td>[[duke-morrigan]]</td><td>2</td><td>[[sympathy-for-the-devil]]</td><td>16</td><td>400</td></tr>
<tr><td>5</td><td>[[martha]] (boss)</td><td>3</td><td>[[disguise-self]]</td><td>18</td><td>500</td></tr>
<tr><td colspan="6"><strong>The Yawning Portal</strong></td></tr>
<tr><td>6</td><td>[[sylvester]]</td><td>3</td><td>[[back-of-the-head]]</td><td>20</td><td>600</td></tr>
<tr><td>7</td><td>[[vaelin]]</td><td>3</td><td>[[inkfire-blast]]</td><td>22</td><td>700</td></tr>
<tr><td>8</td><td>[[stason]]</td><td>3</td><td>[[vexing-rapier]]</td><td>24</td><td>800</td></tr>
<tr><td>9</td><td>[[ridgeler]]</td><td>3</td><td>[[divine-smite]]</td><td>26</td><td>900</td></tr>
<tr><td>10</td><td>[[brodor]] (boss)</td><td>4</td><td>[[astral-flood]]</td><td>28</td><td>1,000</td></tr>
<tr><td colspan="6"><strong>The Salty Swallow</strong></td></tr>
<tr><td>11</td><td>[[klarg]]</td><td>3</td><td>[[reach-around]]</td><td>30</td><td>1,100</td></tr>
<tr><td>12</td><td>[[rokr]]</td><td>3</td><td>[[starry-form]]</td><td>32</td><td>1,200</td></tr>
<tr><td>13</td><td>[[aed]]</td><td>3</td><td>[[unlimited-power]]</td><td>34</td><td>1,300</td></tr>
<tr><td>14</td><td>[[the-hangman]]</td><td>3</td><td>[[penitent-stare]], [[ace-of-spades]]</td><td>36</td><td>1,400</td></tr>
<tr><td>15</td><td>[[jaguar]] (final boss)</td><td>4</td><td>[[smooth-talker]], [[the-cloak]], [[all-in]]</td><td>38</td><td>1,500</td></tr>
</table></div>
<p>On the run-over screen, the line of opponents shows a gold "?" for anyone you have never sat down with, in any run.</p>`,
        related: ['tavern-crawl', 'fights', 'points']
    },
    {
        id: 'gold', cat: 'crawl', title: 'Gold',
        aka: 'money purse interest',
        summary: 'Won in fights, earned as interest, found (and lost) between fights, and spent on everything.',
        img: { src: 'art/keepsakes/misersPurse.webp', kind: 'icon' },
        facts: [['A win', '10 for the first fight, 2 more each fight after'], ['Each heart left', '+2'], ['Interest', '1 for every 10 in your purse'], ['Spent on', 'Thonics, Elf Bars, keepsakes, candles, soaks, songs, omens...']],
        body: `
<p>Your purse shows beside your chip as a leather pouch. Gold goes into it as it's won and is spent between fights.</p>
<h2>What a win pays</h2>
<p>When you beat an opponent, the fight's summary counts it up, a line at a time:</p>
<ul>
<li><strong>Interest:</strong> 1 gold for every 10 already in your purse, before the win is added. Saving pays.</li>
<li><strong>The win:</strong> 10 gold for [[mcgrath]], 12 for Frak, and 2 more for each fight after, up to 38 for the last.</li>
<li><strong>Hearts left:</strong> 2 gold for each heart still standing.</li>
<li>With a [[misers-purse]]: 1 more for every 5 in your purse.</li>
</ul>
<h2>Gold between fights</h2>
<p>The [[thief]] can take half your purse (unless you spot them); [[darren]] might hand you a little; the rest goes on [[prices|what you buy]].</p>
<h2>Gold at the end</h2>
<p>Gold left when a run ends counts 1 point a piece. A perfect 24 pays no gold, but it heals and scores 50 points.</p>`,
        related: ['prices', 'points', 'misers-purse', 'thief']
    },
    {
        id: 'prices', cat: 'crawl', title: 'Prices',
        summary: 'What things cost, why the same thing costs more the second time, and why everything is dearer further on.',
        img: { src: 'art/thom.webp', kind: 'bust' }, caption: 'Thom, whose prices you\'ll learn by heart.',
        body: `
<h2>Three rules</h2>
<ol>
<li><strong>Each place is dearer.</strong> Prices are ×1 at the [[ghoul-and-gourd|Ghoul and Gourd]], ×1.5 at the [[yawning-portal|Yawning Portal]] and ×2 aboard the [[salty-swallow|Salty Swallow]]. Between fights, the price is the next fight's place.</li>
<li><strong>Buying again costs more.</strong> Each Thonic or Elf Bar of a kind, each candle, each soak, each song, omen or refreshment costs half its first price more than the last one did: ×1, ×1.5, ×2... (Keepsakes are bought once.)</li>
<li><strong>An oath.</strong> While you are [[sworn-to-kram]], every price is 10% higher.</li>
</ol>
<h2>First prices</h2>
<div class="table-wrap"><table>
<tr><th>Item</th><th>Ghoul and Gourd</th><th>Yawning Portal</th><th>Salty Swallow</th></tr>
<tr><td>[[healing]]</td><td>11</td><td>17</td><td>22</td></tr>
<tr><td>[[last-gasp]]</td><td>13</td><td>20</td><td>26</td></tr>
<tr><td>[[fizzy-thomic]]</td><td>2</td><td>3</td><td>4</td></tr>
<tr><td>[[second-thoughts]]</td><td>3</td><td>5</td><td>6</td></tr>
<tr><td>[[steady]]</td><td>9</td><td>14</td><td>18</td></tr>
<tr><td>[[clear-eye]]</td><td>6</td><td>9</td><td>12</td></tr>
<tr><td>[[purple-haze]]</td><td>12</td><td>18</td><td>(not sold)</td></tr>
<tr><td>[[cotton-candy-cloud]]</td><td>9</td><td>14</td><td>(not sold)</td></tr>
<tr><td>[[lemon-levitation]]</td><td>8</td><td>12</td><td>(not sold)</td></tr>
<tr><td>[[watermelon-hindsight]]</td><td>14</td><td>21</td><td>(not sold)</td></tr>
<tr><td>A candle at [[shrine|the Shrine]]</td><td>10</td><td>15</td><td>20</td></tr>
<tr><td>A soak in the [[hot-tub]]</td><td>5</td><td colspan="2">(the Ghoul and Gourd only)</td></tr>
<tr><td>A song from [[bard|the Bard]]</td><td colspan="2">12 (the Yawning Portal only)</td><td></td></tr>
<tr><td>An omen ([[yvesil]]) or a refreshment ([[jorvash]])</td><td colspan="2"></td><td>16</td></tr>
</table></div>
<h2>Keepsakes</h2>
<div class="table-wrap"><table>
<tr><th>Keepsake</th><th>Ghoul and Gourd</th><th>Yawning Portal</th><th>Salty Swallow</th></tr>
<tr><td>[[shield-of-fuckery]]</td><td>36</td><td>54</td><td>72</td></tr>
<tr><td>[[velvet-cushion]], [[trap-card]], [[gamblers-charm]], [[gilded-die]]</td><td>20</td><td>30</td><td>40</td></tr>
<tr><td>[[potion-belt]]</td><td>18</td><td>27</td><td>36</td></tr>
<tr><td>[[loyalty-card]], [[loaded-die]], [[misers-purse]], [[bottomless-flask]]</td><td>16</td><td>24</td><td>32</td></tr>
<tr><td>[[brens-compass]]</td><td colspan="2">(sold aboard only)</td><td>30</td></tr>
</table></div>
<p>Spots you can't afford aren't offered, and nothing is sold on credit.</p>`,
        related: ['gold', 'thom', 'keepsakes-guide']
    },
    {
        id: 'points', cat: 'crawl', title: 'Points',
        aka: 'score leaderboard',
        summary: 'How a run is scored for the leaderboard.',
        glyph: '★',
        body: `
<table><tr><th>For</th><th>Points</th></tr>
<tr><td>Each opponent beaten</td><td>100 × their place in the order (the doorman 100, Frak 200 ... the fifteenth 1,500)</td></tr>
<tr><td>Each heart left when you win a fight</td><td>25</td></tr>
<tr><td>Each perfect hand (a 24, or a cursed round's Perfect ...4?)</td><td>50</td></tr>
<tr><td>Winning the crawl</td><td>2,000</td></tr>
<tr><td>A run that ends: how far you got</td><td>25 × the place of the opponent who beat you</td></tr>
<tr><td>Gold left at the end</td><td>1 a gold piece</td></tr>
</table>
<p>Beating everyone adds up to 12,000 points for the fights alone, plus 2,000 for the title, so a finished crawl tops any that fell. The run-over screen shows every part of your score. Your best run, and your average from two runs on, go up in the [[hall-of-legends]].</p>`,
        related: ['hall-of-legends', 'gold']
    },
    {
        id: 'between-fights', cat: 'crawl', title: 'Between fights',
        aka: 'interlude spots events walk',
        summary: 'After each win: perhaps an event, then a choice of two spots, or straight on to the next opponent.',
        img: { src: 'art/tavern.webp', kind: 'wide' },
        body: `
<h2>1. The fight's summary</h2>
<p>Your gold is counted up: interest, the win, hearts left. Tap <em>Next</em>.</p>
<h2>2. Perhaps an event</h2>
<p>As you walk across the room, something may find you first:</p>
<ul>
<li>About 1 walk in 4: [[thief|a thief]] goes for your purse (never before Danhausen is beaten, at most twice in a place).</li>
<li>Otherwise, 1 in 5: [[hooded-stranger|the Hooded Stranger]] offers a keepsake for a heart.</li>
<li>Otherwise, now and then, the place's own: [[darren|Darren Snakehands]] at the Ghoul and Gourd, [[cult-of-kram|the Cult of Kram]] at the Yawning Portal.</li>
</ul>
<p>Aboard the Salty Swallow there are no events: straight to the spots.</p>
<h2>3. Make your choice</h2>
<p>Two spots catch your eye. Go to one, or <em>challenge</em> the next opponent right away. Prices show once you go in. Each place has its own:</p>
<table><tr><th>Place</th><th>Spots</th></tr>
<tr><td>The Ghoul and Gourd</td><td>[[thom]], [[shrine]], [[hot-tub]], [[johnny-elf-bar]]</td></tr>
<tr><td>The Yawning Portal</td><td>[[thom]], [[shrine]], [[bard]], [[johnny-elf-bar]]</td></tr>
<tr><td>The Salty Swallow</td><td>[[thom]], [[shrine]], [[jorvash]], [[yvesil]]</td></tr></table>
<p>Thom's cart is always one of the two after you beat Frak, and at least once in the Yawning Portal's first two stops. With [[loyalty-card|Thom's Loyalty Card]] he's always there.</p>
<h2>4. A boss's invitation</h2>
<p>Beating a place's boss brings an invitation onwards, and the boss's keepsake to take or leave. You can also <em>Save and continue later</em> there.</p>`,
        related: ['thom', 'thief', 'hooded-stranger', 'saving']
    },
    {
        id: 'saving', cat: 'crawl', title: 'Saving and continuing',
        summary: 'The crawl saves itself. Leave any time and continue from the start screen.',
        glyph: '💾',
        body: `
<ul>
<li><strong>It saves itself.</strong> As your run goes on, the game keeps it on your device. Close the page, lose signal, go to bed: <em>Continue</em> on the start screen brings you back.</li>
<li><strong>Save your crawl</strong> (in the header's menu on a phone, a coin on a computer) saves and leaves the table on purpose.</li>
<li>A boss's invitation offers <em>Save and continue later</em>.</li>
<li>If your connection drops in the middle of a fight, the game keeps your table for an hour and puts you back at it.</li>
</ul>
<h2>No second chances</h2>
<p>A save can be opened once, and the save in a fight moves on with each round. Leaving to dodge a bad round doesn't undo it, and a lost fight can't be replayed.</p>
<div class="note warn"><strong>One device:</strong> the save lives in the browser you played on. Clearing your browser's data, or playing in a private window, loses it.</div>`,
        related: ['tavern-crawl', 'start-screen']
    },
    {
        id: 'fight-summary', cat: 'crawl', title: 'The fight summary and the run-over screen',
        summary: 'What you see when you win a fight, and when your crawl ends.',
        glyph: '📜',
        body: `
<h2>After each win</h2>
<p>The beaten opponent's portrait, the gold for the win and for each heart left (with interest and the [[misers-purse]] if you have it), one line at a time to the sound of coins, and your purse counting up. ([[mcgrath|Sperm McGrath]] lets you in with a word.)</p>
<h2>When a run ends</h2>
<p>The run-over screen shows who ended your run, the line of opponents you faced (✓ for each one beaten, a gold "?" for any you've never met), your points with every part of them, and where you stand on the leaderboard.</p>`,
        related: ['points', 'gold']
    },
    {
        id: 'finale', cat: 'crawl', title: 'The finale', spoiler: 'finale',
        summary: 'What happens when Jaguar Cantona falls.',
        img: { src: 'art/finale/harbour-dawn.webp', kind: 'wide' },
        body: `
<p>Beat [[jaguar]] and the Salty Swallow comes home to Waterdeep at dawn. "The Salty Swallow returns." Waves lap at the quay, gulls cry, but no one is waiting there. Only a mark burned into the boards: the sign of [[cult-of-kram|Kram]], glowing as it cools.</p>
<p>"To be continued?"</p>
<p>Then the victory screen, on the quay, with its fanfare: the crawl is won, worth 2,000 points on top of everything else.</p>
<div class="gallery">{{img:art/finale/quay-dawn.webp|The empty quay}}{{img:art/finale/kram-sigil.webp|Kram's mark}}</div>`,
        related: ['jaguar', 'cult-of-kram', 'points']
    }
]);
