// End-to-end tests: a real server on a random port, driven by socket.io clients.
process.env.GAME_TIME_SCALE = '0.01';
process.env.LEADERBOARD_READONLY = '1';

const test = require('node:test');
const assert = require('node:assert/strict');
const { io: connect } = require('socket.io-client');
const Rules = require('../shared/rules');
const server = require('../server');
const Strategy = require('../shared/strategy');
const BALANCE = require('../shared/balance');
// The player's full hearts against the next opponent (Frak, after McGrath's table, is on 2).
const heartsAt = index => BALANCE.fightHearts[server.TAVERN_ENCOUNTERS[index].id] || BALANCE.playerHearts;
const PRICE = BALANCE.thonicPrices;

let url;
const clients = [];

test.before(async () => {
    const http = await server.start(0);
    url = `http://localhost:${http.address().port}`;
});

test.after(() => {
    clients.forEach(c => c.disconnect());
    server.io.close();
});

function join(name, roomCode, extra = {}) {
    return new Promise(resolve => {
        const socket = connect(url, { transports: ['websocket'], forceNew: true });
        clients.push(socket);
        socket.on('connect', () => {
            socket.emit('joinTavern', { name, roomCode, avatar: 'Devil', token: `${name}-${Math.random()}`, startingLives: 3, ...extra });
            resolve(socket);
        });
    });
}

function waitFor(socket, event, predicate = () => true, timeoutMs = 3000) {
    return new Promise((resolve, reject) => {
        const timer = setTimeout(() => { socket.off(event, handler); reject(new Error(`timed out waiting for ${event}`)); }, timeoutMs);
        function handler(data) {
            if (!predicate(data)) return;
            clearTimeout(timer);
            socket.off(event, handler);
            resolve(data);
        }
        socket.on(event, handler);
    });
}

const sleep = ms => new Promise(r => setTimeout(r, ms));

// Plays this socket's turns automatically using the bot's strategy.
function autoPlay(socket, onShop = null) {
    const act = turn => {
        if (!turn || turn.playerId !== socket.id) return;
        if (turn.finalized) socket.emit('endTurn');
        else if (!turn.hasRolled) socket.emit('rollDice');
        else {
            // (Rokr's star-bound dice can't be kept: keep from the rest, or roll again if all are bound.)
            const bound = id => turn.dice.some(d => d.id === id && d.bound);
            let keep = Rules.planBotLocks(turn, 'molar').filter(id => !bound(id));
            const free = turn.dice.filter(d => d.status === Rules.STATUS.ACTIVE && !d.bound);
            if (!keep.length && free.length && !turn.canRoll) keep = [free[0].id];
            keep.forEach(id => socket.emit('toggleDie', id));
            // Keeping every die left holds the hand complete (4 Nov): End Turn, not another throw.
            const left = turn.dice.filter(d => d.status === Rules.STATUS.ACTIVE && !keep.includes(d.id));
            socket.emit(left.length ? 'rollDice' : 'endTurn');
        }
    };
    socket.on('turnState', ({ turn, event }) => {
        if (event && event.type === 'toggle') return;
        if (turn && (!turn.hasRolled || turn.finalized)) act(turn);
    });
    socket.on('diceRolled', ({ turn, animationMs }) => setTimeout(() => act(turn), animationMs * 0.01 + 10));
    if (onShop) socket.on('offerShop', onShop);
}

test('only the current player can roll, and every player sees the same dice', async () => {
    const alice = await join('Alice', 'TESTA');
    const bob = await join('Bob', 'TESTA');
    const state = await waitFor(bob, 'gameStateUpdate', s => s.playerOrder.length === 2);
    const [current, other] = state.currentTurnId === alice.id ? [alice, bob] : [bob, alice];

    let unexpectedRoll = false;
    current.once('diceRolled', () => { unexpectedRoll = true; });
    other.emit('rollDice');
    await sleep(50);
    assert.equal(unexpectedRoll, false, 'the waiting player cannot roll');

    const seenByCurrent = waitFor(current, 'diceRolled');
    const seenByOther = waitFor(other, 'diceRolled');
    current.emit('rollDice');
    const [a, b] = await Promise.all([seenByCurrent, seenByOther]);
    assert.deepEqual(a.turn.dice, b.turn.dice);
    assert.equal(a.throwSeed, b.throwSeed, 'both screens get the same throw');
    assert.ok(Number.isInteger(a.throwSeed));
    assert.ok(a.turn.dice.every(d => d.value >= 1 && d.value <= 6));
});

test('a browser cannot report its own score', async () => {
    const carol = await join('Carol', 'TESTB');
    const dave = await join('Dave', 'TESTB');
    const state = await waitFor(dave, 'gameStateUpdate', s => s.playerOrder.length === 2);
    const current = state.currentTurnId === carol.id ? carol : dave;

    // The old client sent { score, busted }; the server now ignores it until the dice are finished.
    current.emit('endTurn', { score: 24, busted: false });
    await sleep(50);
    current.emit('rollDice');
    const rolled = await waitFor(current, 'diceRolled');
    await sleep(rolled.animationMs * 0.01 + 10);

    // Lock every die, then end the turn: the score must be whatever the dice say.
    const complete = waitFor(current, 'turnState', d => d.turn && d.turn.complete);
    rolled.turn.dice.forEach(d => current.emit('toggleDie', d.id));
    await complete;
    const dice = Rules.scoreDice(rolled.turn.dice.map(d => ({ ...d, status: Rules.STATUS.LOCKED_THIS_ROLL })));
    const expected = { busted: !dice.has2 || !dice.has4, score: dice.has2 && dice.has4 ? dice.score : 0 };
    // First turn of the round, so the score stays on the board while the other player goes.
    const scored = waitFor(current, 'gameStateUpdate', s => s.currentTurnId !== current.id);
    current.emit('endTurn', { score: 24, busted: false });
    const after = await scored;
    assert.equal(after.players[current.id].score, expected.score);
    assert.equal(after.players[current.id].busted, expected.busted);
});

// Where an opponent sits in the run (TAVERN_ENCOUNTERS), by id.
const fightOf = id => server.TAVERN_ENCOUNTERS.findIndex(e => e.id === id);

// Puts a fresh Tavern Crawl table straight onto a given opponent with their ability ready.
async function tavernAgainst(encounterIndex, name) {
    // A table of its own (a code from the clock alone now and then matched an earlier test's table).
    const roomCode = `TVRN-A${++tavernTables}`; // codes are cut to 10 characters
    const hero = await join(name, roomCode);
    await waitFor(hero, 'gameStateUpdate');
    const room = server.rooms[roomCode];
    room.tavernRun.encounterIndex = encounterIndex;
    room.tavernRun.abilityRound = 1;
    // The player's hearts for that fight (a run starts at McGrath, on 2).
    const full = BALANCE.fightHearts[server.TAVERN_ENCOUNTERS[encounterIndex].id] || BALANCE.playerHearts;
    room.startingLives = full;
    room.players[hero.id].lives = full;
    return hero;
}

// Pins the dice: while on, each die rolled comes up the next of these faces (other draws stay random).
const nodeCrypto = require('crypto');
function pinFaces(faces) {
    const real = nodeCrypto.randomInt;
    let i = 0;
    nodeCrypto.randomInt = (a, b, ...rest) => (a === 1 && b === 7 && i < faces.length ? faces[i++] : real(a, b, ...rest));
    return () => { nodeCrypto.randomInt = real; };
}

// ---- The Salty Swallow as the final tier (25 Oct) ----

test('Klarg waits for a 2 or 4 you need, snatches it and starts his turn with it', async () => {
    const hero = await tavernAgainst(fightOf('klarg'), 'KlargTest');
    const room = roomOf(hero);
    // No 2 or 4 showing: he waits.
    let unpin = pinFaces([1, 1, 3, 3, 5, 6]);
    hero.emit('rollDice');
    let rolled = await waitFor(hero, 'diceRolled', d => d.turn.playerId === hero.id, 4000);
    unpin();
    assert.equal(rolled.turn.dice.filter(d => d.status === Rules.STATUS.STOLEN).length, 0, 'nothing he wants yet');
    await sleep(rolled.animationMs * 0.01 + 30);
    hero.emit('toggleDie', 5); // keep the 6
    await sleep(30);
    // A 2 shows: he takes it.
    const move = waitFor(hero, 'signatureMove', m => m.ability === 'Reach Around', 4000);
    unpin = pinFaces([2, 1, 3, 3, 5]);
    hero.emit('rollDice');
    rolled = await waitFor(hero, 'diceRolled', d => d.turn.playerId === hero.id && d.turn.rollCount === 2, 4000);
    unpin();
    const stolen = rolled.turn.dice.filter(d => d.status === Rules.STATUS.STOLEN);
    assert.equal(stolen.length, 1);
    assert.equal(stolen[0].value, 2, 'the 2 you needed');
    assert.match((await move).text, /snatches your 2/);
    assert.equal(room.tavernRun.klargHand, 2);
    // His turn begins with it already kept.
    await sleep(rolled.animationMs * 0.01 + 30);
    const his = nextState(hero, st => st.currentTurnId === 'BOT_MOLAR');
    const finished = waitFor(hero, 'turnState', d => d.turn && d.turn.playerId === hero.id && (d.turn.complete || d.turn.finalized), 4000);
    room.turn.dice.filter(d => d.status === Rules.STATUS.ACTIVE).forEach(d => hero.emit('toggleDie', d.id));
    await finished;
    hero.emit('endTurn');
    await his;
    assert.equal(room.turn.playerId, 'BOT_MOLAR');
    assert.deepEqual([room.turn.dice[0].value, room.turn.dice[0].status], [2, Rules.STATUS.LOCKED]);
    assert.equal(room.tavernRun.klargHand, null);
});

test('Klarg reaches around at most once a round, though he has two a fight', async () => {
    const hero = await tavernAgainst(fightOf('klarg'), 'KlargOnce');
    const room = roomOf(hero);
    // A 2 shows: he takes it.
    let unpin = pinFaces([2, 1, 3, 3, 5, 6]);
    hero.emit('rollDice');
    let rolled = await waitFor(hero, 'diceRolled', d => d.turn.playerId === hero.id, 4000);
    unpin();
    assert.equal(rolled.turn.dice.filter(d => d.status === Rules.STATUS.STOLEN).length, 1);
    await sleep(rolled.animationMs * 0.01 + 60);
    hero.emit('toggleDie', 5); // keep the 6
    await sleep(30);
    // A 4 you need shows on the next throw: this round he has had his go.
    unpin = pinFaces([4, 1, 3, 3]);
    hero.emit('rollDice');
    rolled = await waitFor(hero, 'diceRolled', d => d.turn.playerId === hero.id && d.turn.rollCount === 2, 4000);
    unpin();
    assert.equal(rolled.turn.dice.filter(d => d.status === Rules.STATUS.STOLEN).length, 1, 'only the first die is gone');
    assert.ok(rolled.turn.dice.some(d => d.value === 4 && d.status === Rules.STATUS.ACTIVE), 'the 4 stays yours');
    assert.equal(room.tavernRun.klargHand, 2);
});

test("The Salty Swallow's sea: the first round is calm, then the sea die's face on the leg's dial decides, and heeling leans every die", async () => {
    const hero = await tavernAgainst(fightOf('klarg'), 'SeaTest');
    const room = roomOf(hero);
    room.players.BOT_MOLAR.name = 'Klarg';
    room.tavernRun.encounterRound = 1;
    server.beginTavernRound(codeOf(hero), room);
    assert.equal(room.tavernRun.sea, 'calm', 'the first round of a fight is calm');
    assert.equal(room.tavernRun.seaFace, null, 'no roll in the first round');
    // Klarg's leg: 1 port, 2-5 calm, 6 starboard.
    for (const [face, want] of [[1, 'port'], [3, 'calm'], [6, 'starboard']]) {
        room.tavernRun.encounterRound = 2;
        const unpin = pinFaces([face]);
        server.beginTavernRound(codeOf(hero), room);
        unpin();
        assert.equal(room.tavernRun.sea, want, `face ${face}`);
        assert.equal(room.tavernRun.seaFace, face);
    }
    const st = server.getRoomState(codeOf(hero)).tavernRun;
    assert.equal(st.sea.id, 'starboard');
    assert.equal(st.seaFace, 6);
    assert.deepEqual(st.seaFaces, ['port', 'calm', 'calm', 'calm', 'calm', 'starboard']);
    assert.equal(st.nextSea, null, 'no forecast since the sea die');
    // Listing to starboard: every die one higher (a 6 stays a 6); to port: one lower (a 1 stays a 1).
    for (const [sea, want] of [['starboard', [2, 3, 4, 5, 6, 6]], ['port', [1, 1, 2, 3, 4, 5]]]) {
        room.tavernRun.sea = sea;
        room.tavernRun.encounterKeepsakeUses = room.tavernRun.encounterKeepsakeUses || {};
        const unpin = pinFaces([1, 2, 3, 4, 5, 6]);
        const face = server.rollFaceFor(room, { playerId: hero.id, dice: [], hasRolled: true });
        const got = [0, 1, 2, 3, 4, 5].map(id => face({ id: id + 10 }));
        unpin();
        assert.deepEqual(got, want, sea);
        // The opponent's dice lean the same way.
        const unpin2 = pinFaces([1, 6]);
        const theirs = server.rollFaceFor(room, { playerId: 'BOT_MOLAR', dice: [] });
        const both = [theirs({ id: 0 }), theirs({ id: 1 })];
        unpin2();
        assert.deepEqual(both, sea === 'starboard' ? [2, 6] : [1, 5], `${sea}: theirs`);
    }
    // To port the Loaded Die never lands on 6 either (the user, 10 Nov): once your 2 and 4 are kept, 4 or 5.
    room.tavernRun.sea = 'port';
    room.tavernRun.keepsakes.push({ id: 'loadedDie', name: 'Loaded Die', text: '' });
    const loaded = server.rollFaceFor(room, keptTurn(hero.id, [2, 4]));
    assert.deepEqual([...new Set(Array.from({ length: 300 }, () => loaded({ id: 0 })))].sort(), [4, 5]);
});

test('no events aboard the Salty Swallow: no thief, no Hooded Stranger, straight to the spots', async () => {
    const hero = await tavernAgainst(fightOf('rokr'), 'NoEvents');
    const room = roomOf(hero);
    room.tavernRun.purse = 500;
    room.tavernRun.keepsakes = [];
    for (let i = 0; i < 200; i++) {
        room.tavernRun.thieves = {};
        server.startInterlude(room, { defeated: 'Rokr' });
        assert.equal(room.tavernRun.interlude.stage, 'choose');
    }
    // Ashore they still happen.
    room.tavernRun.encounterIndex = fightOf('vaelin');
    const stages = new Set();
    for (let i = 0; i < 300; i++) { room.tavernRun.thieves = {}; server.startInterlude(room, { defeated: 'Vaelin' }); stages.add(room.tavernRun.interlude.stage); }
    assert.ok(stages.has('pickpocket'));
});

test('every sea die roll is a moment (seaChange): its face and the dial, and whether the sea changed', async () => {
    const hero = await tavernAgainst(fightOf('klarg'), 'SeaMoment');
    const room = roomOf(hero);
    room.players.BOT_MOLAR.name = 'Klarg';
    const seen = [];
    hero.on('seaChange', m => seen.push(m));
    room.tavernRun.sea = 'calm';
    for (const [round, face] of [[2, 6], [3, 6], [4, 2]]) {
        room.tavernRun.encounterRound = round;
        const unpin = pinFaces([face]);
        server.beginTavernRound(codeOf(hero), room);
        unpin();
    }
    await sleep(80);
    assert.deepEqual(seen.map(m => [m.face, m.id, m.changed]), [[6, 'starboard', true], [6, 'starboard', false], [2, 'calm', true]]);
    assert.equal(seen[0].from, 'calm');
    assert.equal(seen[0].shift, 1);
    assert.equal(seen[0].faces.length, 6);
});

test('Heavy seas: at the second throw a rogue wave takes one loose die over the rail, and the hand ends on five', async () => {
    const hero = await tavernAgainst(fightOf('hangman'), 'RogueWave');
    const room = roomOf(hero);
    room.tavernRun.sea = 'rogue';
    let unpin = pinFaces([2, 1, 3, 3, 5, 6]);
    hero.emit('rollDice');
    const first = await waitFor(hero, 'diceRolled', d => d.turn.playerId === hero.id, 4000);
    unpin();
    assert.ok(first.turn.dice.every(d => !d.washed), 'no wave on the first throw');
    await sleep(first.animationMs * 0.01 + 30);
    hero.emit('toggleDie', 0); // the 2
    await sleep(40);
    const wave = waitFor(hero, 'rogueWave', () => true, 4000);
    hero.emit('rollDice');
    const w = await wave;
    const second = await waitFor(hero, 'diceRolled', d => d.turn.playerId === hero.id && d.turn.rollCount === 2, 4000);
    const washed = second.turn.dice.filter(d => d.washed);
    assert.equal(washed.length, 1, 'one die over the rail');
    assert.equal(washed[0].id, w.dieId);
    assert.notEqual(w.dieId, 0, 'never a kept die');
    assert.equal(washed[0].status, 'stolen');
    // Once a hand: the third throw brings no wave.
    assert.ok(room.turn.waveDone);
    // The hand plays out on five dice.
    assert.equal(room.turn.dice.filter(d => d.status !== 'stolen').length, 5);
});

test('Heavy seas: the wave spares a last loose die', async () => {
    const hero = await tavernAgainst(fightOf('hangman'), 'RogueSpare');
    const room = roomOf(hero);
    room.tavernRun.sea = 'rogue';
    let unpin = pinFaces([2, 4, 5, 5, 5, 3]);
    hero.emit('rollDice');
    const first = await waitFor(hero, 'diceRolled', d => d.turn.playerId === hero.id, 4000);
    unpin();
    await sleep(first.animationMs * 0.01 + 30);
    for (const id of [0, 1, 2, 3, 4]) { hero.emit('toggleDie', id); await sleep(30); }
    hero.emit('rollDice');
    const second = await waitFor(hero, 'diceRolled', d => d.turn.playerId === hero.id && d.turn.rollCount === 2, 4000);
    assert.ok(second.turn.dice.every(d => !d.washed));
});

test('every sea dial: a 1 is always port and a 6 always starboard (the user, 10 Nov)', () => {
    const dials = require('../shared/balance').voyage;
    const legs = Object.entries(dials).flatMap(([leg, f]) => (Array.isArray(f) ? [[leg, f]] : Object.entries(f).map(([phase, p]) => [leg + " " + phase, p])));
    for (const [leg, faces] of legs) {
        assert.equal(faces.length, 6, leg);
        assert.equal(faces[0], 'port', leg + ': face 1');
        assert.equal(faces[5], 'starboard', leg + ': face 6');
        assert.ok(faces.slice(1, 5).every(id => id !== 'port' && id !== 'starboard'), leg + ': faces 2-5 neither list');
    }
});

test("Jaguar's sea dial follows his phase (the user, 10 Nov)", async () => {
    const hero = await tavernAgainst(fightOf('jaguar'), 'Eye of the Storm');
    const room = roomOf(hero);
    const bot = Object.values(room.players).find(p => p.id !== hero.id);
    const dial = BALANCE.voyage.jaguar;
    for (const [lives, phase] of [[3, 'talk'], [2, 'cloak'], [1, 'allIn']]) {
        bot.lives = lives;
        room.tavernRun.encounterRound = 2;
        room.tavernRun.abilityUsed = { jaguarPhases: 99 }; // (no Smooth Talker in the way)
        const unpin = pinFaces([3]);
        server.beginTavernRound(codeOf(hero), room);
        unpin();
        assert.equal(room.tavernRun.jaguarPhase, phase);
        assert.equal(room.tavernRun.sea, dial[phase][2], phase + ': face 3');
        assert.deepEqual(server.getRoomState(codeOf(hero)).tavernRun.seaFaces, dial[phase], phase);
    }
    assert.ok(dial.talk.includes('fog') && dial.cloak.includes('squall') && dial.allIn.slice(1, 5).every(id => id === 'rogue'));
});

// ---- Áéd, the dragon sorcerer (11 Nov): metamagic with sorcery points ----

test('Áéd sits after Rokr, his three uses a fight shown as gems', async () => {
    const order = server.TAVERN_ENCOUNTERS.map(e => e.id);
    assert.equal(order.indexOf('aed'), order.indexOf('rokr') + 1);
    assert.equal(order.indexOf('hangman'), order.indexOf('aed') + 1);
    const hero = await tavernAgainst(fightOf('aed'), 'Aed Gems');
    const room = roomOf(hero);
    room.players.BOT_MOLAR.name = 'Áéd'; // (the nameplate is the opponent seated)
    room.tavernRun.sorcery = 3;
    const run = server.getRoomState(codeOf(hero)).tavernRun;
    assert.deepEqual([run.abilityMax, run.abilitySpent], [BALANCE.metamagic.points, BALANCE.metamagic.points - 3]);
    assert.ok(run.abilityLeft, 'a Clear-Eye can be drunk while he has points');
    room.tavernRun.sorcery = 0;
    assert.ok(!server.getRoomState(codeOf(hero)).tavernRun.abilityLeft, 'none left: nothing to cancel');
});

test('Áéd\'s Heightened Dice: your hand\'s first throw at disadvantage, each die the worse of two', async () => {
    const hero = await tavernAgainst(fightOf('aed'), 'Aed Heightened');
    const room = roomOf(hero);
    room.tavernRun.sorcery = BALANCE.metamagic.points;
    room.tavernRun.encounterRound = 2; // (from the second round)
    room.tavernRun.sea = 'calm';
    const moves = [];
    hero.on('signatureMove', m => moves.push(m.ability));
    // Pairs for the six dice: the worse is kept; a 2 or 4 you need never is, if the other isn't one.
    const unpin = pinFaces([6, 1, 2, 5, 4, 4, 3, 6, 5, 5, 1, 2]);
    hero.emit('rollDice');
    const rolled = await waitFor(hero, 'diceRolled', d => d.turn.playerId === hero.id, 4000);
    unpin();
    assert.deepEqual(room.turn.dice.map(d => d.value), [1, 5, 4, 3, 5, 1]);
    assert.ok(moves.includes('Heightened Dice'));
    assert.equal(room.tavernRun.sorcery, BALANCE.metamagic.points - BALANCE.metamagic.costs.heightened);
    assert.ok(rolled.ghosts && rolled.ghosts.length >= 4, 'the lost rolls rise as ghosts');
    assert.ok(!room.turn.heightened, 'only the one throw');
});

test('Áéd\'s own tricks: a throw of all 1s, he throws again or rolls a die again, never spending more than he has', async () => {
    const hero = await tavernAgainst(fightOf('aed'), 'Aed Tricks');
    const room = roomOf(hero);
    room.tavernRun.sorcery = BALANCE.metamagic.points;
    room.tavernRun.encounterRound = 1; // (no Heightened on your hand)
    room.tavernRun.sea = 'calm';
    room.players.BOT_MOLAR.name = 'Áéd';
    room.players.BOT_MOLAR.lives = BALANCE.opponentLives.aed; // (unhurt: no Heightened on your hand in round 1)
    room.tavernRun.abilityUsed = { heightened: 1 }; // (tried already: an untried one comes in round 1)
    const moves = [];
    hero.on('signatureMove', m => moves.push(m.ability));
    // Your hand: 2, 4, 4, 4, 4, 3 (15): one he can still beat.
    let unpin = pinFaces([2, 4, 4, 4, 4, 3]);
    hero.emit('rollDice');
    await waitFor(hero, 'diceRolled', d => d.turn.playerId === hero.id, 4000);
    unpin();
    // Keep all six (a tap refused while the dice still settle is tapped again), until the hand is whole.
    const until = async (done, ms) => { const t0 = Date.now(); while (!done() && Date.now() - t0 < ms) await sleep(20); return done(); };
    await until(() => {
        room.turn.dice.filter(d => d.status === 'active').forEach(d => hero.emit('toggleDie', d.id));
        return room.turn.dice.every(d => d.status !== 'active');
    }, 3000);
    // His first throw: six 1s, as bad as it gets.
    unpin = pinFaces([1, 1, 1, 1, 1, 1]);
    hero.emit('endTurn');
    assert.ok(await until(() => room.turn && room.turn.playerId === 'BOT_MOLAR' && room.turn.rollCount >= 1, 8000), 'he threw');
    unpin();
    await waitFor(hero, 'turnState', s => s.turn && s.turn.playerId === 'BOT_MOLAR' && s.turn.finalized, 15000);
    assert.ok(moves.some(m => m === 'Quickened Dice' || m === 'Empowered Dice'), `he used a trick: ${moves.join(', ')}`);
    assert.ok(room.tavernRun.sorcery >= 0 && room.tavernRun.sorcery < BALANCE.metamagic.points);
});

test('Áéd has six uses a fight and saves enough to try each of his four tricks (13 Nov)', async () => {
    const hero = await tavernAgainst(fightOf('aed'), 'Aed EachOnce');
    const room = roomOf(hero);
    server.resetTavernEncounter(codeOf(hero), true, true);
    assert.equal(room.tavernRun.sorcery, 6);
    const run = room.tavernRun;
    // Quickened tried; Heightened, Empowered and Twinned still owed, and three uses left: none spare.
    run.abilityUsed = { quickened: 1 };
    run.sorcery = 3;
    assert.ok(!server.aedMayCast(room, 'quickened'), 'no second Quickened while three tricks are owed');
    assert.ok(server.aedMayCast(room, 'empowered') && server.aedMayCast(room, 'twinned') && server.aedMayCast(room, 'heightened'));
    run.sorcery = 4;
    assert.ok(server.aedMayCast(room, 'quickened'), 'one to spare');
    // An untried trick needs no gain, and at a last heart any chance at all; a tried one its usual gain.
    room.players.BOT_MOLAR.lives = 3;
    assert.equal(server.aedNeedGain(room, 'empowered'), 0);
    assert.equal(server.aedNeedGain(room, 'quickened'), BALANCE.metamagic.minGain.quickened);
    room.players.BOT_MOLAR.lives = 1;
    assert.equal(server.aedNeedGain(room, 'empowered'), -Infinity);
});

test("Áéd's Heightened Dice never comes in a fight's first round; from the second it does", async () => {
    const hero = await tavernAgainst(fightOf('aed'), 'Aed Round1');
    const room = roomOf(hero);
    room.tavernRun.sorcery = BALANCE.metamagic.points;
    room.tavernRun.encounterRound = 1;
    room.tavernRun.sea = 'calm';
    room.players.BOT_MOLAR.lives = BALANCE.opponentLives.aed;
    const moves = [];
    hero.on('signatureMove', m => moves.push(m.ability));
    hero.emit('rollDice');
    const first = await waitFor(hero, 'diceRolled', d => d.turn.playerId === hero.id, 4000);
    assert.ok(!moves.includes('Heightened Dice'), 'not in the first round (17 Nov, the user\'s)');
    // A new hand in round 2: now he casts it.
    await sleep(first.animationMs * 0.01 + 30);
    room.tavernRun.encounterRound = 2;
    room.turn.rollCount = 0;
    room.turn.hasRolled = false;
    room.turn.dice.forEach(d => { d.status = 'active'; });
    hero.emit('rollDice');
    await waitFor(hero, 'diceRolled', d => d.turn.playerId === hero.id, 4000);
    assert.ok(moves.includes('Heightened Dice'));
});

test("Jaguar's Smooth Talker is ready from his first round", async () => {
    const hero = await tavernAgainst(fightOf('jaguar'), 'JagRound1');
    const room = roomOf(hero);
    for (let i = 0; i < 10; i++) {
        server.resetTavernEncounter(codeOf(hero), true, true);
        assert.equal(room.tavernRun.abilityRound, 1);
    }
});

test('Becalmed: three throws a hand, then the dice stay as they lie; the opponent plays it too', async () => {
    const hero = await tavernAgainst(fightOf('rokr'), 'Becalmed');
    const room = roomOf(hero);
    room.tavernRun.sea = 'becalmed';
    room.tavernRun.abilityUsed = { constellationBlur: 99 }; // (no Starry Form in the way)
    const throwOnce = async (faces) => {
        const unpin = pinFaces(faces);
        hero.emit('rollDice');
        const rolled = await waitFor(hero, 'diceRolled', d => d.turn.playerId === hero.id && d.turn.rollCount === room.turn.rollCount, 4000);
        unpin();
        await sleep(rolled.animationMs * 0.01 + 40);
        return rolled;
    };
    const first = await throwOnce([2, 1, 1, 3, 5, 6]);
    assert.equal(first.turn.maxThrows, 3);
    hero.emit('toggleDie', 0); await sleep(40);
    await throwOnce([4, 1, 3, 5, 6]);
    hero.emit('toggleDie', 1); await sleep(40);
    const kept = waitFor(hero, 'turnState', s => s.turn && s.turn.playerId === hero.id && s.turn.finalized, 4000);
    await throwOnce([1, 3, 5, 6]);
    const done = await kept;
    assert.equal(room.turn.rollCount, 3);
    assert.ok(room.turn.dice.every(d => d.status !== 'active'), 'the third throw stays as it lies');
    assert.equal(done.turn.outcome.score, 1 + 3 + 5 + 6);
    assert.equal(Rules.canRoll(room.turn), false);
    // His hand: never more than three throws.
    let most = 0;
    hero.on('diceRolled', d => { if (d.turn.playerId === 'BOT_MOLAR') most = Math.max(most, d.turn.rollCount); });
    hero.emit('endTurn');
    await waitFor(hero, 'turnState', s => s.turn && s.turn.playerId === 'BOT_MOLAR' && s.turn.finalized, 10000);
    assert.ok(most >= 1 && most <= 3, `he threw ${most} times`);
    // The solver knows the limit: from the start his chance of a valid hand is lower with three throws.
    const S = require('../shared/strategy');
    assert.ok(S.chanceFromStart(null, { throws: 3 }) < S.chanceFromStart(null) - 0.05);
});

