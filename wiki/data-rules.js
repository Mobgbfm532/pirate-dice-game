// The wiki's categories, and the pages on the rules, the moments at the table and playing with friends.
// Each entry: id, cat, title, summary, body (HTML; [[id]] links, {{dice:2k,4k,6}} dice), and optionally img
// ({ src under /next/, kind: bust | icon | wide | square | ability }), facts ([label, value]), related, spoiler.
window.WIKI_CATS = [
    { id: 'start', title: 'How to play', icon: '🎲', img: 'textures/table-wide.webp', blurb: 'The rules of 2, 4, 24: rolling, keeping, scoring, hearts, and what to aim for.' },
    { id: 'moments', title: 'Moments at the table', icon: '✨', img: 'art/devil-sixes.webp', blurb: 'The big moments: perfect hands, the Devil\'s three 6s, dust, sudden death and the callouts.' },
    { id: 'modes', title: 'Ways to play', icon: '🍻', img: 'art/reactions/cheers.webp', blurb: 'Play with friends at a table of your own, chase the JUGS league, or set out on the Tavern Crawl.' },
    { id: 'crawl', title: 'The Tavern Crawl', icon: '🗺️', img: 'art/ghoul-gourd-outside.webp', blurb: 'The single-player tournament: fifteen fights in three places, with gold, items and events between them.' },
    { id: 'places', title: 'Places', icon: '🏰', img: 'art/yawning-portal.webp', blurb: 'The two taverns and the ship where the crawl is fought.' },
    { id: 'opponents', title: 'Opponents', icon: '👤', img: 'art/sylvester.webp', blurb: 'All fifteen rivals of the Tavern Crawl, in the order you meet them, with their hearts, their tricks and how to beat them.' },
    { id: 'abilities', title: 'Abilities', icon: '💥', img: 'art/ability-divine-smite.webp', blurb: 'Every trick your opponents can play on you, what it does, and how to blunt it.' },
    { id: 'thonics', title: 'Thonics', icon: '🧪', img: 'art/thonics/healing.webp', blurb: 'Thom\'s potions. Bought between fights, kept on your shelf, drunk at the right moment.' },
    { id: 'elfbars', title: 'Elf Bars', icon: '💨', img: 'art/elfbars/purpleHaze.webp', blurb: 'Magic vapes from Johnny Elf Bar: three puffs each, one puff a fight.' },
    { id: 'keepsakes', title: 'Keepsakes', icon: '🛡️', img: 'art/keepsakes/bentCopper.webp', blurb: 'Lasting treasures you carry from fight to fight. Five at most.' },
    { id: 'boons', title: 'Blessings, songs and omens', icon: '🕯️', img: 'art/keepsakes/ladysGrace.webp', blurb: 'Effects that last for your next fight: the Lady\'s blessings, the Bard\'s songs, Kram\'s oath, Yvesil\'s omens, Jorvash\'s refreshments and the hot tub\'s surges.' },
    { id: 'between', title: 'Between fights', icon: '🚪', img: 'art/thom.webp', blurb: 'The people and places you visit between fights, and the events that find you first.' },
    { id: 'sea', title: 'The sea', icon: '🌊', img: 'art/salty-swallow-at-sea.webp', blurb: 'Aboard the Salty Swallow the sea die decides the weather every round.' },
    { id: 'extras', title: 'The game and your device', icon: '📱', img: 'art/intro/town.webp', blurb: 'The start screen, sound and music, the intro film, installing the game, the Hall of Legends and a glossary.' }
];

