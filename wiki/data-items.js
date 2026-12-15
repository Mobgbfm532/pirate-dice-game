// Thonics, Elf Bars, keepsakes, and the effects that last a fight (blessings, songs, omens, refreshments, surges).
(function () {
    const icon = src => ({ src: 'art/' + src, kind: 'icon' });
    const th = o => Object.assign({ cat: 'thonics' }, o);
    const elf = o => Object.assign({ cat: 'elfbars' }, o);
    const ks = o => Object.assign({ cat: 'keepsakes' }, o);
    const bn = o => Object.assign({ cat: 'boons' }, o);

    window.WIKI = (window.WIKI || []).concat([
        // ================= THONICS =================
        th({
            id: 'thonics-guide', title: 'Thonics: the basics', aka: 'potions shelf',
            summary: 'Thom\'s potions: how to buy them, carry them and drink them.',
            img: icon('thonics/healing.webp'),
            body: `
<p>Thonics are potions sold by [[thom]] between fights. Each sits on your <strong>shelf</strong> (two slots, three with a [[potion-belt]]) until you drink it, and is carried from fight to fight. Thom's cart shows three each visit: always a Healing, plus two others at random.</p>
<h2>Drinking one</h2>
<p>Tap a bottle on your strip to see what it does. When it can be drunk right now, the panel has a <em>Drink</em> button. Its cork pops, the bottle tips up in a glow of its colour, and the effect happens. Each Thonic can only be drunk at its own moment (see each page); [[last-gasp]] works by itself.</p>
<h2>A full shelf</h2>
<p>Buying with a full shelf means swapping: choose which bottle to give up, then confirm. You can also throw an item away from its info panel (it asks twice).</p>
<div class="table-wrap"><table><tr><th>Thonic</th><th>When</th><th>What it does</th></tr>
<tr><td>[[healing]]</td><td>Before rolling, once a heart is lost</td><td>+1 heart</td></tr>
<tr><td>[[last-gasp]]</td><td>By itself</td><td>Survive on 1 heart</td></tr>
<tr><td>[[fizzy-thomic]]</td><td>After a throw showing 1s</td><td>The 1s roll again</td></tr>
<tr><td>[[second-thoughts]]</td><td>After keeping a die</td><td>Put a kept die back</td></tr>
<tr><td>[[steady]]</td><td>Any time in your turn</td><td>Dust scores as it lies</td></tr>
<tr><td>[[clear-eye]]</td><td>Before rolling</td><td>Cancels the next ability</td></tr></table></div>`,
            related: ['thom', 'potion-belt', 'bottomless-flask']
        }),
        th({
            id: 'healing', title: 'Healing Thonic',
            summary: '+1 heart, up to your maximum. Drink it before you roll.',
            img: icon('thonics/healing.webp'),
            facts: [['Drink', 'Before rolling, once a heart is lost'], ['Always on', 'Thom\'s cart']],
            body: `<p>The most useful Thonic in the game, and the one Thom always stocks. Drink it at the start of your turn, before rolling, once you've lost a heart. It can't take you over the hearts you started the fight with.</p>
<p>It also comes free with a [[potion-belt]]. Beware the final boss: he likes the taste of these.</p>`,
            related: ['thonics-guide', 'hearts', 'last-gasp']
        }),
        th({
            id: 'last-gasp', title: 'Last Gasp Thonic',
            summary: 'Works by itself: a round that would take your last heart leaves you on 1.',
            img: icon('thonics/lastGasp.webp'),
            facts: [['Drink', 'Never: it works by itself']],
            body: `<p>Sit it on your shelf and forget it. The first time a round would take your last heart, it's used up and you stay on 1. It even catches a round that would take two hearts at once. A great insurance policy for boss fights.</p>`,
            related: ['healing', 'shield-of-fuckery']
        }),
        th({
            id: 'fizzy-thomic', title: 'Fizzy Thomic', aka: 'fizzy',
            summary: 'After a roll: your 1s roll again, once. (The pun is deliberate.)',
            img: icon('thonics/fizzy.webp'),
            facts: [['Drink', 'After a throw showing 1s']],
            body: `<p>Cheap and cheerful. After a throw shows one or more 1s, drink it and every 1 in that throw is thrown again.</p>
<p>It also rescues a hand that ended on a 1: if your last die landed on a 1 (and was kept as it landed), a Fizzy throws it again and reopens the hand. The die is then loose, to be kept with a tap.</p>`,
            related: ['thonics-guide']
        }),
        th({
            id: 'second-thoughts', title: 'Second Thoughts Thonic',
            summary: 'Put back a die you kept, then roll it again.',
            img: icon('thonics/secondThoughts.webp'),
            facts: [['Drink', 'After keeping a die']],
            body: `<p>Kept something you regret from an earlier throw? Drink this and one kept die goes back onto the felt, and you may throw without keeping anything first. Useful when a 5 kept early is now standing in the way of a 6.</p>`,
            related: ['thonics-guide']
        }),
        th({
            id: 'steady', title: 'Steady Thonic',
            summary: 'This turn, a missing 2 or 4 doesn\'t dust you: your dice score as they lie.',
            img: icon('thonics/steady.webp'),
            facts: [['Drink', 'Any time in your turn']],
            body: `<p>Insurance against [[dust]]. Drink it during your turn and, if the hand ends without a 2 or 4, your kept dice are added up as they lie instead (a single 2 or 4 you did keep is still set aside). With no 2 and no 4 at all, {{dice:6k,6k,5k,6k,6k,1k}} scores all six dice: <strong>30</strong>, more than a perfect 24. With a 4 but no 2, {{dice:4k,|,6k,6k,5k,6k,3k}} scores 26.</p>
<p>The final boss knows this, and drinks yours if he can.</p>`,
            related: ['dust', 'following-sea']
        }),
        th({
            id: 'clear-eye', title: 'Clear-Eye Thonic',
            summary: 'Cancels the opponent\'s next ability, whenever it comes.',
            img: icon('thonics/clearEye.webp'),
            facts: [['Drink', 'Before rolling, while the opponent has an ability left']],
            body: `<p>Drink it at the start of a turn and it waits. The next time your opponent's ability fires this fight, its banner is struck through, "Cancelled", and none of its effect happens. The use is still spent.</p>
<p>Best saved for the abilities that hurt most: the bosses', [[divine-smite]], the Devil.</p>`,
            related: ['opponent-abilities']
        }),

        // ================= ELF BARS =================
        elf({
            id: 'elf-bars-guide', title: 'Elf Bars: the basics', aka: 'vape',
            summary: 'Magic vapes from Johnny Elf Bar: three puffs each, at most one puff a fight.',
            img: icon('elfbars/watermelonHindsight.webp'),
            body: `
<p>Elf Bars are sold by [[johnny-elf-bar]], at the Ghoul and Gourd and the Yawning Portal. They sit on your shelf like [[thonics-guide|Thonics]], but each has <strong>three puffs</strong>, and you can take <strong>one puff a fight</strong>. The last puff empties it. You can only carry one of each kind. No side effects.</p>
<p>Tap one on your strip; <em>Puff</em> shows when it can be used. A cloud of vapour in its flavour's colour billows out.</p>
<div class="table-wrap"><table><tr><th>Elf Bar</th><th>What a puff does</th></tr>
<tr><td>[[purple-haze]]</td><td>A 1 becomes the 2 or 4 you need</td></tr>
<tr><td>[[cotton-candy-cloud]]</td><td>Your opponent can't see your score this round</td></tr>
<tr><td>[[lemon-levitation]]</td><td>Throw again without keeping</td></tr>
<tr><td>[[watermelon-hindsight]]</td><td>Undo your last throw</td></tr></table></div>
<p>Martha/Mystery's own Elf Bar, [[mystery-flavour]], is a keepsake that never runs out.</p>`,
            related: ['johnny-elf-bar', 'mystery-flavour']
        }),
        elf({
            id: 'purple-haze', title: 'Purple Haze',
            summary: 'After a throw showing a 1, while you still need a 2 or a 4: that 1 becomes the one you need.',
            img: icon('elfbars/purpleHaze.webp'),
            facts: [['Puffs', '3, one a fight']],
            body: `<p>The anti-dust vape. When a throw shows a 1 and you're still missing your 2 or your 4, a puff tumbles that 1 onto the face you need.</p>`,
            related: ['dust', 'elf-bars-guide']
        }),
        elf({
            id: 'cotton-candy-cloud', title: 'Cotton Candy Cloud',
            summary: 'On your turn, while your opponent is still to throw: they play this round without seeing your score.',
            img: icon('elfbars/cottonCandyCloud.webp'),
            facts: [['Puffs', '3, one a fight']],
            body: `<p>Going first, puff this and your opponent has to play blind: they can't see the score they need to beat, so they play for their best. Strongest against the clever opponents from the Yawning Portal on, who otherwise play exactly to your score.</p>`,
            related: ['turn-order', 'elf-bars-guide']
        }),
        elf({
            id: 'lemon-levitation', title: 'Lemon Levitation',
            summary: 'After a throw: throw again without keeping a die.',
            img: icon('elfbars/lemonLevitation.webp'),
            facts: [['Puffs', '3, one a fight']],
            body: `<p>A bad throw you'd rather not keep anything from? Puff, and you may throw it all again without keeping. Use it before you keep a die.</p>`,
            related: ['elf-bars-guide']
        }),
        elf({
            id: 'watermelon-hindsight', title: 'Watermelon Hindsight',
            summary: 'Undo your last throw: those dice are thrown again.',
            img: icon('elfbars/watermelonHindsight.webp'),
            facts: [['Puffs', '3, one a fight']],
            body: `<p>Everything your last throw produced, including dice you've kept from it since, goes back and is thrown again.</p>`,
            related: ['elf-bars-guide']
        }),
        elf({
            id: 'mystery-flavour', title: 'Mystery Flavour', aka: 'martha\'s elf bar',
            summary: 'Martha\'s own Elf Bar. It never runs out: one puff a fight, a different flavour each fight.',
            img: icon('keepsakes/mysteryFlavour.webp'),
            facts: [['From', 'Beating [[martha]] (take it or leave it)'], ['Counts as', 'A keepsake'], ['Puffs', 'One a fight, for ever']],
            body: `<p>Martha's brass vape. Each fight it tastes of one of Johnny's four flavours, drawn at random as the fight starts ([[purple-haze]], [[cotton-candy-cloud]], [[lemon-levitation]] or [[watermelon-hindsight]]): a coloured dot on its icon shows which. It lights up on your strip when this fight's flavour can be puffed.</p>`,
            related: ['martha', 'elf-bars-guide']
        }),

        // ================= KEEPSAKES =================
        ks({
            id: 'keepsakes-guide', title: 'Keepsakes: the basics', aka: 'items treasures',
            summary: 'Lasting treasures: bought from Thom, offered by the Hooded Stranger, or dropped by a boss. Five at most.',
            img: icon('keepsakes/velvetCushion.webp'),
            body: `
<p>Keepsakes stay with you for the rest of the run. They sit as round icons on your strip; one that works once a fight dims when it's spent and comes back next fight.</p>
<h2>Where they come from</h2>
<ul><li><strong>[[thom|Thom's back shelf]]</strong>: two you don't have, each visit, for gold.</li>
<li><strong>[[hooded-stranger|The Hooded Stranger]]</strong>: one of two, for a heart in the next fight.</li>
<li><strong>Bosses</strong>: [[martha]] and [[brodor]] each offer their own, to take or leave.</li></ul>
<h2>Five at most</h2>
<p>With five, Thom still sells, as a swap: choose which of yours to leave behind. A boss's keepsake works the same way. The Stranger stays away.</p>
<p>Some keepsakes are much stronger together: see [[keepsake-combos]].</p>
<div class="table-wrap"><table><tr><th>Keepsake</th><th>In short</th></tr>
<tr><td>[[shield-of-fuckery]]</td><td>Once a fight, the first heart you'd lose is kept</td></tr>
<tr><td>[[velvet-cushion]]</td><td>Once a fight, losing by 1 is a tie</td></tr>
<tr><td>[[trap-card]]</td><td>Once a fight, a tie is their loss</td></tr>
<tr><td>[[gamblers-charm]]</td><td>A last die is thrown twice</td></tr>
<tr><td>[[gilded-die]]</td><td>Pay 5 gold to throw a die again</td></tr>
<tr><td>[[potion-belt]]</td><td>A third shelf slot, and a Healing</td></tr>
<tr><td>[[loaded-die]]</td><td>One die lands 2 or 4, then 4-6</td></tr>
<tr><td>[[loyalty-card]]</td><td>Thom always there; first Thonic free</td></tr>
<tr><td>[[misers-purse]]</td><td>More interest on your purse</td></tr>
<tr><td>[[bottomless-flask]]</td><td>Your first Thonic may refill</td></tr>
<tr><td>[[brens-compass]]</td><td>Rough seas rolled again (sold aboard only)</td></tr>
<tr><td>[[mystery-flavour]]</td><td>Martha's drop: an Elf Bar that never runs out</td></tr>
<tr><td>[[brodors-sunglasses]]</td><td>A boss's drop: a 23 heals</td></tr></table></div>`,
            related: ['thom', 'hooded-stranger', 'keepsake-combos']
        }),
        ks({
            id: 'keepsake-combos', title: 'Keepsakes that work together', aka: 'combos synergy synergies combinations pairs',
            summary: 'Pairs and sets of keepsakes that are stronger together than apart, and one pair that isn\'t.',
            img: icon('keepsakes/luckySeat.webp'),
            body: `
<p>You carry five keepsakes at most, so it pays to pick ones that help each other. These are the pairings that work best.</p>
<h2>Turning close losses into wins</h2>
<div class="combo"><p><strong>[[velvet-cushion]] + [[trap-card]]</strong></p>
<p>The cushion turns a loss by exactly 1 into a tie, and the Trap Card then turns that tie into the opponent's loss. In the same round, your 19 against their 20 costs <em>them</em> a heart. Each works once a fight, so this happens at most once a fight.</p></div>
<h2>Staying alive</h2>
<div class="combo"><p><strong>[[shield-of-fuckery]] + [[ladys-grace]] + [[last-gasp]]</strong></p>
<p>Three separate safety nets, and each catches a heart on its own. Against an ability that takes two hearts at once (the [[divine-smite]] or [[all-in]]), the Shield catches one and the Grace or Last Gasp can catch the other. The Shield comes back every fight; the Grace and Last Gasp are used up.</p></div>
<div class="combo"><p><strong>[[shield-of-fuckery]] + [[velvet-cushion]]</strong></p>
<p>A fight's first lost round usually costs you nothing, and so does a one-point loss. Together they make the early rounds of every fight much safer while you work out the opponent.</p></div>
<h2>More healing</h2>
<div class="combo"><p><strong>[[potion-belt]] + [[bottomless-flask]] + [[loyalty-card]]</strong></p>
<p>The belt gives a third shelf slot and a [[healing]] to start. The flask gives the first Thonic you drink each fight a 1 in 2 chance of refilling, which is best with a Healing. The Loyalty Card keeps Thom at every stop with your first Thonic free, so the shelf never stays empty for long.</p></div>
<h2>Gold into luck</h2>
<div class="combo"><p><strong>[[misers-purse]] + [[gilded-die]]</strong></p>
<p>The purse makes saved gold grow faster, and the Gilded Die spends it: 5 gold to throw a loose die again, as often as you like. A big purse pays for a lot of second chances in a deciding round. Watch out for the [[thief]] while you save.</p></div>
<div class="combo"><p><strong>[[gamblers-charm]] + [[gilded-die]]</strong></p>
<p>Your last die is already thrown twice with the charm. If both throws miss, the Gilded Die can throw it again.</p></div>
<h2>Never dusting, scoring high</h2>
<div class="combo"><p><strong>[[loaded-die]] + [[gamblers-charm]]</strong></p>
<p>The Loaded Die brings you the 2 or 4 you need, and the charm gives a lone last die two chances, where a hand most often fails. Dust becomes rare.</p></div>
<div class="combo"><p><strong>[[loaded-die]] + [[brodors-sunglasses]]</strong></p>
<p>Once your 2 and 4 are kept, the Loaded Die lands only on 4, 5 or 6, so high hands come more often. With the Sunglasses a 23 heals as well as a 24.</p></div>
<h2>At sea</h2>
<div class="combo"><p><strong>[[brens-compass]] + [[ebon-shield]]: not together</strong></p>
<p>The [[ebon-shield|Water of the Ebon Shield]] already keeps the sea off you for a fight, so the Compass does nothing in that fight. Take one or the other.</p></div>`,
            related: ['keepsakes-guide', 'velvet-cushion', 'trap-card', 'shield-of-fuckery', 'gilded-die']
        }),
        ks({
            id: 'shield-of-fuckery', title: 'Shield of Fuckery', aka: 'shield bent copper',
            summary: 'Once a fight, the first heart you would lose is kept.',
            img: icon('keepsakes/bentCopper.webp'),
            facts: [['Works', 'Once a fight']],
            body: `<p>The best keepsake in the game. The first heart you'd lose in each fight, to dust, a low score or an ability, isn't lost: a force-field dome flashes over the table. "Shield protects a life."</p>
<p>It blocks one heart of a two-heart loss, and a heart an ability would steal. It's effectively a fourth heart every fight. Buy it as soon as you can afford it.</p>`,
            related: ['hearts', 'keepsakes-guide']
        }),
        ks({
            id: 'velvet-cushion', title: 'Velvet Cushion',
            summary: 'Once a fight, losing by exactly 1 point becomes a tie instead.',
            img: icon('keepsakes/velvetCushion.webp'),
            facts: [['Works', 'Once a fight']],
            body: `<p>Your 19 against their 20? With the cushion, that round is a tie, and a tie in the Tavern Crawl costs no one a heart. It works the first time it can each fight.</p>`,
            related: ['trap-card']
        }),
        ks({
            id: 'trap-card', title: 'Trap Card', aka: 'lucky seat',
            summary: 'Once a fight, your first tied round counts as safe for you and a loss for the opponent.',
            img: icon('keepsakes/luckySeat.webp'),
            facts: [['Works', 'Once a fight']],
            body: `<p>Ties normally cost no one anything. With the Trap Card, your first tie each fight takes a heart from <em>them</em>. Pairs beautifully with the [[velvet-cushion]], which turns a one-point loss into a tie: see [[keepsake-combos]].</p>`,
            related: ['velvet-cushion']
        }),
        ks({
            id: 'loaded-die', title: 'Loaded Die',
            summary: 'One of your dice lands only on a 2 or a 4 until you\'ve kept both; after that, only on 4, 5 or 6.',
            img: icon('keepsakes/loadedDie.webp'),
            facts: [['Works', 'Always, on your turns']],
            body: `<p>One of your dice is old gold on the table. Until you have kept both your 2 and your 4 it only lands on a 2 or a 4; after that it only lands on 4, 5 or 6. It nearly rules out dust. (When 6s are ruled out, its high faces are 4 and 5.)</p>`,
            related: ['dust']
        }),
        ks({
            id: 'potion-belt', title: 'Potion Belt',
            summary: 'Your shelf holds one more Thonic. Comes with a Healing Thonic.',
            img: icon('keepsakes/potionBelt.webp'),
            facts: [['Gives', 'A third shelf slot and a [[healing]]']],
            body: `<p>Three Thonics or Elf Bars instead of two, and a free Healing to start. If you ever leave the belt behind (swapping it for another keepsake), the Thonic in its slot goes with it.</p>`,
            related: ['thonics-guide', 'healing']
        }),
        ks({
            id: 'loyalty-card', title: 'Thom\'s Loyalty Card',
            summary: 'Thom\'s cart is always one of the spots, and your first Thonic each visit is free.',
            img: icon('keepsakes/loyaltyCard.webp'),
            facts: [['Works', 'Every stop between fights']],
            body: `<p>Thom never misses you again, and your first Thonic each visit costs nothing. Over a long run that's a lot of free Healing.</p>`,
            related: ['thom']
        }),
        ks({
            id: 'misers-purse', title: 'Miser\'s Purse',
            summary: 'Each win pays 1 more gold for every 5 in your purse, on top of the usual interest.',
            img: icon('keepsakes/misersPurse.webp'),
            facts: [['Works', 'Every win']],
            body: `<p>Everyone earns interest: 1 gold per 10 in the purse each win. The Miser's Purse adds another 1 per 5, tripling it. With 100 gold saved, a win pays 10 + 20 extra. It shows as its own line on the fight's summary.</p>`,
            related: ['gold']
        }),
        ks({
            id: 'gamblers-charm', title: 'Gambler\'s Charm',
            summary: 'Your last die left is thrown twice, and you keep the better.',
            img: icon('keepsakes/gamblersCharm.webp'),
            facts: [['Works', 'Every time you throw a single die']],
            body: `<p>Whenever you throw one die alone, it's thrown twice: you get a 2 or 4 you still need if either shows, else the higher (the lower in a cursed round). The other rises as a ghost, and a note over the felt says what it threw ("threw 5 and 2: kept 5").</p>`,
            related: ['keepsakes-guide']
        }),
        ks({
            id: 'bottomless-flask', title: 'Bottomless Flask',
            summary: 'The first Thonic you drink each fight has a 1 in 2 chance of staying on your shelf.',
            img: icon('keepsakes/bottomlessFlask.webp'),
            facts: [['Works', 'Once a fight, half the time']],
            body: `<p>Drink your first Thonic of the fight and, half the time, "your Thonic fills up again". Best with Healing.</p>`,
            related: ['thonics-guide']
        }),
        ks({
            id: 'gilded-die', title: 'Gilded Die',
            summary: 'After a throw, pay 5 gold to throw one loose die again, as often as you like.',
            img: icon('keepsakes/gildedDie.webp'),
            facts: [['Each use', '5 gold']],
            body: `<p>Turn gold into luck. After a throw, tap the Gilded Die on your strip, then tap one loose die: 5 gold, and it's thrown again. As often as your purse allows, every fight.</p>`,
            related: ['gold']
        }),
        ks({
            id: 'brens-compass', title: 'Bren\'s Compass', spoiler: 'ship',
            summary: 'Once a fight, when the sea die brings rough weather, it is rolled again.',
            img: icon('keepsakes/brensCompass.webp'),
            facts: [['Sold', 'Aboard the Salty Swallow only'], ['Works', 'Once a fight']],
            body: `<p>Sold aboard the Salty Swallow only. Once a fight, when the [[sea-die]] lands on anything but calm seas or listing to starboard, it's rolled again. (Not needed under the [[ebon-shield]].)</p>`,
            related: ['sea-die', 'skipper-bren']
        }),
        ks({
            id: 'brodors-sunglasses', title: 'Brodor\'s Sunglasses', spoiler: 'portal',
            summary: 'A finished 23 restores a heart, like a 24.',
            img: icon('keepsakes/brodorsSunglasses.webp'),
            facts: [['From', 'Beating [[brodor]] (take it or leave it)']],
            body: `<p>With these on, a finished 23 wins back a heart just like a [[perfect-24]].</p>`,
            related: ['brodor', 'perfect-24']
        }),

        // ================= BLESSINGS, SONGS, OMENS =================
        bn({
            id: 'ladys-favour', title: 'The Lady\'s Favour',
            summary: 'A blessing from the Shrine: your next fight starts with an extra heart.',
            img: { src: 'art/shrine.webp', kind: 'square' },
            facts: [['From', '[[shrine]]'], ['Lasts', 'The next fight']],
            body: `<p>Light a candle and the Lady may grant her Favour: the next fight starts on 4 hearts instead of 3. It adds to whatever that fight starts on, so it softens the [[hooded-stranger]]'s price.</p>`,
            related: ['shrine', 'ladys-grace']
        }),
        bn({
            id: 'ladys-grace', title: 'The Lady\'s Grace',
            summary: 'A blessing from the Shrine: the next time you\'d lose a heart to dust, she saves you.',
            img: icon('keepsakes/ladysGrace.webp'),
            facts: [['From', '[[shrine]]'], ['Lasts', 'Until used']],
            body: `<p>The Lady's other blessing waits on your strip until it's needed, fight after fight: the next dust that would cost you a heart doesn't. Her moment rises like a Thonic, with sparkles: "♥ saved".</p>`,
            related: ['shrine', 'dust']
        }),
        bn({
            id: 'cutting-words', title: 'Cutting Words', spoiler: 'portal',
            summary: 'The Bard\'s song: your opponent\'s first hand that counts next fight scores 3 less.',
            img: icon('keepsakes/cuttingWords.webp'),
            facts: [['From', '[[bard]]'], ['Lasts', 'The next fight, once']],
            body: `<p>The Bard mocks your next opponent in song. Their first valid hand of the fight scores 3 less ("20 → 17"). Not in a cursed round.</p>`,
            related: ['bard', 'inspiring-song']
        }),
        bn({
            id: 'inspiring-song', title: 'Inspiring Song', spoiler: 'portal',
            summary: 'The Bard\'s song: your first throw of the next fight can be thrown again.',
            img: icon('keepsakes/inspiringSong.webp'),
            facts: [['From', '[[bard]]'], ['Lasts', 'Your first throw of the next fight']],
            body: `<p>Right after your first throw of the fight, before you keep anything, the 🎶 on your strip lights up. Tap it, then <em>Throw again</em>, and every die in play is thrown again, once. Don't like the throw? Sing.</p>`,
            related: ['bard', 'cutting-words']
        }),
        bn({
            id: 'sworn-to-kram', title: 'Sworn to Kram', spoiler: 'portal',
            summary: 'Kram\'s oath: your dice never land on 1 for your next two fights.',
            img: icon('keepsakes/kram.webp'),
            facts: [['From', '[[cult-of-kram]]'], ['Lasts', 'Two fights']],
            body: `<p>Swear fealty and Kram's emblem 🔱 sits on your strip: no 1s on your dice for two fights. And Kram has enemies; swearing to him may be remembered further on.</p>`,
            related: ['cult-of-kram', 'klarg']
        }),
        bn({
            id: 'notaro-red', title: 'Notaro Red', spoiler: 'ship',
            summary: 'Jorvash\'s refreshment: your first hand that counts next fight scores 2 more.',
            img: icon('keepsakes/notaroRed.webp'),
            facts: [['From', '[[jorvash]]'], ['Lasts', 'The next fight, once']],
            body: `<p>A glass of red. Your first valid hand of the next fight scores 2 more, up to 24.</p>`,
            related: ['jorvash', 'ebon-shield']
        }),
        bn({
            id: 'ebon-shield', title: 'Water of the Ebon Shield', spoiler: 'ship',
            summary: 'Jorvash\'s refreshment: the sea die can\'t touch you next fight.',
            img: icon('keepsakes/ebonShield.webp'),
            facts: [['From', '[[jorvash]]'], ['Lasts', 'The next fight']],
            body: `<p>For the next fight the sea leaves you alone: your throws never list, no squall makes you keep two, no rogue wave takes a die, becalmed seas don't limit your throws, and you see through fog (though your opponent still can't see your hand in it). Your opponent still suffers the weather.</p>
<blockquote>Your Ebon Shield holds: you are unaffected in this fight.</blockquote>`,
            related: ['jorvash', 'sea-die']
        }),
        bn({
            id: 'fair-winds', title: 'Fair Winds', spoiler: 'ship',
            summary: 'A good omen: on your first throw of each round next fight, your 1s roll again.',
            img: icon('keepsakes/fairWinds.webp'), facts: [['From', '[[yvesil]]'], ['Omen', 'Good']],
            body: `<p>Every round of the next fight, your opening throw's 1s are thrown again.</p>`, related: ['yvesil', 'following-sea']
        }),
        bn({
            id: 'following-sea', title: 'Following Sea', spoiler: 'ship',
            summary: 'A good omen: your first dust next fight scores its dice as they lie instead.',
            img: icon('keepsakes/followingSea.webp'), facts: [['From', '[[yvesil]]'], ['Omen', 'Good']],
            body: `<p>Like a free [[steady]]: the first dust hand of your next fight is scored as it lies.</p>`, related: ['yvesil', 'steady']
        }),
        bn({
            id: 'albatross', title: 'The Albatross', spoiler: 'ship',
            summary: 'A bad omen: on your first throw of each round next fight, your 6s roll again.',
            img: icon('keepsakes/albatross.webp'), facts: [['From', '[[yvesil]]'], ['Omen', 'Bad']],
            body: `<p>Your opening throw each round loses its 6s: they're thrown again.</p>`, related: ['yvesil', 'black-spot']
        }),
        bn({
            id: 'black-spot', title: 'The Black Spot', spoiler: 'ship',
            summary: 'A bad omen: all your hands next fight score 1 less.',
            img: icon('keepsakes/blackSpot.webp'), facts: [['From', '[[yvesil]]'], ['Omen', 'Bad']],
            body: `<p>Every hand you finish in the next fight scores one less. Ties become losses; play a little higher.</p>`, related: ['yvesil', 'albatross']
        }),
        bn({
            id: 'hot-tub-surges', title: 'Hot tub surges', aka: 'wild magic',
            summary: 'The six things a soak in the Wild Magic Hot Tub can do to you.',
            img: { src: 'art/hot-tub.webp', kind: 'wide' },
            body: `<p>A soak in the [[hot-tub]] picks one surge at random. Four of them bless one of your dice for the next fight (it shows aqua on the table); two are bad. Three in four soaks turn out well.</p>
<table><tr><th>Surge</th><th>Next fight</th><th>Chance</th></tr>
<tr><td>[[bubbly-die]]</td><td>One die never rolls a 1</td><td>25%</td></tr>
<tr><td>[[double-bubble]]</td><td>One die rolls twice, keeps the better</td><td>25%</td></tr>
<tr><td>[[lucky-splash]]</td><td>One die only rolls 4, 5 or 6</td><td>25%</td></tr>
<tr><td>[[scalding-die]]</td><td>One die always lands on 6</td><td>8%</td></tr>
<tr><td>[[soggy-die]]</td><td>One die never rolls a 6</td><td>8%</td></tr>
<tr><td>[[pruney-fingers]]</td><td>A heart short</td><td>8%</td></tr></table>`,
            list: ['bubbly-die', 'double-bubble', 'lucky-splash', 'scalding-die', 'soggy-die', 'pruney-fingers']
        }),
        bn({ id: 'bubbly-die', title: 'Bubbly Die', summary: 'Hot tub surge: one of your dice never rolls a 1 next fight.', glyph: '🫧', facts: [['From', '[[hot-tub]]'], ['Good', 'Yes']], body: `<p>The Wild Magic die can't land on a 1. A small, steady boost.</p>`, related: ['hot-tub-surges'] }),
        bn({ id: 'double-bubble', title: 'Double Bubble', summary: 'Hot tub surge: one of your dice rolls twice and keeps the better next fight.', glyph: '🫧', facts: [['From', '[[hot-tub]]'], ['Good', 'Yes']], body: `<p>The Wild Magic die is rolled twice every throw; you get a 2 or 4 you need, else the higher (the lower in a cursed round). The losing roll rises as a ghost die.</p>`, related: ['hot-tub-surges'] }),
        bn({ id: 'lucky-splash', title: 'Lucky Splash', summary: 'Hot tub surge: one of your dice only rolls 4, 5 or 6 next fight.', glyph: '💦', facts: [['From', '[[hot-tub]]'], ['Good', 'Yes']], body: `<p>The Wild Magic die only lands high: a 4 for your ticket, or a 5 or 6 to score.</p>`, related: ['hot-tub-surges'] }),
        bn({ id: 'scalding-die', title: 'Scalding Die', summary: 'Hot tub surge: one of your dice always lands on a 6 next fight.', glyph: '♨️', facts: [['From', '[[hot-tub]]'], ['Good', 'Very']], body: `<p>The rare jackpot: the Wild Magic die is a guaranteed 6, every throw.</p>`, related: ['hot-tub-surges'] }),
        bn({ id: 'soggy-die', title: 'Soggy Die', summary: 'Hot tub surge: one of your dice never rolls a 6 next fight.', glyph: '💧', facts: [['From', '[[hot-tub]]'], ['Good', 'No']], body: `<p>*glorp*. The Wild Magic die can't land on 6. Use it for your 2 or 4.</p>`, related: ['hot-tub-surges'] }),
        bn({ id: 'pruney-fingers', title: 'Pruney Fingers', summary: 'Hot tub surge: you start the next fight a heart short.', glyph: '🫠', facts: [['From', '[[hot-tub]]'], ['Good', 'No']], body: `<p>You stayed in too long. The next fight starts on 2 hearts. A [[healing]] or the [[ladys-favour]] makes up for it.</p>`, related: ['hot-tub-surges'] })
    ]);
})();