test('Becalmed: after the last throw, Second Thoughts is refused and Watermelon Hindsight leaves the dice as they lie', async () => {
    const hero = await tavernAgainst(fightOf('rokr'), 'Becalmed Hindsight');
    const room = roomOf(hero);
    room.tavernRun.sea = 'becalmed';
    room.tavernRun.abilityUsed = { constellationBlur: 99 };
    room.tavernRun.shelf = ['secondThoughts', 'watermelonHindsight'];
    room.tavernRun.puffs = { watermelonHindsight: 3 };
    const throwOnce = async (faces) => {
        const unpin = pinFaces(faces);
        hero.emit('rollDice');
        const rolled = await waitFor(hero, 'diceRolled', d => d.turn.playerId === hero.id && d.turn.rollCount === room.turn.rollCount, 4000);
        unpin();
        await sleep(rolled.animationMs * 0.01 + 40);
        return rolled;
    };
    await throwOnce([2, 1, 1, 3, 5, 6]);
    hero.emit('toggleDie', 0); await sleep(40);
    await throwOnce([4, 1, 3, 5, 6]);
    hero.emit('toggleDie', 1); await sleep(40);
    await throwOnce([1, 3, 5, 6]);
    await sleep(80);
    assert.ok(room.turn.dice.every(d => d.status !== 'active'), 'the third throw stays as it lies');
    // Second Thoughts: no throw left to put a die back for.
    hero.emit('drinkThonic', 0, 0);
    await sleep(80);
    assert.deepEqual(room.tavernRun.shelf, ['secondThoughts', 'watermelonHindsight'], 'not drunk');
    // Watermelon Hindsight: the last throw again, and its dice stay as they lie too.
    room.turn.busyUntil = 0;
    hero.emit('drinkThonic', 1);
    await waitFor(hero, 'diceRolled', d => d.turn.playerId === hero.id && d.rerolled, 4000);
    await sleep(120);
    assert.equal(room.tavernRun.puffs.watermelonHindsight, 2, 'puffed');
    assert.ok(room.turn.dice.every(d => d.status !== 'active'), 'the thrown-again dice stay as they lie');
});

test('a fog bank: his dice land hidden and stay hidden, his finished score is kept from you, and he plays blind', async () => {
    const hero = await tavernAgainst(fightOf('hangman'), 'Fog');
    const room = roomOf(hero);
    room.tavernRun.sea = 'fog';
    // He can't see your hand.
    room.players[hero.id].score = 20;
    room.roundPlayers = [hero.id, 'BOT_MOLAR'];
    assert.equal(server.getTavernScoreToBeat(room), undefined, 'he plays for his best');
    // His finished hand is hidden from the state until yours is done, then shown.
    room.players[hero.id].score = null;
    room.players.BOT_MOLAR.score = 19;
    let mine = server.getRoomState(codeOf(hero)).players.BOT_MOLAR;
    assert.deepEqual([mine.score, mine.busted, mine.scoreHidden], [null, false, true]);
    room.players[hero.id].score = 17;
    mine = server.getRoomState(codeOf(hero)).players.BOT_MOLAR;
    assert.equal(mine.score, 19, 'both done: shown');
    assert.equal(room.players.BOT_MOLAR.score, 19, '(the real score is untouched)');
    // His throws, and his finished hand, show no values.
    const turn = { key: 'k', playerId: 'BOT_MOLAR', fogged: true, finalized: true, rollCount: 3, locksThisRoll: 1, hasRolled: true, suspense: 'perfect', outcome: { score: 19 },
        dice: [2, 4, 6, 5, 4, 0].map((value, id) => ({ id, value, status: 'permanentlyLocked' })) };
    const view = Rules.viewTurn(turn);
    assert.ok(view.dice.every(d => d.value === 0 && d.hidden), 'hidden');
    assert.equal(view.outcome, null);
    assert.equal(view.suspense, 'none');
    // A moment that would give his hand away (his Ace) waits for the round's end in fog.
    room.players[hero.id].score = null;
    room.players.BOT_MOLAR.score = 24;
    let seen = false;
    hero.on('signatureMove', m => { if (m.ability === 'The Ace of Spades') seen = true; });
    server.fogHeld(codeOf(hero), room, 'signatureMove', { name: 'The Hangman', ability: 'The Ace of Spades', text: 'Perfect 24.' });
    await sleep(80);
    assert.equal(seen, false, 'held while your hand is to come');
    room.players[hero.id].score = 18;
    const ace = waitFor(hero, 'signatureMove', m => m.ability === 'The Ace of Spades', 4000);
    server.evaluateTavernRound(codeOf(hero));
    await ace;
    // A Clear-Eye cancelling his Ace in fog is held too, and stays shown as ready until then.
    room.players[hero.id].score = null;
    room.players.BOT_MOLAR.score = 20;
    room.tavernRun.sea = "fog"; // (the round just ended: a new one may have rolled another sea)
    room.tavernRun.clearEyeArmed = true;
    room.tavernRun.abilityRound = 1;
    room.players.BOT_MOLAR.lives = 1;
    room.tavernRun.abilityUsed = {};
    const hangman = server.TAVERN_ENCOUNTERS[fightOf('hangman')];
    // (Checked at once: at test speed the next round would begin within milliseconds.)
    assert.equal(server.fireTavernAbility(codeOf(hero), room, hangman, 'deadeye24'), false, 'cancelled');
    assert.deepEqual(room.tavernRun.fogHeld.map(([event]) => event), ['signatureMove', 'thonicUsed'], 'held');
    assert.equal(runOf(server.getRoomState(codeOf(hero))).clearEye, true, 'still shown ready');
    room.players[hero.id].score = 18;
    const thonic = waitFor(hero, 'thonicUsed', m => m.id === 'clearEye', 4000);
    server.evaluateTavernRound(codeOf(hero));
    await thonic;
    // The Hangman's dial has its fog bank on the 4.
    assert.equal(require('../shared/balance').voyage.hangman[3], 'fog');
});

test('a Squall: two dice must be kept from every throw (never more than were thrown)', async () => {
    const hero = await tavernAgainst(fightOf('hangman'), 'Squall');
    const room = roomOf(hero);
    room.tavernRun.sea = 'squall';
    let unpin = pinFaces([2, 1, 3, 3, 5, 6]);
    hero.emit('rollDice');
    const first = await waitFor(hero, 'diceRolled', d => d.turn.playerId === hero.id, 4000);
    unpin();
    assert.equal(first.turn.mustKeep, 2);
    await sleep(first.animationMs * 0.01 + 30);
    hero.emit('toggleDie', 0);
    await sleep(40);
    assert.equal(Rules.canRoll(room.turn), false, 'one kept is not enough');
    hero.emit('rollDice');
    await sleep(60);
    assert.equal(room.turn.rollCount, 1, 'the roll was refused');
    hero.emit('toggleDie', 5);
    await sleep(40);
    assert.equal(Rules.canRoll(room.turn), true, 'two kept');
    // Two dice left to throw: both must be kept (the hand ends); one left: just that one.
    const two = { mustKeep: 2, hasRolled: true, finalized: false, locksThisRoll: 1, dice: [{ status: 'lockedThisTurn' }, { status: 'active' }, { status: 'permanentlyLocked' }] };
    assert.equal(Rules.keepsNeeded(two), 2);
    const one = { mustKeep: 2, hasRolled: true, finalized: false, locksThisRoll: 0, dice: [{ status: 'active' }, { status: 'permanentlyLocked' }] };
    assert.equal(Rules.keepsNeeded(one), 1);
});

test('the Water of the Ebon Shield: your throws ignore the list and the Squall', async () => {
    const hero = await tavernAgainst(fightOf('hangman'), 'Warded');
    const room = roomOf(hero);
    room.tavernRun.sea = 'starboard';
    room.tavernRun.seaWard = true;
    let unpin = pinFaces([1, 2, 3, 4, 5, 6]);
    hero.emit('rollDice');
    const first = await waitFor(hero, 'diceRolled', d => d.turn.playerId === hero.id, 4000);
    unpin();
    assert.deepEqual(first.turn.dice.map(d => d.value), [1, 2, 3, 4, 5, 6], 'no list on your dice');
    assert.equal(first.sea, undefined);
    assert.equal(runOf(server.getRoomState(codeOf(hero))).seaWard, true);
    // A Squall doesn't hold you to two keeps.
    const hero2 = await tavernAgainst(fightOf('hangman'), 'Warded2');
    const room2 = roomOf(hero2);
    room2.tavernRun.sea = 'squall';
    room2.tavernRun.seaWard = true;
    hero2.emit('rollDice');
    const thrown = await waitFor(hero2, 'diceRolled', d => d.turn.playerId === hero2.id, 4000);
    assert.ok(thrown);
    assert.equal(room2.turn.mustKeep, 1, 'one keep is enough');
    // As the next fight begins it says so (17 Nov, the user's words).
    room2.tavernRun.nextSeaWard = true;
    const said = waitFor(hero2, 'keepsakeActivated', k => k.id === 'ebonShield', 4000);
    server.resetTavernEncounter(codeOf(hero2));
    assert.equal((await said).text, 'Your Ebon Shield holds: you are unaffected in this fight.');
    assert.equal(room2.tavernRun.seaWard, true);
});

test('a Squall: the opponents keep two every throw and still finish their hand', async () => {
    const hero = await tavernAgainst(fightOf('hangman'), 'SquallBot');
    const room = roomOf(hero);
    room.tavernRun.sea = 'squall';
    await playHand(hero, room, [2, 4, 3, 3, 3, 3]);
    const counts = [];
    hero.on('diceRolled', d => { if (d.turn.playerId === 'BOT_MOLAR') counts.push(d.turn.dice.filter(x => x.status === 'active').length); });
    await waitFor(hero, 'turnState', s => s.turn && s.turn.playerId === 'BOT_MOLAR' && s.turn.finalized, 8000);
    for (let i = 1; i < counts.length; i++) assert.ok(counts[i - 1] - counts[i] >= Math.min(2, counts[i - 1]), `kept ${counts[i - 1] - counts[i]} of ${counts[i - 1]}`);
    assert.ok(counts.length >= 1, 'the opponent threw');
    // The solver plays the Squall: every keep it picks has two dice or more.
    const S = require('../shared/strategy');
    const dice = [1, 1, 1, 3, 5, 6].map((value, id) => ({ id, value, status: 'active' }));
    assert.ok(S.bestKeeps(dice, 18, { minKeep: 2 }).length >= 2);
});

test('the sea is only aboard the Salty Swallow', async () => {
    const hero = await tavernAgainst(fightOf('vaelin'), 'NoSea');
    const room = roomOf(hero);
    server.beginTavernRound(codeOf(hero), room);
    assert.equal(room.tavernRun.sea, null);
    assert.equal(server.getRoomState(codeOf(hero)).tavernRun.sea, null);
});

test("Rokr's Starry Form hides your dice under constellations: you keep blind, and they show at your next throw", async () => {
    const hero = await tavernAgainst(fightOf('rokr'), 'RokrTest');
    const room = roomOf(hero);
    const move = waitFor(hero, 'signatureMove', m => m.ability === 'Starry Form', 4000);
    // Three 6s under the stars bring no Devil moment: it would give the hidden dice away (10 Nov).
    const unpin = pinFaces([6, 6, 6, 1, 3, 5]);
    hero.emit('rollDice');
    const rolled = await waitFor(hero, 'diceRolled', d => d.turn.playerId === hero.id, 4000);
    unpin();
    await move;
    assert.equal(rolled.turn.blurActive, true);
    assert.equal(room.turn.dice.filter(d => d.value === 6).length, 3, 'three 6s landed');
    assert.equal(rolled.devil, false, 'no three 6s moment on hidden dice');
    assert.ok(rolled.turn.dice.every(d => d.hidden), 'every die hidden');
    await sleep(rolled.animationMs * 0.01 + 30);
    hero.emit('toggleDie', 0);
    await sleep(40);
    hero.emit('rollDice');
    const next = await waitFor(hero, 'diceRolled', d => d.turn.playerId === hero.id && d.turn.rollCount === 2, 4000);
    assert.equal(next.turn.blurActive, false);
    assert.ok(next.turn.dice.every(d => !d.hidden), 'shown at the next throw');
    assert.equal(room.tavernRun.abilityUsed.constellationBlur, 1);
});

test("the Hangman's Penitent Stare: hidden until both hands are done, used only when it saves him the round; Clear-Eye stops it", async () => {
    const hangman = server.TAVERN_ENCOUNTERS[fightOf('hangman')];
    // A table where both hands are finished: yours `mine`, his `his`, with `taken` of his hearts gone.
    const setUp = async (name, mine, his, taken, shelf = []) => {
        const hero = await tavernAgainst(fightOf('hangman'), name);
        const room = roomOf(hero);
        room.tavernRun.abilityRound = 1;
        room.tavernRun.shelf = shelf;
        if (shelf.length) { hero.emit('drinkThonic', 0); await sleep(40); }
        room.players.BOT_MOLAR.lives = hangman.lives - taken;
        room.roundPlayers = [hero.id, 'BOT_MOLAR'];
        Object.assign(room.players[hero.id], { score: mine, busted: false });
        Object.assign(room.players.BOT_MOLAR, { score: his, busted: false });
        return { hero, room };
    };
    // Nothing as a round begins: no banner, no plaque.
    let { hero, room } = await setUp('StareQuiet', null, null, 2);
    server.beginTavernRound(codeOf(hero), room);
    assert.equal(room.tavernRun.roundEffect, null, 'not telegraphed');
    assert.ok(!room.tavernRun.abilityUsed.penitentStare);
    // Your 20 against his 17, two hearts taken: 4 off, 16, and he wins the round.
    ({ hero, room } = await setUp('StareWins', 20, 17, 2));
    assert.equal(server.getTavernScoreToBeat(room), 16, 'he plays knowing he holds it');
    let move = waitFor(hero, 'signatureMove', m => m.ability === 'Penitent Stare', 4000);
    server.evaluateTavernRound(codeOf(hero));
    assert.equal((await move).extra, '20 → 16');
    assert.equal(room.tavernRun.abilityUsed.penitentStare, 1);
    // Not when he's winning anyway, nor when it wouldn't save him (but for his last heart), nor before he's lost a heart.
    for (const [name, mine, his, taken] of [['StareAhead', 18, 21, 1], ['StareShort', 24, 17, 1], ['StareFresh', 20, 19, 0]]) {
        ({ hero, room } = await setUp(name, mine, his, taken));
        server.evaluateTavernRound(codeOf(hero));
        assert.ok(!room.tavernRun.abilityUsed.penitentStare, name);
    }
    // On his last heart he stares even when it can't save him (24 Nov, the user's: it's always seen).
    ({ hero, room } = await setUp('StareLast', 24, 17, 2));
    move = waitFor(hero, 'signatureMove', m => m.ability === 'Penitent Stare', 4000);
    server.evaluateTavernRound(codeOf(hero));
    assert.equal((await move).extra, '24 → 20');
    // A Clear-Eye stops it.
    ({ hero, room } = await setUp('StareClear', 20, 17, 2, ['clearEye']));
    const cancelled = waitFor(hero, 'signatureMove', m => m.ability === 'Penitent Stare', 4000);
    server.evaluateTavernRound(codeOf(hero));
    assert.equal((await cancelled).cancelled, true);
});

test('a hand finished in a fog bank sends no outcome (its sounds gave it away)', async () => {
    const hero = await tavernAgainst(fightOf('hangman'), 'FogQuiet');
    const room = roomOf(hero);
    room.turn.fogged = true;
    room.turn.outcome = { busted: true, score: 0, suspense: 'survival' };
    const got = waitFor(hero, 'turnState', d => d.event && d.event.type === 'finalized', 2000);
    server.emitTurn(codeOf(hero), { type: 'finalized', outcome: room.turn.outcome });
    const data = await got;
    assert.equal(data.event.outcome, undefined);
    assert.equal(data.turn.outcome, null);
    assert.equal(data.turn.suspense, 'none');
});

test('Yvesil reads an omen for the next fight, Jorvash pours a refreshment; both are the ship\'s only', async () => {
    const { hero, room } = await betweenFights('Sailor', { stage: 'choose', spots: ['yvesil', 'jorvash'] }, 40);
    const run = room.tavernRun;
    for (let i = 0; i < 30; i++) assert.ok(!server.pickSpots(room).some(s => s === 'yvesil' || s === 'jorvash'), 'not ashore');
    const ship = run.encounterIndex;
    run.encounterIndex = fightOf('klarg');
    const offered = Array.from({ length: 80 }, () => server.pickSpots(room)).flat();
    assert.ok(offered.includes('yvesil') && offered.includes('jorvash') && offered.includes('thom'));
    run.encounterIndex = ship;
    hero.emit('chooseSpot', 'yvesil');
    await nextState(hero, s => runOf(s).interlude.stage === 'yvesil');
    hero.emit('yvesilPick', true);
    const said = await nextState(hero, s => runOf(s).interlude.stage === 'done');
    assert.equal(runOf(said).purse, 32);
    assert.ok(server.OMENS[run.nextOmen]);
    assert.equal(runOf(said).interlude.omen.id, run.nextOmen);
    // Water of the Ebon Shield (17 Nov): the sea keeps off you next fight; no extra heart.
    run.interlude = { stage: 'jorvash', drinks: server.REFRESHMENTS, price: 8 };
    const before = run.nextFightHearts;
    hero.emit('jorvashPick', 'ebonShield');
    const poured = await nextState(hero, s => runOf(s).interlude.stage === 'done' && runOf(s).interlude.spot === 'jorvash');
    assert.equal(runOf(poured).interlude.drink.name, 'Water of the Ebon Shield');
    assert.equal(run.nextSeaWard, true);
    assert.equal(run.nextFightHearts, before);
    run.interlude = { stage: 'jorvash', drinks: server.REFRESHMENTS, price: 8 };
    hero.emit('jorvashPick', 'notaroRed');
    await nextState(hero, s => runOf(s).interlude.stage === 'done' && runOf(s).interlude.drink?.id === 'notaroRed');
    assert.equal(run.nextNotaro, true);
});

test("the omens and Notaro Red work in a fight", async () => {
    // A hand of the given dice, ended; returns the score.
    const play = async (name, setUp, dice) => {
        const hero = await tavernAgainst(fightOf('molar'), name);
        const room = roomOf(hero);
        setUp(room.tavernRun);
        hero.emit('rollDice');
        const rolled = await waitFor(hero, 'diceRolled', d => d.turn.playerId === hero.id, 4000);
        room.turn.dice.forEach((d, i) => { d.value = dice[i]; });
        await sleep(rolled.animationMs * 0.01 + 30);
        const finished = waitFor(hero, 'turnState', d => d.turn && d.turn.playerId === hero.id && (d.turn.complete || d.turn.finalized), 4000);
        room.turn.dice.forEach(d => hero.emit('toggleDie', d.id));
        await finished;
        const scored = nextState(hero, st => st.currentTurnId !== hero.id || st.players[hero.id].score !== null);
        hero.emit('endTurn');
        const st = await scored;
        return { score: st.players[hero.id].score, busted: st.players[hero.id].busted, run: room.tavernRun };
    };
    assert.equal((await play('Spot', r => { r.omen = 'blackSpot'; }, [2, 4, 6, 5, 5, 5])).score, 20);
    const red = await play('Red', r => { r.notaro = true; }, [2, 4, 6, 5, 5, 5]);
    assert.equal(red.score, 23);
    assert.equal(red.run.notaro, false, 'once');
    assert.equal((await play('RedCap', r => { r.notaro = true; }, [2, 4, 6, 6, 6, 6])).score, 24, 'no more than 24');
    const sea = await play('Sea', r => { r.omen = 'followingSea'; }, [3, 3, 5, 5, 6, 6]);
    assert.equal(sea.busted, false);
    assert.ok(sea.score > 0);
    assert.equal(sea.run.omen, null, 'once');
    // The first throw of a round: 1s (or 6s) roll again.
    for (const [omen, faces, not] of [['fairWinds', [1, 5, 2, 3, 4, 6, 6], 1], ['albatross', [6, 5, 2, 3, 4, 1, 1], 6]]) {
        const hero = await tavernAgainst(fightOf('molar'), omen);
        const room = roomOf(hero);
        room.tavernRun.omen = omen;
        const unpin = pinFaces(faces);
        hero.emit('rollDice');
        await waitFor(hero, 'diceRolled', d => d.turn.playerId === hero.id, 4000);
        unpin();
        assert.ok(!room.turn.dice.some(d => d.value === not), omen);
    }
});

// Jaguar's Smooth Talker (14 Nov, the user's): a Thonic as the round after one he lost a heart in begins; 3 less at a round's end with your shelf empty.
async function jaguarRound(name, { mine, his, mineDust = false, hisDust = false, shelf = [], lives = 4 }) {
    const hero = await tavernAgainst(fightOf('jaguar'), name);
    const room = roomOf(hero);
    room.players.BOT_MOLAR.name = 'Jaguar Cantona';
    room.players.BOT_MOLAR.lives = lives;
    room.tavernRun.shelf = [...shelf];
    if (shelf.includes('clearEye')) { hero.emit('drinkThonic', shelf.indexOf('clearEye')); await sleep(40); }
    room.tavernRun.jaguarPhase = 'talk';
    room.roundPlayers = [hero.id, 'BOT_MOLAR'];
    Object.assign(room.players[hero.id], { score: mineDust ? 0 : mine, busted: mineDust });
    Object.assign(room.players.BOT_MOLAR, { score: hisDust ? 0 : his, busted: hisDust });
    return { hero, room };
}

test("Jaguar's Smooth Talker: nothing as a round begins unless he lost a heart in the last", async () => {
    const hero = await tavernAgainst(fightOf('jaguar'), 'JagQuiet');
    const room = roomOf(hero);
    room.players.BOT_MOLAR.lives = 4;
    room.tavernRun.shelf = ['healing', 'fizzy'];
    server.beginTavernRound(codeOf(hero), room);
    assert.equal(room.tavernRun.jaguarPhase, 'talk');
    assert.deepEqual(room.tavernRun.shelf, ['healing', 'fizzy']);
    assert.ok(!room.tavernRun.abilityUsed.jaguarPhases, 'not telegraphed');
});

test("Jaguar's Smooth Talker: after a round he loses a heart, he demands a Thonic as the next begins", async () => {
    // Losing 18 to your 20, Fizzy and Healing on your shelf: nothing at the round's end; he loses a heart,
    // and as the next round begins he takes your Healing and heals it.
    let { hero, room } = await jaguarRound('JagHeal', { mine: 20, his: 18, shelf: ['fizzy', 'healing'] });
    let atEnd = false;
    hero.on('signatureMove', m => { if (m.ability === 'Smooth Talker' && /scoring/.test(m.text)) atEnd = true; });
    let move = waitFor(hero, 'signatureMove', m => m.ability === 'Smooth Talker', 4000);
    server.evaluateTavernRound(codeOf(hero));
    assert.equal(room.players.BOT_MOLAR.lives, 3, 'he loses the heart');
    assert.equal(room.tavernRun.talkNext, room.tavernRun.encounterIndex);
    assert.match((await move).text, /demands your Healing Thonic and drinks it and heals a heart/);
    assert.equal(atEnd, false);
    assert.deepEqual(room.tavernRun.shelf, ['fizzy']);
    assert.equal(room.players.BOT_MOLAR.lives, 4, 'healed');
    // No Healing: a Steady, and his dust that round scores as it lies.
    ({ hero, room } = await jaguarRound('JagSteady', { mine: 20, his: 18, shelf: ['fizzy', 'steady'] }));
    room.tavernRun.talkNext = room.tavernRun.encounterIndex;
    move = waitFor(hero, 'signatureMove', m => m.ability === 'Smooth Talker', 4000);
    server.beginTavernRound(codeOf(hero), room);
    assert.match((await move).text, /Steady.*dust this round scores as it lies/);
    assert.equal(room.tavernRun.jaguarSteady, true);
    assert.deepEqual(room.tavernRun.shelf, ['fizzy']);
    // A round he didn't lose a heart in: nothing as the next begins.
    ({ hero, room } = await jaguarRound('JagAhead', { mine: 17, his: 20, shelf: ['healing'] }));
    server.evaluateTavernRound(codeOf(hero));
    await sleep(120);
    assert.ok(!room.tavernRun.abilityUsed.jaguarPhases);
    assert.deepEqual(room.tavernRun.shelf, ['healing']);
    // A Clear-Eye stops it.
    ({ hero, room } = await jaguarRound('JagClear', { mine: 20, his: 18, shelf: ['clearEye', 'healing'] }));
    room.tavernRun.talkNext = room.tavernRun.encounterIndex;
    move = waitFor(hero, 'signatureMove', m => m.ability === 'Smooth Talker', 4000);
    server.beginTavernRound(codeOf(hero), room);
    assert.equal((await move).cancelled, true);
    assert.deepEqual(room.tavernRun.shelf, ['healing']);
});

test("Jaguar's Smooth Talker with your shelf empty: 3 less at the round's end, only when it saves him", async () => {
    let { hero, room } = await jaguarRound('JagThree', { mine: 20, his: 18 });
    const move = waitFor(hero, 'signatureMove', m => m.ability === 'Smooth Talker', 4000);
    server.evaluateTavernRound(codeOf(hero));
    assert.equal((await move).extra, '20 → 17');
    assert.equal(room.players[hero.id].lives, 2);
    assert.equal(room.players.BOT_MOLAR.lives, 4);
    // Not when 3 less wouldn't save him, nor with a Thonic on your shelf (an Elf Bar doesn't count).
    for (const [name, opts] of [['JagShort', { mine: 24, his: 18 }], ['JagShelf', { mine: 20, his: 18, shelf: ['fizzy'] }], ['JagElf', { mine: 24, his: 18, shelf: ['purpleHaze'] }]]) {
        ({ hero, room } = await jaguarRound(name, opts));
        let seen = null;
        hero.on('signatureMove', m => { if (m.ability === 'Smooth Talker' && /scoring/.test(m.text)) seen = m; });
        server.evaluateTavernRound(codeOf(hero));
        await sleep(80);
        assert.equal(seen, null, name);
    }
});

test("a hidden hand (Jaguar's Cloak, a fog bank) is shown with the round's result", async () => {
    const { hero, room } = await jaguarRound('JagReveal', { mine: 20, his: 21, lives: 2 });
    room.tavernRun.jaguarPhase = 'cloak';
    const result = waitFor(hero, 'roundResult', () => true, 4000);
    server.evaluateTavernRound(codeOf(hero));
    const r = await result;
    assert.deepEqual(r.reveal, { score: 21, busted: false });
    assert.match(r.message, /^Jaguar Cantona: 21\./);
});

test('the nameplate counts every ability use: the Hangman two, Jaguar four', async () => {
    const hangman = await tavernAgainst(fightOf('hangman'), 'MarksHang');
    roomOf(hangman).players.BOT_MOLAR.name = 'The Hangman'; // (who sits at a fresh test table)
    let st = server.getRoomState(codeOf(hangman));
    assert.deepEqual([runOf(st).abilityMax, runOf(st).abilitySpent], [2, 0]);
    assert.deepEqual(runOf(st).powerMarks, [[1, 0], [1, 0]]); // (one beside each of his powers)
    const jaguar = await tavernAgainst(fightOf('jaguar'), 'MarksJag');
    const room = roomOf(jaguar);
    room.players.BOT_MOLAR.name = 'Jaguar Cantona';
    room.players.BOT_MOLAR.lives = 2;
    room.tavernRun.jaguarPhase = 'cloak';
    st = server.getRoomState(codeOf(jaguar));
    assert.deepEqual([runOf(st).abilityMax, runOf(st).abilitySpent], [4, 1]);
    assert.deepEqual(runOf(st).powerMarks, [[2, 0], [1, 1], [1, 0]]);
});

test('Johnny Elf Bar stays ashore: not a spot aboard the Salty Swallow', () => {
    assert.ok(!server.PLACES.saltySwallow.spots.includes('elfKid'));
});

test("Jaguar's Cloak at two lives: he throws after you, his dice hidden; All In at his last costs two hearts", async () => {
    const cloaked = await tavernAgainst(fightOf('jaguar'), 'JagCloak');
    const croom = roomOf(cloaked);
    croom.players.BOT_MOLAR.lives = 2;
    croom.roundPlayers = ['BOT_MOLAR', cloaked.id]; // an even round: he'd throw first
    const cloak = waitFor(cloaked, 'signatureMove', m => m.ability === 'The Cloak', 4000);
    server.beginTavernRound(codeOf(cloaked), croom);
    await cloak;
    assert.deepEqual(croom.roundPlayers, [cloaked.id, 'BOT_MOLAR'], 'you first');
    // His turn's dice are hidden until his hand is done.
    const view = Rules.viewTurn({ ...Rules.createTurn('BOT_MOLAR'), cloaked: true, hasRolled: true, dice: [2, 4, 6, 6, 5, 1].map((value, id) => ({ id, value, status: id < 2 ? Rules.STATUS.LOCKED : Rules.STATUS.ACTIVE })) });
    assert.ok(view.dice.every(d => d.hidden && d.value === 0));

    const hero = await tavernAgainst(fightOf('jaguar'), 'JagAllIn');
    const room = roomOf(hero);
    room.players.BOT_MOLAR.lives = 1;
    const allIn = waitFor(hero, 'signatureMove', m => m.ability === 'All In', 4000);
    server.beginTavernRound(codeOf(hero), room);
    await allIn;
    hero.on('diceRolled', d => { // his first throw: a 23
        if (d.turn.playerId === 'BOT_MOLAR' && d.turn.rollCount === 1) room.turn.dice.forEach((die, i) => { die.value = [2, 4, 6, 6, 6, 5][i]; });
    });
    const result = waitFor(hero, 'roundResult', () => true, 6000);
    await playHand(hero, room, [2, 4, 1, 1, 1, 1]); // 4: you lose the round
    await result;
    assert.equal(room.players[hero.id].lives, 1, 'two hearts gone');
});