window.WIKI = (window.WIKI || []).concat([
    // ================= HOW TO PLAY =================
    {
        id: 'how-to-play', cat: 'start', title: 'How to play',
        summary: 'Roll six dice. Keep at least one after every throw. End with a 2 and a 4 kept; the other four dice are your score.',
        img: { src: 'art/plate-2.webp', kind: 'icon' }, caption: 'The slot rail\'s plates: the first slots wait for your 2 and your 4.',
        facts: [['Dice', 'Six'], ['Must keep', 'A 2 and a 4'], ['Best score', '24 (four 6s)'], ['Miss the 2 or 4', '[[dust|Dust]]: lose a heart'], ['Players', '1 (the [[tavern-crawl|Tavern Crawl]]) or 2 and more']],
        body: `
<h2>The goal</h2>
<p>Every hand is six dice. By the end of your turn you must have kept a <strong>2</strong> and a <strong>4</strong>. Those two are your ticket: they don't score. The other four dice you kept are added up, and that's your score. The best possible hand is a 2, a 4 and four 6s:</p>
<p>{{dice:2k,4k,|,6k,6k,6k,6k}} = <strong>24</strong></p>
<p>Miss the 2 or the 4 and your hand is <a href="#/dust">dust</a>: it scores nothing, and dust always costs you a heart.</p>
<h2>A turn, step by step</h2>
<ol>
<li><strong>Roll.</strong> Tap <em>Roll Dice</em>. Every die not yet kept is thrown across the tray.</li>
<li><strong>Keep at least one.</strong> Tap the dice you want to keep. They slide onto the slot rail in front of you. You must keep at least one die after every throw; until you do, the Roll button reads <em>Keep a die</em>.</li>
<li><strong>Roll again</strong> with what's left, keep at least one more, and so on, until all six are kept.</li>
<li><strong>End Turn.</strong> When your sixth die is kept, the hand is complete. Tap <em>End Turn</em> to lock it in.</li>
</ol>
<p>While your turn lasts, a die you kept <em>this throw</em> can be tapped again to put it back. Once you roll again, everything kept before is fixed. If only one die is left, it's thrown alone and kept as it lands.</p>
<h2>How a round is decided</h2>
<p>When everyone has played a hand, the round is settled:</p>
<ul>
<li>Every <a href="#/dust">dust</a> hand loses a heart.</li>
<li>Of the hands that count, the <strong>lowest score</strong> loses a heart.</li>
<li>If the lowest scores tie, those players go to <a href="#/sudden-death">sudden death</a> (at a friends' table) or nobody loses a heart (in the Tavern Crawl).</li>
<li>A hand of exactly 24 wins a heart back: see [[perfect-24]].</li>
</ul>
<p>The last player with hearts left wins.</p>
<h2>An example hand</h2>
<p>First throw: {{dice:2,5,1,6,3,6}}. You keep the 2 and both 6s.</p>
<p>Second throw (three dice): {{dice:4,1,5}}. You keep the 4. Now you are safe from dust.</p>
<p>Third throw (two dice): {{dice:3,6}}. Keep the 6, throw the last die alone: it lands on a 5.</p>
<p>Your hand: {{dice:2k,4k,|,6k,6k,6k,5k}} = <strong>23</strong>. A strong score.</p>
<div class="note"><strong>Remember:</strong> only the first 2 and the first 4 you keep are "spent". A second 2 or 4 scores its face like any other die.</div>`,
        related: ['scoring', 'hearts', 'dust', 'tips', 'controls']
    },
    {
        id: 'scoring', cat: 'start', title: 'Scoring',
        summary: 'Your score is the four kept dice beside your 2 and your 4. From 4 to 24.',
        glyph: '24',
        facts: [['Lowest valid', '4 (four 1s)'], ['Highest', '24 (four 6s)'], ['Dust', 'No score: a heart lost'], ['Ties', 'Sudden death, or no loss in a crawl']],
        body: `
<p>Once your hand is done, the game sets aside the first <strong>2</strong> and the first <strong>4</strong> you kept. Every other kept die is added up.</p>
<table><tr><th>Hand</th><th>Score</th></tr>
<tr><td>{{dice:2k,4k,|,6k,6k,6k,6k}}</td><td><strong>24</strong>, a <a href="#/perfect-24">Perfect 24</a></td></tr>
<tr><td>{{dice:2k,4k,|,6k,6k,6k,2k}}</td><td><strong>20</strong> (the second 2 scores 2): a <a href="#/callouts">Dirty 20</a></td></tr>
<tr><td>{{dice:2k,4k,|,4k,5k,3k,1k}}</td><td><strong>13</strong> (the second 4 scores 4)</td></tr>
<tr><td>{{dice:2k,4k,|,1k,1k,1k,1k}}</td><td><strong>4</strong>, the lowest valid hand, and a <a href="#/perfect-4">Perfect ...4?</a> in a cursed round</td></tr>
<tr><td>{{dice:2k,6k,|,6k,6k,6k,6k}}</td><td><strong>Dust</strong>: no 4, so it doesn't count, however many 6s</td></tr>
</table>
<h2>What counts as a good score?</h2>
<p>Played sensibly, most hands land between about 15 and 22. Anything 20 or over is strong; 22 and up usually wins a round. When you play second you can see the <strong>score to beat</strong> under the table, and you only need to beat it, not reach 24.</p>
<h2>Things that change a score</h2>
<ul>
<li>[[brodors-sunglasses]] make a finished 23 heal like a 24.</li>
<li>[[cutting-words]] takes 3 off your opponent's first hand that counts; [[notaro-red]] adds 2 to yours; [[black-spot]] takes 1 off every hand.</li>
<li>[[penitent-stare]] and [[smooth-talker]] take points off your finished hand.</li>
<li>In a round of [[you-are-cursed]] the <em>lowest</em> valid score wins.</li>
<li>[[steady]] lets a dust hand score its dice as they lie.</li>
</ul>`,
        related: ['how-to-play', 'dust', 'perfect-24', 'you-are-cursed']
    },
    {
        id: 'hearts', cat: 'start', title: 'Hearts',
        aka: 'lives',
        summary: 'Your lives. Lose them all and you\'re out of the game, or out of the fight.',
        glyph: '♥',
        facts: [['Friends\' table', '2, 3 or 4 each (the table\'s choice)'], ['Tavern Crawl', '3 at the start of every fight'], ['Lose one', 'Dust, or the lowest score'], ['Win one back', 'A hand of exactly 24']],
        body: `
<p>Hearts are your lives. They show as gold-rimmed hearts on your nameplate: glossy red while you have them, dark once lost. A heart that's lost cracks and falls apart; one that comes back pops in with a pink glow.</p>
<h2>Losing hearts</h2>
<ul><li>A <a href="#/dust">dust</a> hand loses a heart, always.</li><li>The lowest valid score of the round loses a heart.</li>
<li>Some abilities take more: [[divine-smite]] and [[all-in]] cost two, [[astral-flood]] steals one.</li></ul>
<h2>Winning hearts back</h2>
<ul><li>A finished hand of exactly 24 restores a heart, up to what you started with. See [[perfect-24]].</li>
<li>In a cursed round, a [[perfect-4]] heals like a 24.</li>
<li>With [[brodors-sunglasses]], a finished 23 heals too.</li>
<li>In the Tavern Crawl: a [[healing]].</li></ul>
<h2>In the Tavern Crawl</h2>
<p>Your hearts reset to <strong>3</strong> at the start of every fight. Some things change that number for the next fight: [[ladys-favour]] (+1), the [[hooded-stranger]]'s price (−1) and [[pruney-fingers]] (−1). Keeping hearts matters beyond the fight: every heart left when you win pays 2 gold and 25 points.</p>
<p>Things that save a heart: the [[shield-of-fuckery]], [[ladys-grace]], [[last-gasp]], [[trap-card]] and the [[velvet-cushion]].</p>`,
        related: ['dust', 'perfect-24', 'healing', 'shield-of-fuckery']
    },
    {
        id: 'controls', cat: 'start', title: 'The table and its controls',
        summary: 'Where everything is: the tray, the slot rail, the Roll button, your strip of items and the plaque under Roll.',
        img: { src: 'textures/table-wide.webp', kind: 'wide' },
        body: `
<h2>The tray and the slot rail</h2>
<p>The dice are thrown across the green felt tray. Tap a die to keep it: it slides onto the <strong>slot rail</strong> in front of you, the first slots waiting for your 2 and your 4. On a phone, taps register the moment your finger touches the die.</p>
<h2>Roll Dice</h2>
<p>The big red seal. After a throw it says why it's waiting: <em>Keep a die</em> (or <em>Keep 2 dice</em> in a [[squall]]). When you can roll, it glows. When your hand is complete it becomes <em>End Turn</em>.</p>
<h2>Your nameplate and the opponent's</h2>
<p>Each nameplate shows hearts and score. Whose turn it is glows. In the Tavern Crawl the opponent's nameplate shows one ✦ for each use of their ability (dark once spent), and an <strong>i</strong> that opens their entrance card again: who they are and what their abilities do.</p>
<h2>The strip</h2>
<p>Beside your chip: your purse, your shelf of [[thonics]] and [[elfbars|Elf Bars]], and your [[keepsakes]] and fight-long effects. <strong>Tap any of them</strong> for an info panel explaining it, with a <em>Drink</em>, <em>Puff</em> or <em>Throw again</em> button when it can be used right now. Small marks show how long each lasts.</p>
<h2>The plaque under Roll</h2>
<p>A slim plaque under the Roll button says what's in force this round, such as a cursed round. Tap it for a full explanation.</p>
<h2>The header</h2>
<p>Back, music and sound. On a phone they fold into a menu (☰) that also holds <em>Save your crawl</em>. See [[sound-and-music]] and [[saving]].</p>`,
        related: ['how-to-play', 'sound-and-music', 'saving']
    },
    {
        id: 'tips', cat: 'start', title: 'Tips for new players',
        summary: 'How good players think about keeping, chasing 6s and playing to the score in front of them.',
        glyph: '💡',
        body: `
<h2>Grab the 2 and the 4</h2>
<p>Dust is the worst result in the game. When a 2 or a 4 you still need shows up, keeping it is almost always right. With six dice, the chance a throw shows at least one 2 is about two in three; with only two dice left it's under one in three. Leaving your 2 and 4 to the last throws is how hands turn to dust.</p>
<h2>Keep 6s, and few other things</h2>
<p>After the 2 and 4, a 6 is the only die that's always worth keeping. If you must keep something and have no 6, keep <em>one</em> die (your highest useful one) and throw the rest again. Keeping lots of 4s and 5s early locks in a middling score.</p>
<h2>Play to the score to beat</h2>
<p>When you play second, you only need to beat the score under the table. If it's low, take the safe keeps; if it's high, gamble for 6s. In the Tavern Crawl a tie costs no one a heart, so matching the score is safe too.</p>
<h2>Watch the dice you still need</h2>
<p>Count: if you have three dice left and still need both a 2 and a 4, every throw matters. Keep a needed 2 or 4 the moment it appears, even if it means keeping two dice at once.</p>
<h2>In the Tavern Crawl</h2>
<ul>
<li><strong>Read the entrance card.</strong> Each opponent's trick is on it, and the <strong>i</strong> on their nameplate brings it back.</li>
<li><strong>Buy a [[healing]] early.</strong> It's the most useful thing on Thom's cart.</li>
<li><strong>Save gold.</strong> Every win pays interest: 1 gold for every 10 in your purse. A [[shield-of-fuckery]] is worth saving for.</li>
<li><strong>[[clear-eye]]</strong> cancels a nasty ability; bring one to the bosses.</li>
<li><strong>Hearts left over pay.</strong> Each heart standing when you win a fight is worth 2 gold and 25 points.</li>
</ul>`,
        related: ['how-to-play', 'tavern-crawl', 'gold']
    },
    {
        id: 'turn-order', cat: 'start', title: 'Turn order',
        summary: 'Who throws first, and why going second is an advantage.',
        glyph: '⇄',
        body: `
<p><strong>At a friends' table</strong> the first player moves one seat on each round, so everyone gets to throw first and last in turn.</p>
<p><strong>In the Tavern Crawl</strong> turns alternate: you throw first in odd rounds (1, 3, 5...) and your opponent first in even rounds.</p>
<h2>First or second?</h2>
<p>Going second is a small advantage: you know the score to beat and can play safe or gamble as needed. Going first, aim for a solid hand; a 20 or more is hard to beat. Some items play with this: a [[cotton-candy-cloud]] Elf Bar hides your score from an opponent still to throw.</p>`,
        related: ['how-to-play', 'tips']
    },

    // ================= MOMENTS =================
    {
        id: 'dust', cat: 'moments', title: 'Dust',
        summary: 'A hand that ends without a 2 or a 4 kept. It scores nothing and costs a heart.',
        glyph: '💨',
        body: `
<p>If your six kept dice don't include a 2 <em>and</em> a 4, the hand is <strong>dust</strong>. It doesn't matter how many 6s it has:</p>
<p>{{dice:2k,6k,6k,6k,6k,6k}} = dust (no 4)</p>
<p>Dust always loses a heart, whatever anyone else scored. If everyone else dusts too, they all lose one.</p>
<h2>Ways out of dust</h2>
<ul>
<li>[[steady]]: drink it any time in your turn, and a dust hand scores its dice as they lie.</li>
<li>[[ladys-grace]]: the next time dust would cost you a heart, it doesn't.</li>
<li>[[following-sea]]: your first dust next fight scores as it lies.</li>
<li>[[purple-haze]]: turns a 1 into the 2 or 4 you still need.</li>
<li>[[loaded-die]]: one of your dice only lands on 2 or 4 until you have both.</li>
</ul>`,
        related: ['how-to-play', 'steady', 'ladys-grace']
    },
    {
        id: 'perfect-24', cat: 'moments', title: 'Perfect 24',
        aka: 'twenty-four 2 FOUR 2 TWENTY-FOUR logo',
        summary: 'A 2, a 4 and four 6s: the best hand in the game. It wins a heart back.',
        img: { src: 'art/logo-celebration.webp', kind: 'wide' }, caption: '2 FOUR 2 TWENTY-FOUR: the celebration logo.',
        body: `
<p>{{dice:2k,4k,|,6k,6k,6k,6k}}</p>
<p>A finished hand of 24 is a <strong>Perfect 24</strong>. The table lights up gold, the camera leans in over the felt, and the player wins back a heart (never more than they started with).</p>
<ul>
<li>At a friends' table, and when your first throw of a crawl round lands 2, 4, 6, 6, 6, 6, the celebration logo <strong>2 FOUR 2 TWENTY-FOUR</strong> roars across the screen on its fire trail.</li>
<li>In the Tavern Crawl each perfect hand is worth <strong>50 points</strong>.</li>
<li>Opponents heal on a 24 too, except Duke Morrigan, Martha/Mystery and [[the-hangman|one more later on]].</li>
<li>In a cursed round, a 24 is the <em>worst</em> hand: see [[perfect-4]].</li>
</ul>
<p>[[brodors-sunglasses]] make a finished 23 heal like a 24.</p>`,
        related: ['perfect-4', 'hearts', 'devils-sixes']
    },
    {
        id: 'perfect-4', cat: 'moments', title: 'Perfect ...4?',
        summary: 'In a cursed round, four 1s with the 2 and 4: the lowest hand, which wins and heals.',
        img: { src: 'art/ability-cursed.webp', kind: 'ability' },
        body: `
<p>{{dice:2k,4k,|,1k,1k,1k,1k}} = 4</p>
<p>When [[danhausen]] curses a round (<a href="#/you-are-cursed">You are Cursed!</a>), the lowest valid score wins. A hand of 4 is the best you can do, and it gets its own celebration in Danhausen's violet and white, with a tilting "?". Like a 24, it restores a heart, and it's worth 50 points in a crawl.</p>
<p>The last throw that could make one plays in slow motion, just like the last throw of a perfect 24. A cursed 24, meanwhile, gets only a sigh.</p>`,
        related: ['you-are-cursed', 'perfect-24', 'danhausen']
    },
    {
        id: 'devils-sixes', cat: 'moments', title: 'The Devil\'s three 6s',
        aka: 'devil\'s titties 666',
        summary: 'Whenever a throw lands three 6s, the Devil rises out of the fire.',
        img: { src: 'art/devil-sixes.webp', kind: 'ability' }, caption: 'The Devil, holding three 6s.',
        body: `
<p>Any throw, anyone's, at any table: if it lands <strong>three 6s</strong>, fire surges up the screen and a living painting of the Devil holding three 6s rises out of it, flames flickering, pips pulsing, eyes glinting. The banner reads "Devil's titties". On the table, the dice rumble.</p>
<p>It doesn't play when the three 6s were forced by an ability (Duke Morrigan's [[sympathy-for-the-devil]]), and dice that land hidden never give it away.</p>`,
        related: ['sympathy-for-the-devil', 'perfect-24']
    },
    {
        id: 'sudden-death', cat: 'moments', title: 'Sudden death',
        summary: 'At a friends\' table, a tie for the lowest score is settled by the tied players alone.',
        glyph: '⚔️',
        body: `
<p>At a friends' table, if two or more players tie for the lowest valid score, nobody loses a heart yet: a <strong>sudden death tie-breaker</strong> follows. Only the tied players throw, and the round is settled again between them, until someone loses a heart.</p>
<p>In the [[tavern-crawl|Tavern Crawl]] there is no sudden death: a tied round costs no one a heart (and with a [[trap-card]], your first tie counts as their loss).</p>`,
        related: ['how-to-play', 'round-result']
    },
    {
        id: 'callouts', cat: 'moments', title: 'Callouts',
        aka: 'early ross didn\'t bite dirty 20',
        summary: 'The words that burst over a player\'s nameplate at a friends\' table: The Early Ross!, Didn\'t Bite! and Dirty 20!',
        glyph: '📣',
        body: `
<p>At a friends' table a few moves earn a banner that slams in over the player's card with a flash and sparks:</p>
<table><tr><th>Callout</th><th>When</th></tr>
<tr><td><strong>The Early Ross!</strong></td><td>After the first throw, a 2 or a 4 is kept together with a 1, 3, 5 or 6.</td></tr>
<tr><td><strong>Didn't Bite!</strong></td><td>After the first throw, just a 2 or a 4 is kept while a 6 is left to throw again.</td></tr>
<tr><td><strong>Dirty 20!</strong></td><td>A hand finishes on exactly 20.</td></tr>
</table>
<p>A finished 24 gets the celebration logo instead: see [[perfect-24]]. The Tavern Crawl has no callouts: its moments belong to the opponents.</p>`,
        related: ['play-with-friends', 'perfect-24']
    },
    {
        id: 'round-result', cat: 'moments', title: 'The round result',
        summary: 'The dark-wood tally board that settles each round at a friends\' table.',
        glyph: '📋',
        body: `
<p>When every hand of a round is in, a tally board lays itself on the felt: every player's score, best first, <em>Dust</em> for those who missed, and a cracking heart beside whoever loses one ("−1 ♥"). Under it: "Sudden death" and the tied names, or "No lives lost".</p>
<p>In the Tavern Crawl a shorter result shows in the middle of the felt: who lost a heart, or that the round was tied, before the next round begins.</p>`,
        related: ['sudden-death', 'play-with-friends']
    },
    {
        id: 'slow-motion', cat: 'moments', title: 'Slow motion and the gasp',
        summary: 'When a last throw could make or break a hand, it plays slowly.',
        glyph: '⏳',
        body: `
<p>When everything rides on the last throw (it can still make a perfect hand, or it decides whether the hand survives), the dice slow down on their last bounces, with a gasp from the crowd. In a cursed round, the throw that could make a [[perfect-4]] gets the same treatment. A hand hidden from the other side never gets it, so it can't give itself away.</p>`,
        related: ['perfect-24', 'perfect-4']
    },

    // ================= WAYS TO PLAY =================
    {
        id: 'play-with-friends', cat: 'modes', title: 'Play with friends',
        aka: 'multiplayer table code invite',
        summary: 'Start a table, share the code or link, and play 2, 4, 24 together, each on your own phone.',
        img: { src: 'art/reactions/cheers.webp', kind: 'icon' },
        facts: [['Players', '2 and up'], ['Hearts', '2, 3 or 4 each'], ['Join', 'A table code, or an invite link'], ['League', 'Table [[jugs-league|JUGS]]']],
        body: `
<h2>Starting a table</h2>
<p>On the start screen, open <strong>Play with friends</strong>. Pick your token, then <strong>Start a table</strong>: the game makes a code for it. The hearts button beside it sets how many hearts each player starts with (tap to go 2, 3, 4).</p>
<p>Share the invite link (it opens the game with your table's code filled in) or just tell your friends the code: they type it in and tap <strong>Join</strong>. Any code works, so a group can agree on its own.</p>
<h2>At the table</h2>
<ul>
<li>The other players sit in a bar of cards under the header (on a big screen, in columns either side of the tray), in turn order, with the player whose turn it is in gold.</li>
<li>Each card shows the name, hearts and score; a finished score is big, so what there is to beat reads at a glance.</li>
<li>[[callouts]] burst over nameplates; [[reactions]] let you cheer or mock.</li>
<li>Each round ends with the [[round-result|tally board]].</li>
<li>The last player with hearts wins, to the sound of a victory fanfare.</li>
</ul>
<h2>Coming and going</h2>
<ul>
<li>If you lose connection, the game keeps your seat and rejoins you when you're back.</li>
<li>A player away for two minutes leaves the table ("Away" shows in their score's place meanwhile).</li>
<li>Someone joining a game already under way is seated for the <strong>next game</strong>.</li>
</ul>
<h2>Your dice</h2>
<p>Beaten a Tavern Crawl opponent? You may throw their painted dice at any table: see [[your-dice]].</p>`,
        related: ['jugs-league', 'reactions', 'callouts', 'your-dice', 'tokens']
    },
    {
        id: 'jugs-league', cat: 'modes', title: 'The JUGS league',
        summary: 'Every finished game at table code JUGS counts towards a league of wins.',
        glyph: '🏆',
        body: `
<p>Play at table code <strong>JUGS</strong> and every finished game (two players or more) is recorded by player name: games played and games won. The table shows on the game-over screen and in the <a href="#/hall-of-legends">Hall of Legends</a>, most wins first, then fewest games.</p>
<div class="note"><strong>Tip:</strong> use the same name every time (capitals don't matter), or your wins are split between names.</div>`,
        related: ['play-with-friends', 'hall-of-legends']
    },
    {
        id: 'reactions', cat: 'modes', title: 'Reactions',
        summary: 'Five painted coins to throw at your friends: Cheers, Ha!, Ooh, Smug and Woe.',
        img: { src: 'art/reactions/ha.webp', kind: 'icon' },
        body: `
<p>At a friends' table a row of wooden coins sits where the Roll button is when it isn't your turn. Tap one and it pops out of your nameplate on everyone's screen.</p>
<div class="gallery">
{{img:art/reactions/cheers.webp|Cheers 🍻}}{{img:art/reactions/ha.webp|Ha! 🃏}}{{img:art/reactions/ooh.webp|Ooh 😮}}{{img:art/reactions/smug.webp|Smug 😏}}{{img:art/reactions/woe.webp|Woe 💔}}
</div>`,
        related: ['play-with-friends']
    },
    {
        id: 'tokens', cat: 'modes', title: 'Tokens',
        summary: 'The painted icon that stands for you at a friends\' table.',
        img: { src: 'art/keepsakes/kram.webp', kind: 'icon' }, caption: 'The Sign of Kram',
        body: `
<p>Before joining a table, pick one of seven painted item icons as <strong>your token at the table</strong>. It shows on your card and chip.</p>
<div class="gallery">
{{img:art/keepsakes/marthasMask.webp|Martha's Mask}}{{img:art/keepsakes/loadedDie.webp|Loaded Die}}{{img:art/keepsakes/brodorsSunglasses.webp|Brodor's Sunglasses}}{{img:art/keepsakes/bentCopper.webp|Shield of Fuckery}}{{img:art/thonics/healing.webp|Healing Thonic}}{{img:art/elfbars/purpleHaze.webp|Purple Haze}}{{img:art/keepsakes/kram.webp|Sign of Kram}}
</div>`,
        related: ['play-with-friends', 'your-dice']
    },
    {
        id: 'your-dice', cat: 'modes', title: 'Your dice',
        aka: 'dice sets painted',
        summary: 'Beat a Tavern Crawl opponent and you may throw their painted dice, at any table.',
        img: { src: 'textures/dice/jaguar.webp', kind: 'wide' },
        body: `
<p>Every opponent from Frak on throws a painted set of their own. Once you have beaten an opponent in any Tavern Crawl, their set is yours to use: open <strong>Play with friends</strong> on the start screen and tap <em>Your dice</em>. Sets you haven't earned show as "???". The plain set is <em>Ivory</em>. Your choice is used on your turns, at every table, crawl included.</p>
<p>Wins are remembered by your player name, so use the same one on every device.</p>
<h2>Some of the sets</h2>
{{sheet:frak|Frak's: green with violet pips and yellow 6s}}
{{sheet:danhausen|Danhausen's: purple}}
{{sheet:duke|Duke Morrigan's: red with gold pips}}
{{sheet:martha|Martha's: mother-of-pearl}}
<p>The rest are shown on each opponent's page.</p>`,
        related: ['play-with-friends', 'opponents-list']
    }
]);
