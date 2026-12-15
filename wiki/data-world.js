// The people between fights, the sea, and the extras (start screen, sound, the film, installing, legends, glossary).
(function () {
    const bust = src => ({ src: 'art/' + src, kind: 'bust' });
    const sp = o => Object.assign({ cat: 'between' }, o);
    const sea = o => Object.assign({ cat: 'sea', spoiler: 'ship' }, o);
    const ex = o => Object.assign({ cat: 'extras' }, o);

    window.WIKI = (window.WIKI || []).concat([
        // ================= BETWEEN FIGHTS: SPOTS =================
        sp({
            id: 'thom', title: 'Thom', aka: 'thom\'s thonics shop cart',
            summary: '"Vim, vigour, vitality!" The travelling potion-seller, with Thonics on his cart and keepsakes on his back shelf.',
            img: bust('thom.webp'),
            facts: [['A spot at', 'Every place (aboard, as a stowaway)'], ['Sells', '[[thonics-guide|Thonics]] and [[keepsakes-guide|keepsakes]]'], ['Always there', 'After Frak; with the [[loyalty-card]]']],
            body: `
<p>Thom greets you "Vim, vigour, vitality!" on your first visit of a run, and "What ya havin'?" after that. His cart has three Thonics: a [[healing]] every time, and two others at random. On his <strong>back shelf</strong> sit two keepsakes you don't own yet.</p>
<ul><li>Tap a bottle to buy it; with a full shelf you'll be asked which bottle to swap.</li>
<li>The 👁 <em>Items</em> button sets his scene aside to show your strip, so you can check what you're carrying.</li>
<li>With five keepsakes, his back shelf sells as a swap.</li>
<li>Thom's cart is always one of the two spots after you beat Frak, and at least once early at the Yawning Portal.</li></ul>
<h2>Aboard</h2>
<p>Thom stows away on the Salty Swallow, with a line for each fight:</p>
<blockquote>Vim, vigour, vitality! ...and keep your voice down. I'm not on the manifest.</blockquote>
<blockquote>There's my number one customer!</blockquote>
<blockquote>You're putting my kid through Dwemercore!</blockquote>`,
            related: ['thonics-guide', 'keepsakes-guide', 'prices', 'loyalty-card']
        }),
        sp({
            id: 'shrine', title: 'The Shrine to the Lady', aka: 'shrine candle lady blessing',
            summary: 'Light a candle for the Lady, goddess of sailors, and receive a blessing.',
            img: { src: 'art/shrine.webp', kind: 'square' },
            facts: [['A spot at', 'Every place'], ['A candle', '10 (rising)'], ['Blessings', '[[ladys-favour]] or [[ladys-grace]]']],
            body: `<p>Candles for the Lady, who keeps sailors safe. Light one and she grants a blessing at random: her <strong>Favour</strong> (an extra heart for your next fight) or her <strong>Grace</strong> (the next time you'd lose a heart to dust, she saves you). She doesn't speak.</p>
<p>Aboard the Salty Swallow her statue stands below decks.</p>
{{img:art/shrine-ship.webp|The Lady's shrine aboard the Salty Swallow.}}`,
            related: ['ladys-favour', 'ladys-grace']
        }),
        sp({
            id: 'hot-tub', title: 'Wild Magic Hot Tub', aka: 'soak',
            summary: 'Bubbling, glowing, faintly humming. Soak at your own risk.',
            img: { src: 'art/hot-tub.webp', kind: 'wide' },
            facts: [['A spot at', '[[ghoul-and-gourd]] only'], ['A soak', '5 (rising)'], ['Good outcome', '3 in 4']],
            body: `<blockquote>Climb in, and the wild magic surges: most likely one of your dice is blessed for the next fight. Most likely.</blockquote>
<p>A soak picks one of six [[hot-tub-surges|surges]]. A good one gets "*bubble bubble* ✨"; a bad one, "*glorp*". On average a soak helps, and it's cheap.</p>`,
            related: ['hot-tub-surges']
        }),
        sp({
            id: 'johnny-elf-bar', title: 'Johnny Elf Bar', aka: 'elf kid urchin',
            summary: '"Psst! Wanna touch the sky?" One of Frak\'s street urchins, selling magic vapes.',
            img: bust('elf-kid.webp'),
            facts: [['A spot at', '[[ghoul-and-gourd]], [[yawning-portal]]'], ['Sells', '[[elf-bars-guide|Elf Bars]]']],
            body: `<p>Johnny sells the four [[elf-bars-guide|Elf Bars]]: [[purple-haze]], [[cotton-candy-cloud]], [[lemon-levitation]] and [[watermelon-hindsight]]. Each sits on your shelf with three puffs, one a fight. "Nice one! You'll be back." He stays ashore when the ship sails.</p>`,
            related: ['elf-bars-guide', 'frak']
        }),
        sp({
            id: 'bard', title: 'The Bard', spoiler: 'portal',
            summary: '"A song for your next fight, friend?" The Yawning Portal\'s minstrel.',
            img: bust('bard.webp'),
            facts: [['A spot at', '[[yawning-portal]] only'], ['A song', '12 (rising)'], ['Songs', '[[cutting-words]], [[inspiring-song]]']],
            body: `<p>Pay the Bard, and one of two songs goes with you to your next fight: [[cutting-words]] (your opponent's first valid hand scores 3 less) or [[inspiring-song]] (throw your first throw of the fight again). "Go! Let them hear it!"</p>`,
            related: ['cutting-words', 'inspiring-song']
        }),
        sp({
            id: 'yvesil', title: 'Yvesil', spoiler: 'ship',
            summary: 'Oracle of the Salty Swallow. "Shall I read your next fight?"',
            img: bust('yvesil.webp'),
            facts: [['A spot at', '[[salty-swallow]]'], ['An omen', '16 (rising)'], ['Good omens', 'About 2 in 3']],
            body: `<p>A half-orc druid of the sea, her staff glowing. Cross her palm and she reads your next fight. It may not be what you want to hear: "The sea smiles on you." or "Ah. I am sorry."</p>
<table><tr><th>Omen</th><th></th><th>Next fight</th></tr>
<tr><td>[[fair-winds]]</td><td>good</td><td>Your 1s roll again on each round's first throw</td></tr>
<tr><td>[[following-sea]]</td><td>good</td><td>Your first dust scores as it lies</td></tr>
<tr><td>[[albatross]]</td><td>bad</td><td>Your 6s roll again on each round's first throw</td></tr>
<tr><td>[[black-spot]]</td><td>bad</td><td>Every hand scores 1 less</td></tr></table>`,
            related: ['jorvash', 'fair-winds']
        }),
        sp({
            id: 'jorvash', title: 'Jorvash', spoiler: 'ship',
            summary: 'Manservant of the Salty Swallow. "Something to fortify you?"',
            img: bust('jorvash.webp'),
            facts: [['A spot at', '[[salty-swallow]]'], ['A refreshment', '16 (rising)'], ['Serves', '[[notaro-red]], [[ebon-shield]]']],
            body: `<p>An old, upper-class manservant who knows a thing or two about [[aed|a certain sorcerer]]. He offers one of two refreshments for your next fight: [[notaro-red]] (your first valid hand scores 2 more) or the [[ebon-shield|Water of the Ebon Shield]] (the sea can't touch you). "Very good."</p>`,
            related: ['notaro-red', 'ebon-shield']
        }),
        sp({
            id: 'skipper-bren', title: 'Skipper Bren', spoiler: 'ship', aka: 'bren',
            summary: 'Master of the Salty Swallow, who meets you on the quay.',
            img: bust('bren.webp'),
            facts: [['Where', 'The quay, before the ship sails'], ['Keepsake', '[[brens-compass]]']],
            body: `<blockquote>I suppose you'd be the one causing all the trouble? Word has reached our ears of your skill.</blockquote>
<blockquote>Welcome aboard the Salty Swallow. Out there, we'll make an honest player of you.</blockquote>
<p>Bren explains the [[sea-die]] before you <em>Climb aboard</em>. Then the bell rings twice, the lines are cast off, and the Salty Swallow sets sail.</p>`,
            related: ['salty-swallow', 'sea-die']
        }),

        // ================= BETWEEN FIGHTS: EVENTS =================
        sp({
            id: 'thief', title: 'The thief', aka: 'pickpocket stop thief',
            summary: '"Finders keepers!" A hand in your purse. Roll a 4 or more to spot them.',
            img: bust('pickpocket.webp'),
            facts: [['Where', 'Ashore, between fights'], ['How often', 'About 1 walk in 4'], ['Never', 'Before Danhausen is beaten; aboard'], ['At most', 'Twice in a place'], ['Catch', 'Roll 4, 5 or 6']],
            body: `<p>The thief is making off with half your purse. Roll one die: a 4, 5 or 6 and you spot them ("Alright, alright! Have it back!"); anything lower and they slip away with it ("Too slow!").</p>
<div class="note"><strong>Tip:</strong> a big purse is a big target. Spend gold you don't need before the walk, and remember that interest rewards saving: it's a balance.</div>`,
            related: ['gold', 'between-fights']
        }),
        sp({
            id: 'hooded-stranger', title: 'The Hooded Stranger', aka: 'stranger',
            summary: '"I have something for you… for a price." A keepsake, paid for with a heart.',
            img: bust('stranger.webp'),
            facts: [['Where', 'Ashore, between fights'], ['How often', '1 walk in 5 (when no thief)'], ['Offers', 'One of two keepsakes'], ['Price', 'The next fight on 2 hearts']],
            body: `<p>The Stranger shows you two keepsakes you don't have. Take one and you start your next fight a heart short ("A fine choice. Mind your heart."), or turn him down ("Another time, then."). He doesn't come when your pockets are full.</p>
<p>A [[ladys-favour]] makes up the lost heart. A free [[shield-of-fuckery]] is worth a heart in one fight.</p>`,
            related: ['keepsakes-guide']
        }),
        sp({
            id: 'darren', title: 'Darren Snakehands', aka: 'barman snakes',
            summary: '"Whoa! Mind the snakes!" The Ghoul and Gourd\'s barman, whose arms are snakes.',
            img: bust('darren.webp'),
            facts: [['Where', '[[ghoul-and-gourd]]'], ['How often', 'About 15% of walks with no thief or stranger']],
            body: `<p>Darren's snake-arms knock into you. Roll one die:</p>
<table><tr><th>Roll</th><th>What happens</th></tr>
<tr><td>{{dice:1}} {{dice:2}}</td><td>A Thonic on your shelf smashes. "Oops. That one was yours…" (An empty shelf: you pay 2 for the glass.)</td></tr>
<tr><td>{{dice:3}} {{dice:4}}</td><td>"Sorry, friend. Have this on the house." A free Thonic.</td></tr>
<tr><td>{{dice:5}} {{dice:6}}</td><td>"The lads caught the lot! Here, for your trouble." A Thonic and 5 gold. (A full shelf: 3 gold instead.)</td></tr></table>`,
            related: ['thonics-guide']
        }),
        sp({
            id: 'cult-of-kram', title: 'The Cult of Kram', spoiler: 'portal', aka: 'kram',
            summary: '"Swear fealty to Kram, and no ugly 1 shall trouble you." Kram abhors all ugly things.',
            img: bust('kram.webp'),
            facts: [['Where', '[[yawning-portal]]'], ['How often', 'About 15% of walks with no thief or stranger'], ['Offer', '[[sworn-to-kram]]']],
            body: `<p>Two hooded cultists step out of the crowd. Swear fealty (it's free) and your dice never land on 1 for your next two fights, but while you wear Kram's emblem every price is 10% higher. Refuse, and "Kram will remember this."</p>
<p>Kram's sign turns up again, much later.</p>`,
            related: ['sworn-to-kram', 'klarg']
        }),

        // ================= THE SEA =================
        sea({
            id: 'sea-die', title: 'The sea die and its dial', aka: 'weather',
            summary: 'Aboard the Salty Swallow, from each fight\'s second round, the sea die sets the round\'s weather.',
            img: { src: 'art/sea-dial.webp', kind: 'wide' }, caption: 'The sea die\'s dial: each face\'s sector tinted by what it brings.',
            body: `
<p>A fight's first round aboard is always calm. From the second round on, each round begins with a roll of the <strong>sea die</strong>. It tumbles in, the needle of the dial swings past each sector and clunks onto its face, and that face's weather holds for the round, for <strong>both</strong> sides.</p>
{{seadie|The sea die's six faces.}}
<ul><li>A <strong>1</strong> is always [[listing|listing to port]]; a <strong>6</strong> always [[listing|listing to starboard]].</li>
<li>Faces 2 to 5 depend on whose leg of the voyage it is: [[calm-seas|calm]], or a storm. See [[sea-dials]].</li></ul>
<p>When the sea changes, a wave breaks across the screen and the whole page heaves toward the low side. When it holds, "The sea holds". The plaque under Roll always shows the sea; tap it for the dial and what each face means on this leg.</p>
<p>[[brens-compass]] rolls rough weather again once a fight; the [[ebon-shield]] keeps the sea off you for a whole fight.</p>`,
            list: ['calm-seas', 'listing', 'heavy-seas', 'squall', 'fog-bank', 'becalmed', 'sea-dials']
        }),
        sea({ id: 'calm-seas', title: 'Calm seas', summary: 'A steady deck: the dice land true.', glyph: '⛵', body: `<p>No effect. "The sea calms." Every fight's first round aboard is calm.</p>`, related: ['sea-die'] }),
        sea({
            id: 'listing', title: 'Listing to port and starboard', aka: 'heeling port starboard',
            summary: 'The ship leans: every die thrown lands one higher (starboard) or one lower (port).',
            glyph: '⚓',
            body: `<table><tr><th>Sea</th><th>Effect</th><th>Means</th></tr>
<tr><td><strong>Listing to starboard</strong> (sea die 6)</td><td>Every die lands one higher</td><td>No 1s; 6s twice as likely</td></tr>
<tr><td><strong>Listing to port</strong> (sea die 1)</td><td>Every die lands one lower</td><td>No 6s; no 24 this round</td></tr></table>
<p>Both sides alike, and the dice drift to the low side as they land. A 2 and a 4 are as likely as ever, so dust is no more likely; scores just move (about 22 on average to starboard, 16 to port). The [[loaded-die]] keeps its magic, and Kram's oath still bans 1s.</p>`,
            related: ['sea-die']
        }),
        sea({
            id: 'heavy-seas', title: 'Heavy seas: the Rogue wave', aka: 'rogue wave',
            summary: 'After the first throw, a rogue wave takes one loose die over the rail.',
            glyph: '🌊',
            body: `<p>Once a hand, as its second throw is made, a wave breaks across the deck and one loose die, at random, rides the crest over the rail. It never takes a last loose die. The hand ends on five dice: the best score is 18. Both sides.</p>
<p>Keep your 2 and 4 early in heavy seas: you have one fewer die to find them with.</p>`,
            related: ['sea-die', 'sea-dials']
        }),
        sea({
            id: 'squall', title: 'Squall', summary: 'Rain and wind: keep two dice from every throw.', glyph: '🌧️',
            body: `<p>Heavy, slanting rain over the table and the wind howling. Every hand must keep <strong>two</strong> dice from each throw (or all of them, if only one was thrown). The Roll button says "Keep 2 dice" or "Keep 1 more". Both sides.</p>
<p>Hands get shorter: three throws at most. Take needed 2s and 4s at once.</p>`,
            related: ['sea-die', 'sea-dials']
        }),
        sea({
            id: 'fog-bank', title: 'Fog bank', summary: 'Neither side sees the other\'s hand until both have finished.', glyph: '🌫️',
            body: `<p>The foghorn sounds and banks of mist drift over the table. Your opponent's dice land hidden and stay hidden until both hands are done; their score shows as "?". They can't see your score either, so they play for their best. Moments that would give a hand away wait until the round's end.</p>
<p>Play for a solid score rather than to a target.</p>`,
            related: ['sea-die', 'sea-dials']
        }),
        sea({
            id: 'becalmed', title: 'Becalmed', summary: 'The sails hang slack: three throws, then the dice stay as they lie.', glyph: '🪶',
            body: `<p>A hand gets only three throws. Whatever dice the third throw leaves are kept as they land. The hint under Roll counts down: "Becalmed: 2 throws left". Both sides.</p>
<p>With three throws, getting a 2 and a 4 is harder (about 87% of hands make it, against 96% normally): grab them as soon as they show.</p>`,
            related: ['sea-die', 'rokr']
        }),
        sea({
            id: 'sea-dials', title: 'Each leg\'s dial', aka: 'voyage legs',
            summary: 'What faces 2 to 5 of the sea die bring on each leg of the voyage.',
            img: { src: 'art/sea-die.webp', kind: 'wide' },
            body: `<p>Face 1 is always listing to port and face 6 always listing to starboard. In between:</p>
<div class="table-wrap"><table><tr><th>Leg</th><th>2</th><th>3</th><th>4</th><th>5</th></tr>
<tr><td>[[klarg]]</td><td>calm</td><td>calm</td><td>calm</td><td>calm</td></tr>
<tr><td>[[rokr]]</td><td>[[becalmed]]</td><td>[[becalmed]]</td><td>calm</td><td>calm</td></tr>
<tr><td>[[aed]]</td><td>calm</td><td>[[squall]]</td><td>calm</td><td>calm</td></tr>
<tr><td>[[the-hangman]]</td><td>[[squall]]</td><td>[[heavy-seas]]</td><td>[[fog-bank]]</td><td>calm</td></tr>
<tr><td>[[jaguar]], talking</td><td>calm</td><td>calm</td><td>[[fog-bank]]</td><td>[[fog-bank]]</td></tr>
<tr><td>[[jaguar]], cloaked</td><td>[[squall]]</td><td>[[squall]]</td><td>[[heavy-seas]]</td><td>[[heavy-seas]]</td></tr>
<tr><td>[[jaguar]], all in</td><td>[[heavy-seas]]</td><td>[[heavy-seas]]</td><td>[[heavy-seas]]</td><td>[[heavy-seas]]</td></tr></table></div>`,
            related: ['sea-die']
        }),

        // ================= EXTRAS =================
        ex({
            id: 'start-screen', title: 'The start screen',
            summary: 'Two doors: the Tavern Crawl, and Play with friends.',
            img: { src: 'art/logo-celebration.webp', kind: 'wide' },
            body: `
<ul>
<li><strong>Your name</strong>: typed once, then shown as "Playing as ... ✎". Use the same name everywhere: the leaderboard, the league, who you've met and your dice sets all follow it.</li>
<li><strong>Tavern Crawl</strong>: the painting of the three places is the button. It reads <em>Play</em>, or <em>Continue</em> when a crawl is saved.</li>
<li><strong>Play with friends</strong>: your token, your dice, Start a table (with hearts each), or a code and Join.</li>
<li><strong>🏆 Legends</strong>: the [[hall-of-legends]].</li>
<li><strong>The intro</strong>: watch it, and choose whether it plays before a crawl. See [[intro-film]].</li>
<li>On an upright phone, <em>Options</em> holds the intro switch and <em>Forget the saved crawl</em>.</li>
</ul>
<p>Tap the die above the title to throw it.</p>`,
            related: ['play-with-friends', 'tavern-crawl', 'hall-of-legends']
        }),
        ex({
            id: 'hall-of-legends', title: 'The Hall of Legends', aka: 'leaderboard legends',
            summary: 'The crawl\'s leaderboard and the leagues, behind the brass 🏆 plaque.',
            glyph: '🏆',
            body: `
<p>Tap the brass <strong>🏆 Legends</strong> plaque on the start screen (or the 🏆 in the header).</p>
<h2>The Tavern Crawl board</h2>
<ul><li>Each name's best run, in [[points]].</li>
<li>From two runs, their average ("avg") too.</li>
<li>Under each name: a crown for every crawl won, or the furthest opponent reached; and their <strong>nemesis</strong>, the opponent who has ended most of their crawls.</li>
<li>No spoilers: opponents you haven't reached yourself show as "[Redacted]".</li></ul>
<h2>Leagues</h2>
<p>The [[jugs-league|JUGS league]]: wins and games at table JUGS.</p>`,
            related: ['points', 'jugs-league']
        }),
        ex({
            id: 'sound-and-music', title: 'Sound and music',
            summary: 'Music and game sounds switch on and off separately.',
            glyph: '🎵',
            body: `
<p>Two switches in the header (on a phone, in the ☰ menu): <strong>Music</strong> (the tunes and the tavern's crowd) and <strong>Game sounds</strong> (dice, coins, abilities). Your device remembers them.</p>
<p>Browsers play nothing until you tap the page, so a "♪ Tap for music" note may show in the corner until you do.</p>
<p>Each place has its own music, the bosses have themes of their own, and the scenes between fights each have theirs: Thom's cart, the hot tub, the Shrine. The dice are made from the throw itself: every knock you hear is a die hitting the felt or another die.</p>`,
            related: ['controls']
        }),
        ex({
            id: 'intro-film', title: 'The intro film',
            summary: 'About thirty seconds of rain, lantern light and a die landing on a 6, before your first crawl.',
            img: { src: 'art/intro/door.webp', kind: 'wide' },
            body: `<p>A die thrown into a pool of light, a rainy town at night, the Yawning Portal, a ship, the table, and a tavern door flooding the screen with light. It plays before a Tavern Crawl while the start screen's intro switch is on (on by default until you've seen it). <em>Watch the intro</em> plays it any time. Skip (or Esc) any time.</p>
{{img:art/intro/town.webp|The town in the rain.}}`,
            related: ['start-screen', 'trailer']
        }),
        ex({
            id: 'trailer', title: 'The trailer',
            summary: 'A 45-second trailer for 2, 4, 24, made inside the game.',
            img: { src: 'art/trailer/old-table.webp', kind: 'wide' }, caption: 'The original game, as the trailer opens.',
            body: `<p>Open <a href="/next/?trailer">/next/?trailer</a> and tap. It opens on the original version of the game in an old phone ("The original game was fine... But it was time to rebuild the tavern."), then the new table, the rivals in silhouette, the places, the people between fights, one last throw, and the title.</p>`,
            related: ['intro-film']
        }),
        ex({
            id: 'install-app', title: 'Installing the game', aka: 'app home screen pwa',
            summary: 'Put 2, 4, 24 on your phone\'s home screen like an app.',
            glyph: '📲',
            body: `
<h2>Android (Chrome)</h2>
<ol><li>Open the game.</li><li>Tap the ⋮ menu.</li><li>Tap <strong>Install app</strong> (or <em>Add to Home screen</em>).</li></ol>
<h2>iPhone and iPad (Safari)</h2>
<ol><li>Open the game in Safari.</li><li>Tap the Share button.</li><li>Tap <strong>Add to Home Screen</strong>.</li></ol>
<p>It opens full screen from its icon. It still needs a connection: the dice are thrown on the server.</p>`,
            related: ['start-screen']
        }),
        ex({
            id: 'classic-game', title: 'The classic game',
            summary: 'The original flat version of 2, 4, 24 still lives at /classic.',
            img: { src: 'art/trailer/old-start.webp', kind: 'wide' },
            body: `<p>Before the 3D tavern there was a single page. It's still at <a href="/classic">/classic</a>, playing the same rules. Its Tavern Crawl walks straight from fight to fight, without the spots between them.</p>`,
            related: ['trailer']
        }),
        ex({
            id: 'fair-dice', title: 'Fair dice',
            summary: 'Every throw is decided by the server, and everyone sees the same tumble.',
            glyph: '🎲',
            body: `<p>Dice are rolled on the game's server with a cryptographic random number generator, not on your phone, and every action is checked there. Your phone then plays a physics simulation of the throw, seeded so every screen at the table sees the identical tumble, and the dice come to rest on the server's numbers. Nobody can cheat by changing their browser.</p>`,
            related: ['how-to-play']
        }),
        ex({
            id: 'glossary', title: 'Glossary',
            summary: 'The game\'s words, in one place.',
            glyph: '📖',
            body: `<table>
<tr><th>Word</th><th>Meaning</th></tr>
<tr><td>Ability</td><td>An opponent's trick. See [[opponent-abilities]].</td></tr>
<tr><td>Boss</td><td>The last opponent of a place: [[martha]], [[brodor]], [[jaguar]].</td></tr>
<tr><td>Crawl</td><td>The [[tavern-crawl|Tavern Crawl]], or one run of it.</td></tr>
<tr><td>Cursed round</td><td>A round of [[you-are-cursed]]: lowest valid score wins.</td></tr>
<tr><td>Dust</td><td>A hand without a 2 and a 4. Loses a heart. See [[dust]].</td></tr>
<tr><td>Elf Bar</td><td>A magic vape: three puffs, one a fight. See [[elf-bars-guide]].</td></tr>
<tr><td>Hand</td><td>Your six kept dice for the round.</td></tr>
<tr><td>Heart</td><td>A life. See [[hearts]].</td></tr>
<tr><td>Keep</td><td>To tap a die onto the slot rail.</td></tr>
<tr><td>Keepsake</td><td>A lasting item; five at most. See [[keepsakes-guide]].</td></tr>
<tr><td>Perfect 24</td><td>2, 4 and four 6s. Heals. See [[perfect-24]].</td></tr>
<tr><td>Plaque</td><td>The slim line under the Roll button saying what's in force this round.</td></tr>
<tr><td>Purse</td><td>Your gold. See [[gold]].</td></tr>
<tr><td>Score to beat</td><td>The best score so far this round, shown when you play second.</td></tr>
<tr><td>Sea die</td><td>The ship's weather die. See [[sea-die]].</td></tr>
<tr><td>Shelf</td><td>Where Thonics and Elf Bars wait: two slots.</td></tr>
<tr><td>Slot rail</td><td>The wooden rail in front of the tray where kept dice sit.</td></tr>
<tr><td>Spot</td><td>A place to visit between fights. See [[between-fights]].</td></tr>
<tr><td>Strip</td><td>Your purse, shelf and keepsakes beside your chip. Tap anything on it.</td></tr>
<tr><td>Sudden death</td><td>A tie-break at a friends' table. See [[sudden-death]].</td></tr>
<tr><td>Thonic</td><td>One of Thom's potions. See [[thonics-guide]].</td></tr>
<tr><td>✦</td><td>One use of an opponent's ability; dark once spent.</td></tr>
</table>`
        })
    ]);
})();