test('unknown reactions are dropped and names are passed through as plain data', async () => {
    const erin = await join('<img src=x>', 'TESTC');
    await join('Frank', 'TESTC');
    // The first reaction to arrive must be the real one: the unknown one is dropped.
    const first = waitFor(erin, 'receiveReaction');
    erin.emit('sendReaction', '<script>alert(1)</script>');
    erin.emit('sendReaction', '😀');
    const got = await first;
    assert.equal(got.emoji, '😀');
    assert.equal(got.id, erin.id, 'who sent it, so it rises from their nameplate');
    // The tavern's five (3 Nov) are allowed.
    const cheers = waitFor(erin, 'receiveReaction', r => r.emoji === '🍻');
    erin.emit('sendReaction', '🍻');
    await cheers;
});

test('the JUGS league counts each finished game by name; other tables have none', async () => {
    const ann = await join('Ann', 'JUGS');
    const bo = await join('Bo', 'JUGS');
    const updated = waitFor(ann, 'leagueUpdate', rows => rows.length === 2, 20000);
    autoPlay(ann);
    autoPlay(bo);
    ann.emit('rollDice'); bo.emit('rollDice'); // (in case the first turn was announced before autoPlay listened)
    const rows = await updated;
    assert.deepEqual(rows.map(r => r.games), [1, 1]);
    assert.deepEqual(rows.map(r => r.wins).sort(), [0, 1]);
    assert.equal(rows[0].wins, 1, 'the winner on top');
    ann.disconnect();
    bo.disconnect();
    let told = false;
    const cy = await join('Cy', 'NOTLEAGUE');
    cy.on('leagueUpdate', () => { told = true; });
    await sleep(60);
    assert.equal(told, false);
    cy.disconnect();
});

test('a multiplayer round ends with everyone\'s score, best first, and who lost a life', async () => {
    const ann = await join('Ann', 'RESULTS');
    const bo = await join('Bo', 'RESULTS');
    const room = await (async () => { await waitFor(bo, 'gameStateUpdate', s => s.playerOrder.length === 2); return server.rooms.RESULTS; })();
    room.players[ann.id].lives = 3; room.players[bo.id].lives = 3;
    const first = room.playerOrder[room.currentTurnIndex] === ann.id || room.roundPlayers[room.currentTurnIndex] === ann.id ? ann : bo;
    const second = first === ann ? bo : ann;
    const result = waitFor(ann, 'roundResult', () => true, 6000);
    await playHand(first, room, [2, 4, 6, 6, 5, 5]); // 22
    await waitFor(second, 'gameStateUpdate', s => s.currentTurnId === second.id, 3000);
    await playHand(second, room, [2, 4, 1, 1, 1, 1]); // 4
    const { results, message } = await result;
    assert.deepEqual(results.map(r => [r.id, r.score, r.busted, r.lost]), [[first.id, 22, false, false], [second.id, 4, false, true]]);
    assert.match(message, /loses a heart/);
    ann.disconnect();
    bo.disconnect();
});

test('a Tavern Crawl run plays through to the end', async () => {
    const hero = await join('Hero', 'TVRN-1');
    autoPlay(hero, () => hero.emit('leaveShop'));
    const over = await waitFor(hero, 'gameOver', () => true, 60000);
    assert.match(over.message, /Points: \d+/);
    // The 3D client's end-of-run screen reads this summary.
    const t = over.tavern;
    assert.equal(t.name, 'Hero');
    assert.equal(t.encounters.length, server.TAVERN_ENCOUNTERS.length);
    assert.equal(t.won, t.defeated === server.TAVERN_ENCOUNTERS.length);
    assert.equal(t.fellTo, t.won ? null : t.encounters[t.defeated]);
    // (Walking straight on lets a pickpocket keep what they took: that's in `events`.)
    const { fights, hearts, perfect, reached, gold, purse, events, spent } = t.breakdown;
    assert.equal(t.stats.winGold + t.stats.heartGold + t.stats.perfectGold + (t.stats.interestGold || 0) + (t.stats.miserGold || 0) + events - spent, purse);
    assert.equal(purse, t.gold);
    assert.equal(fights + hearts + perfect + reached + gold, t.points, 'the leaderboard ranks by these points');
});

// Times in the server are scaled by GAME_TIME_SCALE (0.01): the 30s turn grace is 0.3s
// here and the 2-minute empty-table grace is 1.2s.

test('a table survives everyone dropping off briefly, and they get their seats back', async () => {
    const a = await join('Ann', 'GRACE1', { token: 'ann-token', startingLives: 2 });
    const b = await join('Bob', 'GRACE1', { token: 'bob-token' });
    await waitFor(b, 'gameStateUpdate', s => s.playerOrder.length === 2);
    a.disconnect();
    b.disconnect();
    await sleep(200);
    assert.ok(server.rooms.GRACE1, 'the table is still there');

    const a2 = await join('Ann', 'GRACE1', { token: 'ann-token' });
    const state = await waitFor(a2, 'gameStateUpdate', s => s.players[a2.id]);
    assert.equal(state.playerOrder.length, 2, 'same two seats, no new player');
    assert.equal(state.startingLives, 2, 'same game, not a fresh one');
});

test('an empty table is cleared after the grace period', async () => {
    const lone = await join('Lone', 'GRACE2');
    await waitFor(lone, 'gameStateUpdate');
    lone.disconnect();
    await sleep(1500);
    assert.equal(server.rooms.GRACE2, undefined);
});

test('the player whose turn it is can reconnect and carry on', async () => {
    const c = await join('Cat', 'GRACE3', { token: 'cat-token' });
    const d = await join('Dan', 'GRACE3', { token: 'dan-token' });
    const state = await waitFor(d, 'gameStateUpdate', s => s.playerOrder.length === 2);
    const [current, currentToken, other] = state.currentTurnId === c.id ? [c, 'cat-token', d] : [d, 'dan-token', c];
    current.emit('rollDice');
    await waitFor(current, 'diceRolled');
    current.disconnect();
    await sleep(100); // well inside the 0.3s grace

    const back = await join('Back', 'GRACE3', { token: currentToken });
    const after = await waitFor(back, 'turnState', t => t.turn && t.turn.playerId === back.id);
    assert.equal(after.turn.rollCount, 1, 'same turn, with the roll they already made');
    await sleep(500); // past the grace: nothing should be forfeited now they're back
    assert.equal(server.rooms.GRACE3.roundPlayers[server.rooms.GRACE3.currentTurnIndex], back.id);
    other.disconnect();
    back.disconnect();
});

test('if they do not come back while others wait, their turn is dust', async () => {
    const e = await join('Eve', 'GRACE4', { token: 'eve-token' });
    const f = await join('Fay', 'GRACE4', { token: 'fay-token' });
    const state = await waitFor(f, 'gameStateUpdate', s => s.playerOrder.length === 2);
    const [current, waiting] = state.currentTurnId === e.id ? [e, f] : [f, e];
    const currentId = current.id;
    current.disconnect();
    const next = await waitFor(waiting, 'gameStateUpdate', s => s.currentTurnId === waiting.id, 3000);
    assert.equal(next.players[currentId].busted, true);
    waiting.disconnect();
});

test("someone away from a friends' table for two minutes leaves it; back sooner, they keep their seat (17 Nov)", async () => {
    const a = await join('Ada', 'AWAY1', { token: 'ada-away' });
    const b = await join('Bo', 'AWAY1', { token: 'bo-away' });
    const c = await join('Cy', 'AWAY1', { token: 'cy-away' });
    await waitFor(c, 'gameStateUpdate', s => s.playerOrder.length === 3);
    const room = server.rooms.AWAY1;
    // The one away is never the one whose turn it is (that's forfeited first, at 0.3 s here).
    const awayId = room.roundPlayers.find(id => id !== room.roundPlayers[room.currentTurnIndex]);
    const away = [a, b, c].find(s => s.id === awayId);
    const stays = [a, b, c].find(s => s.id !== awayId);
    away.disconnect();
    const gone = await waitFor(stays, 'gameStateUpdate', s => !s.players[awayId], 3000); // (2 minutes at 0.01 is 1.2 s)
    assert.equal(gone.playerOrder.length, 2);
    assert.ok(!room.roundPlayers.includes(awayId));
    assert.ok(room.currentTurnIndex < room.roundPlayers.length, 'the turn still points at someone at the table');
    // Back inside the two minutes: the same seat.
    const d = await join('Di', 'AWAY2', { token: 'di-away' });
    const e = await join('Ed', 'AWAY2', { token: 'ed-away' });
    await waitFor(e, 'gameStateUpdate', s => s.playerOrder.length === 2);
    const dId = d.id;
    d.disconnect();
    await sleep(300);
    const back = await join('Di', 'AWAY2', { token: 'di-away' });
    await waitFor(back, 'gameStateUpdate', s => s.players[back.id] && s.players[back.id].connected);
    await sleep(1400);
    assert.equal(server.rooms.AWAY2.playerOrder.length, 2, 'still seated after the two minutes');
    assert.ok(!server.rooms.AWAY2.players[dId]);
    [a, b, c, e, back].forEach(s => s.disconnect());
});

test("joining a friends' game already under way, you sit out until the next game (18 Nov)", async () => {
    const a = await join('Ann', 'LATE1', { token: 'ann-late' });
    const b = await join('Ben', 'LATE1', { token: 'ben-late' });
    await waitFor(b, 'gameStateUpdate', s => s.playerOrder.length === 2);
    const room = server.rooms.LATE1;
    assert.ok(!room.players[b.id].waiting, 'before anyone has played, you are dealt in');
    room.players[a.id].lives = room.startingLives - 1; // (a heart lost: the game is under way)
    const c = await join('Cal', 'LATE1', { token: 'cal-late' });
    const seen = await waitFor(c, 'gameStateUpdate', s => s.players[c.id]);
    assert.equal(seen.players[c.id].waiting, true);
    assert.equal(seen.players[c.id].lives, 0, 'no hearts this game');
    assert.ok(!room.roundPlayers.includes(c.id), 'not in this round');
    assert.ok(room.playerOrder.includes(c.id), 'but seated for the next game');
    [a, b, c].forEach(s => s.disconnect());
});

test("a Tavern Crawl is one person's: someone else at its table is turned away; its owner can come back (17 Nov)", async () => {
    const owner = await join('Owner', 'TVRN-ONE1', { token: 'owner-crawl' });
    await waitFor(owner, 'gameStateUpdate');
    const other = await join('Other', 'TVRN-ONE1', { token: 'other-crawl' });
    await waitFor(other, 'crawlTaken');
    const room = server.rooms['TVRN-ONE1'];
    assert.equal(Object.keys(room.players).filter(id => id !== 'BOT_MOLAR').length, 1, 'only the owner is seated');
    assert.ok(room.players[owner.id]);
    // The owner, back on another connection with their token, still gets their seat.
    owner.disconnect();
    await sleep(50);
    const back = await join('Owner', 'TVRN-ONE1', { token: 'owner-crawl' });
    await waitFor(back, 'gameStateUpdate', s => s.players[back.id]);
    [other, back].forEach(s => s.disconnect());
});

test('a bot waits for you instead of playing to an empty room', async () => {
    const g = await join('Gil', 'TVRN-GRACE', { token: 'gil-token' });
    await waitFor(g, 'gameStateUpdate');
    g.disconnect();
    await sleep(400);
    const room = server.rooms['TVRN-GRACE'];
    assert.ok(room);
    const rollsBefore = room.turn ? room.turn.rollCount : 0;
    await sleep(400);
    assert.equal(room.turn ? room.turn.rollCount : 0, rollsBefore, 'the bot is paused');

    const g2 = await join('Gil', 'TVRN-GRACE', { token: 'gil-token' });
    autoPlay(g2, () => g2.emit('leaveShop'));
    const over = await waitFor(g2, 'gameOver', () => true, 60000);
    assert.match(over.message, /Points: [0-9]+/);
});

test('the last die goes into its slot by itself once it lands', async () => {
    const h = await join('Hal', 'LASTDIE');
    const i = await join('Ivy', 'LASTDIE');
    const state = await waitFor(i, 'gameStateUpdate', s => s.playerOrder.length === 2);
    const current = state.currentTurnId === h.id ? h : i;

    current.emit('rollDice');
    const first = await waitFor(current, 'diceRolled');
    await sleep(first.animationMs * 0.01 + 20);
    first.turn.dice.slice(0, 5).forEach(d => current.emit('toggleDie', d.id)); // keep five
    await sleep(50);
    current.emit('rollDice'); // roll the last one

    const finished = await waitFor(current, 'turnState', d => d.event && d.event.type === 'finalized', 3000);
    assert.equal(finished.turn.dice.filter(d => d.status === 'active').length, 0, 'nothing left to tap');
    assert.equal(finished.turn.finalized, true, 'ready for End Turn');
    const stillTheirTurn = server.rooms.LASTDIE.roundPlayers[server.rooms.LASTDIE.currentTurnIndex];
    assert.equal(stillTheirTurn, current.id, 'the player still ends the turn themselves');
    h.disconnect();
    i.disconnect();
});

test('bots finish their turns even when the server is too busy to keep its timers in order', async () => {
    // The server runs in this process: hog its event loop in bursts so timers pile up and
    // fire late together (the bot used to stall when its "what next?" check ran first).
    let seed = 7;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const hog = setInterval(() => { const end = Date.now() + 5 + rnd() * 35; while (Date.now() < end) { /* busy */ } }, 3);
    try {
        const games = [1, 2, 3].map(async n => {
            const solo = await join(`Busy${n}`, `TVRN-BUSY${n}`);
            // (The first fight's end is enough: the bot has played its turns through to it, whoever won.
            // A whole run takes too long under this load, and would go on loading the tests after it.)
            const ended = Promise.race([waitFor(solo, 'gameOver', () => true, 60000), waitFor(solo, 'offerShop', () => true, 60000)]);
            autoPlay(solo);
            solo.emit('rollDice'); // in case the first turn was announced before autoPlay listened
            const end = await ended;
            solo.disconnect();
            return end;
        });
        const results = await Promise.all(games);
        assert.equal(results.length, 3);
    } finally {
        clearInterval(hog);
    }
});

// ---- Thom's Thonics ----

let tavernTables = 0;

// A fresh Tavern Crawl table with one player. Returns the socket, its room code and the room.
async function tavernTable(name, extra = {}) {
    const roomCode = `TVRN-T${++tavernTables}`;
    const hero = await join(name, roomCode, extra);
    await waitFor(hero, 'gameStateUpdate', s => s.playerOrder.includes(hero.id));
    // (These tables test how things work, on the usual 3 hearts; McGrath's fight itself is on 2.)
    const room = server.rooms[roomCode];
    room.startingLives = BALANCE.playerHearts;
    room.players[hero.id].lives = BALANCE.playerHearts;
    return { hero, roomCode, room };
}

const runOf = state => state.tavernRun;
const nextState = (socket, predicate = () => true) => waitFor(socket, 'gameStateUpdate', predicate);

// Opens Thom's cart straight away, with the given purse.
async function atThoms(name, purse) {
    const t = await tavernTable(name);
    t.room.tavernRun.shop = { stock: ['healing', 'lastGasp'] };
    t.room.tavernRun.purse = purse;
    t.room.roundPlayers = [];
    return t;
}

// Plays the player's turn with the dice they're given: one roll, the values swapped in on
// the server, every die kept, then End Turn.
async function playHand(hero, room, values) {
    hero.emit('rollDice');
    const rolled = await waitFor(hero, 'diceRolled', d => d.turn.playerId === hero.id);
    room.turn.dice.forEach((d, i) => { d.value = values[i]; });
    await sleep(rolled.animationMs * 0.01 + 20);
    // (Since 4 Nov keeping the last die holds the hand complete; End Turn fixes and ends it.)
    const complete = waitFor(hero, 'turnState', d => d.turn && d.turn.playerId === hero.id && (d.turn.complete || d.turn.finalized));
    room.turn.dice.forEach(d => hero.emit('toggleDie', d.id));
    await complete;
    hero.emit('endTurn');
}

// Every roll the opponent makes comes up all 1s, so they dust.
function opponentAlwaysDusts(hero, room) {
    hero.on('diceRolled', d => {
        if (d.turn.playerId !== 'BOT_MOLAR' || !room.turn) return;
        room.turn.dice.forEach(die => { if (die.status === 'active') die.value = 1; });
    });
}

test('an opponent who can no longer win keeps what is left and ends the round', async () => {
    const { hero, room } = await tavernTable('Unbeatable');
    room.players.BOT_MOLAR.lives = 3;
    // The opponent's first throw is all 1s: whatever they keep, 24 is then out of reach.
    let throws = 0;
    hero.on('diceRolled', d => {
        if (d.turn.playerId !== 'BOT_MOLAR') return;
        throws++;
        if (throws === 1) room.turn.dice.forEach(die => { if (die.status === 'active') die.value = 1; });
    });
    const result = waitFor(hero, 'roundResult', () => true, 8000);
    await playHand(hero, room, [2, 4, 6, 6, 6, 6]); // a perfect 24 to beat
    await result;
    assert.equal(throws, 1, 'no throw after 24 became impossible: they kept the rest');
    assert.equal(room.players.BOT_MOLAR.lives, 2, 'and lost the round');
});

test('Thom sells a Thonic for its price and puts it on the shelf', async () => {
    const { hero, room } = await atThoms('Buyer', 200);
    const bought = nextState(hero, s => runOf(s).shelf.length === 1);
    hero.emit('buyThonic', 'healing');
    const run = runOf(await bought);
    assert.equal(run.purse, 200 - PRICE.healing);
    assert.deepEqual(run.shelf.map(t => t.id), ['healing']);
    assert.equal(room.tavernRun.stats.spent, PRICE.healing);
    assert.equal(run.shop.stock.length, 2, 'the cart is still open');
});

test('Thom refuses what you cannot afford, unknown Thonics and bad input', async () => {
    const { hero, room } = await atThoms('Broke', 1);
    for (const bad of ['healing', 'lastGasp', 'fizzy', 'elixir', 'toString', '__proto__', 42, null, { id: 'healing' }, ['healing']]) hero.emit('buyThonic', bad);
    await sleep(80);
    assert.equal(room.tavernRun.purse, 1, 'nothing was charged');
    assert.deepEqual(room.tavernRun.shelf, []);
    assert.equal(room.tavernRun.stats.spent, 0);
});

test('the shelf holds three Thonics at most', async () => {
    const { hero, room } = await atThoms('Hoarder', 1000);
    for (let i = 0; i < 5; i++) hero.emit('buyThonic', 'healing');
    await sleep(100);
    assert.equal(room.tavernRun.shelf.length, BALANCE.shelfSize);
    // Each one costs half its first price more than the one before (BALANCE.priceRise).
    const paid = Array.from({ length: BALANCE.shelfSize }, (_, i) => Math.ceil(PRICE.healing * (1 + BALANCE.priceRise * i))).reduce((a, b) => a + b, 0);
    assert.equal(room.tavernRun.purse, 1000 - paid);
});

test('the Shrine, the hot tub and each kind of Thonic cost more every time (priceRise)', async () => {
    const { hero, room } = await atThoms('Regular', 1000);
    const priceOf = id => runOf(server.getRoomState(Object.keys(server.rooms).find(c => server.rooms[c] === room))).shop.stock.find(t => t.id === id).price;
    assert.equal(priceOf('healing'), PRICE.healing);
    hero.emit('buyThonic', 'healing');
    await sleep(40);
    assert.equal(priceOf('healing'), Math.ceil(PRICE.healing * (1 + BALANCE.priceRise)), 'the second Healing costs more');
    room.tavernRun.bought = { shrine: 2, hotTub: 1 };
    const prices = runOf(server.getRoomState(Object.keys(server.rooms).find(c => server.rooms[c] === room))).prices;
    assert.equal(prices.shrine, Math.ceil(BALANCE.interlude.shrinePrice * (1 + BALANCE.priceRise * 2)));
    assert.equal(prices.hotTub, Math.ceil(BALANCE.interlude.hotTubPrice * (1 + BALANCE.priceRise)));
});

test('nothing can be bought once the cart has gone, and leaving starts the next fight', async () => {
    const { hero, room } = await atThoms('Leaver', 500);
    room.tavernRun.encounterIndex = fightOf('klarg');
    const next = nextState(hero, s => !runOf(s).shop);
    hero.emit('leaveShop');
    const state = await next;
    assert.equal(runOf(state).enemy.name, 'Klarg');
    assert.equal(state.currentTurnId, hero.id, 'the player starts the new fight');
    hero.emit('buyThonic', 'healing');
    hero.emit('leaveShop');
    await sleep(80);
    assert.equal(room.tavernRun.purse, 500);
    assert.equal(room.tavernRun.encounterIndex, fightOf('klarg'), 'leaving twice does not skip an opponent');
});

test('play again cannot restart a run while Thom\'s cart is open', async () => {
    const { hero, room } = await atThoms('Restarter', 300);
    hero.emit('playAgain');
    await sleep(80);
    assert.ok(room.tavernRun.shop, 'still at Thom\'s');
    assert.equal(room.tavernRun.purse, 300);
});

test('the Ghoul and Gourd: you on 3 hearts against McGrath 1, Frak, Danhausen and the Duke 2, Martha 3; Brodor 4', async () => {
    const roomCode = `TVRN-H${++tavernTables}`;
    const hero = await join('Hearty', roomCode);
    await waitFor(hero, 'gameStateUpdate', s => s.playerOrder.includes(hero.id));
    const room = server.rooms[roomCode];
    assert.equal(room.players[hero.id].lives, 3, 'McGrath: you on 3');
    assert.equal(room.players.BOT_MOLAR.lives, 1, 'and him on 1');
    for (const [id, you, them] of [['frak', 3, 2], ['danhausen', 3, 2], ['duke', 3, 2], ['martha', 3, 3], ['sylvester', 3, 3], ['brodor', 3, 4]]) {
        room.tavernRun.encounterIndex = fightOf(id);
        server.resetTavernEncounter(roomCode);
        assert.equal(room.players[hero.id].lives, you, `${id}: you`);
        assert.equal(room.players.BOT_MOLAR.lives, them, `${id}: them`);
        assert.equal(room.startingLives, you, 'a Healing or a 24 fills up to that');
    }
});

test('a Healing Thonic gives back a heart, on your turn before you roll', async () => {
    const { hero, room } = await tavernTable('Healer');
    room.tavernRun.shelf = ['healing', 'healing'];
    const me = room.players[hero.id];

    hero.emit('drinkThonic', 0); // full hearts: nothing to heal
    await sleep(60);
    assert.equal(room.tavernRun.shelf.length, 2, 'not wasted at full hearts');

    me.lives = 2;
    const used = waitFor(hero, 'thonicUsed');
    const healed = nextState(hero, s => s.players[hero.id].lives === 3);
    hero.emit('drinkThonic', 0);
    assert.equal((await used).id, 'healing');
    const state = await healed;
    assert.equal(runOf(state).shelf.length, 1);
    assert.equal(room.tavernRun.stats.thonicsDrunk, 1);

    me.lives = 2;
    hero.emit('rollDice');
    await waitFor(hero, 'diceRolled');
    hero.emit('drinkThonic', 0); // after rolling: too late
    await sleep(60);
    assert.equal(me.lives, 2);
    assert.equal(room.tavernRun.shelf.length, 1);
});

test('Thonics ignore bad shelf slots, other players\' turns and classic tables', async () => {
    const { hero, room } = await tavernTable('Slots');
    room.tavernRun.shelf = ['healing', 'lastGasp'];
    room.players[hero.id].lives = 1;
    for (const bad of [-1, 2, 5, 1.5, '0', null, {}, 1]) hero.emit('drinkThonic', bad); // slot 1 = Last Gasp, not drinkable
    await sleep(80);
    assert.equal(room.players[hero.id].lives, 1);
    assert.deepEqual(room.tavernRun.shelf, ['healing', 'lastGasp']);

    // The opponent's turn.
    room.currentTurnIndex = 1;
    room.turn = null;
    server.rooms[Object.keys(server.rooms).find(c => server.rooms[c] === room)].turn = null;
    hero.emit('drinkThonic', 0);
    await sleep(60);
    assert.equal(room.players[hero.id].lives, 1, 'not on the opponent\'s turn');

    const a = await join('Classic', 'THOMTEST');
    await join('Classic2', 'THOMTEST');
    a.emit('buyThonic', 'healing');
    a.emit('drinkThonic', 0);
    a.emit('leaveShop');
    await sleep(60);
    assert.equal(server.rooms.THOMTEST.tavernRun, null, 'classic tables have no run');
});

test('Last Gasp keeps you on your last heart once, then the run can end', async () => {
    const { hero, room } = await tavernTable('Gasper');
    room.tavernRun.shelf = ['lastGasp'];
    room.players[hero.id].lives = 1;
    const used = waitFor(hero, 'thonicUsed', u => u.id === 'lastGasp', 4000);
    const saved = nextState(hero, s => s.currentTurnId === hero.id && runOf(s).shelf.length === 0, 4000);
    await playHand(hero, room, [1, 1, 1, 1, 1, 1]); // dust: loses a heart
    await used;
    const after = await saved;
    assert.equal(after.players[hero.id].lives, 1, 'still on one heart');
    assert.equal(room.tavernRun.runComplete, false);

    const over = waitFor(hero, 'gameOver', () => true, 4000);
    await playHand(hero, room, [1, 1, 1, 1, 1, 1]);
    assert.equal((await over).tavern.won, false, 'no Thonic left this time');
});

test('a perfect 24 is counted but pays no gold', async () => {
    const { hero, room } = await tavernTable('Perfect');
    const ended = nextState(hero, s => s.currentTurnId !== hero.id);
    await playHand(hero, room, [2, 4, 6, 6, 6, 6]);
    await ended;
    assert.equal(room.tavernRun.stats.perfect24s, 1);
    assert.equal(room.tavernRun.stats.perfectGold, 0);
    assert.equal(room.tavernRun.purse, 0);
});

test('beating an opponent pays for the win and the hearts left, then one event: the thief, the Stranger or two spots', async () => {
    const { hero, room } = await tavernTable('Winner');
    room.players.BOT_MOLAR.lives = 1;
    room.players[hero.id].lives = 2;
    opponentAlwaysDusts(hero, room);
    const won = waitFor(hero, 'offerShop', () => true, 5000);
    await playHand(hero, room, [2, 4, 5, 5, 5, 5]); // 20, no perfect-24 gold
    const offer = await won;
    const G = BALANCE.gold;
    assert.deepEqual(offer.gold, { win: G.winFirst, hearts: 2 * G.perHeartLeft, heartsLeft: 2, perHeart: G.perHeartLeft }, 'what the summary screen shows');
    assert.equal(offer.place, 1);
    assert.ok(offer.at > 0, 'a key, so the summary shows once');
    assert.equal(offer.nextEnemy, 'Frak');
    assert.equal(room.tavernRun.purse, G.winFirst + 2 * G.perHeartLeft);
    assert.equal(room.tavernRun.stats.heartsSpared, 2, 'for the points');
    assert.deepEqual(room.tavernRun.lastWin, offer);
    assert.equal(room.tavernRun.shop, null, 'no cart until you go to Thom');
    assert.equal(room.tavernRun.pendingKeepsakeChoices, null, 'no keepsake after a win any more');
    const interlude = room.tavernRun.interlude;
    hero.emit('rollDice'); // no fighting between fights
    await sleep(60);
    assert.equal(room.turn ? room.turn.hasRolled : false, false);
    if (interlude.stage === 'pickpocket') {
        assert.equal(interlude.steal, Math.floor(room.tavernRun.purse * BALANCE.interlude.pickpocketShare), 'a share of the purse (half since 21 Oct)');
        return;
    }
    if (interlude.stage === 'stranger' || interlude.stage === 'darren') return;
    assert.equal(interlude.stage, 'choose');
    assert.equal(interlude.spots.length, 2);
    assert.equal(new Set(interlude.spots).size, 2, 'two different spots');
    interlude.spots.forEach(id => assert.ok(['thom', 'shrine', 'hotTub', 'elfKid'].includes(id), id));
});

// Puts the run between fights at the given stage, with the given purse.
async function betweenFights(name, interlude, purse = 200) {
    const t = await tavernTable(name);
    t.room.tavernRun.interlude = interlude;
    t.room.tavernRun.purse = purse;
    t.room.roundPlayers = [];
    return t;
}

