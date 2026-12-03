# Argentum's Apothecary (prototype)

A cozy fantasy shop game starring Argentum, a merchant dragon: gather reagents, brew potions, sell them at the counter, and spend the coins on upgrades, new recipes and magic familiars.

Run it: `node tools/serve.js 8080` from the repo root, then open http://localhost:8080/games/apothecary/

## Controls
- **Phone:** tap the ground to walk; tap a thing to walk over and use it. The big button uses whatever you're standing next to.
- **Keyboard:** WASD / arrows to walk, E or Space to use, B for the satchel, Esc to close a panel.

## First five minutes
A hint under the coins always says what to do next. It lists the starter ingredients you're still missing for a Mending Draught and shows "Brewing…" while the cauldron works. After that it points you to the counter, then the satchel upgrade, then an optional scroll to save for. A soft gold ring marks the next station, with an arrow at the screen edge when it's offscreen. The first customer waits patiently for a Mending Draught until your first sale. Tap a door's art or its sign to walk through it, and tap a customer's order bubble to serve them.

Playtest: `node games/apothecary/tests/playtest.cjs chromium touch /tmp/shots` (and `desktop`) replays a fresh save with real taps: gather, brew, a mismatched order, serve, upgrade, Market Street, reload.

## The loop
- **Back Garden** (back door): Mintleaf, Glowcaps and Statice in the beds, Dewdrops at the pond. Plants regrow.
- **Forest** (past the garden gate, needs the Moth lantern): Jade Ixia.
- **Market Street** (front door): Honeycomb, Ember salt and Stardust stalls, plus the scroll seller for new recipes.
- **Shop:** brew at the cauldron, serve customers at the counter (quick service tips 20%), upgrades at the workbench, familiars at the rune circle, the recipe book on the lectern.

10 potions to discover: 6 to sell and 4 spells to drink (Swiftstep, Bloomcall, Silvertongue, Familiar's Lullaby).

Familiars: Pip the frog (runs the counter), Lumen the moth (gathers), Tuft the owl (street errands), Cinder the salamander (re-brews your last recipe).

Progress saves to localStorage. Tuning lives in `js/data.js`. Console helpers: `__apothecary.coins(500)`, `__apothecary.give('ixia', 5)`, `__apothecary.reset()`.

