<div align="center">

# Rage Run

**A colorful arcade platformer where the island has a few surprises.**

Explore 100 courses across 10 worlds, master shifting terrain, and chase your best times.

![Rage Run island homepage](screenshots/homepage.jpg)

![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=flat-square&logo=typescript&logoColor=white)
![Phaser](https://img.shields.io/badge/Phaser_3-1A1A2E?style=flat-square)
![Vite](https://img.shields.io/badge/Vite-646CFF?style=flat-square&logo=vite&logoColor=white)

</div>

## Explore the game

- **Island atlas** with animated water, winding paths and selectable level gates
- **100 courses** featuring platforming, underwater sections, flight, vertical climbs and boss encounters
- **Learnable traps** including collapsing floors, moving platforms and hidden routes
- **Instant retries** with checkpoints, collectibles, achievements and local speed records
- **Original pixel art and synthesized chiptune audio** with independent music and effects controls
- **Desktop and touch controls**, plus optional cosmetic unlocks

## Quick start

Requires Node.js 22.18 or newer.

```sh
npm install
npm run dev
```

Open the local address shown in the terminal. Select a gate on the island and choose **Play level**.

## Launch

Install Node.js 22.18 or newer and npm, then run

```sh
npm install
npm run dev
```

Open the local address printed by Vite. The server also listens on your local network for device testing. Browser audio starts after your first interaction.

For a production build and local preview

```sh
npm run build
npm run preview
```

The output is in `dist/`.

## Play

- Move with A/D or the left and right arrows.
- Jump with W, the up arrow or Space. Hold to jump higher. In water, hold up or jump to swim and use S/down to dive.
- Flight courses advance automatically. Tap jump to flap and hold left to reverse.
- Pause with Esc or P, restart with R, and toggle audio with M.
- On touch devices, use the on-screen direction and jump buttons. Two fingers can be used together.
- Teal-marked lifts move and carry you. Triggered floors flash before shifting. Cracked floors collapse after a short delay. Flickering platforms disappear after contact. Nearby hidden ledges become visible. Warning marks precede surprise enemies.
- Checkpoints persist for the current attempt. Boss exits require three cores. Finish a level to unlock the next one and record its time.

Settings, unlocked levels, best times, earned achievements, gems and equipped cosmetics are saved in the browser's local storage. Gems are banked on completion. Clearing site data removes local progress. There is no account or cloud sync in the default build.

The island's level panel sits beside the map on desktop and below it on smaller screens. Select a locked gate to inspect its requirements. Music and effects have independent volume controls in Settings.

The supplied images informed the side-view composition and island navigation. The supplied video contained mixed audio, so an isolated jump pitch could not be established confidently. The game uses an original 120 ms rising square-wave glide for accepted jumps, with separate landing and other effects. No supplied recording or image is distributed in the game.

## Project structure

- `src/levels/index.ts` defines the ten world themes and deterministic level builder.
- `src/levels/recipes.ts` contains the 100 authored course names and encounter sequences.
- `src/systems/simulation.ts` contains fixed-step movement, collisions, traps, enemies, checkpoints and boss logic.
- `src/scenes/GameScene.ts` renders the game in Phaser's Canvas renderer.
- `src/art/pixels.ts` draws original pixel artwork for the game and interface.
- `src/art/island.ts` draws the animated island, and `src/ui/atlas.ts` connects its gates to the level panel.
- `src/audio/synth.ts` synthesizes the soundtrack and sound effects with Web Audio.
- `src/systems/save.ts` handles versioned local saves and progression.
- `src/main.ts` and `src/style.css` implement the responsive interface.
- `src/services/commerce.ts` defines the optional host integrations.
- `tests/` contains simulation and browser checks.

## Edit levels

Each level has an ID from 1 through 100. World and difficulty are derived from that ID. The generator uses a seeded random number generator so a course stays identical across runs.

Edit a course sequence in `src/levels/recipes.ts` to change its encounters. Each letter selects a section type in the builder. In platforming courses N is a normal landing, X a spike, C a collapsing floor, H a hidden upper route, D a decoy, B a moving bridge, M a lift, S a triggered shift, and P a patrol. Flight and climb courses interpret the letters as gate or ledge variations.

Edit `makeLevel` in `src/levels/index.ts` to change platform positions, gaps, hazards, enemy patrols, collectible locations, checkpoints, exit positions or par times. Platforms accept optional `motion` and `shift` settings. A shift activates when the player crosses `triggerX`, waits for `delay` seconds, then moves by `dx` and `dy` over `duration` seconds. Coordinates are in logical pixels with Y increasing downward. Platform kinds are `solid`, `crumble`, `fake` and `hidden`. Flight gates are solid blocks. Climb platforms and fake/hidden ledges are one-way. The `Level` type documents the editable data.

Movement constants live in `MOTION`. Changes to physics or geometry can affect reachability. Run the tests after editing.

## Verify

```sh
npm test
```

The simulation suite checks all 100 level definitions, searches for death-free routes through platforming courses, and plays flight, water and climb courses with automated inputs. It also checks respawning, checkpoints, progression, best times and storage failures.

For browser checks, install Chrome or Chromium and run

```sh
npm run test:browser
```

If the browser is installed in a nonstandard location, set `CHROME_PATH` to its executable. The test starts a temporary Vite server on port 4175. It checks keyboard completion, the victory screen, saves, audio generation and settings, menu navigation, cosmetic unlocks and multi-touch input. It requires a local browser and permission to open a local port.

## Deploy

1. Run `npm ci` to install the locked dependencies.
2. Run `npm test` and `npm run build`.
3. Upload the contents of `dist/` to a static web host, with `index.html` at the site root or project subdirectory. Vite uses relative asset paths.
4. Serve the site over HTTPS. No application server or routing rewrites are needed.
5. Open the deployed page on desktop and mobile, check audio after a tap, and confirm that a completed level persists after reload.

A static-host build can use `npm install && npm run build` and publish `dist`. Configure the host's deployment account and domain separately. Never place secrets in the published directory.

## Cosmetics and optional services

All 100 levels are free. Sunset Runner is included, Lagoon Runner unlocks after collecting 20 unique gems, and Prism Runner is a clearly labeled simulated premium unlock in the default build. The demo never charges money or requests payment details.

A host can optionally provide `window.RageRunServices` before the app module loads. Its TypeScript contract is in `src/services/commerce.ts`.

- `eligibility()` returns whether purchases and contextual sponsorships are permitted for the current user and region.
- `catalog()` supplies the `prism-runner` SKU and its user-visible price label.
- `entitlements()` returns server-verified owned SKUs. The game restores the premium skin from this list.
- `purchase(sku)` opens the provider's explicit checkout flow and returns true only after server verification. Cancellation returns false.
- `renderContextualAd(container, 'world-map')` renders a clearly labeled sponsor placement on the world map only after eligibility and the user's opt-in. No ads load in the default build.

Connect a payment provider and a backend that verifies receipts, authenticates users, handles refunds and returns entitlements. Configure provider credentials on that backend. The client-side adapter and local save are not a security boundary. A real integration requires your provider account, product configuration and server credentials.

For sponsorships, connect a provider that supports contextual, age-appropriate delivery and enforces applicable consent, age and regional requirements. Do not use behavioral targeting for minors. Leave the integration disabled where eligibility or consent is uncertain. The host must handle privacy disclosures, consent withdrawal and ad-provider compliance. No advertising SDK or tracking is included.

## Artwork and licenses

The pixel sprites, scenery, procedural level layouts, melodies and synthesized effects are authored in this project. No external art, recordings, fonts or copyrighted game assets are bundled. The system font stack uses fonts already installed on the player's device.

Phaser and its bundled EventEmitter3 dependency use the MIT license. Their notices are in `public/licenses/` and are copied into the production build. Build tools and testing libraries retain their respective package licenses. Preserve applicable notices when distributing the game. Before commercial release, review the game name, branding, platform terms and any services you add for your target markets.