test('going to Thom opens his cart: Healing and two others', async () => {
    const { hero, room } = await betweenFights('ToThom', { stage: 'choose', spots: ['shrine', 'thom'] });
    hero.emit('chooseSpot', 'diceDen'); // not one of the two
    await sleep(50);
    assert.equal(room.tavernRun.interlude.stage, 'choose');
    hero.emit('chooseSpot', 'thom');
    await nextState(hero, s => runOf(s).shop);
    assert.equal(room.tavernRun.interlude, null);
    const stock = room.tavernRun.shop.stock;
    assert.equal(stock.length, 3, 'three Thonics on the cart');
    assert.equal(stock[0], 'healing', 'Healing is always there');
    assert.equal(new Set(stock).size, 3, 'no Thonic twice');
    stock.forEach(id => assert.ok(['healing', 'lastGasp', 'fizzy', 'secondThoughts', 'steady', 'clearEye'].includes(id)));

    hero.emit('rollDice'); // no fighting while the cart is open
    await sleep(60);
    assert.equal(room.turn ? room.turn.hasRolled : false, false);
});

test('the Shrine to the Lady: light a candle, and she grants a blessing at random', async () => {
    const seen = new Set();
    for (let n = 0; n < 24; n++) {
        const { hero, room } = await betweenFights(`Pilgrim${n}`, { stage: 'choose', spots: ['shrine', 'thom'] }, 50 + BALANCE.interlude.shrinePrice);
        hero.emit('chooseSpot', 'shrine');
        await nextState(hero, s => runOf(s).interlude.stage === 'shrine');
        hero.emit('shrinePick', 'gold'); // the old choices are gone
        await sleep(20);
        assert.equal(room.tavernRun.interlude.stage, 'shrine');
        hero.emit('shrinePick', 'pray');
        const after = await nextState(hero, s => runOf(s).interlude.stage === 'done');
        const { gift } = runOf(after).interlude;
        seen.add(gift);
        assert.equal(room.tavernRun.purse, 50, 'a candle costs shrinePrice; a blessing, not gold');
        if (gift === 'favour') {
            hero.emit('moveOn');
            const fight = await nextState(hero, s => !runOf(s).interlude);
            assert.equal(fight.players[hero.id].lives, heartsAt(room.tavernRun.encounterIndex) + BALANCE.interlude.favourHearts, 'an extra heart this fight');
        } else {
            assert.equal(gift, 'grace');
            assert.equal(runOf(after).ladysGrace, true);
        }
    }
    assert.deepEqual([...seen].sort(), ['favour', 'grace'], 'both blessings come up');

    // Already carrying her Grace: she gives her Favour instead.
    for (let n = 0; n < 8; n++) {
        const { hero, room } = await betweenFights(`Graced${n}`, { stage: 'shrine' });
        room.tavernRun.ladysGrace = true;
        hero.emit('shrinePick', 'pray');
        const after = await nextState(hero, s => runOf(s).interlude.stage === 'done');
        assert.equal(runOf(after).interlude.gift, 'favour');
    }
});

test("the Lady's Grace saves a dust once, then is gone", async () => {
    const { hero, room } = await tavernTable('Graceful');
    room.tavernRun.ladysGrace = true;
    room.players.BOT_MOLAR.lives = 9;
    const saved = waitFor(hero, 'blessingUsed', () => true, 5000);
    const result = waitFor(hero, 'roundResult', () => true, 5000);
    await playHand(hero, room, [1, 1, 3, 3, 5, 5]); // no 2 or 4: dust
    await Promise.all([saved, result]);
    assert.equal(room.players[hero.id].lives, BALANCE.playerHearts, 'no heart lost');
    assert.equal(room.tavernRun.ladysGrace, false, 'used up');
});

test('the Dice Den: bet, then roll two dice against the gambler until someone wins', async () => {
    for (let n = 0; n < 6; n++) {
        const { hero, room } = await betweenFights(`Gambler${n}`, { stage: 'diceDen', bets: [5, 10], bet: null, throws: [] }, 8);
        hero.emit('diceRoll'); // no bet yet
        for (const bad of [10, 7, -5, '5', null, 1e9]) hero.emit('diceBet', bad); // 10: the purse is short
        await sleep(40);
        assert.equal(room.tavernRun.interlude.stage, 'diceDen');
        assert.equal(room.tavernRun.interlude.bet, null);
        assert.equal(room.tavernRun.interlude.throws.length, 0);
        hero.emit('diceBet', 5);
        await nextState(hero, s => runOf(s).interlude.bet === 5);
        hero.emit('diceBet', 0); // the bet stands once placed
        await sleep(30);
        assert.equal(room.tavernRun.interlude.stage, 'diceDen');
        assert.equal(room.tavernRun.purse, 8, 'nothing paid until a throw is won or lost');
        // Throw until someone wins (a tie throws again).
        for (let i = 0; i < 30 && room.tavernRun.interlude.stage === 'diceDen'; i++) {
            const before = room.tavernRun.interlude.throws.length;
            hero.emit('diceRoll');
            await nextState(hero, s => runOf(s).interlude.stage === 'done' || runOf(s).interlude.throws.length > before);
        }
        const { throws, won, bet } = room.tavernRun.interlude;
        assert.equal(bet, 5);
        const sum = d => d[0] + d[1];
        throws.slice(0, -1).forEach(t => assert.equal(sum(t.you), sum(t.them), 'earlier throws were ties'));
        const last = throws.at(-1);
        assert.equal(won, sum(last.you) > sum(last.them));
        assert.notEqual(sum(last.you), sum(last.them));
        assert.equal(room.tavernRun.purse, won ? 13 : 3);
        assert.equal(room.tavernRun.stats.eventGold, won ? 5 : -5);
        hero.emit('diceRoll'); // over: no more throws
        await sleep(30);
        assert.equal(room.tavernRun.purse, won ? 13 : 3);
    }
    const { hero, room } = await betweenFights('Walker', { stage: 'diceDen', bets: [5, 10], bet: null, throws: [] }, 8);
    hero.emit('diceBet', 0);
    await nextState(hero, s => runOf(s).interlude.stage === 'done');
    assert.equal(room.tavernRun.purse, 8, 'declining costs nothing');
});

test('the Hooded Stranger: a keepsake, and the next fight starts a heart short', async () => {
    const { hero, room } = await betweenFights('Hooded', { stage: 'choose', spots: ['shrine', 'thom'] });
    hero.emit('chooseSpot', 'stranger'); // not a spot any more
    await sleep(40);
    assert.equal(room.tavernRun.interlude.stage, 'choose');
    room.tavernRun.interlude = server.strangerOffer(room);
    const offers = room.tavernRun.interlude.offers;
    assert.equal(offers.length, BALANCE.interlude.strangerOffers);
    hero.emit('strangerPick', 'notAKeepsake');
    await sleep(40);
    assert.equal(room.tavernRun.keepsakes.length, 0);
    hero.emit('strangerPick', offers[1].id);
    await nextState(hero, s => runOf(s).interlude.stage === 'done');
    assert.deepEqual(room.tavernRun.keepsakes.map(k => k.id), [offers[1].id]);
    hero.emit('moveOn');
    const fight = await nextState(hero, s => !runOf(s).interlude);
    assert.equal(fight.players[hero.id].lives, heartsAt(room.tavernRun.encounterIndex) - 1, 'this fight a heart short');
    assert.ok(BALANCE.interlude.strangerHearts < BALANCE.playerHearts);
    assert.equal(room.tavernRun.nextFightHearts, null, 'only this one');

    // Turning him down costs nothing, even after a fight that ended on one heart.
    const b = await betweenFights('Hooded2', { stage: 'stranger', offers, hearts: BALANCE.interlude.strangerHearts });
    b.room.players[b.hero.id].lives = 1;
    b.hero.emit('strangerPick', null);
    await nextState(b.hero, s => runOf(s).interlude.stage === 'done');
    b.hero.emit('moveOn');
    const fight2 = await nextState(b.hero, s => !runOf(s).interlude);
    assert.equal(fight2.players[b.hero.id].lives, heartsAt(b.room.tavernRun.encounterIndex));
    assert.equal(b.room.tavernRun.keepsakes.length, 0);
});

// Hands the player a keepsake as the Stranger would.
async function takeKeepsake(hero, room, id) {
    room.tavernRun.interlude = server.strangerOffer(room);
    room.tavernRun.interlude.offers = [{ id, name: id, text: '' }];
    hero.emit('strangerPick', id);
    return nextState(hero, s => runOf(s).interlude.stage === 'done');
}

// A turn's dice with these values kept (for rollFaceFor in the keepsake tests).
const keptTurn = (playerId, kept) => ({ playerId, dice: [0, 1, 2, 3, 4, 5].map(id => (id - 1 < kept.length && id > 0 ? { id, value: kept[id - 1], status: Rules.STATUS.LOCKED } : { id, value: 0, status: 'active' })) });

test("the Loaded Die: a 2 or a 4 until you've kept both, then 4, 5 or 6; the opponent's dice are fair", async () => {
    const { hero, room } = await tavernTable('Loaded');
    room.tavernRun.keepsakes.push({ id: 'loadedDie', name: 'Loaded Die', text: '' });
    hero.emit('rollDice');
    const rolled = await waitFor(hero, 'diceRolled', d => d.turn.playerId === hero.id);
    assert.ok([2, 4].includes(rolled.turn.dice[0].value), 'on the table: a 2 or a 4');
    const faces = (kept, id = 0) => new Set(Array.from({ length: 400 }, () => server.rollFaceFor(room, keptTurn(hero.id, kept))({ id })));
    assert.deepEqual([...faces([])].sort(), [2, 4], 'both still needed');
    assert.deepEqual([...faces([2, 6])], [4], 'the 4 still needed');
    assert.deepEqual([...faces([4])], [2], 'the 2 still needed');
    assert.deepEqual([...faces([2, 4])].sort(), [4, 5, 6], 'both kept');
    const mine = server.rollFaceFor(room, keptTurn(hero.id, [])), theirs = server.rollFaceFor(room, { playerId: 'BOT_MOLAR' });
    const others = new Set(), bot = new Set();
    for (let i = 0; i < 600; i++) {
        others.add(mine({ id: 3 }));
        bot.add(theirs({ id: 0 }));
    }
    assert.equal(others.size, 6, 'the other five are fair');
    assert.equal(bot.size, 6, "the opponent's first die is fair");
});

test('the Potion Belt: a third shelf slot, and it comes with a Healing Thonic', async () => {
    const { hero, room } = await betweenFights('Belted', { stage: 'choose', spots: ['shrine', 'thom'] }, 1000);
    room.tavernRun.shelf = ['fizzy', 'steady'];
    const done = await takeKeepsake(hero, room, 'potionBelt');
    assert.equal(runOf(done).shelfSize, BALANCE.shelfSize + 1);
    assert.deepEqual(shelfOf(room), ['fizzy', 'steady', 'healing'], 'the Healing fills the new slot');
    room.tavernRun.shelf = ['fizzy'];
    room.tavernRun.shop = { stock: ['healing', 'lastGasp', 'steady'] };
    room.tavernRun.interlude = null;
    ['healing', 'lastGasp', 'steady'].forEach(id => hero.emit('buyThonic', id));
    await sleep(60);
    assert.deepEqual(shelfOf(room), ['fizzy', 'healing', 'lastGasp'], 'three slots, no more');
});

test("Thom's Loyalty Card: Thom is always on offer, and the first Thonic each visit is free", async () => {
    const { hero, room } = await betweenFights('Loyal', { stage: 'choose', spots: ['shrine', 'diceDen'] }, 500);
    await takeKeepsake(hero, room, 'loyaltyCard');
    for (let i = 0; i < 100; i++) {
        const spots = server.pickSpots(room);
        assert.ok(spots.includes('thom'), `Thom among ${spots}`);
        assert.equal(new Set(spots).size, 2);
    }
    room.tavernRun.interlude = { stage: 'choose', spots: ['thom', 'shrine'] };
    hero.emit('chooseSpot', 'thom');
    const open = await nextState(hero, s => runOf(s).shop);
    assert.equal(runOf(open).shop.free, true);
    hero.emit('buyThonic', 'healing');
    const first = await nextState(hero, s => runOf(s).shelf.length === 1);
    assert.equal(room.tavernRun.purse, 500, 'free');
    assert.equal(runOf(first).shop.free, false);
    hero.emit('buyThonic', room.tavernRun.shop.stock[1]);
    await nextState(hero, s => runOf(s).shelf.length === 2);
    assert.equal(room.tavernRun.purse, 500 - BALANCE.thonicPrices[room.tavernRun.shop.stock[1]], 'the second one costs');
    assert.equal(room.tavernRun.stats.spent, BALANCE.thonicPrices[room.tavernRun.shop.stock[1]]);
});

test('the Pickpocket: roll a 4, 5 or 6 to catch him, else he gets away; then the next fight', async () => {
    const seen = new Set();
    for (let n = 0; n < 12; n++) {
        const { hero, room } = await betweenFights(`Chaser${n}`, { stage: 'pickpocket', steal: 50, catchOn: 4 }, 200);
        hero.emit('chooseSpot', 'thom'); // not until he's dealt with
        hero.emit('pickpocket', 'on'); // not before the roll
        await sleep(30);
        assert.equal(room.tavernRun.interlude.stage, 'pickpocket');
        assert.equal(room.tavernRun.interlude.roll, undefined);
        hero.emit('pickpocket', 'roll');
        await nextState(hero, s => runOf(s).interlude.roll);
        const { roll, caught, lost } = room.tavernRun.interlude;
        seen.add(caught);
        assert.ok(roll >= 1 && roll <= 6);
        assert.equal(caught, roll >= 4);
        assert.equal(lost, caught ? 0 : 50);
        assert.equal(room.tavernRun.purse, caught ? 200 : 150);
        hero.emit('pickpocket', 'roll'); // once only
        await sleep(30);
        assert.equal(room.tavernRun.interlude.roll, roll);
        assert.equal(room.tavernRun.purse, caught ? 200 : 150);
        hero.emit('pickpocket', 'on');
        await nextState(hero, s => !runOf(s).interlude); // the thief is the walk's one event
        assert.equal(room.tavernRun.shop, null);
        assert.equal(room.tavernRun.purse, caught ? 200 : 150);
        assert.equal(room.tavernRun.stats.eventGold, 0 - lost);
    }
    assert.equal(seen.size, 2, 'in 12 tries he was both caught and got away');

    // Walk on without rolling and he gets away; walk on after rolling and nothing more is lost.
    const walk = await betweenFights('Walker2', { stage: 'pickpocket', steal: 50, catchOn: 4 }, 200);
    walk.hero.emit('leaveShop'); // the classic page walks straight on
    await nextState(walk.hero, s => !runOf(s).interlude);
    assert.equal(walk.room.tavernRun.purse, 150);
    const rolled = await betweenFights('Walker3', { stage: 'pickpocket', steal: 50, catchOn: 4, roll: 2, caught: false, lost: 50 }, 150);
    rolled.hero.emit('moveOn');
    await nextState(rolled.hero, s => !runOf(s).interlude);
    assert.equal(rolled.room.tavernRun.purse, 150);
});

test('after a random event, Look around: the two spots follow (the thief, the Stranger, Darren)', async () => {
    const steps = [
        ['pickpocket', { stage: 'pickpocket', steal: 50, catchOn: 4 }, hero => hero.emit('pickpocket', 'roll')],
        ['darren', { stage: 'darren', smashOn: 2, giftOn: 4 }, hero => hero.emit('darren', 'roll')],
        ['stranger', null, (hero, room) => hero.emit('strangerPick', null)]
    ];
    for (const [name, interlude, finish] of steps) {
        const { hero, room } = await betweenFights(`Wander-${name}`, interlude || { stage: 'choose', spots: [] }, 200);
        if (!interlude) room.tavernRun.interlude = server.strangerOffer(room);
        hero.emit('lookAround'); // not before the event is over
        await sleep(30);
        assert.notEqual(room.tavernRun.interlude.stage, 'choose');
        finish(hero, room);
        await sleep(40);
        hero.emit('lookAround');
        const looked = await nextState(hero, s => runOf(s).interlude && runOf(s).interlude.stage === 'choose');
        const choose = runOf(looked).interlude;
        assert.equal(choose.spots.length, 2, `${name}: two spots`);
        assert.equal(choose.after, name);
        hero.emit('lookAround'); // once only
        await sleep(30);
        assert.equal(room.tavernRun.interlude.after, name);
    }
});

test("the Lady's Favour adds a heart to what the next fight starts on, even after the Stranger's price", async () => {
    const { hero, room } = await betweenFights('Blessed', { stage: 'shrine' }, 100);
    room.tavernRun.nextFightHearts = BALANCE.interlude.strangerHearts;
    for (let i = 0; i < 40; i++) {
        room.tavernRun.interlude = { stage: 'shrine' };
        room.tavernRun.ladysGrace = true; // so it's always her Favour
        room.tavernRun.nextFightHearts = BALANCE.interlude.strangerHearts;
        hero.emit('shrinePick', 'pray');
        await nextState(hero, s => runOf(s).interlude.stage === 'done');
        if (room.tavernRun.interlude.gift === 'favour') break;
    }
    assert.equal(room.tavernRun.nextFightHearts, BALANCE.interlude.strangerHearts + BALANCE.interlude.favourHearts);
});

test("Thom's back shelf: two keepsakes for gold; buy one and it's yours, the gold spent", async () => {
    const { hero, room } = await betweenFights('Collector', { stage: 'choose', spots: ['thom', 'shrine'] }, 1000);
    hero.emit('chooseSpot', 'thom');
    const open = await nextState(hero, s => runOf(s).shop);
    const wares = runOf(open).shop.keepsakes;
    assert.equal(wares.length, BALANCE.thomKeepsakes, 'two on the back shelf');
    wares.forEach(k => assert.equal(k.price, BALANCE.keepsakePrices[k.id]));
    const k = wares[0];
    hero.emit('buyKeepsake', k.id);
    const after = await nextState(hero, s => runOf(s).keepsakes.some(x => x.id === k.id));
    assert.equal(runOf(after).purse, 1000 - k.price);
    assert.equal(room.tavernRun.stats.spent, k.price);
    assert.ok(!runOf(after).shop.keepsakes.some(x => x.id === k.id), 'off the shelf');
    hero.emit('buyKeepsake', k.id); // once only
    await sleep(30);
    assert.equal(room.tavernRun.purse, 1000 - k.price);

    // Too dear: nothing changes.
    const short = Math.min(...Object.values(BALANCE.keepsakePrices)) - 1; // less than the cheapest
    const poor = await betweenFights('Skint2', { stage: 'choose', spots: ['thom', 'shrine'] }, short);
    poor.hero.emit('chooseSpot', 'thom');
    const poorOpen = await nextState(poor.hero, s => runOf(s).shop);
    poor.hero.emit('buyKeepsake', runOf(poorOpen).shop.keepsakes[0].id);
    await sleep(30);
    assert.equal(poor.room.tavernRun.purse, short);
    assert.equal(poor.room.tavernRun.keepsakes.length, 0);
});

test('the Shrine and the hot tub cost gold: not offered when the purse is short, and not for free', async () => {
    const { hero, room } = await betweenFights('Penniless', { stage: 'shrine' }, BALANCE.interlude.shrinePrice - 1);
    hero.emit('shrinePick', 'pray');
    await sleep(30);
    assert.equal(room.tavernRun.interlude.stage, 'shrine', 'no candle without the gold');
    room.tavernRun.purse = 0;
    for (let i = 0; i < 30; i++) {
        const spots = server.pickSpots(room);
        assert.ok(!spots.includes('shrine') && !spots.includes('hotTub'), 'not offered with an empty purse');
    }
});

test("Darren Snakehands: one die: a Thonic smashes, a free one, or a free one and gold; then the next fight", async () => {
    const seen = new Set();
    for (let n = 0; n < 15; n++) {
        const { hero, room } = await betweenFights(`Bumped${n}`, { stage: 'darren', smashOn: 2, giftOn: 4 }, 10);
        room.tavernRun.shelf = ['healing'];
        hero.emit('darren', 'on'); // not before the roll
        await sleep(20);
        assert.equal(room.tavernRun.interlude.stage, 'darren');
        hero.emit('darren', 'roll');
        await nextState(hero, s => runOf(s).interlude.roll);
        const d = room.tavernRun.interlude;
        seen.add(d.outcome);
        if (d.roll <= 2) {
            assert.equal(d.outcome, 'smash');
            assert.equal(d.smashed.id, 'healing');
            assert.deepEqual(room.tavernRun.shelf, [], 'the Thonic is gone');
            assert.equal(room.tavernRun.purse, 10);
        } else if (d.roll <= 4) {
            assert.equal(d.outcome, 'gift');
            assert.equal(room.tavernRun.shelf.length, 2, 'a free Thonic');
            assert.equal(room.tavernRun.shelf[1], d.thonic.id);
            assert.equal(room.tavernRun.purse, 10);
        } else {
            assert.equal(d.outcome, 'catch');
            assert.equal(room.tavernRun.shelf.length, 2);
            assert.equal(d.gold, BALANCE.interlude.darrenCatchGold);
            assert.equal(room.tavernRun.purse, 10 + BALANCE.interlude.darrenCatchGold);
        }
        hero.emit('darren', 'roll'); // once only
        hero.emit('darren', 'on');
        await nextState(hero, s => !runOf(s).interlude); // the walk's one event
        assert.equal(room.tavernRun.interlude, null);
    }
    assert.ok(seen.size >= 2, `outcomes seen: ${[...seen]}`);

    // An empty shelf: you pay for the glass. A full one: the free Thonic comes as gold.
    let paid = false, full = false;
    for (let n = 0; n < 30 && !(paid && full); n++) {
        const { hero, room } = await betweenFights(`Glass${n}`, { stage: 'darren', smashOn: 2, giftOn: 4 }, 10);
        const empty = n % 2 === 0;
        room.tavernRun.shelf = empty ? [] : ['healing', 'fizzy'];
        hero.emit('darren', 'roll');
        await nextState(hero, s => runOf(s).interlude.roll);
        const d = room.tavernRun.interlude;
        if (empty && d.outcome === 'smash') { paid = true; assert.equal(d.paid, BALANCE.interlude.darrenGlass); assert.equal(room.tavernRun.purse, 10 - BALANCE.interlude.darrenGlass); }
        if (!empty && d.outcome === 'gift') { full = true; assert.equal(d.gold, BALANCE.interlude.darrenFullShelfGold); assert.equal(room.tavernRun.shelf.length, 2); assert.equal(room.tavernRun.purse, 10 + BALANCE.interlude.darrenFullShelfGold); }
    }
    assert.ok(paid && full, 'both seen');
});

test('the Wild Magic Hot Tub: a soak (hotTubPrice) and a wild surge, on one of your dice for the next fight', async () => {
    const seen = new Set();
    for (let n = 0; n < 25; n++) {
        const { hero, room } = await betweenFights(`Soak${n}`, { stage: 'choose', spots: ['hotTub', 'thom'] }, 100);
        hero.emit('chooseSpot', 'hotTub');
        await nextState(hero, s => runOf(s).interlude.stage === 'hotTub');
        hero.emit('hotTub', 'soak');
        const done = await nextState(hero, s => runOf(s).interlude.stage === 'done');
        const surge = runOf(done).interlude.surge;
        seen.add(surge.id);
        assert.ok(['noOnes', 'twin', 'lucky', 'scalding', 'soggy', 'pruney'].includes(surge.id));
        assert.ok(surge.name && surge.text);
        assert.equal(room.tavernRun.purse, 100 - BALANCE.interlude.hotTubPrice, 'a soak costs hotTubPrice');
        if (surge.id === 'pruney') assert.equal(room.tavernRun.nextFightHearts, heartsAt(room.tavernRun.encounterIndex) - 1);
        else assert.equal(room.tavernRun.nextFightSurge, surge.id);
        hero.emit('moveOn');
        const fight = await nextState(hero, s => !runOf(s).interlude);
        assert.equal(room.tavernRun.nextFightSurge, null, 'taken up by the fight');
        if (surge.id === 'pruney') {
            assert.equal(fight.players[hero.id].lives, heartsAt(room.tavernRun.encounterIndex) - 1);
            assert.equal(runOf(fight).tubSurge, null);
        } else {
            assert.equal(runOf(fight).tubSurge.id, surge.id);
            assert.equal(runOf(fight).tubSurge.die, BALANCE.interlude.hotTubDie);
        }
    }
    assert.ok(seen.size >= 3, `surges seen: ${[...seen]}`);
});

test("the hot tub's surges: the die never rolls a 1, never a 6, only 4-6, always 6, or keeps the better of two", () => {
    const room = { mode: 'tavern-crawl', tavernRun: { keepsakes: [], tubSurge: null } };
    const die = BALANCE.interlude.hotTubDie;
    const faces = (surge, turn = { playerId: 'P', rollCount: 1, dice: [] }, id = die) => {
        room.tavernRun.tubSurge = surge;
        const face = server.rollFaceFor(room, turn);
        return Array.from({ length: 600 }, () => face({ id }));
    };
    assert.ok(!faces('noOnes').includes(1));
    assert.ok(!faces('soggy').includes(6));
    assert.deepEqual([...new Set(faces('lucky'))].sort(), [4, 5, 6]);
    assert.ok(faces('scalding').every(v => v === 6));
    const twin = faces('twin', { playerId: 'P', rollCount: 2, dice: [{ id: 0, value: 2, status: Rules.STATUS.LOCKED }, { id: 2, value: 4, status: Rules.STATUS.LOCKED }] });
    const mean = twin.reduce((a, b) => a + b, 0) / twin.length;
    assert.ok(mean > 4.2, `the higher of two averages ~4.47: ${mean}`);
    // In a cursed round the better is the lower.
    room.tavernRun.roundEffect = { kind: 'curse', by: 'opponent' };
    const low = faces('twin', { playerId: 'P', rollCount: 2, dice: [{ id: 0, value: 2, status: Rules.STATUS.LOCKED }, { id: 2, value: 4, status: Rules.STATUS.LOCKED }] });
    const lowMean = low.reduce((a, b) => a + b, 0) / low.length;
    assert.ok(lowMean < 2.8, `cursed: the lower of two averages ~2.53: ${lowMean}`);
    room.tavernRun.roundEffect = null;
    // The roll that lost is kept for the ghost die (diceRolled.ghosts).
    const turn = { playerId: 'P', rollCount: 2, dice: [] };
    room.tavernRun.tubSurge = 'twin';
    const face = server.rollFaceFor(room, turn);
    for (let i = 0; i < 50 && !turn.ghosts.length; i++) face({ id: die });
    const ghost = turn.ghosts[0];
    assert.ok(ghost && ghost.die === die && ghost.kept !== ghost.lost && ghost.kind === 'tub', 'the losing roll is recorded');
    assert.equal(new Set(faces('noOnes', undefined, die === 0 ? 1 : 0)).size, 6, 'only that die');
    assert.equal(new Set(faces('noOnes', { playerId: 'BOT_MOLAR', rollCount: 1, dice: [] })).size, 6, "not the opponent's dice");
});

test('the Dice Den only appears when the purse covers its smallest bet', async () => {
    const { room } = await betweenFights('Skint', { stage: 'choose', spots: ['thom', 'shrine'] }, 3);
    for (let i = 0; i < 20; i++) {
        assert.ok(!server.pickSpots(room).includes('diceDen'), 'not with 3 gold');
    }
});

test('the Hooded Stranger finds you now and then, instead of the spots, until his keepsakes are yours', async () => {
    const { hero, room } = await betweenFights('Collector', { stage: 'choose', spots: ['shrine', 'thom'] });
    room.tavernRun.encounterIndex = fightOf('duke'); // (after Danhausen: the thief may strike)
    const walks = n => {
        const seen = { pickpocket: 0, stranger: 0, darren: 0, choose: 0 };
        for (let i = 0; i < n; i++) {
            room.tavernRun.thieves = {}; // (the odds of each event; the cap per place has its own test)
            server.startInterlude(room, null);
            seen[room.tavernRun.interlude.stage]++;
            if (room.tavernRun.interlude.stage === 'choose') assert.ok(!room.tavernRun.interlude.spots.includes('stranger'));
        }
        return seen;
    };
    // 200 gold to steal: the thief 25%, then the Stranger 20% of the rest (15%), else the spots.
    const seen = walks(4000);
    const share = k => seen[k] / 4000;
    assert.ok(Math.abs(share('pickpocket') - 0.25) < 0.04, `thief ${share('pickpocket')}`);
    assert.ok(Math.abs(share('stranger') - 0.15) < 0.04, `Stranger ${share('stranger')}`);
    // Then, at the Ghoul and Gourd, Darren 15% of what is left (9%).
    assert.ok(Math.abs(share('darren') - 0.09) < 0.03, `Darren ${share('darren')}`);

    // Take a keepsake from him five times: then your pockets are full, and he stops coming. (Since 24 Nov every
    // keepsake is on offer from the start, the Shield and the Loaded Die too.)
    for (let i = 0; i < 5; i++) {
        room.tavernRun.interlude = server.strangerOffer(room);
        hero.emit('strangerPick', room.tavernRun.interlude.offers[0].id);
        await nextState(hero, s => runOf(s).interlude.stage === 'done');
    }
    const ids = room.tavernRun.keepsakes.map(k => k.id);
    assert.equal(new Set(ids).size, 5, 'five, none twice');
    assert.equal(walks(400).stranger, 0, 'pockets full');
});

test('the shelf and purse survive a reconnect', async () => {
    const { hero, roomCode, room } = await tavernTable('Comeback', { token: 'comeback-token' });
    room.tavernRun.shelf = ['healing', 'lastGasp'];
    room.tavernRun.purse = 220;
    hero.disconnect();
    await sleep(30);
    const back = await join('Comeback', roomCode, { token: 'comeback-token' });
    const state = await nextState(back, s => s.players[back.id]);
    assert.deepEqual(runOf(state).shelf.map(t => t.id), ['healing', 'lastGasp']);
    assert.equal(runOf(state).purse, 220);
});

