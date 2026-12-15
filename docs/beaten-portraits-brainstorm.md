# Beaten portraits (brainstorm, 27 Nov)

The user's wish: every opponent's portrait on the result screens shows a beaten-up face, like the loser
portraits in the old Street Fighter games (same pose and framing as the fighter's usual portrait, but a
black eye, a swollen cheek, a split lip, a bloody nose, cuts, sweat, a dazed look, torn clothes).

## Where they would show

- **The fight's summary** (`FightWon` in Hud.tsx, `.won-portrait`): the big round portrait of the
  opponent just beaten. The main place.
- **The run-over screen's line of opponents** (`.crawl-path` in Hud.tsx): the small portraits with a ✓,
  for each one beaten in that run. The one who ended your run stays clean (or could look smug).
- Maybe later: the Hall of Legends' nemesis line, the trailer's line-up.

## Ways to do it

1. **Paint a beaten version of each bust (recommended).** This is how Street Fighter did it: a second
   hand-drawn portrait, the same pose, the face changed. Only a painting can change the expression
   itself (eye swollen shut, mouth hanging open, eyes unfocused). Use each current bust as the
   reference image in the art tool's edit mode, so the pose, framing and lighting stay the same; then
   the existing crop numbers (`PORTRAITS` in portraits.ts) still fit and nothing has to be re-framed.
   The `art-import` agent cuts each one out like the busts. Code: a beaten lookup beside `portraitFor`,
   falling back to the normal bust for anyone not painted yet, so they can arrive one at a time.
   Cost: fifteen paintings (Martha needs only her own face, not her three disguises).

2. **Effects on the existing portrait, no new art.** Desaturated and darkened, a red flash, painted-on
   bruise blotches and a sticking plaster placed at the face (the framing already knows where each
   face is), a crack across the frame, a little shake as it appears, a "K.O." stamp. Quick, all fifteen
   at once, but the expression doesn't change: it reads as "damaged picture", not "beaten fighter".

3. **Both:** the effects (shake, red flash, stamp) as the portrait appears, on top of the painted
   beaten face. The painting carries the expression, the effects carry the impact.

## A prompt for the paintings

Attach the opponent's current bust as the image to edit, then:

> Edit this portrait. Keep the exact same character, pose, framing, camera angle, lighting, painting
> style and background. Show them just after losing a brutal tavern brawl, in the style of a 1990s
> arcade fighting game's defeated-fighter portrait: one eye swollen half shut and purple, bruised
> cheekbone, split bleeding lip, a trickle of blood from the nose, small cuts on the brow, sweat,
> dishevelled hair, a torn collar, a dazed and humiliated expression looking slightly away. Comical
> and exaggerated rather than gory. Flat magenta background.

For the non-human ones (Áéd, Klarg, Røkr), the same in their own terms: a cracked horn or chipped
scales, a dented helmet, a bent tusk, a missing tooth.

## Open

- Which way (1, 2 or 3)? Claude's pick: 3, with the paintings arriving one at a time.
- On the run-over screen too, or only the fight's summary?
- Should the one who ended your run look smug (a second painting each, as Street Fighter's winners did)?
