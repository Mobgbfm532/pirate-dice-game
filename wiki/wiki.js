// The 2, 4, 24 wiki: one page, every entry from data-*.js (window.WIKI), routed by the hash (#/frak).
// Spoilers: an entry with `spoiler` ('portal', 'ship' or 'finale') is hidden until the reader reveals it,
// that one page or the whole place (localStorage.wikiReveal). Links to a hidden entry read [Redacted].
(function () {
    'use strict';
    const ART = '/next/';
    const entries = window.WIKI || [];
    const byId = Object.fromEntries(entries.map(e => [e.id, e]));
    const CATS = window.WIKI_CATS || [];

    const TIERS = {
        portal: { name: 'the Yawning Portal', short: 'Yawning Portal', rank: 1 },
        ship: { name: 'the Salty Swallow', short: 'Salty Swallow', rank: 2 },
        finale: { name: 'the end of the crawl', short: 'the finale', rank: 3 }
    };

    // ---- What the reader has chosen to see ----
    let reveal = {};
    try { reveal = JSON.parse(localStorage.getItem('wikiReveal') || '{}') || {}; } catch (e) { reveal = {}; }
    const saveReveal = () => { try { localStorage.setItem('wikiReveal', JSON.stringify(reveal)); } catch (e) { /* private mode */ } };
    // Revealing a tier reveals the ones before it too (you can't reach the ship without the Portal).
    const tierOpen = t => !t || Object.keys(TIERS).some(k => reveal['tier:' + k] && TIERS[k].rank >= TIERS[t].rank);
    const visible = e => !e.spoiler || tierOpen(e.spoiler) || !!reveal['page:' + e.id];
    function revealTier(t) { reveal['tier:' + t] = true; saveReveal(); }
    function hideAll() { reveal = {}; saveReveal(); }

    // ---- Text helpers ----
    const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
    function die(v, extra) {
        const n = parseInt(v, 10);
        const cls = ['die', 'd' + n];
        if (extra && extra.includes('k')) cls.push('kept');
        if (extra && extra.includes('x')) cls.push('gone');
        if (extra && extra.includes('h')) cls.push('hidden');
        const pips = extra && extra.includes('h') ? '<span class="q">?</span>' : Array.from({ length: n }, () => '<i></i>').join('');
        return `<span class="${cls.join(' ')}" aria-label="${extra && extra.includes('h') ? 'hidden die' : n}">${pips}</span>`;
    }
    // [[id]] / [[id|text]] links, {{dice:2k,4k,6,1}} rows of dice (k kept, x gone, h hidden), {{img:path|caption}}.
    function rich(html) {
        return String(html)
            .replace(/\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g, (m, id, text) => link(id.trim(), text))
            .replace(/\{\{dice:([^}]+)\}\}/g, (m, list) => `<span class="dice-row">${list.split(',').map(s => {
                s = s.trim();
                if (s === '|') return '<span class="dice-gap"></span>';
                return die(s.replace(/\D/g, ''), s.replace(/\d/g, ''));
            }).join('')}</span>`)
            .replace(/\{\{img:([^|}]+)(?:\|([^}]*))?\}\}/g, (m, src, cap) => figure({ src: src.trim(), caption: cap }));
    }
    function link(id, text) {
        const e = byId[id];
        const c = !e && CATS.find(x => x.id === id);
        if (c) return `<a href="#/cat/${id}">${text ? text : esc(c.title)}</a>`;
        if (!e) return text ? esc(text) : esc(id);
        if (!visible(e)) return `<a class="redacted" href="#/${id}" title="Spoiler: ${esc(TIERS[e.spoiler].name)}">[Redacted]</a>`;
        return `<a href="#/${id}">${text ? text : esc(e.title)}</a>`;
    }
    function figure(f) {
        const kind = f.kind || 'wide';
        return `<figure class="fig ${kind}"><img loading="lazy" src="${ART}${esc(f.src)}" alt="${esc(f.caption || '')}">${f.caption ? `<figcaption>${rich(f.caption)}</figcaption>` : ''}</figure>`;
    }
    function diceSheet(id, label) {
        const src = `${ART}textures/dice/${id}.webp`;
        const faces = [1, 2, 3, 4, 5, 6].map(n => {
            const col = (n - 1) % 3, row = n > 3 ? 1 : 0;
            return `<span class="sheet-face" style="background-image:url('${src}');background-position:${col * 50}% ${row * 100}%" aria-label="${n}"></span>`;
        }).join('');
        return `<div class="dice-sheet"><div class="faces">${faces}</div>${label ? `<p class="caption">${rich(label)}</p>` : ''}</div>`;
    }
    function seaStrip(label) {
        const src = `${ART}art/sea-die.webp`;
        const faces = [1, 2, 3, 4, 5, 6].map(n => `<span class="sheet-face sea" style="background-image:url('${src}');background-position:${(n - 1) * 20}% 0" aria-label="${n}"></span>`).join('');
        return `<div class="dice-sheet"><div class="faces">${faces}</div>${label ? `<p class="caption">${rich(label)}</p>` : ''}</div>`;
    }

    // ---- Pieces of the page ----
    const $ = s => document.querySelector(s);
    const main = $('#main'), nav = $('#nav'), search = $('#search');

    function thumb(e) {
        if (!e.img) return `<span class="thumb glyph">${e.glyph || '✦'}</span>`;
        return `<span class="thumb ${e.img.kind || 'icon'}"><img loading="lazy" src="${ART}${e.img.src}" alt=""></span>`;
    }
    function card(e) {
        if (!visible(e)) {
            return `<a class="card hidden-card" href="#/${e.id}"><span class="thumb glyph">?</span><span class="card-text"><strong>[Redacted]</strong><small>Spoiler: ${esc(TIERS[e.spoiler].name)}. Tap to choose.</small></span></a>`;
        }
        return `<a class="card" href="#/${e.id}">${thumb(e)}<span class="card-text"><strong>${esc(e.title)}</strong><small>${rich(e.summary || '')}</small></span></a>`;
    }

    function buildNav(current) {
        const q = search.value.trim();
        nav.innerHTML = CATS.map(c => {
            const list = entries.filter(e => e.cat === c.id);
            if (!list.length) return '';
            const open = current && current.cat === c.id;
            return `<details class="nav-cat" ${open ? 'open' : ''}><summary><span>${c.icon || ''}</span> ${esc(c.title)} <em>${list.length}</em></summary><ul>${list.map(e => {
                const label = visible(e) ? esc(e.title) : '<span class="redacted">[Redacted]</span>';
                return `<li><a href="#/${e.id}" class="${current && current.id === e.id ? 'here' : ''}">${label}</a></li>`;
            }).join('')}</ul></details>`;
        }).join('') + spoilerPanel();
        if (q) nav.querySelectorAll('details').forEach(d => { d.open = true; });
    }
    function spoilerPanel() {
        const level = ['finale', 'ship', 'portal'].find(t => reveal['tier:' + t]);
        const opt = (v, text) => `<label><input type="radio" name="spoil" value="${v}" ${((level || 'none') === v) ? 'checked' : ''}> ${text}</label>`;
        return `<div class="spoil-panel"><h3>Spoilers</h3><p>Show me everything up to:</p>
            ${opt('none', 'The Ghoul and Gourd')}${opt('portal', 'The Yawning Portal')}${opt('ship', 'The Salty Swallow')}${opt('finale', 'Everything, the ending too')}</div>`;
    }

    function article(e) {
        const cat = CATS.find(c => c.id === e.cat);
        const crumbs = `<nav class="crumbs"><a href="#/">Wiki</a> › <a href="#/cat/${e.cat}">${esc(cat ? cat.title : e.cat)}</a></nav>`;
        if (!visible(e)) {
            const t = TIERS[e.spoiler];
            return `${crumbs}<section class="gate"><div class="gate-seal">?</div><h1>[Redacted]</h1>
                <p>This page is about <strong>${esc(t.name)}</strong>${e.spoiler === 'finale' ? '' : ' and the people you meet there'}. If you haven't got that far in a Tavern Crawl, it may spoil the surprise.</p>
                <div class="gate-buttons"><button data-reveal-page="${e.id}">Show this page</button>
                <button class="alt" data-reveal-tier="${e.spoiler}">Show everything up to ${esc(t.short)}</button></div>
                <p class="small">You can change this any time under <em>Spoilers</em> in the menu.</p></section>`;
        }
        const facts = e.facts && e.facts.length ? `<table class="facts">${e.facts.map(([k, v]) => `<tr><th>${esc(k)}</th><td>${rich(v)}</td></tr>`).join('')}</table>` : '';
        const hero = e.img ? `<div class="infobox-img ${e.img.kind || 'icon'}"><img src="${ART}${e.img.src}" alt="${esc(e.title)}"></div>` : (e.glyph ? `<div class="infobox-img glyph-big">${e.glyph}</div>` : '');
        const infobox = hero || facts || e.dice ? `<aside class="infobox"><h2>${esc(e.title)}</h2>${hero}${e.caption ? `<p class="caption">${rich(e.caption)}</p>` : ''}${facts}${e.dice ? diceSheet(e.dice, e.diceLabel || 'Their dice') : ''}</aside>` : '';
        const gallery = e.gallery ? `<h2>Gallery</h2><div class="gallery">${e.gallery.map(g => figure(g)).join('')}</div>` : '';
        const related = (e.related || []).filter(id => byId[id]);
        const rel = related.length ? `<h2>See also</h2><div class="cards small">${related.map(id => card(byId[id])).join('')}</div>` : '';
        const inCat = entries.filter(x => x.cat === e.cat);
        const i = inCat.indexOf(e);
        const prev = inCat[i - 1], next = inCat[i + 1];
        const pager = `<nav class="pager">${prev ? `<a href="#/${prev.id}">‹ ${visible(prev) ? esc(prev.title) : '[Redacted]'}</a>` : '<span></span>'}${next ? `<a href="#/${next.id}">${visible(next) ? esc(next.title) : '[Redacted]'} ›</a>` : '<span></span>'}</nav>`;
        const tag = e.spoiler ? `<span class="tag">Spoiler: ${esc(TIERS[e.spoiler].short)}</span>` : '';
        let body = rich(e.body || '');
        body = body.replace(/\{\{sheet:([^}|]+)(?:\|([^}]*))?\}\}/g, (m, id, l) => diceSheet(id.trim(), l)).replace(/\{\{seadie(?:\|([^}]*))?\}\}/g, (m, l) => seaStrip(l));
        const list = e.list ? `<div class="cards">${e.list.filter(id => byId[id]).map(id => card(byId[id])).join('')}</div>` : '';
        return `${crumbs}<article class="entry">${tag}<h1>${esc(e.title)}</h1>${e.summary ? `<p class="lede">${rich(e.summary)}</p>` : ''}${infobox}<div class="body">${body}${list}</div>${gallery}${rel}</article>${pager}`;
    }

    function category(id) {
        const c = CATS.find(x => x.id === id);
        if (!c) return notFound();
        const list = entries.filter(e => e.cat === id);
        return `<nav class="crumbs"><a href="#/">Wiki</a> › ${esc(c.title)}</nav><article class="entry"><h1>${c.icon || ''} ${esc(c.title)}</h1><p class="lede">${rich(c.blurb || '')}</p></article><div class="cards">${list.map(card).join('')}</div>`;
    }

    function home() {
        const cats = CATS.map(c => {
            const n = entries.filter(e => e.cat === c.id).length;
            return `<a class="cat-tile" href="#/cat/${c.id}"${c.img ? ` style="--tile:url('${ART}${c.img}');--tile-pos:${c.pos || 'center'};--tile-size:${c.size || 'cover'}"` : ''}><span class="cat-icon">${c.icon || ''}</span><strong>${esc(c.title)}</strong><small>${n} ${n === 1 ? 'page' : 'pages'}</small></a>`;
        }).join('');
        const start = ['how-to-play', 'scoring', 'tavern-crawl', 'play-with-friends', 'tips'].filter(id => byId[id]).map(id => card(byId[id])).join('');
        return `<section class="hero" style="--hero:url('${ART}art/tavern.webp')">
                <img class="hero-logo" src="${ART}art/logo-celebration.webp" alt="2, 4, 24">
                <p class="tagline">Keep the 2. Keep the 4. Become a legend.</p>
                <p class="hero-text">The players' guide to <strong>2, 4, 24</strong>: the rules, every opponent of the Tavern Crawl, every Thonic, Elf Bar and keepsake, the places, the sea, and the tricks that win.</p>
                <div class="hero-buttons"><a class="btn" href="#/how-to-play">How to play</a><a class="btn alt" href="/next/">Play the game</a></div>
            </section>
            <h2 class="section-title">Start here</h2><div class="cards">${start}</div>
            <h2 class="section-title">Browse the wiki</h2><div class="cat-grid">${cats}</div>
            <p class="spoil-note">Later places, opponents and the ending are hidden until you choose to see them (<em>Spoilers</em>, in the menu). Nothing is hidden about the first tavern.</p>`;
    }

    function searchResults(q) {
        const words = q.toLowerCase().split(/\s+/).filter(Boolean);
        // Only what the page shows: a link reads as its text, or nothing when it leads to a hidden page.
        const seen = s => String(s || '').replace(/\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g, (m, id, t) => {
            const target = byId[id.trim()];
            return target && !visible(target) ? ' ' : (t || (target ? target.title : id));
        });
        const text = e => seen([e.title, e.aka, e.summary, e.body, ...(e.facts || []).map(f => f[1])].join(' ')).replace(/<[^>]+>|\{\{[^}]*\}\}/g, ' ').toLowerCase();
        const hits = entries.filter(e => words.every(w => text(e).includes(w)));
        const shown = hits.filter(visible);
        const hidden = hits.length - shown.length;
        shown.sort((a, b) => (b.title.toLowerCase().includes(words[0]) ? 1 : 0) - (a.title.toLowerCase().includes(words[0]) ? 1 : 0));
        return `<nav class="crumbs"><a href="#/">Wiki</a> › Search</nav><article class="entry"><h1>Search: “${esc(q)}”</h1><p class="lede">${shown.length ? `${shown.length} ${shown.length === 1 ? 'page' : 'pages'}` : 'Nothing found'}${hidden ? `, and ${hidden} more behind spoilers` : ''}.</p></article><div class="cards">${shown.map(card).join('')}</div>`;
    }
    function notFound() {
        return `<article class="entry"><h1>Lost in the tavern</h1><p class="lede">There's no page here. Try the search, or <a href="#/">go back to the start</a>.</p></article>`;
    }

    // ---- Routing ----
    function route() {
        const hash = decodeURIComponent(location.hash.replace(/^#\/?/, ''));
        const q = search.value.trim();
        let current = null, html;
        if (hash.startsWith('search/')) html = searchResults(hash.slice(7));
        else if (hash.startsWith('cat/')) { html = category(hash.slice(4)); current = { cat: hash.slice(4) }; }
        else if (!hash) html = home();
        else if (byId[hash]) { current = byId[hash]; html = article(current); }
        else html = notFound();
        main.innerHTML = html;
        buildNav(current);
        const e = current && current.title ? current : null;
        document.title = e ? `${visible(e) ? e.title : '[Redacted]'} · 2, 4, 24 Wiki` : '2, 4, 24 Wiki';
        if (!hash.startsWith('search/') && q && document.activeElement !== search) search.value = '';
        document.body.classList.remove('menu-open');
        if (!route.keepScroll) window.scrollTo(0, 0);
        route.keepScroll = false;
    }
    window.addEventListener('hashchange', route);

    let typing;
    search.addEventListener('input', () => {
        clearTimeout(typing);
        typing = setTimeout(() => {
            const q = search.value.trim();
            if (q.length >= 2) location.hash = '#/search/' + encodeURIComponent(q);
            else if (!q && location.hash.startsWith('#/search/')) location.hash = '#/';
        }, 180);
    });
    search.addEventListener('keydown', ev => { if (ev.key === 'Escape') { search.value = ''; location.hash = '#/'; } });

    document.addEventListener('click', ev => {
        const page = ev.target.closest('[data-reveal-page]');
        const tier = ev.target.closest('[data-reveal-tier]');
        if (page) { reveal['page:' + page.dataset.revealPage] = true; saveReveal(); route.keepScroll = true; route(); }
        if (tier) { revealTier(tier.dataset.revealTier); route.keepScroll = true; route(); }
        if (ev.target.closest('#menu-button')) document.body.classList.toggle('menu-open');
        if (ev.target.closest('#scrim')) document.body.classList.remove('menu-open');
    });
    document.addEventListener('change', ev => {
        if (ev.target.name !== 'spoil') return;
        // Choosing a place starts afresh: "The Ghoul and Gourd" hides every page shown one at a time too.
        reveal = {};
        if (ev.target.value !== 'none') revealTier(ev.target.value); else saveReveal();
        route.keepScroll = true;
        route();
        document.body.classList.add('menu-open');
    });
    window.WIKI_DEBUG = { entries, byId, hideAll };
    route();
})();