test('full runs through the spots between fights keep the books straight', async () => {
    const runs = [1, 2, 3, 4].map(async n => {
        const { hero, room } = await tavernTable(`Shopper${n}`);
        autoPlay(hero, async () => {
            // Between fights: deal with the pickpocket (that's the walk), or go wherever comes
            // first. At Thom's, try to buy everything (the server refuses what the purse can't cover).
            const run = room.tavernRun;
            if (run.interlude.stage === 'pickpocket' || run.interlude.stage === 'darren') {
                hero.emit(run.interlude.stage, 'roll');
                await sleep(20);
                hero.emit(run.interlude.stage, 'on');
                return;
            }
            if (run.interlude.stage === 'invitation') { // after Martha: on to the final
                hero.emit('moveOn');
                return;
            }
            if (run.interlude.stage === 'stranger') {
                hero.emit('strangerPick', run.interlude.offers[0].id);
                setTimeout(() => hero.emit('moveOn'), 20);
                return;
            }
            const spot = run.interlude.spots[0];
            hero.emit('chooseSpot', spot);
            await sleep(20);
            if (spot === 'thom') run.shop.stock.forEach(id => hero.emit('buyThonic', id));
            if (spot === 'shrine') hero.emit('shrinePick', n % 2 ? 'gold' : 'healing');
            if (spot === 'hotTub') hero.emit('hotTub', 'soak');
            if (spot === 'diceDen') {
                hero.emit('diceBet', 5);
                for (let i = 0; i < 20 && run.interlude.stage === 'diceDen'; i++) { hero.emit('diceRoll'); await sleep(10); }
            }
            setTimeout(() => hero.emit('moveOn'), 20);
        });
        // At the start of each turn, drink what can be drunk then: Healing once a heart is lost,
        // Clear-Eye, Steady. (Refused ones stay on the shelf.)
        hero.on('turnState', ({ turn }) => {
            if (!turn || turn.playerId !== hero.id || turn.hasRolled) return;
            const shelf = room.tavernRun.shelf;
            const want = ['steady', 'clearEye'];
            if (room.players[hero.id].lives < 3) want.push('healing');
            const slot = shelf.findIndex(id => want.includes(id));
            if (slot >= 0) hero.emit('drinkThonic', slot);
        });
        const over = waitFor(hero, 'gameOver', () => true, 90000);
        hero.emit('rollDice'); // the first turn was announced before autoPlay was listening
        // If a run ever stalls, say where it stood.
        const t = (await over.catch(err => {
            const r = room, turn = r.turn;
            throw new Error(`${err.message}: opponent ${r.tavernRun.encounterIndex}, lives ${JSON.stringify(r.roundPlayers.map(id => r.players[id].lives))}, turn ${turn && JSON.stringify({ player: turn.playerId === hero.id ? 'hero' : turn.playerId, rolled: turn.hasRolled, finalized: turn.finalized, ended: turn.ended, dice: turn.dice.map(d => d.status + ':' + d.value) })}, shop ${!!r.tavernRun.shop}, shelf ${r.tavernRun.shelf}, paused ${r.botPaused}, index ${r.currentTurnIndex}, round ${r.roundNumber}/${r.tavernRun.encounterRound}, scores ${JSON.stringify(r.roundPlayers.map(id => [r.players[id].score, r.players[id].busted, r.players[id].connected]))}, key ${turn && turn.key}, epoch ${r.turnEpoch}`);
        })).tavern;
        const { fights, hearts, perfect, reached, gold, events, spent } = t.breakdown;
        const st = room.tavernRun.stats;
        assert.equal(st.winGold + st.heartGold + st.perfectGold + (st.interestGold || 0) + (st.miserGold || 0) + events - spent, t.gold, 'purse = earned + interest + events - spent');
        assert.equal(t.gold, room.tavernRun.purse);
        assert.equal(fights + hearts + perfect + reached + gold, t.points, 'the points add up');
        assert.equal(gold, t.gold * BALANCE.points.perGold, 'gold left, converted');
        assert.equal(reached, t.won ? 0 : (t.defeated + 1) * BALANCE.points.reachedPerPlace);
        assert.ok(room.tavernRun.purse >= 0, 'the purse never goes negative');
        const belt = room.tavernRun.keepsakes.some(k => k.id === 'potionBelt') ? BALANCE.keepsakes.beltSlots : 0;
        assert.ok(room.tavernRun.shelf.length <= BALANCE.shelfSize + belt, 'Darren never overfills the shelf');
        assert.equal(spent, room.tavernRun.stats.spent);
        return t;
    });
    const results = await Promise.all(runs);
    assert.equal(results.length, 4);
});

// ---- Step 2: Fizzy, Second Thoughts, Steady, Clear-Eye ----

// Rolls for the player and swaps in the given values (only for dice that were thrown), then
// waits until the dice may be touched.
async function rollWith(hero, room, values) {
    hero.emit('rollDice');
    const rolled = await waitFor(hero, 'diceRolled', d => d.turn.playerId === hero.id);
    room.turn.dice.forEach((d, i) => { if (d.status === 'active' && values[i] !== undefined) d.value = values[i]; });
    await sleep(rolled.animationMs * 0.01 + 20);
}

const keep = async (hero, ids) => { ids.forEach(id => hero.emit('toggleDie', id)); await sleep(40); };
const shelfOf = room => room.tavernRun.shelf.slice();

test('Fizzy Thomic rerolls the 1s after a roll, once, and only then', async () => {
    const { hero, room } = await tavernTable('Fizzer');
    room.tavernRun.shelf = ['fizzy', 'fizzy'];
    hero.emit('drinkThonic', 0); // before rolling: nothing to reroll
    await sleep(50);
    assert.equal(room.tavernRun.shelf.length, 2);

    await rollWith(hero, room, [1, 1, 3, 2, 4, 6]);
    const thrown = waitFor(hero, 'diceRolled', d => Array.isArray(d.rerolled));
    const used = waitFor(hero, 'thonicUsed', u => u.id === 'fizzy');
    hero.emit('drinkThonic', 0);
    const again = await thrown;
    await used;
    assert.deepEqual(again.rerolled, [0, 1], 'only the two 1s are thrown');
    assert.equal(room.tavernRun.shelf.length, 1);
    assert.deepEqual(room.turn.dice.slice(2).map(d => d.value), [3, 2, 4, 6], 'the other dice are untouched');
    assert.equal(room.turn.rollCount, 1, 'not a new roll');

    room.turn.dice.forEach(d => { d.value = d.value === 1 ? 5 : d.value; });
    await sleep(again.animationMs * 0.01 + 20);
    hero.emit('drinkThonic', 0); // no 1s showing now
    await sleep(50);
    assert.equal(room.tavernRun.shelf.length, 1, 'kept when there are no 1s');
});

test('Fizzy Thomic on a last die kept as it landed on a 1: it goes back in play and is thrown again (23 Nov)', async () => {
    const { hero, room } = await tavernTable('LastFizz');
    room.tavernRun.shelf = ['fizzy', 'steady'];
    await rollWith(hero, room, [2, 3, 6, 6, 6, 6]);
    await keep(hero, [0, 2, 3, 4, 5]); // the 2 and four 6s: still needing the 4
    await rollWith(hero, room, [undefined, 1]);
    await sleep(60);
    assert.equal(room.turn.dice[1].status, 'lockedThisTurn', 'kept as it landed');
    assert.ok(room.turn.finalized, 'the hand is finished (dust, for now)');
    const unpin = pinFaces([4]);
    const thrown = waitFor(hero, 'diceRolled', d => Array.isArray(d.rerolled));
    hero.emit('drinkThonic', 0);
    const again = await thrown;
    unpin();
    assert.deepEqual(again.rerolled, [1]);
    assert.equal(room.turn.dice[1].value, 4);
    assert.equal(room.turn.dice[1].status, 'active', 'loose again, to be kept by a tap');
    assert.deepEqual(shelfOf(room), ['steady']);
    await sleep(again.animationMs * 0.01 + 20);
    await keep(hero, [1]);
    const ended = waitFor(hero, 'turnState', d => d.event && d.event.type === 'finalized', 3000);
    hero.emit('endTurn');
    await ended;
    assert.equal(room.turn.outcome ? room.turn.outcome.score : room.players[hero.id].score, 24);
});

test('Second Thoughts puts back a kept die, which may then be rolled without keeping another', async () => {
    const { hero, room } = await tavernTable('Rethinker');
    room.tavernRun.shelf = ['secondThoughts'];
    await rollWith(hero, room, [2, 4, 1, 1, 1, 1]);
    await keep(hero, [0, 1]); // keep the 2 and 4
    await rollWith(hero, room, [2, 4, 1, 1, 1, 1]); // they're now kept from an earlier roll
    assert.equal(room.turn.dice[0].status, 'permanentlyLocked');

    for (const bad of [undefined, 2, 99, '0', 1.5]) hero.emit('drinkThonic', 0, bad); // not a die kept earlier
    await sleep(60);
    assert.deepEqual(shelfOf(room), ['secondThoughts'], 'refused: kept on the shelf');

    const used = waitFor(hero, 'thonicUsed', u => u.id === 'secondThoughts');
    hero.emit('drinkThonic', 0, 1);
    await used;
    assert.equal(room.turn.dice[1].status, 'active', 'the 4 is back in play');
    assert.equal(room.turn.locksThisRoll, 0);
    assert.equal(Rules.canRoll(room.turn), true, 'may roll without keeping another die');
    hero.emit('rollDice');
    await waitFor(hero, 'diceRolled', d => d.turn.rollCount === 3);
    assert.deepEqual(shelfOf(room), []);
});

test('keeping your last die waits for End Turn: until then a die kept this throw can go back', async () => {
    const { hero, room } = await tavernTable('Slip');
    await rollWith(hero, room, [2, 4, 6, 6, 5, 1]);
    const complete = waitFor(hero, 'turnState', d => d.turn && d.turn.complete);
    await keep(hero, [0, 1, 2, 3, 4, 5]);
    await complete;
    assert.equal(room.turn.finalized, false, 'not fixed yet');
    hero.emit('toggleDie', 5); // a slip: the 1 goes back
    await sleep(40);
    assert.equal(room.turn.dice[5].status, 'active');
    assert.equal(room.turn.complete, false);
    assert.equal(Rules.canRoll(room.turn), true, 'and the last die can be thrown');
    // Kept again, End Turn fixes the hand and ends the turn.
    hero.emit('toggleDie', 5);
    await sleep(40);
    const scored = nextState(hero, st => st.currentTurnId !== hero.id);
    hero.emit('endTurn');
    const st = await scored;
    assert.equal(st.players[hero.id].score, 18);
});

test("the crawl leaderboard keeps each name's best and counts every run, for an average", () => {
    // A name's saved line (runs and their total), then two more runs; and a line saved before runs were counted.
    const board = server.normalizeLeaderboard([
        { name: 'Ann', points: 900, gold: 40, runs: 3, total: 1500 },
        { name: 'Ann', points: 400, gold: 10 },
        { name: 'Ann', points: 1200, gold: 55 },
        { name: 'Bo', points: 700, gold: 5 }
    ]);
    assert.deepEqual(board, [
        { name: 'Ann', points: 1200, gold: 55, runs: 5, total: 3100, wins: 0 },
        { name: 'Bo', points: 700, gold: 5, runs: 1, total: 700, wins: 0 }
    ]);
});

test('the leaderboard shows the furthest reached, crawls won and a nemesis (24 Nov)', () => {
    // Reached Brodor (met him); his crawls ended by Brodor twice and Vaelin once.
    ['molar', 'frak', 'sylvester', 'brodor'].forEach(id => server.metOf('LegendA').add(id));
    server.recordFall('LegendA', 'vaelin');
    server.recordFall('LegendA', 'brodor');
    server.recordFall('legenda ', 'brodor');
    const plain = l => ({ furthest: l.furthest, wins: l.wins, nemesis: l.nemesis && { name: l.nemesis.name, times: l.nemesis.times } });
    assert.deepEqual(plain(server.legendOf('LegendA', 0)), { furthest: 'Brodor', wins: 0, nemesis: { name: 'Brodor', times: 2 } });
    // A champion from before wins were counted counts as one; a tie goes to the opponent further on.
    ['molar', 'jaguar', 'beat:jaguar'].forEach(id => server.metOf('LegendB').add(id));
    server.recordFall('LegendB', 'frak');
    server.recordFall('LegendB', 'klarg');
    assert.deepEqual(plain(server.legendOf('LegendB', 0)), { furthest: 'champion', wins: 1, nemesis: { name: 'Klarg', times: 1 } });
    assert.equal(server.legendOf('LegendB', 3).wins, 3);
    assert.deepEqual(plain(server.legendOf('Nobody', 0)), { furthest: null, wins: 0, nemesis: null });
    // Winning the crawl counts on the board.
    assert.equal(server.normalizeLeaderboard([{ name: 'C', points: 5, gold: 0, wins: 1 }, { name: 'C', points: 9, gold: 0, wins: 1 }])[0].wins, 2);
});

test('each player sees only the opponents they have reached themselves on the board (26 Nov)', () => {
    const board = server.normalizeLeaderboard([{ name: 'FarGone', points: 99999, gold: 0 }, { name: 'Kingpin', points: 99998, gold: 0, wins: 1 }, { name: 'EarlyBird', points: 99997, gold: 0 }]);
    ['molar', 'frak', 'sylvester', 'klarg'].forEach(id => server.metOf('FarGone').add(id));
    server.recordFall('FarGone', 'klarg');
    ['molar', 'jaguar', 'beat:jaguar'].forEach(id => server.metOf('Kingpin').add(id));
    server.metOf('Peeker').add('molar'); server.metOf('Peeker').add('frak'); server.metOf('Peeker').add('sylvester');
    const lineOf = (viewer, name) => {
        const rows = server.boardFor(viewer).filter(e => e.name === name);
        return rows[0];
    };
    server.__setBoard(board);
    try {
        const peek = lineOf('Peeker', 'FarGone');
        assert.equal(peek.furthest, null);
        assert.equal(peek.furthestHidden, true);
        assert.deepEqual(peek.nemesis, { name: null, times: 1, hidden: true });
        assert.ok(!JSON.stringify(server.boardFor('Peeker')).includes('Klarg'), 'no hidden name is sent');
        assert.ok(!JSON.stringify(server.boardFor('Peeker')).includes('furthestId'));
        // Their own line in full; someone who has got as far sees it; nobody (incognito) sees nothing.
        assert.equal(lineOf('fargone ', 'FarGone').furthest, 'Klarg');
        assert.equal(lineOf('FarGone', 'FarGone').nemesis.name, 'Klarg');
        server.metOf('Follower2').add('klarg');
        assert.equal(lineOf('Follower2', 'FarGone').furthest, 'Klarg');
        assert.equal(lineOf('', 'FarGone').furthestHidden, true);
        // Everyone before the furthest they've reached counts as seen, met or not (Peeker met Sylvester: Frak's line shows).
        server.metOf('EarlyBird').add('molar'); server.metOf('EarlyBird').add('frak');
        server.recordFall('EarlyBird', 'frak');
        server.metOf('Skipper2').add('sylvester');
        assert.equal(lineOf('Skipper2', 'EarlyBird').furthest, 'Frak');
        assert.equal(lineOf('Skipper2', 'EarlyBird').nemesis.name, 'Frak');
        assert.equal(lineOf('Kingpin', 'FarGone').furthest, 'Klarg', 'a champion sees them all');
        // A champion's crown is no spoiler.
        assert.equal(lineOf('', 'Kingpin').furthest, 'champion');
        assert.equal(lineOf('', 'Kingpin').wins, 1);
    } finally { server.__setBoard(null); }
});

test('no thief until Danhausen is beaten, and Thom always offered after Frak', async () => {
    const { room } = await tavernTable('EarlyDays');
    const run = room.tavernRun;
    const walk = fight => { run.encounterIndex = fight; run.thieves = {}; run.purse = 200; server.startInterlude(room, { defeated: 'Someone', nextEnemy: 'Someone', gold: { win: 0, hearts: 0 } }); return run.interlude; };
    // After McGrath and after Frak: never a thief.
    for (const fight of [fightOf('frak'), fightOf('danhausen')]) {
        for (let i = 0; i < 300; i++) assert.notEqual(walk(fight).stage, 'pickpocket');
    }
    // After Danhausen: the thief again, about as often as before.
    let thieves = 0;
    for (let i = 0; i < 400; i++) if (walk(fightOf('duke')).stage === 'pickpocket') thieves++;
    assert.ok(thieves > 60 && thieves < 140, `thief after Danhausen ${thieves} in 400`);
    // After Frak, Thom's cart is always one of the two spots; after the others, not always.
    run.keepsakes = [];
    run.encounterIndex = fightOf('danhausen');
    for (let i = 0; i < 200; i++) assert.ok(server.pickSpots(room).includes('thom'), 'Thom after Frak');
    run.encounterIndex = fightOf('duke');
    let without = 0;
    for (let i = 0; i < 200; i++) if (!server.pickSpots(room).includes('thom')) without++;
    assert.ok(without > 0, 'after Danhausen Thom keeps his usual chance');
});

test('Thom at least once in the Yawning Portal\'s first two stops, after Sylvester or after Vaelin (24 Nov)', async () => {
    const { room } = await tavernTable('PortalThom');
    const run = room.tavernRun;
    run.keepsakes = [];
    run.purse = 200; // (every spot affordable)
    let thomEither = 0, thomAfterSylvester = 0;
    for (let i = 0; i < 200; i++) {
        run.thomOffered = [];
        run.encounterIndex = fightOf('vaelin'); // (Sylvester just beaten)
        const first = server.pickSpots(room).includes('thom');
        if (first) thomAfterSylvester++;
        run.encounterIndex = fightOf('stason'); // (Vaelin just beaten)
        const second = server.pickSpots(room).includes('thom');
        if (first || second) thomEither++;
        if (!first) assert.ok(second, 'missed after Sylvester: there after Vaelin');
    }
    assert.equal(thomEither, 200);
    assert.ok(thomAfterSylvester > 0 && thomAfterSylvester < 200, 'after Sylvester he keeps his usual chance');
});

test('a thief strikes at most twice at any one place', async () => {
    const { room } = await tavernTable('Robbed');
    const run = room.tavernRun;
    const thievesAt = fight => {
        run.encounterIndex = fight;
        let seen = 0;
        for (let i = 0; i < 300; i++) {
            run.purse = 100;
            server.startInterlude(room, { defeated: 'Someone', nextEnemy: 'Someone', gold: { win: 0, hearts: 0 } });
            if (run.interlude.stage === 'pickpocket') seen++;
        }
        return seen;
    };
    assert.equal(thievesAt(fightOf('duke')), 2, 'the Ghoul and Gourd'); // (no thief before Danhausen is beaten: its own test)
    assert.equal(thievesAt(fightOf('vaelin')), 2, 'the Yawning Portal starts afresh');
});

test('Second Thoughts reopens a finished hand', async () => {
    const { hero, room } = await tavernTable('Reopener');
    room.tavernRun.shelf = ['secondThoughts'];
    await rollWith(hero, room, [1, 1, 1, 1, 1, 1]);
    const finished = waitFor(hero, 'turnState', d => d.turn && d.turn.complete);
    await keep(hero, [0, 1, 2, 3, 4, 5]); // dust, held for End Turn
    await finished;
    hero.emit('drinkThonic', 0, 5);
    await sleep(60);
    assert.equal(room.turn.finalized, false, 'the hand is open again');
    assert.equal(room.turn.complete, false);
    assert.equal(room.turn.outcome, null);
    assert.equal(room.turn.dice[5].status, 'active');
    assert.equal(Rules.canRoll(room.turn), true);
    hero.emit('endTurn'); // can't end an open hand
    await sleep(40);
    assert.equal(room.turn.ended, false);
});

test('Steady Thonic: a dust hand scores its dice as they lie, drunk before or after the dust', async () => {
    for (const when of ['before', 'after']) {
        const { hero, room } = await tavernTable(`Steady-${when}`);
        room.tavernRun.shelf = ['steady', 'steady'];
        if (when === 'before') { hero.emit('drinkThonic', 0); await sleep(50); }
        await rollWith(hero, room, [1, 6, 5, 1, 3, 6]);
        const finished = waitFor(hero, 'turnState', d => d.turn && (d.turn.complete || d.turn.finalized));
        await keep(hero, [0, 1, 2, 3, 4, 5]);
        await finished;
        if (when === 'after') { hero.emit('drinkThonic', 0); await sleep(50); }
        assert.equal(room.turn.steady, true);
        hero.emit('drinkThonic', 0); // a second one this turn: refused
        await sleep(40);
        assert.equal(room.tavernRun.shelf.length, 1, 'only one Steady per turn');
        const scored = nextState(hero, s => s.currentTurnId !== hero.id);
        hero.emit('endTurn');
        const state = await scored;
        assert.equal(state.players[hero.id].busted, false, `${when}: not dust`);
        assert.equal(state.players[hero.id].score, 22, `${when}: 1 + 6 + 5 + 1 + 3 + 6, no 2 or 4 needed`);
    }
});

test('Clear-Eye waits and cancels the opponent\'s next ability: Klarg\'s steal; it waits for Rokr\'s stars', async () => {
    const klarg = await tavernAgainst(fightOf('klarg'), 'ClearKlarg');
    const kroom = server.rooms[Object.keys(server.rooms).find(c => server.rooms[c].players[klarg.id])];
    kroom.tavernRun.shelf = ['clearEye', 'clearEye'];
    // In order: Klarg's move (cancelled), then the Clear-Eye, and only then the roll (the user's
    // call, 23 Oct: abilities play before the dice are thrown).
    const order = [];
    klarg.on('diceRolled', () => order.push('roll'));
    klarg.on('signatureMove', m => order.push(m.cancelled ? `${m.ability} cancelled` : m.ability));
    klarg.on('thonicUsed', u => { if (/is cancelled/.test(u.text)) order.push('clear-eye'); });
    const drunk = waitFor(klarg, 'thonicUsed', u => u.id === 'clearEye', 8000);
    klarg.emit('drinkThonic', 0);
    assert.match((await drunk).text, /Klarg's next Reach Around will be cancelled/);
    klarg.emit('drinkThonic', 0); // one waiting at a time
    await sleep(40);
    assert.equal(kroom.tavernRun.shelf.length, 1);
    const cancelled = waitFor(klarg, 'thonicUsed', u => /Reach Around is cancelled/.test(u.text), 8000);
    const unpin = pinFaces([2, 1, 1, 3, 3, 5]); // a 2 shows: he reaches
    klarg.emit('rollDice');
    const rolled = await waitFor(klarg, 'diceRolled', () => true, 8000);
    unpin();
    await cancelled;
    await sleep(60);
    assert.equal(rolled.turn.dice.filter(d => d.status === 'stolen').length, 0, 'no die stolen');
    assert.deepEqual(order.slice(0, 3), ['Reach Around cancelled', 'clear-eye', 'roll']);
    assert.equal(kroom.tavernRun.abilityUsed.reachAround, 1, 'the steal is spent');
    assert.equal(kroom.tavernRun.clearEyeArmed, false);
    // Nothing left to cancel this fight (his second steal spent too): a second one is refused.
    kroom.tavernRun.abilityUsed.reachAround = 2;
    kroom.turn.hasRolled = false;
    klarg.emit('drinkThonic', 0);
    await sleep(40);
    assert.equal(kroom.tavernRun.shelf.length, 1);
    assert.equal(kroom.tavernRun.clearEyeArmed, false);

    const rokr = await tavernAgainst(fightOf('rokr'), 'ClearRokr');
    const rroom = server.rooms[Object.keys(server.rooms).find(c => server.rooms[c].players[rokr.id])];
    rroom.tavernRun.shelf = ['clearEye'];
    rroom.tavernRun.abilityRound = 99; // not yet: it waits
    rokr.emit('drinkThonic', 0);
    await sleep(40);
    rokr.emit('rollDice');
    const seen = await waitFor(rokr, 'diceRolled', () => true, 8000);
    assert.ok(!seen.turn.blurActive, 'no constellations yet');
    assert.equal(rroom.tavernRun.clearEyeArmed, true, 'still waiting for them');
});

test('Clear-Eye is refused against The Molar (no ability) and after rolling', async () => {
    const { hero, room } = await tavernTable('ClearMolar');
    room.tavernRun.shelf = ['clearEye'];
    hero.emit('drinkThonic', 0);
    await sleep(50);
    assert.deepEqual(shelfOf(room), ['clearEye'], 'The Molar has no ability to block');

    room.tavernRun.encounterIndex = fightOf('klarg'); // pretend it's Klarg now
    await rollWith(hero, room, [2, 4, 6, 6, 6, 6]);
    hero.emit('drinkThonic', 0);
    await sleep(50);
    assert.deepEqual(shelfOf(room), ['clearEye'], 'too late once rolled');
});

test('Clear-Eye stops the Hangman\'s Ace of Spades', async () => {
    // The Hangman at one life turns 18+ into 24, unless Clear-Eye was drunk this round. (His Dead
    // Eye already spent here, so the Clear-Eye waits for the Ace.)
    for (const clear of [true, false]) {
        const hang = await tavernAgainst(fightOf('hangman'), `Hang-${clear}`);
        const hroom = server.rooms[Object.keys(server.rooms).find(c => server.rooms[c].players[hang.id])];
        hroom.tavernRun.abilityUsed.deadEye = 1;
        hroom.players.BOT_MOLAR.lives = 1;
        if (clear) { hroom.tavernRun.shelf = ['clearEye']; hang.emit('drinkThonic', 0); await sleep(40); }
        let ace = false;
        hang.on('signatureMove', m => { if (m.ability === 'The Ace of Spades' && !m.cancelled) ace = true; });
        hang.on('diceRolled', d => { // his first roll: a 20 he will keep whole
            if (d.turn.playerId === 'BOT_MOLAR' && d.turn.rollCount === 1) hroom.turn.dice.forEach((die, i) => { die.value = [2, 4, 5, 5, 5, 5][i]; });
        });
        const result = waitFor(hang, 'roundResult', () => true, 4000);
        await playHand(hang, hroom, [2, 4, 1, 1, 1, 1]); // the player scores 4
        await result;
        assert.equal(ace, !clear, clear ? 'no Ace this round' : 'the Ace without Clear-Eye');
        assert.equal(hroom.players.BOT_MOLAR.lives, 1, 'the Ace of Spades wins him no heart back (23 Nov)');
    }
});

test('a rolled 24 from an opponent restores a life, up to their lives for the fight; never the Duke, Martha or the Hangman', async () => {
    for (const [who, lives, after] of [['vaelin', 1, 2], ['vaelin', 3, 3], ['hangman', 1, 1], ['duke', 1, 1], ['martha', 2, 2]]) {
        const hang = await tavernAgainst(fightOf(who), `Heal24-${who}-${lives}`);
        const room = server.rooms[Object.keys(server.rooms).find(c => server.rooms[c].players[hang.id])];
        room.tavernRun.abilityRound = 99; // no Ace: a 24 of his own
        room.players.BOT_MOLAR.lives = lives;
        hang.on('diceRolled', d => {
            if (d.turn.playerId === 'BOT_MOLAR' && d.turn.rollCount === 1) room.turn.dice.forEach((die, i) => { die.value = [2, 4, 6, 6, 6, 6][i]; });
        });
        const result = waitFor(hang, 'roundResult', () => true, 4000);
        await playHand(hang, room, [2, 4, 1, 1, 1, 1]); // the player scores 4 and loses the round
        await result;
        assert.equal(room.players.BOT_MOLAR.lives, after, who + ' on ' + lives);
    }
});

// ---- Phase two: the Ghoul and Gourd's opponents, Martha's mask, saving ----

const roomOf = socket => server.rooms[Object.keys(server.rooms).find(c => server.rooms[c].players[socket.id])];

test("the run is fifteen fights: the Ghoul and Gourd, the Yawning Portal, then the Salty Swallow (Áéd after Rokr, 11 Nov)", async () => {
    const names = server.TAVERN_ENCOUNTERS.map(e => e.name);
    assert.deepEqual(names, ['Sperm McGrath', 'Frak', 'Danhausen', 'Duke Morrigan', 'Martha/Mystery',
        'Sylvester Stonefist', 'Vaelin Inkhand', 'Stason Jatham', 'The Ridgeler', 'Brodor',
        'Klarg', 'Røkr', 'Áéd', 'The Hangman', 'Jaguar Cantona']);
    assert.deepEqual(server.TAVERN_ENCOUNTERS.map(e => e.lives), [1, 2, 2, 2, 3, 3, 3, 3, 3, 4, 3, 3, 3, 3, 4]);
    assert.deepEqual(server.TAVERN_ENCOUNTERS.map(e => e.place), [...Array(5).fill('ghoulAndGourd'), ...Array(5).fill('yawningPortal'), ...Array(5).fill('saltySwallow')]);
    const { hero, roomCode } = await tavernTable('Placed');
    const next = nextState(hero);
    server.emitState(roomCode);
    const state = await next;
    assert.equal(runOf(state).place, 'The Ghoul and Gourd');
    assert.equal(runOf(state).totalEncounters, 15);
});

test("Frak's Mind Whip: your first throw, he makes you keep one of your dice at random", async () => {
    const hero = await tavernAgainst(1, 'Puppet');
    const room = roomOf(hero);
    // It waits for your first throw, and is only spent (his mark lit) when it lands there.
    server.beginTavernRound(Object.keys(server.rooms).find(c => server.rooms[c] === room), room);
    assert.deepEqual(room.tavernRun.pendingMind, { as: null });
    assert.equal(room.tavernRun.abilityUsed.mindWhip, undefined, 'not spent as the round begins');
    const move = waitFor(hero, 'signatureMove');
    const order = [];
    hero.on('signatureMove', () => order.push('move'));
    hero.on('diceRolled', () => order.push('roll'));
    const unpin = pinFaces([1, 1, 3, 3, 5, 6]); // (since 17 Nov it waits for a throw of 1s and 3s)
    hero.emit('rollDice');
    const rolled = await waitFor(hero, 'diceRolled', d => d.turn.playerId === hero.id);
    unpin();
    assert.deepEqual(order, ['move', 'roll'], 'his banner plays before the dice are thrown');
    const forced = rolled.turn.dice.filter(d => d.mind);
    assert.equal(forced.length, 1, 'one die is his pick');
    assert.equal(forced[0].status, 'lockedThisTurn', 'already kept');
    const shown = await move;
    assert.equal(shown.ability, 'Mind Whip');
    assert.match(shown.text, /keeps one of your dice/); // (shown before the throw: it can't name the die)
    assert.equal(room.tavernRun.abilityUsed.mindWhip, 1, 'spent as it lands');
    assert.equal(room.tavernRun.roundEffect.kind, 'mind');
    await sleep(rolled.animationMs * 0.01 + 20);
    hero.emit('toggleDie', forced[0].id);
    await sleep(30);
    assert.equal(room.turn.dice[forced[0].id].status, 'lockedThisTurn', "it can't be tapped back");
    assert.ok(room.turn.locksThisRoll >= 1 && Rules.canRoll(room.turn), "it is the throw's keep: you may roll again");
});

test("Danhausen's Curse comes in the fight's first two rounds (23 Nov)", async () => {
    const hero = await tavernAgainst(fightOf('danhausen'), 'CurseEarly');
    const room = roomOf(hero);
    for (let n = 0; n < 10; n++) {
        server.resetTavernEncounter(codeOf(hero), false, true);
        assert.equal(room.tavernRun.abilityRound, 1, 'ready from round 1, every fight');
    }
    room.tavernRun.encounterIndex = fightOf('duke');
    const rounds = new Set(Array.from({ length: 30 }, () => { server.resetTavernEncounter(codeOf(hero), false, true); return room.tavernRun.abilityRound; }));
    assert.ok(rounds.size > 1, 'the others still draw a round 1-3');
});

test("Danhausen's Curse: the lowest valid score wins the round", async () => {
    const hero = await tavernAgainst(2, 'Cursed');
    const room = roomOf(hero);
    room.tavernRun.roundEffect = { kind: 'curse', by: 'opponent', ability: 'cursed', as: null };
    room.players.BOT_MOLAR.lives = 3; // Danhausen's (at full, his 24 heals nothing)
    // Every throw he makes comes up 6s (a 2 and a 4 on the first): he ends on 24.
    hero.on('diceRolled', d => {
        if (d.turn.playerId !== 'BOT_MOLAR' || !room.turn) return;
        const active = room.turn.dice.filter(x => x.status === 'active');
        active.forEach((x, i) => { x.value = d.turn.rollCount === 1 ? [2, 4, 6, 6, 6, 6][i] : 6; });
    });
    const botLives = room.players.BOT_MOLAR.lives, heroLives = room.players[hero.id].lives;
    const result = waitFor(hero, 'roundResult', () => true, 6000);
    await playHand(hero, room, [2, 4, 1, 1, 1, 1]); // 4
    await result;
    assert.equal(room.players.BOT_MOLAR.lives, botLives - 1, 'his 24 loses');
    assert.equal(room.players[hero.id].lives, heroLives);
});

test("the Duke's Devil: once he holds a 2 and a 4, three 6s, and you can't score above 18", async () => {
    const hero = await tavernAgainst(3, 'Devilled');
    const room = roomOf(hero);
    room.tavernRun.roundEffect = null;
    room.tavernRun.pendingDevil = { as: null };
    room.tavernRun.abilityUsed = {};
    // His first throw: a 2 and a 4 and four 1s. He keeps the 2 and 4; the Devil comes next.
    hero.on('diceRolled', d => {
        if (d.turn.playerId === 'BOT_MOLAR' && d.turn.rollCount === 1) room.turn.dice.forEach((x, i) => { x.value = [2, 4, 1, 1, 1, 1][i]; });
    });
    const move = waitFor(hero, 'signatureMove', m => m.ability === 'Sympathy for the Devil', 6000);
    const first = waitFor(hero, 'diceRolled', d => d.turn.playerId === 'BOT_MOLAR' && d.turn.rollCount === 1, 6000);
    await playHand(hero, room, [2, 4, 6, 6, 6, 6]); // 24 ...
    await first;
    // (Not diceRolled.devil: that is any three 6s, and a natural first throw has them ~6% of the time.)
    assert.equal(room.tavernRun.roundEffect, null, 'nothing on his first throw: no 2 and 4 kept yet');
    await move;
    // His banner first, then the throw that lands the three 6s (the user's call, 23 Oct).
    const devilThrow = await waitFor(hero, 'diceRolled', d => d.turn.playerId === 'BOT_MOLAR' && d.turn.dice.filter(x => x.status === 'active' && x.value === 6).length >= 3, 6000);
    assert.ok(devilThrow, 'the dice come after his banner');
    const kept = room.turn.dice.filter(d => d.status !== 'active').map(d => d.value);
    assert.ok(kept.includes(2) && kept.includes(4), 'he held a 2 and a 4');
    assert.ok(room.turn.dice.filter(d => d.value === 6).length >= 3, 'then three 6s');
    assert.equal(room.tavernRun.roundEffect.kind, 'devil');
    const result = waitFor(hero, 'roundResult', () => true, 6000);
    await result;
    assert.equal(room.tavernRun.abilityUsed.devil, 1);
});

// The Duke's first throw pinned to these faces (his later throws as they come). Returns his
// finished hand's faces, sorted, once he has finished.
function dukeFirstThrow(hero, room, faces) {
    hero.on('diceRolled', d => {
        if (d.turn.playerId === 'BOT_MOLAR' && d.turn.rollCount === 1) room.turn.dice.forEach((x, i) => { x.value = faces[i]; });
    });
    return waitFor(hero, 'turnState', d => d.turn && d.turn.playerId === 'BOT_MOLAR' && d.turn.finalized, 8000)
        .then(() => room.turn.dice.map(x => x.value).sort((a, b) => a - b));
}

test("the Duke saves his Devil when he doesn't need it: your 13 against his 2, 4, 5, 5, 5, 1", async () => {
    const hero = await tavernAgainst(3, 'Thirteen');
    const room = roomOf(hero);
    room.tavernRun.roundEffect = null;
    room.tavernRun.pendingDevil = { as: null };
    room.tavernRun.abilityUsed = {};
    const hand = dukeFirstThrow(hero, room, [2, 4, 5, 5, 5, 1]);
    const result = waitFor(hero, 'roundResult', () => true, 6000);
    await playHand(hero, room, [2, 4, 3, 3, 3, 4]); // 13
    assert.deepEqual(await hand, [1, 2, 4, 5, 5, 5], 'he kept the lot: 16 beats 13');
    assert.match((await result).message, /Lost a heart: Thirteen/, 'you lose the heart');
    assert.ok(!room.tavernRun.abilityUsed.devil, 'his Devil saved for a round that needs it');
});

test("the Duke goes for a Perfect 24 with a 2, a 4 and a 6, even against a 13", async () => {
    const hero = await tavernAgainst(3, 'Perfect');
    const room = roomOf(hero);
    room.tavernRun.roundEffect = null;
    room.tavernRun.pendingDevil = { as: null };
    room.tavernRun.abilityUsed = {};
    const hand = dukeFirstThrow(hero, room, [2, 4, 6, 1, 1, 1]);
    const move = waitFor(hero, 'signatureMove', m => m.ability === 'Sympathy for the Devil', 6000);
    const result = waitFor(hero, 'roundResult', () => true, 8000);
    await playHand(hero, room, [2, 4, 3, 3, 3, 4]); // 13
    await move;
    assert.deepEqual(await hand, [2, 4, 6, 6, 6, 6], 'a Perfect 24');
    await result;
    assert.equal(room.tavernRun.abilityUsed.devil, 1);
});

test("the Duke's Devil doesn't cap your score (since 21 Oct): his three 6s are the whole of it", async () => {
    const hero = await tavernAgainst(3, 'Uncapped');
    const room = roomOf(hero);
    room.tavernRun.roundEffect = { kind: 'devil', by: 'opponent', ability: 'devil', as: null, landed: true };
    const ended = nextState(hero, s => s.currentTurnId !== hero.id);
    await playHand(hero, room, [2, 4, 6, 6, 6, 6]); // 24 ...
    await ended;
    assert.equal(room.players[hero.id].score, 24, '... counts as 24');
});

test("Martha's disguises: Frak's, Danhausen's or the Duke's trick at random, twice a fight", async () => {
    const hero = await tavernAgainst(4, 'Masked');
    const room = roomOf(hero);
    const kinds = new Set();
    const code = Object.keys(server.rooms).find(c => server.rooms[c] === room);
    for (let i = 0; i < 40; i++) {
        room.tavernRun.abilityUsed = {};
        server.beginTavernRound(code, room);
        const effect = room.tavernRun.roundEffect;
        // The Devil waits for her 2 and 4 (in the Duke's face).
        if (room.tavernRun.pendingDevil) { assert.equal(room.tavernRun.pendingDevil.as, 'Duke Morrigan'); kinds.add('devil'); continue; }
        // So does Mind Whip, for your first throw (in Frak's face).
        if (room.tavernRun.pendingMind) { assert.equal(room.tavernRun.pendingMind.as, 'Frak'); kinds.add('mind'); continue; }
        assert.ok(effect && effect.by === 'opponent' && effect.as);
        kinds.add(effect.kind);
    }
    assert.deepEqual([...kinds].sort(), ['curse', 'devil', 'mind']);
    room.tavernRun.abilityUsed = { disguises: 2 };
    for (let i = 0; i < 10; i++) {
        server.beginTavernRound(code, room);
        assert.ok(!room.tavernRun.roundEffect && !room.tavernRun.pendingDevil && !room.tavernRun.pendingMind, 'a third disguise is one too many');
    }
});

test("beating Martha wins her Elf Bar and the invitation to the Yawning Portal", async () => {
    const hero = await tavernAgainst(4, 'Qualifier');
    const room = roomOf(hero);
    room.players.BOT_MOLAR.lives = 1;
    room.tavernRun.abilityRound = 99;
    room.tavernRun.roundEffect = null;
    opponentAlwaysDusts(hero, room);
    const won = waitFor(hero, 'offerShop', () => true, 6000);
    await playHand(hero, room, [2, 4, 5, 5, 5, 5]);
    const offer = await won;
    assert.equal(offer.nextEnemy, 'Sylvester Stonefist');
    assert.equal(offer.drop.id, 'mysteryFlavour');
    const run = room.tavernRun;
    assert.equal(run.interlude.stage, 'invitation');
    assert.equal(run.interlude.place, 'The Yawning Portal');
    assert.equal(run.interlude.boss, 'Martha/Mystery');
    assert.equal(run.interlude.drop.id, 'mysteryFlavour');
    assert.equal(run.interlude.claim, 'open', 'yours to take or leave');
    assert.ok(!run.keepsakes.some(k => k.id === 'mysteryFlavour'));
    hero.emit('claimDrop', true);
    await nextState(hero, s => runOf(s).interlude && runOf(s).interlude.claim === 'took');
    assert.ok(run.keepsakes.some(k => k.id === 'mysteryFlavour'));
    assert.equal(typeof run.interlude.save, 'string');
    hero.emit('moveOn');
    const fight = await nextState(hero, s => !runOf(s).interlude);
    assert.equal(runOf(fight).enemy.name, 'Sylvester Stonefist');
    assert.equal(runOf(fight).place, 'The Yawning Portal');
    assert.equal(runOf(fight).mystery.ready, true);
    assert.ok(server.ELF_BARS.includes(runOf(fight).mystery.flavour), 'it tastes of one of the four');
});

test("Martha's mask: once a fight, before you roll, the Devil (or the Curse) is yours", async () => {
    const hero = await tavernAgainst(fightOf('klarg'), 'Mask');
    const room = roomOf(hero);
    room.tavernRun.abilityRound = 99; // no steal from Klarg this time
    room.tavernRun.roundEffect = null;
    room.tavernRun.keepsakes.push({ id: 'marthasMask', name: "Martha's Mask", text: '' });
    hero.emit('wearMask', 'gold'); // not a disguise
    await sleep(30);
    assert.equal(room.tavernRun.roundEffect, null);
    const worn = waitFor(hero, 'keepsakeActivated');
    hero.emit('wearMask', 'devil');
    assert.equal((await worn).id, 'marthasMask');
    assert.deepEqual({ kind: room.tavernRun.roundEffect.kind, by: room.tavernRun.roundEffect.by }, { kind: 'devil', by: 'player' });
    hero.emit('wearMask', 'curse'); // once a fight
    await sleep(30);
    assert.equal(room.tavernRun.roundEffect.kind, 'devil');
    hero.emit('rollDice');
    const rolled = await waitFor(hero, 'diceRolled', d => d.turn.playerId === hero.id);
    assert.ok(rolled.turn.dice.filter(d => d.value === 6).length >= 3, 'three 6s for you');
});

test('a saved run opens once, and not if it was changed', async () => {
    const { room } = await tavernTable('Saver');
    room.tavernRun.encounterIndex = 5;
    room.tavernRun.purse = 777;
    room.tavernRun.keepsakes = [{ id: 'marthasMask', name: "Martha's Mask", text: '' }];
    const save = server.sealSave(room, 'Saver');
    const [body, sig] = save.split('.');
    const forged = Buffer.from(JSON.stringify({ ...JSON.parse(Buffer.from(body, 'base64url').toString()), purse: 99999 })).toString('base64url');
    assert.equal(server.openSave(`${forged}.${sig}`), null, 'an edited save is refused');
    assert.equal(server.openSave(save).purse, 777);
    assert.equal(server.openSave(save), null, 'and it opens only once');
});

test('a saved run carries on at the invitation to the Yawning Portal', async () => {
    const { room } = await tavernTable('Traveller');
    room.tavernRun.encounterIndex = 5;
    room.tavernRun.purse = 1234;
    room.tavernRun.shelf = ['healing'];
    room.tavernRun.keepsakes = [{ id: 'marthasMask', name: "Martha's Mask", text: '' }, { id: 'bentCopper', name: 'Shield', text: '' }];
    room.tavernRun.stats.encountersDefeated = 5;
    room.tavernRun.runId = undefined; // (as if that table had been left: one live table per run, 20 Nov)
    const save = server.sealSave(room, 'Traveller');
    const back = await join('Someone', 'TVRN-SV1', { resume: save });
    const state = await nextState(back, s => s.players[back.id] && runOf(s) && runOf(s).interlude);
    const run = runOf(state);
    assert.equal(run.interlude.stage, 'invitation');
    assert.equal(run.enemy.name, 'Sylvester Stonefist');
    assert.equal(run.purse, 1234);
    assert.deepEqual(run.keepsakes.map(k => k.id), ['mysteryFlavour', 'bentCopper'], "an old save's mask comes back as Martha's Elf Bar");
    assert.deepEqual(run.shelf.map(t => t.id), ['healing']);
    assert.equal(state.players[back.id].name, 'Traveller');
    // The same save again: refused, and that table starts a fresh crawl.
    const again = await join('Again', 'TVRN-SV2', { resume: save });
    await waitFor(again, 'resumeFailed');
});

test("the menu's Save: back to the start of the fight against that opponent (14 Nov)", async () => {
    // A fight under way: the save is the run as the fight began, whatever has happened since.
    const hero = await tavernAgainst(fightOf('klarg'), 'FightSaver');
    const room = roomOf(hero);
    room.tavernRun.purse = 40;
    room.tavernRun.shelf = ['healing', 'steady'];
    room.tavernRun.nextOmen = 'blackSpot';
    server.resetTavernEncounter(codeOf(hero)); // (the fight starts with these)
    room.tavernRun.purse = 3;
    room.tavernRun.shelf = [];
    room.players.BOT_MOLAR.lives = 1;
    hero.emit('saveFight');
    const saved = await waitFor(hero, 'fightSaved');
    assert.equal(saved.next, 'Klarg');
    assert.equal(saved.purse, 40);
    room.tavernRun.runId = 'left'; // (the browser leaves the table after saving; here it stays to save again below)
    const back = await join('Someone', 'TVRN-SV4', { resume: saved.save });
    const state = await nextState(back, s => s.players[back.id] && runOf(s) && runOf(s).enemy && runOf(s).enemy.name === 'Klarg');
    const run = runOf(state);
    assert.ok(!run.interlude, 'straight into the fight');
    assert.equal(run.purse, 40);
    assert.deepEqual(run.shelf.map(t => t.id), ['healing', 'steady']);
    const backRoom = roomOf(back);
    assert.equal(backRoom.players.BOT_MOLAR.lives, server.TAVERN_ENCOUNTERS[fightOf('klarg')].lives, 'his hearts full again');
    assert.equal(backRoom.tavernRun.omen, 'blackSpot', "what the fight was due to start with, it starts with again");
    assert.ok(backRoom.roundPlayers.includes(back.id));
    // Between fights: a save at the start of the next fight, as things stand now.
    room.tavernRun.interlude = { stage: 'spots', spots: ['thom', 'shrine'] };
    room.tavernRun.encounterIndex = fightOf('rokr');
    room.tavernRun.purse = 25;
    hero.emit('saveFight');
    const between = await waitFor(hero, 'fightSaved');
    assert.equal(between.next, 'Røkr');
    assert.equal(between.purse, 25);
});

test('a crawl saves itself: a lost table comes back at the start of its fight, and only the newest save opens (16 Nov)', async () => {
    const code = 'TVRN-AS1';
    const hero = await join('Auto', code);
    const first = await waitFor(hero, 'autoSave');
    assert.equal(first.next, 'Sperm McGrath');
    await sleep(30);
    const room = server.rooms[code];
    room.tavernRun.encounterIndex = fightOf('frak');
    room.tavernRun.purse = 33;
    room.tavernRun.shelf = ['healing'];
    server.resetTavernEncounter(code); // (the next fight starts with these)
    const coming = waitFor(hero, 'autoSave');
    server.emitState(code);
    const second = await coming;
    assert.equal(second.next, 'Frak');
    assert.equal(second.purse, 33);
    assert.notEqual(second.save, first.save);
    // The same state again sends nothing more.
    let again = 0;
    hero.on('autoSave', () => { again++; });
    server.emitState(code);
    await sleep(40);
    assert.equal(again, 0);
    // Mid-fight the table is lost (the server restarted, or an hour away): the seat brings the save with it.
    room.tavernRun.purse = 1;
    room.players.BOT_MOLAR.lives = 1;
    hero.disconnect();
    delete server.rooms[code];
    const back = await join('Auto', code, { resume: second.save });
    const told = waitFor(back, 'crawlResumed');
    const state = await nextState(back, s => s.players[back.id] && runOf(s) && runOf(s).enemy && runOf(s).enemy.name === 'Frak');
    assert.equal((await told).fight, true);
    assert.equal(runOf(state).purse, 33);
    assert.deepEqual(runOf(state).shelf.map(t => t.id), ['healing']);
    assert.equal(server.rooms[code].players.BOT_MOLAR.lives, server.TAVERN_ENCOUNTERS[fightOf('frak')].lives, 'the fight starts again');
    // The save before it was used up as the newer one was sent.
    const stale = await join('Cheat', 'TVRN-AS2', { resume: first.save });
    await waitFor(stale, 'resumeFailed');
});

test('a crawl that is over tells the browser to forget its save; its table is kept while you are away', async () => {
    const code = 'TVRN-AS3';
    const hero = await join('Leaver', code);
    await waitFor(hero, 'autoSave');
    await sleep(30);
    // Away for longer than an ordinary table is kept (120 s; a crawl's is kept an hour).
    hero.disconnect();
    await sleep(1600);
    assert.ok(server.rooms[code], 'the crawl is still there');
    const back = await join('Leaver2', 'TVRN-AS4');
    await waitFor(back, 'autoSave');
    await sleep(30);
    const gone = waitFor(back, 'autoSave', d => d === null);
    server.rooms['TVRN-AS4'].tavernRun.runComplete = true;
    server.emitState('TVRN-AS4');
    await gone;
});

test('Thonics wait while dice are still tumbling', async () => {
    const { hero, room } = await tavernTable('Patient');
    room.tavernRun.shelf = ['steady'];
    hero.emit('rollDice');
    await waitFor(hero, 'diceRolled');
    room.turn.busyUntil = Date.now() + 200; // still tumbling
    hero.emit('drinkThonic', 0);
    await sleep(40);
    assert.deepEqual(shelfOf(room), ['steady']);
});

// ---- Turn order and the opponents' play ----

test("tapping an opponent's entrance card away sets the moment clock right", async () => {
    const code = 'TVRN-INTRO';
    const socket = await join('Tapper', code);
    await waitFor(socket, 'gameStateUpdate', s => s.tavernRun && s.tavernRun.started !== false);
    const room = server.rooms[code];
    assert.ok(room.introEnd, 'the entrance is on the clock');
    // Tapped late: everything behind it moves later by as much.
    room.introEnd = Date.now() - 20000;
    const before = room.momentEnd;
    socket.emit('introDone');
    await new Promise(r => setTimeout(r, 50));
    assert.ok(room.momentEnd >= before + 19000, 'the clock moved on');
    assert.equal(room.introEnd, null);
    // A second one does nothing.
    const after = room.momentEnd;
    socket.emit('introDone');
    await new Promise(r => setTimeout(r, 50));
    assert.equal(room.momentEnd, after);
});

test('every opponent says who they are, and every ability is explained', () => {
    for (const e of server.TAVERN_ENCOUNTERS) {
        assert.ok(e.blurb, e.name);
        assert.equal(e.powers.length > 0, !!e.ability, e.name);
        e.powers.forEach(p => assert.ok(p.name && p.text, e.name));
        assert.ok(e.intro.startsWith(e.blurb), e.name);
    }
});

test('in a Tavern Crawl the first turn alternates: player, opponent, player', async () => {
    const { hero, room } = await tavernTable('Alternator');
    room.players.BOT_MOLAR.lives = 9; // a long fight, whoever wins the rounds
    room.players[hero.id].lives = 9;
    const firsts = [room.roundPlayers[0] === hero.id ? 'player' : 'opponent'];
    hero.on('gameStateUpdate', s => {
        const round = s.tavernRun && s.tavernRun.encounterRound;
        if (round && firsts.length < round && s.roundPlayers.length === 2) firsts[round - 1] = s.roundPlayers[0] === hero.id ? 'player' : 'opponent';
    });
    // Listen for the next round before playing this one (its first announcement can arrive in
    // the same burst as the round result).
    let myTurn = Promise.resolve();
    for (let round = 1; round <= 3; round++) {
        await myTurn;
        const done = waitFor(hero, 'roundResult', () => true, 5000);
        myTurn = nextState(hero, s => s.currentTurnId === hero.id && s.tavernRun.encounterRound === round + 1, 8000);
        await playHand(hero, room, [2, 4, 5, 5, 5, 5]);
        await done;
    }
    myTurn.catch(() => {});
    assert.deepEqual(firsts.slice(0, 3), ['player', 'opponent', 'player']);
});

test('from Klarg on, opponents keep what the best-play brain chooses', async () => {
    // The Hangman (no Ace: he has lives to spare). The player scores 22; he then rolls
    // 2, 4, 6, 6, 4, 5. Keeping everything makes 21 and loses; the brain keeps the two 6s.
    const hero = await tavernAgainst(fightOf('hangman'), 'BestPlay');
    const room = server.rooms[Object.keys(server.rooms).find(c => server.rooms[c].players[hero.id])];
    room.tavernRun.abilityRound = 99;
    room.tavernRun.abilityUsed = { penitentStare: 1, deadeye24: 1 }; // (they judge their own moment since 18 Nov)
    let keptIds = null;
    hero.on('diceRolled', d => {
        if (d.turn.playerId !== 'BOT_MOLAR') return;
        if (d.turn.rollCount === 1) room.turn.dice.forEach((die, i) => { die.value = [2, 4, 6, 6, 4, 5][i]; });
        if (d.turn.rollCount === 2 && keptIds === null) keptIds = d.turn.dice.filter(x => x.status === 'permanentlyLocked').map(x => x.id);
    });
    const result = waitFor(hero, 'roundResult', () => true, 5000);
    await playHand(hero, room, [2, 4, 6, 6, 5, 5]); // 22
    await result;
    const best = Strategy.bestKeeps([2, 4, 6, 6, 4, 5].map((value, id) => ({ id, value, status: 'active' })), 22);
    assert.deepEqual(keptIds, best, 'the server kept what the brain chose');
    assert.ok(best.length < 6, 'not everything (21 would lose)');
});

// ---- The Yawning Portal's five, Brodor's Sunglasses and the Salty Swallow ----

const codeOf = socket => Object.keys(server.rooms).find(c => server.rooms[c].players[socket.id]);

// A table against an opponent whose round ability has been decided for round 1.
async function roundAgainst(id, name) {
    const hero = await tavernAgainst(fightOf(id), name);
    const room = roomOf(hero);
    server.beginTavernRound(codeOf(hero), room);
    return { hero, room };
}

// The opponent's first throw: a 2, a 4 and four 6s (24), so they beat any hand.
function opponentRollsBig(hero, room) {
    hero.on('diceRolled', d => {
        if (d.turn.playerId !== 'BOT_MOLAR' || !room.turn) return;
        room.turn.dice.forEach(die => { if (die.status === 'active') die.value = 6; });
        if (d.turn.rollCount === 1) { room.turn.dice[0].value = 2; room.turn.dice[1].value = 4; }
    });
}

test("Sylvester's Back of the Head knocks your best kept die loose from a finished hand, once", async () => {
    const hero = await tavernAgainst(fightOf('sylvester'), 'Punched');
    const room = roomOf(hero);
    hero.emit('rollDice');
    const rolled = await waitFor(hero, 'diceRolled', d => d.turn.playerId === hero.id);
    room.turn.dice.forEach((d, i) => { d.value = [2, 4, 5, 5, 6, 6][i]; });
    await sleep(rolled.animationMs * 0.01 + 20);
    const punched = waitFor(hero, 'turnState', d => d.event && d.event.type === 'punched');
    const punch = waitFor(hero, 'signatureMove', m => m.ability === 'Back of the Head');
    const complete = waitFor(hero, 'turnState', d => d.turn && d.turn.complete);
    room.turn.dice.forEach(d => hero.emit('toggleDie', d.id));
    await complete;
    hero.emit('endTurn'); // the punch comes as the hand is fixed (since 4 Nov, at End Turn)
    assert.match((await punch).text, /knocks your 6 loose/);
    const knocked = (await punched).event.die;
    assert.equal(room.turn.dice[knocked].value, 6, 'his best die');
    assert.equal(room.turn.dice[knocked].status, 'active');
    const turn = room.turn;
    assert.equal(turn.finalized, false, 'the hand is open again');
    assert.equal(turn.dice.filter(d => d.status === 'active').length, 1, 'one die back in play');
    assert.ok(Rules.canRoll(turn), 'and you may roll it');
    // It has to be rolled: keeping it again straight away is refused (the user's bug, 23 Oct).
    hero.emit('toggleDie', knocked);
    await sleep(40);
    assert.equal(room.turn.dice[knocked].status, 'active', 'not kept without a roll');
    assert.equal(room.turn.finalized, false);
    // Rolled again, the last die goes back in by itself: no second punch.
    hero.emit('rollDice');
    const done = await waitFor(hero, 'turnState', d => d.turn && d.turn.playerId === hero.id && d.turn.finalized, 3000);
    assert.equal(done.turn.finalized, true);
    assert.equal(room.tavernRun.abilityUsed.suckerPunch, 1);
    // And End Turn then ends it: the round goes on to him (the user's freeze, 17 Nov, was the button).
    const his = waitFor(hero, 'turnState', d => d.turn && d.turn.playerId === 'BOT_MOLAR', 5000);
    hero.emit('endTurn');
    await his;
});

test('Back of the Head waits for a hand that counts (not dust)', async () => {
    const hero = await tavernAgainst(fightOf('sylvester'), 'Dusty');
    const room = roomOf(hero);
    hero.emit('rollDice');
    const rolled = await waitFor(hero, 'diceRolled', d => d.turn.playerId === hero.id);
    room.turn.dice.forEach(d => { d.value = 1; });
    await sleep(rolled.animationMs * 0.01 + 20);
    const complete = waitFor(hero, 'turnState', d => d.turn && d.turn.complete);
    const finished = waitFor(hero, 'turnState', d => d.turn && d.turn.finalized);
    room.turn.dice.forEach(d => hero.emit('toggleDie', d.id));
    await complete;
    hero.emit('endTurn');
    assert.equal((await finished).turn.outcome.busted, true);
    assert.equal(room.tavernRun.abilityUsed.suckerPunch, undefined, 'still in his pocket');
});

test("Vaelin's Inkfire Blast: in his round your dice never land on 6", async () => {
    const { hero, room } = await roundAgainst('vaelin', 'Inked');
    assert.equal(room.tavernRun.roundEffect.kind, 'ink');
    const face = server.rollFaceFor(room, room.turn);
    const faces = new Set(Array.from({ length: 600 }, () => face({ id: 0 })));
    assert.deepEqual([...faces].sort(), [1, 2, 3, 4, 5], 'never a 6');
    // The Loaded Die, once your 2 and 4 are kept, lands 4 or 5.
    room.tavernRun.keepsakes.push({ id: 'loadedDie', name: 'Loaded Die', text: '' });
    const loaded = server.rollFaceFor(room, keptTurn(room.turn.playerId, [2, 4]));
    assert.deepEqual([...new Set(Array.from({ length: 200 }, () => loaded({ id: 0 })))].sort(), [4, 5]);
    // The opponent's dice are not burned.
    const theirs = server.rollFaceFor(room, { playerId: 'BOT_MOLAR', dice: [] });
    assert.ok(Array.from({ length: 300 }, () => theirs({ id: 0 })).includes(6));
    hero.emit('rollDice');
    const rolled = await waitFor(hero, 'diceRolled', d => d.turn.playerId === hero.id);
    assert.ok(rolled.turn.dice.every(d => d.value !== 6));
});

test("Stason's Flourish: for his whole turn each die rolls twice and he keeps the better", async () => {
    const hero = await tavernAgainst(fightOf('stason'), 'Flourished');
    const room = roomOf(hero);
    const move = waitFor(hero, 'signatureMove', m => m.ability === 'Vexing Rapier', 6000);
    await playHand(hero, room, [2, 4, 3, 3, 3, 3]);
    assert.match((await move).text, /rolls twice/);
    assert.equal(room.tavernRun.abilityUsed.flourish, 1);
    // With his 2 and 4 kept, the better of two d6 averages about 4.47 (one d6: 3.5).
    const turn = { playerId: 'BOT_MOLAR', flourish: true, dice: [{ value: 2, status: 'permanentlyLocked' }, { value: 4, status: 'permanentlyLocked' }] };
    const face = server.rollFaceFor(room, turn);
    const mean = Array.from({ length: 3000 }, () => face({ id: 2 })).reduce((a, b) => a + b, 0) / 3000;
    assert.ok(mean > 4.2, `mean ${mean}`);
});

test("the Ridgeler's Divine Smite: if he wins the round, you lose two hearts", async () => {
    const { hero, room } = await roundAgainst('ridgeler', 'Smitten');
    assert.equal(room.tavernRun.roundEffect.kind, 'smite');
    room.players[hero.id].lives = 3;
    opponentRollsBig(hero, room);
    const result = waitFor(hero, 'roundResult', () => true, 8000);
    const hammer = waitFor(hero, 'signatureMove', m => m.ability === 'Divine Smite' && m.hit, 8000);
    await playHand(hero, room, [2, 4, 1, 1, 1, 1]); // 4: he beats it
    assert.match((await result).message, /Lost 2 hearts/);
    await hammer; // the hammer lands: its moment again, the sound and the screen shake
    assert.equal(room.players[hero.id].lives, 1);
});

test('Divine Smite: the Shield catches one of the two hearts', async () => {
    const { hero, room } = await roundAgainst('ridgeler', 'Shielded');
    room.players[hero.id].lives = 3;
    room.tavernRun.keepsakes.push({ id: 'bentCopper', name: 'Shield', text: '' });
    opponentRollsBig(hero, room);
    const result = waitFor(hero, 'roundResult', () => true, 8000);
    await playHand(hero, room, [2, 4, 1, 1, 1, 1]);
    await result;
    assert.equal(room.players[hero.id].lives, 2);
});

test("Brodor's Astral Flood heals one of his lives once he has lost one", async () => {
    const hero = await tavernAgainst(fightOf('brodor'), 'Flooded');
    const room = roomOf(hero);
    const code = codeOf(hero);
    room.players.BOT_MOLAR.lives = 4; // his lives for the fight
    server.beginTavernRound(code, room);
    assert.equal(room.tavernRun.abilityUsed.astralFlood, undefined, 'nothing to heal yet');
    room.players.BOT_MOLAR.lives = 2;
    room.players[hero.id].lives = 3;
    const move = waitFor(hero, 'signatureMove', m => m.ability === 'Astral Flood');
    server.beginTavernRound(code, room);
    await move;
    assert.equal(room.players.BOT_MOLAR.lives, 3);
    assert.equal(room.players[hero.id].lives, 2, 'and takes one of yours');
    server.beginTavernRound(code, room);
    assert.equal(room.players.BOT_MOLAR.lives, 3, 'once a fight');
    assert.equal(room.players[hero.id].lives, 2);
});

test("Astral Flood: the Shield catches the life it takes, and it never takes your last", async () => {
    const hero = await tavernAgainst(fightOf('brodor'), 'Floodproof');
    const room = roomOf(hero);
    const code = codeOf(hero);
    room.tavernRun.keepsakes.push({ id: 'bentCopper', name: 'Shield of Fuckery', text: '' });
    room.players.BOT_MOLAR.lives = 2;
    room.players[hero.id].lives = 3;
    // (17 Nov) While your Shield waits it would take nothing, so he holds it...
    server.beginTavernRound(code, room);
    assert.equal(room.players.BOT_MOLAR.lives, 2, 'held while the Shield waits');
    // ...unless he's on his last life: then he needs the heal, and the Shield catches the life it takes.
    room.players.BOT_MOLAR.lives = 1;
    const shield = waitFor(hero, 'keepsakeActivated', k => k.id === 'bentCopper');
    server.beginTavernRound(code, room);
    await shield;
    assert.equal(room.players.BOT_MOLAR.lives, 2);
    assert.equal(room.players[hero.id].lives, 3);
    // A fresh use with one heart left: held on 2 lives, and on his last he heals while you stay on 1.
    room.tavernRun.abilityUsed = {};
    room.players.BOT_MOLAR.lives = 2;
    room.players[hero.id].lives = 1;
    server.beginTavernRound(code, room);
    assert.equal(room.players.BOT_MOLAR.lives, 2, 'held: it could take nothing');
    room.players.BOT_MOLAR.lives = 1;
    server.beginTavernRound(code, room);
    assert.equal(room.players.BOT_MOLAR.lives, 2);
    assert.equal(room.players[hero.id].lives, 1);
});

test("Brodor's Sunglasses: a finished 23 restores a heart", async () => {
    const { hero, room } = await tavernTable('Shades');
    room.tavernRun.keepsakes.push({ id: 'brodorsSunglasses', name: "Brodor's Sunglasses", text: '' });
    room.players[hero.id].lives = 2;
    const lit = waitFor(hero, 'keepsakeActivated', k => k.id === 'brodorsSunglasses');
    await playHand(hero, room, [2, 4, 6, 6, 6, 5]); // 23
    await lit;
    assert.equal(room.players[hero.id].lives, 3);
});

test('beating Brodor wins his Sunglasses and word of the Salty Swallow', async () => {
    const hero = await tavernAgainst(fightOf('brodor'), 'Champion');
    const room = roomOf(hero);
    room.players.BOT_MOLAR.lives = 1;
    room.tavernRun.abilityRound = 99;
    room.tavernRun.roundEffect = null;
    opponentAlwaysDusts(hero, room);
    const won = waitFor(hero, 'offerShop', () => true, 6000);
    await playHand(hero, room, [2, 4, 5, 5, 5, 5]);
    const offer = await won;
    assert.equal(offer.nextEnemy, 'Klarg');
    assert.equal(offer.drop.id, 'brodorsSunglasses');
    const run = room.tavernRun;
    assert.deepEqual({ stage: run.interlude.stage, place: run.interlude.place, from: run.interlude.from, drop: run.interlude.drop.id },
        { stage: 'invitation', place: 'The Salty Swallow', from: 'The Yawning Portal', drop: 'brodorsSunglasses' });
    hero.emit('claimDrop', false); // left with Brodor
    await nextState(hero, s => runOf(s).interlude && runOf(s).interlude.claim === 'refused');
    assert.ok(!run.keepsakes.some(k => k.id === 'brodorsSunglasses'));
    hero.emit('claimDrop', true); // decided already
    await sleep(30);
    assert.ok(!run.keepsakes.some(k => k.id === 'brodorsSunglasses'));
    assert.equal(typeof run.interlude.save, 'string');
    hero.emit('moveOn');
    const fight = await nextState(hero, s => !runOf(s).interlude);
    assert.equal(runOf(fight).enemy.name, 'Klarg');
    assert.equal(runOf(fight).place, 'The Salty Swallow');
});

test('a run saved after the Yawning Portal carries on at the Salty Swallow', async () => {
    const { room } = await tavernTable('Sailor');
    room.tavernRun.encounterIndex = fightOf('klarg');
    room.tavernRun.purse = 2500;
    room.tavernRun.keepsakes = [{ id: 'mysteryFlavour', name: 'Mystery Flavour', text: '' }, { id: 'brodorsSunglasses', name: "Brodor's Sunglasses", text: '' }];
    room.tavernRun.runId = undefined; // (as if that table had been left)
    const save = server.sealSave(room, 'Sailor');
    const back = await join('Someone', 'TVRN-SV3', { resume: save });
    const state = await nextState(back, s => s.players[back.id] && runOf(s) && runOf(s).interlude);
    const run = runOf(state);
    assert.equal(run.interlude.place, 'The Salty Swallow');
    assert.equal(run.interlude.drop.id, 'brodorsSunglasses');
    assert.equal(run.enemy.name, 'Klarg');
    assert.deepEqual(run.keepsakes.map(k => k.id), ['mysteryFlavour', 'brodorsSunglasses']);
});

test('the Yawning Portal and the ship play their best; every ability has a name and uses', () => {
    const places = Object.fromEntries(server.TAVERN_ENCOUNTERS.map(e => [e.id, e.place]));
    for (const id of ['sylvester', 'vaelin', 'stason', 'ridgeler', 'brodor']) assert.equal(places[id], 'yawningPortal');
    for (const id of ['klarg', 'rokr', 'aed', 'hangman', 'jaguar']) assert.equal(places[id], 'saltySwallow');
    for (const e of server.TAVERN_ENCOUNTERS) if (e.ability) {
        assert.ok(Rules.ABILITY_NAMES[e.ability], `${e.ability} has a name`);
        // (Áéd's metamagic: a pool of sorcery points instead, each trick with its cost)
        if (e.sorcery) assert.ok(BALANCE.metamagic.points >= 1 && ['heightened', 'quickened', 'empowered', 'twinned'].every(t => BALANCE.metamagic.costs[t] >= 1 && Rules.ABILITY_NAMES[t]), 'his points and tricks');
        else assert.ok(BALANCE.abilityUses[e.ability] >= 1, `${e.ability} has uses`);
    }
});
// ---- One thing at a time; the user's fixes of 21 Oct ----

test('the next round, and its ability, wait until the round result has gone out', async () => {
    const { hero, room } = await roundAgainst('vaelin', 'Patient2');
    room.tavernRun.abilityUsed = {}; // Inkfire ready again for round 2
    room.players.BOT_MOLAR.lives = 3; // (the table began with McGrath, on 1)
    room.tavernRun.abilityRound = 1;
    const events = [];
    hero.on('roundResult', () => events.push('result'));
    hero.on('signatureMove', m => events.push(m.ability));
    hero.on('gameStateUpdate', s => { if (s.tavernRun && s.tavernRun.encounterRound === 2 && !events.includes('round 2')) events.push('round 2'); });
    opponentAlwaysDusts(hero, room);
    const next = nextState(hero, s => s.tavernRun && s.tavernRun.encounterRound === 2);
    await playHand(hero, room, [2, 4, 5, 5, 5, 5]);
    await next;
    const result = events.indexOf('result'), ink = events.lastIndexOf('Inkfire Blast'), round2 = events.indexOf('round 2');
    assert.ok(result >= 0 && ink > result && round2 > ink, `result, then the ability, then the new round: ${events.join(', ')}`);
});

test("Mind Whip in Martha's face: her disguise shows first, then Frak's trick", async () => {
    const hero = await tavernAgainst(fightOf('martha'), 'Disguised');
    const room = roomOf(hero);
    room.tavernRun.pendingMind = { as: 'Frak' };
    const moves = [];
    hero.on('signatureMove', m => moves.push(m.ability));
    const unpin = pinFaces([1, 1, 3, 3, 5, 6]); // (since 17 Nov it waits for a throw of 1s and 3s)
    hero.emit('rollDice');
    await waitFor(hero, 'signatureMove', m => m.ability === 'Mind Whip');
    unpin();
    assert.deepEqual(moves, ['Disguise Self', 'Mind Whip']);
    assert.equal(room.tavernRun.abilityUsed.disguises, 1);
});

test("the Lady's Grace forgives a dust before the Shield is spent", async () => {
    const { hero, room } = await tavernTable('Graced');
    room.players.BOT_MOLAR.lives = 3;
    room.tavernRun.ladysGrace = true;
    room.tavernRun.keepsakes.push({ id: 'bentCopper', name: 'Shield', text: '' });
    const result = waitFor(hero, 'roundResult', () => true, 8000);
    const grace = waitFor(hero, 'blessingUsed');
    await playHand(hero, room, [1, 1, 3, 3, 5, 5]); // dust
    await grace;
    await result;
    assert.equal(room.tavernRun.ladysGrace, false);
    assert.ok(!room.tavernRun.encounterKeepsakeUses.bentCopper, 'the Shield is still there');
});

test('the Shield says it protects a life', async () => {
    const { hero, room } = await tavernTable('Shielded2');
    room.players.BOT_MOLAR.lives = 3;
    room.tavernRun.keepsakes.push({ id: 'bentCopper', name: 'Shield', text: '' });
    const lit = waitFor(hero, 'keepsakeActivated', k => k.id === 'bentCopper', 8000);
    await playHand(hero, room, [1, 1, 3, 3, 5, 5]); // dust
    assert.equal((await lit).text, 'The Shield of Fuckery protects a life.');
});

test("Martha's mask: the Devil can be worn mid-turn, and the next throw lands three 6s", async () => {
    const hero = await tavernAgainst(fightOf('klarg'), 'MidMask');
    const room = roomOf(hero);
    room.tavernRun.abilityRound = 99;
    room.tavernRun.roundEffect = null;
    room.tavernRun.keepsakes.push({ id: 'marthasMask', name: "Martha's Mask", text: '' });
    hero.emit('rollDice');
    const rolled = await waitFor(hero, 'diceRolled', d => d.turn.playerId === hero.id);
    room.turn.dice.forEach((d, i) => { d.value = [2, 1, 1, 1, 1, 1][i]; });
    await sleep(rolled.animationMs * 0.01 + 20);
    hero.emit('wearMask', 'curse'); // the Curse only before you roll
    await sleep(30);
    assert.equal(room.tavernRun.roundEffect, null);
    hero.emit('toggleDie', 0); // keep the 2: five to throw
    await sleep(30);
    hero.emit('wearMask', 'devil');
    await waitFor(hero, 'keepsakeActivated', k => k.id === 'marthasMask');
    hero.emit('rollDice');
    const second = await waitFor(hero, 'diceRolled', d => d.turn.playerId === hero.id && d.turn.rollCount === 2);
    assert.ok(second.turn.dice.filter(d => d.status === 'active' && d.value === 6).length >= 3, 'three 6s on the throw after');
});

test("Stason's Flourish leaves ghost dice for the rolls that lost", async () => {
    const hero = await tavernAgainst(fightOf('stason'), 'Ghosted');
    const room = roomOf(hero);
    const theirs = waitFor(hero, 'diceRolled', d => d.turn.playerId === 'BOT_MOLAR' && d.ghosts, 8000);
    await playHand(hero, room, [2, 4, 3, 3, 3, 3]);
    const rolled = await theirs;
    assert.ok(rolled.ghosts.every(g => g.kind === 'plain' && g.kept !== g.lost));
});

test('the hot tub is only at the Ghoul and Gourd', async () => {
    const { room } = await betweenFights('NoTub', { stage: 'choose', spots: ['thom', 'shrine'] }, 1000);
    room.tavernRun.encounterIndex = fightOf('sylvester');
    for (let i = 0; i < 30; i++) assert.ok(!server.pickSpots(room).includes('hotTub'));
    room.tavernRun.encounterIndex = fightOf('frak');
    assert.ok(Array.from({ length: 60 }, () => server.pickSpots(room)).some(s => s.includes('hotTub')));
});

// ---- The Yawning Portal's Bard and Cult of Kram (28 Oct) ----

test('the Bard and the Cult of Kram are the Yawning Portal’s only', async () => {
    const { room } = await betweenFights('PortalOnly', { stage: 'choose', spots: [] }, 500);
    room.tavernRun.encounterIndex = fightOf('frak');
    for (let i = 0; i < 30; i++) assert.ok(!server.pickSpots(room).includes('bard'));
    room.tavernRun.encounterIndex = fightOf('vaelin');
    assert.ok(Array.from({ length: 60 }, () => server.pickSpots(room)).some(s => s.includes('bard')));
    room.tavernRun.purse = 0;
    for (let i = 0; i < 30; i++) assert.ok(!server.pickSpots(room).includes('bard'), 'not offered when the purse is short');
});

test('the Bard sells a song for the next fight; it starts with it', async () => {
    const { hero, room } = await betweenFights('Listener', { stage: 'choose', spots: ['bard', 'shrine'] }, 20);
    room.tavernRun.encounterIndex = fightOf('vaelin');
    hero.emit('chooseSpot', 'bard');
    await nextState(hero, s => runOf(s).interlude.stage === 'bard');
    hero.emit('bardPick', 'elixir'); // not one of his
    await sleep(30);
    assert.equal(room.tavernRun.interlude.stage, 'bard');
    hero.emit('bardPick', 'inspiringSong');
    await nextState(hero, s => runOf(s).interlude.stage === 'done');
    assert.equal(room.tavernRun.purse, 20 - Math.ceil(BALANCE.interlude.bardPrice * BALANCE.placePrice.yawningPortal)); // (prices follow the place)
    assert.equal(room.tavernRun.nextFightSong, 'inspiringSong');
    hero.emit('moveOn');
    for (let i = 0; i < 100 && room.tavernRun.song !== 'ready'; i++) await sleep(20);
    assert.equal(room.tavernRun.song, 'ready');
    assert.equal(room.tavernRun.nextFightSong, null);
    assert.equal(room.tavernRun.cuttingWords, false);
});

test('Inspiring Song: your first throw of the fight, thrown again, once', async () => {
    const { hero, room } = await tavernTable('Inspired');
    room.tavernRun.song = 'ready';
    let unpin = pinFaces([1, 1, 1, 3, 3, 5]);
    hero.emit('rollDice');
    const rolled = await waitFor(hero, 'diceRolled', d => d.turn.playerId === hero.id);
    unpin();
    await sleep(rolled.animationMs * 0.01 + 30);
    assert.equal(room.tavernRun.song, room.turn.key);
    unpin = pinFaces([2, 4, 6, 6, 6, 6]);
    const again = waitFor(hero, 'diceRolled', d => d.rerolled);
    const sung = waitFor(hero, 'keepsakeActivated', m => m.id === 'inspiringSong');
    hero.emit('inspiringSong');
    const thrown = await again;
    unpin();
    assert.equal((await sung).who, 'The Bard');
    assert.equal(thrown.rerolled.length, 6);
    assert.deepEqual(room.turn.dice.map(d => d.value), [2, 4, 6, 6, 6, 6]);
    assert.equal(room.tavernRun.song, null, 'spent');
    hero.emit('inspiringSong');
    await sleep(40);
    assert.deepEqual(room.turn.dice.map(d => d.value), [2, 4, 6, 6, 6, 6], 'once only');
});

test('Inspiring Song is gone once you keep a die or throw again', async () => {
    const { hero, room } = await tavernTable('Uninspired');
    room.tavernRun.song = 'ready';
    hero.emit('rollDice');
    const rolled = await waitFor(hero, 'diceRolled', d => d.turn.playerId === hero.id);
    await sleep(rolled.animationMs * 0.01 + 30);
    room.turn.dice.forEach((d, i) => { d.value = [2, 3, 3, 3, 5, 5][i]; });
    hero.emit('toggleDie', 0);
    await sleep(40);
    const before = room.turn.dice.map(d => d.value);
    hero.emit('inspiringSong');
    await sleep(40);
    assert.deepEqual(room.turn.dice.map(d => d.value), before, 'not after a keep');
    hero.emit('rollDice');
    await waitFor(hero, 'diceRolled', d => d.turn.playerId === hero.id && !d.rerolled);
    assert.equal(room.tavernRun.song, null, 'gone after the second throw');
});

test("Cutting Words: the opponent's first hand that counts scores 3 less, once", async () => {
    const { hero, room } = await tavernTable('Cutting');
    room.tavernRun.cuttingWords = true;
    hero.on('diceRolled', d => {
        if (d.turn.playerId !== 'BOT_MOLAR' || !room.turn) return;
        room.turn.dice.forEach(die => { if (die.status === 'active') die.value = [2, 4, 6, 6, 6, 6][die.id]; });
    });
    const cut = waitFor(hero, 'keepsakeActivated', m => m.id === 'cuttingWords', 8000);
    await playHand(hero, room, [2, 4, 1, 1, 1, 1]);
    const m = await cut;
    assert.match(m.text, /24 becomes 21/);
    assert.equal(room.tavernRun.cuttingWords, false);
});

test('the Cult of Kram: swear fealty and your dice never land on 1 for two fights', async () => {
    const { hero, room } = await betweenFights('Faithful', { stage: 'kram', fights: BALANCE.interlude.kramFights }, 50);
    room.tavernRun.encounterIndex = fightOf('vaelin');
    hero.emit('kram', 'maybe');
    await sleep(30);
    assert.equal(room.tavernRun.interlude.stage, 'kram');
    hero.emit('kram', 'swear');
    await nextState(hero, s => runOf(s).interlude.stage === 'done');
    assert.equal(room.tavernRun.interlude.sworn, true);
    assert.equal(room.tavernRun.kramFights, 2);
    assert.equal(room.tavernRun.purse, 50, 'free');
    hero.emit('lookAround');
    await nextState(hero, s => runOf(s).interlude.stage === 'choose' && runOf(s).interlude.after === 'kram');
    hero.emit('moveOn');
    for (let i = 0; i < 100 && !room.tavernRun.kram; i++) await sleep(20);
    assert.equal(room.tavernRun.kram, true);
    assert.equal(room.tavernRun.kramFights, 1, 'one more after this one');
    const face = server.rollFaceFor(room, { playerId: hero.id, dice: [] });
    for (let i = 0; i < 200; i++) assert.notEqual(face({ id: i % 6 }), 1);
    const bot = server.rollFaceFor(room, { playerId: 'BOT_MOLAR', dice: [] });
    assert.ok(Array.from({ length: 300 }, () => bot({ id: 0 })).includes(1), "the opponent's dice still can");
});

test("Kram's emblem: every spot 10% dearer while it's worn, told as you swear", async () => {
    const { hero, room } = await betweenFights('Emblem', { stage: 'kram', fights: BALANCE.interlude.kramFights }, 200);
    const run = room.tavernRun;
    run.encounterIndex = fightOf('vaelin');
    const shrine = () => server.getRoomState(codeOf(hero)).tavernRun.prices.shrine;
    const before = shrine();
    hero.emit('kram', 'swear');
    const done = await nextState(hero, s => runOf(s).interlude.stage === 'done');
    assert.equal(runOf(done).interlude.markup, 10, 'the markup is told');
    assert.equal(shrine(), Math.ceil(BALANCE.interlude.shrinePrice * 1.5 * 1.1), 'dearer at once');
    assert.ok(shrine() > before);
    run.shop = { stock: ['healing'], keepsakes: [server.TAVERN_KEEPSAKES.find(k => k.id === 'velvetCushion')] };
    const shop = server.getRoomState(codeOf(hero)).tavernRun.shop;
    assert.equal(shop.stock[0].price, Math.ceil(BALANCE.thonicPrices.healing * 1.5 * 1.1));
    assert.equal(shop.keepsakes[0].price, Math.ceil(BALANCE.keepsakePrices.velvetCushion * 1.5 * 1.1));
    run.kramFights = 0; // the emblem's fights are behind you
    assert.equal(shrine(), before);
});

test('a run that swore fealty to Kram meets a Klarg with an extra Reach Around, told only on his card', async () => {
    const hero = await tavernAgainst(fightOf('klarg'), 'Heretic');
    const room = roomOf(hero);
    server.resetTavernEncounter(codeOf(hero), false, true); // (Klarg seated)
    const card = () => server.getRoomState(codeOf(hero)).tavernRun.seated;
    const marks = () => server.getRoomState(codeOf(hero)).tavernRun;
    assert.equal(marks().abilityMax, BALANCE.abilityUses.reachAround);
    assert.match(card().powers[0].text, /^Twice a fight/);
    room.tavernRun.krammed = true;
    assert.equal(marks().abilityMax, BALANCE.abilityUses.reachAround + 1);
    assert.match(card().powers[0].text, /^Three times a fight.*Kram/);
    assert.match(card().blurb, /swore fealty to Kram/);
    room.tavernRun.abilityUsed = { reachAround: BALANCE.abilityUses.reachAround };
    assert.ok(server.getRoomState(codeOf(hero)).tavernRun.abilityMax > room.tavernRun.abilityUsed.reachAround, 'a use left');
});

// ---- Elf Bars, from Johnny Elf Bar (28 Oct) ----

test('Johnny Elf Bar is a spot ashore (not aboard the ship); an Elf Bar comes with 3 puffs, one of each kind', async () => {
    const { hero, room } = await betweenFights('Vaper', { stage: 'choose', spots: ['elfKid', 'thom'] }, 100);
    for (const [fight, there] of [['frak', true], ['vaelin', true], ['rokr', false]]) {
        room.tavernRun.encounterIndex = fightOf(fight);
        assert.equal(Array.from({ length: 80 }, () => server.pickSpots(room)).some(s => s.includes('elfKid')), there, fight);
    }
    room.tavernRun.encounterIndex = fightOf('frak');
    hero.emit('chooseSpot', 'elfKid');
    await nextState(hero, s => runOf(s).interlude.stage === 'elfKid');
    hero.emit('buyElfBar', 'healing'); // not his
    hero.emit('buyElfBar', 'lemonLevitation');
    const bought = await nextState(hero, s => runOf(s).shelf.length === 1);
    assert.equal(runOf(bought).shelf[0].puffs, BALANCE.elfBarPuffs);
    assert.equal(room.tavernRun.purse, 100 - BALANCE.elfBarPrices.lemonLevitation);
    hero.emit('buyElfBar', 'lemonLevitation'); // one you carry
    await sleep(40);
    assert.deepEqual(room.tavernRun.shelf, ['lemonLevitation']);
});

// A fight with the given Elf Bar on the shelf; the player's first throw has landed.
async function puffing(name, id, faces) {
    const { hero, room } = await tavernTable(name);
    room.tavernRun.shelf = [id];
    room.tavernRun.puffs = { [id]: 3 };
    const unpin = pinFaces(faces);
    hero.emit('rollDice');
    const rolled = await waitFor(hero, 'diceRolled', d => d.turn.playerId === hero.id);
    unpin();
    await sleep(rolled.animationMs * 0.01 + 30);
    return { hero, room };
}

test('Lemon Levitation: throw again without keeping; one puff a fight', async () => {
    const { hero, room } = await puffing('Lemon', 'lemonLevitation', [3, 3, 5, 5, 6, 6]);
    const moment = waitFor(hero, 'keepsakeActivated', m => m.id === 'lemonLevitation');
    hero.emit('drinkThonic', 0);
    assert.equal((await moment).who, 'Elf Bar');
    assert.equal(room.turn.freeRoll, true);
    assert.equal(room.tavernRun.puffs.lemonLevitation, 2);
    hero.emit('rollDice');
    await waitFor(hero, 'diceRolled', d => d.turn.playerId === hero.id && !d.rerolled);
    await sleep(30);
    hero.emit('drinkThonic', 0); // once a fight
    await sleep(40);
    assert.equal(room.tavernRun.puffs.lemonLevitation, 2);
});

test('Purple Haze: a 1 becomes the 2 you still need', async () => {
    const { hero, room } = await puffing('Haze', 'purpleHaze', [1, 3, 3, 5, 5, 6]);
    const thrown = waitFor(hero, 'diceRolled', d => d.rerolled);
    hero.emit('drinkThonic', 0);
    assert.deepEqual((await thrown).rerolled, [0]);
    assert.equal(room.turn.dice[0].value, 2);
});

test("Mystery Flavour: Martha's Elf Bar works as this fight's flavour, once a fight, and never runs out", async () => {
    const { hero, room } = await puffing('Mystery', 'healing', [1, 3, 3, 5, 5, 6]);
    const run = room.tavernRun;
    run.keepsakes.push({ ...server.MYSTERY_FLAVOUR });
    run.mysteryFlavour = 'purpleHaze';
    const moment = waitFor(hero, 'keepsakeActivated', m => m.mystery);
    const thrown = waitFor(hero, 'diceRolled', d => d.rerolled);
    hero.emit('puffMystery');
    const m = await moment;
    assert.equal(m.id, 'mysteryFlavour');
    assert.equal(m.flavour, 'purpleHaze', 'its moment names the flavour');
    assert.match(m.text, /Purple Haze/);
    assert.deepEqual((await thrown).rerolled, [0]);
    assert.equal(room.turn.dice[0].value, 2);
    assert.equal(run.encounterKeepsakeUses.mysteryFlavour, true);
    assert.deepEqual(run.shelf, ['healing'], 'nothing taken off the shelf');
    room.turn.dice[1].value = 1;
    hero.emit('puffMystery'); // once a fight
    await sleep(40);
    assert.equal(room.turn.dice[1].value, 1);
});

test('Mystery Flavour: nothing happens when its flavour has nothing to do', async () => {
    const { hero, room } = await puffing('Mystery2', 'healing', [3, 3, 3, 5, 5, 6]);
    const run = room.tavernRun;
    run.keepsakes.push({ ...server.MYSTERY_FLAVOUR });
    run.mysteryFlavour = 'purpleHaze'; // no 1 showing
    hero.emit('puffMystery');
    await sleep(40);
    assert.ok(!run.encounterKeepsakeUses.mysteryFlavour, 'not spent');
});

test('Watermelon Hindsight: a die kept since goes back and the last throw is thrown again', async () => {
    const { hero, room } = await puffing('Melon', 'watermelonHindsight', [2, 3, 3, 5, 5, 6]);
    hero.emit('toggleDie', 0);
    await sleep(40);
    assert.equal(room.turn.locksThisRoll, 1);
    const unpin = pinFaces([4, 4, 4, 4, 4, 4]);
    const thrown = waitFor(hero, 'diceRolled', d => d.rerolled);
    hero.emit('drinkThonic', 0);
    assert.equal((await thrown).rerolled.length, 6);
    unpin();
    assert.equal(room.turn.locksThisRoll, 0);
    assert.ok(room.turn.dice.every(d => d.status === 'active' && d.value === 4));
});

test("Cotton Candy Cloud: the opponent can't see your score this round; the last puff empties it", async () => {
    const { hero, room } = await puffing('Cloud', 'cottonCandyCloud', [2, 4, 6, 6, 6, 6]);
    room.tavernRun.puffs.cottonCandyCloud = 1;
    hero.emit('drinkThonic', 0);
    await nextState(hero, s => runOf(s).cloud);
    assert.deepEqual(room.tavernRun.shelf, [], 'the last puff');
    room.turn.dice.forEach(d => hero.emit('toggleDie', d.id));
    await sleep(60);
    hero.emit('endTurn');
    await waitFor(hero, 'turnState', d => d.turn && d.turn.playerId === 'BOT_MOLAR', 4000);
    assert.equal(room.tavernRun.cloud, true);
    assert.notEqual(room.players[hero.id].score, null);
});

// ---- Keepsakes, 30 Oct: five at most, a boss's to take or leave, three new ones ----

test("with five keepsakes, a boss's means leaving one behind; Thom's back shelf swaps one too", async () => {
    const hero = await tavernAgainst(4, 'Pockets');
    const room = roomOf(hero);
    const run = room.tavernRun;
    run.keepsakes = ['luckySeat', 'velvetCushion', 'loyaltyCard', 'potionBelt', 'misersPurse'].map(id => ({ id, name: id, text: '' }));
    room.players.BOT_MOLAR.lives = 1;
    run.abilityRound = 99;
    run.roundEffect = null;
    opponentAlwaysDusts(hero, room);
    const won = waitFor(hero, 'offerShop', () => true, 6000);
    await playHand(hero, room, [2, 4, 5, 5, 5, 5]);
    await won;
    assert.equal(run.interlude.full, true);
    hero.emit('claimDrop', true); // no keepsake named to leave
    await sleep(30);
    assert.equal(run.interlude.claim, 'open');
    hero.emit('claimDrop', true, 'velvetCushion');
    await nextState(hero, s => runOf(s).interlude && runOf(s).interlude.claim === 'took');
    assert.deepEqual(run.keepsakes.map(k => k.id), ['luckySeat', 'loyaltyCard', 'potionBelt', 'misersPurse', 'mysteryFlavour']);
    // Thom's back shelf with full pockets (17 Nov): a swap, one of yours named to leave behind.
    run.interlude = null;
    run.purse = 200;
    run.shop = { stock: ['healing'], keepsakes: [{ id: 'gamblersCharm', name: "Gambler's Charm", text: '' }] };
    hero.emit('buyKeepsake', 'gamblersCharm'); // none named: nothing sold
    await sleep(40);
    assert.equal(run.keepsakes.length, 5);
    assert.equal(run.purse, 200);
    hero.emit('buyKeepsake', 'gamblersCharm', 'loyaltyCard');
    await nextState(hero, s => runOf(s).keepsakes.some(k => k.id === 'gamblersCharm'));
    assert.deepEqual(run.keepsakes.map(k => k.id), ['luckySeat', 'potionBelt', 'misersPurse', 'mysteryFlavour', 'gamblersCharm']);
    assert.equal(run.purse, 200 - Math.ceil(BALANCE.keepsakePrices.gamblersCharm * BALANCE.placePrice.yawningPortal)); // (after Martha: the Portal's prices)
});

test('every keepsake but Bren\'s Compass is on offer from the start (24 Nov); with keepsakesFromStart off, the Shield waits for the Portal', async () => {
    const { room } = await betweenFights('Places', { stage: 'choose', spots: [] }, 500);
    const offered = () => new Set(Array.from({ length: 300 }, () => server.strangerOffer(room).offers.map(k => k.id)).flat());
    room.tavernRun.encounterIndex = fightOf('frak');
    let ids = offered();
    for (const id of ['bentCopper', 'loadedDie', 'gildedDie', 'misersPurse']) assert.ok(ids.has(id), id + ' at the Ghoul and Gourd');
    assert.ok(!ids.has('brensCompass'), 'the Compass only aboard (15 Dec)');
    room.tavernRun.encounterIndex = fightOf('vaelin');
    assert.ok(!offered().has('brensCompass'), 'not at the Portal either');
    room.tavernRun.encounterIndex = fightOf('rokr');
    assert.ok(offered().has('brensCompass'), 'aboard');
    room.tavernRun.encounterIndex = fightOf('frak');
    BALANCE.keepsakesFromStart = false;
    try {
        ids = offered();
        assert.ok(!ids.has('bentCopper') && !ids.has('loadedDie') && !ids.has('brensCompass'));
        room.tavernRun.encounterIndex = fightOf('vaelin');
        ids = offered();
        assert.ok(ids.has('bentCopper') && ids.has('loadedDie'));
    } finally { BALANCE.keepsakesFromStart = true; }
});

test("the Miser's Purse: a win pays 1 more gold for every 5 in the purse", async () => {
    const hero = await tavernAgainst(1, 'Miser');
    const room = roomOf(hero);
    room.tavernRun.keepsakes.push({ id: 'misersPurse', name: "Miser's Purse", text: '' });
    room.tavernRun.purse = 47;
    room.players.BOT_MOLAR.lives = 1;
    room.tavernRun.abilityRound = 99;
    room.tavernRun.roundEffect = null;
    opponentAlwaysDusts(hero, room);
    const won = waitFor(hero, 'offerShop', () => true, 6000);
    await playHand(hero, room, [2, 4, 5, 5, 5, 5]);
    const offer = await won;
    assert.equal(offer.gold.miser, 9); // (47 gold: nine 5s)
    assert.equal(offer.gold.interest, 4); // (and everyone's interest, 23 Nov: four 10s)
    assert.equal(room.tavernRun.purse, 47 + 9 + 4 + offer.gold.win + offer.gold.hearts);
});

test('interest: a win pays 1 gold for every 10 in the purse (23 Nov)', async () => {
    const hero = await tavernAgainst(1, 'Interest');
    const room = roomOf(hero);
    room.tavernRun.purse = 39;
    room.players.BOT_MOLAR.lives = 1;
    room.tavernRun.abilityRound = 99;
    room.tavernRun.roundEffect = null;
    opponentAlwaysDusts(hero, room);
    const won = waitFor(hero, 'offerShop', () => true, 6000);
    await playHand(hero, room, [2, 4, 5, 5, 5, 5]);
    const offer = await won;
    assert.equal(offer.gold.interest, 3);
    assert.equal(offer.gold.miser, undefined);
    assert.equal(room.tavernRun.purse, 39 + 3 + offer.gold.win + offer.gold.hearts);
});

test('a full shelf: a Thonic bought pours one of yours away, named by its slot; items thrown away (23 Nov)', async () => {
    const { hero, room } = await tavernTable('Swapper');
    const run = room.tavernRun;
    run.shelf = ['steady', 'fizzy'];
    run.purse = 100;
    run.shop = { stock: ['healing'], keepsakes: [] };
    hero.emit('buyThonic', 'healing'); // full, none named: nothing sold
    await sleep(40);
    assert.deepEqual(run.shelf, ['steady', 'fizzy']);
    assert.equal(run.purse, 100);
    hero.emit('buyThonic', 'healing', 0);
    await nextState(hero, s => runOf(s).shelf.some(t => t.id === 'healing'));
    assert.deepEqual(run.shelf, ['fizzy', 'healing']);
    assert.ok(run.purse < 100);
    hero.emit('buyThonic', 'healing', 7); // no such slot
    await sleep(40);
    assert.deepEqual(run.shelf, ['fizzy', 'healing']);
    // Thrown away: a Thonic by its slot, a keepsake by its id (the Potion Belt's Thonic goes with it).
    hero.emit('discardItem', { thonic: 0 });
    await nextState(hero, s => runOf(s).shelf.length === 1);
    assert.deepEqual(run.shelf, ['healing']);
    run.keepsakes = [{ id: 'potionBelt', name: 'Potion Belt', text: '' }, { id: 'velvetCushion', name: 'Velvet Cushion', text: '' }];
    run.shelf = ['healing', 'steady', 'fizzy'];
    hero.emit('discardItem', { keepsake: 'potionBelt' });
    await nextState(hero, s => runOf(s).keepsakes.length === 1);
    assert.deepEqual(run.keepsakes.map(k => k.id), ['velvetCushion']);
    assert.deepEqual(run.shelf, ['healing', 'steady']);
    hero.emit('discardItem', { keepsake: 'nothing' });
    hero.emit('discardItem', 'junk');
    await sleep(40);
    assert.equal(run.keepsakes.length, 1);
});

test("the Gambler's Charm: the last die is thrown twice and the better kept", async () => {
    const { hero, room } = await tavernTable('Gambler');
    room.tavernRun.keepsakes.push({ id: 'gamblersCharm', name: "Gambler's Charm", text: '' });
    // The last die, with the 4 still needed: a 4 if either throw is one.
    const last = kept => ({ playerId: hero.id, dice: [0, 1, 2, 3, 4, 5].map(id => (id < 5 ? { id, value: kept[id], status: Rules.STATUS.LOCKED } : { id, value: 0, status: 'active' })) });
    let unpin = pinFaces([3, 4]);
    let t = last([2, 6, 6, 6, 6]);
    assert.equal(server.rollFaceFor(room, t)(t.dice[5]), 4);
    unpin();
    assert.deepEqual(t.ghosts, [{ die: 5, kept: 4, lost: 3, kind: 'charm' }]);
    // Both kept: the higher.
    unpin = pinFaces([2, 5]);
    t = last([2, 4, 6, 6, 6]);
    assert.equal(server.rollFaceFor(room, t)(t.dice[5]), 5);
    unpin();
    // More than one die left: thrown once.
    unpin = pinFaces([1, 6]);
    t = keptTurn(hero.id, [2]);
    assert.equal(server.rollFaceFor(room, t)(t.dice[3]), 1);
    unpin();
});

test('the Bottomless Flask: the first Thonic each fight may stay on the shelf, about half the time', async () => {
    let stayed = 0;
    for (let n = 0; n < 24; n++) {
        const { hero, room } = await tavernTable(`Flask${n}`);
        room.tavernRun.keepsakes.push({ id: 'bottomlessFlask', name: 'Bottomless Flask', text: '' });
        room.tavernRun.shelf = ['steady', 'steady'];
        hero.emit('drinkThonic', 0);
        await nextState(hero, s => runOf(s).encounterKeepsakeUses && runOf(s).encounterKeepsakeUses.bottomlessFlask);
        if (room.tavernRun.shelf.length === 2) stayed++;
        room.turn.steady = false;
        const before = room.tavernRun.shelf.length;
        hero.emit('drinkThonic', 0); // the second: always used up
        await sleep(30);
        assert.equal(room.tavernRun.shelf.length, before - 1);
        hero.disconnect();
    }
    assert.ok(stayed > 3 && stayed < 21, `stayed ${stayed} of 24`);
});

test('a player meets each opponent as they sit down, remembered by name across runs', async () => {
    // Joins a Tavern Crawl table and returns who the player has met, once McGrath has sat down.
    const metAt = async name => {
        const socket = connect(url, { transports: ['websocket'], forceNew: true });
        clients.push(socket);
        const roomCode = `TVRN-T${++tavernTables}`;
        const state = waitFor(socket, 'gameStateUpdate', s => s.tavernRun?.met.includes('molar'));
        socket.on('connect', () => socket.emit('joinTavern', { name, roomCode, avatar: 'Devil', token: `${name}-${Math.random()}` }));
        return { socket, roomCode, met: runOf(await state).met };
    };
    const first = await metAt('Rover');
    assert.ok(!first.met.includes('frak'), 'not yet the next opponent');

    // Frak sits down.
    server.rooms[first.roomCode].tavernRun.encounterIndex = 1;
    server.resetTavernEncounter(first.roomCode);
    await nextState(first.socket, s => runOf(s).met.includes('frak'));

    // The same name at another table, typed differently, has met Frak too; someone else hasn't.
    assert.ok((await metAt(' rover ')).met.includes('frak'), 'met in an earlier run');
    assert.ok(!(await metAt('Newcomer')).met.includes('frak'));
});

// ---- Gold and keepsakes (17 Nov, docs/economy-brainstorm.md) ----

const keepsakeObj = id => server.TAVERN_KEEPSAKES.find(k => k.id === id);

test('prices follow the place: x1 at the Ghoul and Gourd, x1.5 at the Yawning Portal, x2 aboard', async () => {
    const { hero, room } = await atThoms('Prices', 500);
    const run = room.tavernRun;
    run.shop = { stock: ['healing'], keepsakes: [keepsakeObj('velvetCushion')] };
    const priced = [];
    for (const id of ['frak', 'vaelin', 'rokr']) {
        run.encounterIndex = fightOf(id);
        server.emitState(codeOf(hero));
        const st = await nextState(hero, s => runOf(s).shop);
        priced.push([runOf(st).shop.stock[0].price, runOf(st).shop.keepsakes[0].price, runOf(st).prices.shrine]);
    }
    const c = BALANCE.thonicPrices.healing, k = BALANCE.keepsakePrices.velvetCushion, sh = BALANCE.interlude.shrinePrice;
    assert.deepEqual(priced, [[c, k, sh], [Math.ceil(c * 1.5), Math.ceil(k * 1.5), Math.ceil(sh * 1.5)], [c * 2, k * 2, sh * 2]]);
});

test('the Gilded Die: pay 5 gold to throw one loose die again, as often as you like (23 Nov)', async () => {
    const { hero, room } = await tavernTable('Gilded');
    const run = room.tavernRun;
    run.keepsakes = [keepsakeObj('gildedDie')];
    run.purse = 100;
    let unpin = pinFaces([1, 1, 3, 3, 5, 6]);
    hero.emit('rollDice');
    const rolled = await waitFor(hero, 'diceRolled', d => d.turn.playerId === hero.id);
    unpin();
    await sleep(rolled.animationMs * 0.01 + 30);
    const price = BALANCE.keepsakes.gildedPrice; // (5 a throw, as often as you like, since 23 Nov)
    const paid = [];
    for (const face of [2, 4, 6]) {
        unpin = pinFaces([face]);
        const again = waitFor(hero, 'diceRolled', d => d.rerolled);
        const before = run.purse;
        hero.emit('gildDie', 0);
        const thrown = await again;
        unpin();
        assert.deepEqual(thrown.rerolled, [0]);
        assert.equal(room.turn.dice[0].value, face);
        paid.push(before - run.purse);
        await sleep(thrown.animationMs * 0.01 + 30);
    }
    assert.deepEqual(paid, [price, price, price]);
    unpin = pinFaces([5]);
    const fourth = waitFor(hero, 'diceRolled', d => d.rerolled);
    hero.emit('gildDie', 1);
    await fourth;
    unpin();
    assert.equal(room.turn.dice[1].value, 5, 'a fourth: no cap');
    assert.equal(run.purse, 100 - price * 4);
});

test('the Gilded Die: never a kept die, never without the gold', async () => {
    const { hero, room } = await tavernTable('Gilded2');
    const run = room.tavernRun;
    run.keepsakes = [keepsakeObj('gildedDie')];
    run.purse = 1;
    hero.emit('rollDice');
    const rolled = await waitFor(hero, 'diceRolled', d => d.turn.playerId === hero.id);
    await sleep(rolled.animationMs * 0.01 + 30);
    const values = room.turn.dice.map(d => d.value);
    hero.emit('gildDie', 0);
    await sleep(40);
    assert.deepEqual(room.turn.dice.map(d => d.value), values, 'too poor');
    run.purse = 50;
    hero.emit('toggleDie', 0);
    await sleep(40);
    hero.emit('gildDie', 0);
    await sleep(40);
    assert.equal(run.purse, 50, 'a kept die is not thrown again');
});

test("Bren's Compass: once a fight, rough weather and the sea die is rolled again", async () => {
    const hero = await tavernAgainst(fightOf('klarg'), 'Compass');
    const room = roomOf(hero);
    room.tavernRun.keepsakes = [keepsakeObj('brensCompass')];
    const seen = [], used = [];
    hero.on('seaChange', m => seen.push(m));
    hero.on('keepsakeActivated', m => used.push(m.id));
    room.tavernRun.sea = 'calm';
    // Klarg's dial: 1 port, 2-5 calm, 6 starboard. Round 2: a 1 (port), the compass, a 3 (calm). Round 3: a 1, kept.
    for (const [round, faces] of [[2, [1, 3]], [3, [1]]]) {
        room.tavernRun.encounterRound = round;
        const unpin = pinFaces(faces);
        server.beginTavernRound(codeOf(hero), room);
        unpin();
    }
    await sleep(80);
    assert.deepEqual(seen.map(m => [m.face, m.id, !!m.compass]), [[1, 'port', false], [3, 'calm', true], [1, 'port', false]]);
    assert.deepEqual(used, ['brensCompass']);
    assert.equal(room.tavernRun.sea, 'port');
});

test("Bren's Compass is sold only aboard, the Gilded Die from the Yawning Portal on (with keepsakesFromStart off)", async t => {
    const { room } = await betweenFights('Wares', { stage: 'choose', spots: [] }, 500);
    BALANCE.keepsakesFromStart = false;
    t.after(() => { BALANCE.keepsakesFromStart = true; });
    const offered = () => new Set(Array.from({ length: 200 }, () => server.strangerOffer(room).offers.map(k => k.id)).flat());
    room.tavernRun.encounterIndex = fightOf('frak');
    let ids = offered();
    assert.ok(!ids.has('gildedDie') && !ids.has('brensCompass'));
    room.tavernRun.encounterIndex = fightOf('vaelin');
    ids = offered();
    assert.ok(ids.has('gildedDie') && !ids.has('brensCompass'));
    room.tavernRun.encounterIndex = fightOf('rokr');
    assert.ok(offered().has('brensCompass'));
});

// ---- Abilities at their best moment (17 Nov, the user's) ----

// A finished hand of these values for the player, as Sylvester sees it.
function keptHand(room, heroId, values) {
    room.turn = { playerId: heroId, finalized: true, outcome: { busted: false }, dice: values.map((value, id) => ({ id, value, status: 'locked' })) };
    return room.turn;
}

test("Sylvester's Back of the Head: not on a low hand, yes on a high one, never once he's dusted", async () => {
    const hero = await tavernAgainst(fightOf('sylvester'), 'Punchy');
    const room = roomOf(hero);
    room.tavernRun.roundEffect = null;
    room.players.BOT_MOLAR.lives = 3;
    room.players[hero.id].lives = 3;
    room.players.BOT_MOLAR.score = null; // he throws after you
    assert.equal(server.punchWorthIt(room, keptHand(room, hero.id, [2, 4, 1, 1, 3, 1])), false, 'a 6: he beats it anyway');
    assert.equal(server.punchWorthIt(room, keptHand(room, hero.id, [2, 4, 6, 6, 6, 6])), true, 'a 24');
    // He has played: 18. Your 24 can drop below it; your 12 is behind already; his dust can't be saved.
    room.players.BOT_MOLAR.score = 18;
    room.players.BOT_MOLAR.busted = false;
    assert.equal(server.punchWorthIt(room, keptHand(room, hero.id, [2, 4, 6, 6, 6, 1])), true, 'your 19 against his 18');
    assert.equal(server.punchWorthIt(room, keptHand(room, hero.id, [2, 4, 3, 3, 3, 3])), false, 'your 12: you lose anyway');
    room.players.BOT_MOLAR.busted = true;
    assert.equal(server.punchWorthIt(room, keptHand(room, hero.id, [2, 4, 6, 6, 6, 1])), false, 'he dusted');
});

test("Stason's Vexing Rapier: going first always, going second only against a hand he'd likely lose to", async () => {
    const hero = await tavernAgainst(fightOf('stason'), 'Rapier');
    const room = roomOf(hero);
    room.tavernRun.roundEffect = null;
    const human = room.players[hero.id];
    human.score = null;
    assert.equal(server.flourishWorthIt(room), true, 'going first');
    human.score = 8; human.busted = false;
    assert.equal(server.flourishWorthIt(room), false, 'an 8 is easy to beat');
    human.score = 21;
    assert.equal(server.flourishWorthIt(room), true, 'a 21 is not');
    human.score = 0; human.busted = true;
    assert.equal(server.flourishWorthIt(room), false, 'you dusted');
});

test("Frak's Mind Whip waits for a throw full of 1s and 3s", async () => {
    const hero = await tavernAgainst(fightOf('frak'), 'Whipped');
    const room = roomOf(hero);
    room.players.BOT_MOLAR.lives = 2;
    room.players[hero.id].lives = 3;
    const dice = values => values.map((value, id) => ({ id, value, status: 'active' }));
    assert.equal(server.mindWhipWorthIt(room, dice([6, 6, 5, 2, 4, 3])), false);
    assert.equal(server.mindWhipWorthIt(room, dice([1, 3, 3, 6, 5, 1])), true);
    room.players[hero.id].lives = 1; // a round that decides the fight: any throw with a poor die
    assert.equal(server.mindWhipWorthIt(room, dice([6, 6, 5, 2, 4, 3])), true);
});

test("Divine Smite and Astral Flood wait until a heart can really be taken", async () => {
    const hero = await tavernAgainst(fightOf('ridgeler'), 'Smitten');
    const room = roomOf(hero);
    room.players[hero.id].lives = 1;
    assert.equal(server.heartTakeable(room), false, 'on your last heart');
    room.players[hero.id].lives = 2;
    assert.equal(server.heartTakeable(room), true);
    room.tavernRun.keepsakes.push({ id: 'bentCopper', name: 'Shield of Fuckery', text: '' });
    room.tavernRun.encounterKeepsakeUses = {};
    assert.equal(server.heartTakeable(room), false, 'your Shield waits');
    room.tavernRun.encounterKeepsakeUses.bentCopper = true;
    assert.equal(server.heartTakeable(room), true, 'your Shield is spent');
    // The Smite itself, with you on your last heart: no round effect (he on 3).
    room.players.BOT_MOLAR.lives = 3;
    room.players[hero.id].lives = 1;
    room.tavernRun.abilityRound = 1;
    room.tavernRun.abilityUsed = {};
    server.beginTavernRound(codeOf(hero), room);
    assert.equal(room.tavernRun.roundEffect, null);
    room.players[hero.id].lives = 3;
    server.beginTavernRound(codeOf(hero), room);
    assert.equal(room.tavernRun.roundEffect && room.tavernRun.roundEffect.kind, 'smite');
    // 18 Nov: on your last heart with your Shield waiting, it counts (the Shield catches one, the other is lost).
    room.players[hero.id].lives = 1;
    room.tavernRun.abilityUsed = {};
    room.tavernRun.encounterKeepsakeUses = {};
    room.tavernRun.abilityRound = 3;
    server.beginTavernRound(codeOf(hero), room);
    assert.equal(room.tavernRun.roundEffect, null, 'not before his ready round');
    room.tavernRun.abilityRound = 1;
    server.beginTavernRound(codeOf(hero), room);
    assert.equal(room.tavernRun.roundEffect && room.tavernRun.roundEffect.kind, 'smite', 'your Shield waits');
    // And on his last life he smites whatever the hearts, ready round or not.
    room.tavernRun.encounterKeepsakeUses.bentCopper = true;
    room.tavernRun.abilityUsed = {};
    room.tavernRun.abilityRound = 3;
    room.players.BOT_MOLAR.lives = 1;
    server.beginTavernRound(codeOf(hero), room);
    assert.equal(room.tavernRun.roundEffect && room.tavernRun.roundEffect.kind, 'smite', 'his last life');
});

test('points: 50 a perfect hand (a 24, or a cursed Perfect ...4?), 2,000 for winning the crawl (18 Nov)', async () => {
    const { hero, room } = await tavernTable('Perfecto');
    const run = room.tavernRun;
    room.players.BOT_MOLAR.lives = 3;
    run.roundEffect = { kind: 'curse', by: 'opponent', ability: 'cursed' };
    opponentAlwaysDusts(hero, room);
    await playHand(hero, room, [2, 4, 1, 1, 1, 1]); // a cursed round's Perfect ...4?
    for (let i = 0; i < 100 && run.stats.perfect24s < 1; i++) await sleep(20);
    assert.equal(run.stats.perfect24s, 1);
    run.stats.encountersDefeated = server.TAVERN_ENCOUNTERS.length;
    const won = server.getTavernScoreSummary(room, true);
    assert.equal(won.breakdown.perfect, BALANCE.points.perPerfect24);
    assert.equal(won.breakdown.champion, BALANCE.points.champion);
    assert.ok(won.lines.some(l => /Crawl champion/.test(l)));
    run.stats.encountersDefeated = 14;
    assert.equal(server.getTavernScoreSummary(room, false).breakdown.champion, 0, 'not for a run that fell');
});

test("your dice (20 Nov): a beaten opponent's set, and only once they're beaten", async () => {
    const met = server.metOf('DiceTester');
    // Met Sylvester (the sixth): everyone before him counts as beaten, even before wins were kept.
    met.add('sylvester');
    let beaten = server.beatenBy('DiceTester');
    assert.ok(beaten.has('brodor') === false && beaten.has('martha') && beaten.has('frak') && !beaten.has('sylvester'));
    met.add('beat:jaguar');
    assert.ok(server.beatenBy('dicetester').has('jaguar'), 'a win kept, any case of the name');
    const p = { name: 'DiceTester', diceWanted: 'vaelin' };
    server.settleDice('X', p);
    assert.equal(p.dice, undefined, 'Vaelin not beaten: ivory');
    p.diceWanted = 'martha';
    server.settleDice('X', p);
    assert.equal(p.dice, 'martha');
});

test("a cursed round's Perfect ...4? restores a heart, like a 24 (20 Nov)", async () => {
    const { hero, room } = await tavernTable('Perfect4');
    room.tavernRun.roundEffect = { kind: 'curse', by: 'opponent', ability: 'cursed', as: null };
    room.players[hero.id].lives = 2;
    const ended = nextState(hero, s => s.currentTurnId !== hero.id);
    await playHand(hero, room, [2, 4, 1, 1, 1, 1]);
    await ended;
    assert.equal(room.players[hero.id].lives, 3);
});

const saveData = save => JSON.parse(Buffer.from(save.split('.')[0], 'base64url').toString());

test("a fight picks up at the round it reached, so quitting redoes only that round (20 Nov, no save scumming)", async () => {
    const { hero, roomCode, room } = await tavernTable('Rounder');
    room.tavernRun.encounterIndex = fightOf('stason');
    server.resetTavernEncounter(roomCode);
    await sleep(30);
    room.players[hero.id].lives = 2;
    opponentAlwaysDusts(hero, room);
    const saved = waitFor(hero, 'autoSave', d => d && saveData(d.save).round, 6000);
    await playHand(hero, room, [2, 4, 6, 6, 5, 5]);
    const save = (await saved).save;
    assert.equal(saveData(save).round.n, 2);
    assert.equal(room.players.BOT_MOLAR.lives, 2);
    hero.disconnect();
    delete server.rooms[roomCode];
    const back = await join('Rounder', 'TVRN-RS1', { resume: save });
    const told = await waitFor(back, 'crawlResumed');
    assert.equal(told.round, 2);
    const r = server.rooms['TVRN-RS1'];
    assert.equal(r.tavernRun.encounterRound, 2);
    assert.equal(r.players.BOT_MOLAR.lives, 2, 'he is still a heart down');
    assert.equal(r.players[back.id].lives, 2, 'your hearts as they were');
    assert.equal(r.roundPlayers[0], 'BOT_MOLAR', 'round 2: he throws first');
});

test("a save of a run still being played at another table does not open a second copy (20 Nov)", async () => {
    const code = 'TVRN-LV1';
    const hero = await join('Twice', code);
    const first = await waitFor(hero, 'autoSave');
    const other = await join('Twice', 'TVRN-LV2', { resume: first.save });
    await waitFor(other, 'crawlLive');
    assert.ok(server.rooms[code], 'the first table plays on');
    // Once nobody sits at that table, the save opens, and the old table is retired.
    hero.disconnect();
    await sleep(80);
    const back = await join('Twice', 'TVRN-LV3', { resume: first.save });
    await waitFor(back, 'crawlResumed');
    assert.equal(server.rooms[code], undefined, 'the old table is gone');
});
