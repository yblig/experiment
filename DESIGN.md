# Petak.io — design
Interpretation: a faithful "paper.io 2"-style territory game (own name, own art), zero ads,
with the things players keep asking for in Play Store reviews: real play-with-friends,
pause, mini map + zoomed-out map view, power-ups, more modes, free revive, no lost progress.

## Pitch
Steer a cube around a round arena. Leave your land and you draw a trail; come back and
everything inside the loop becomes yours. Cross someone's trail and they're out — but
if anyone touches *your* trail first, you're out. No ads, ever.

## Review findings that shaped features
- Ads everywhere, ads mid-game, ads after every death → no ads, no network needed solo.
- Progress lost after an ad / app switch → auto-pause on background, stats saved instantly.
- "Not real multiplayer", "group to play with friends" → online rooms with a 5-letter code (PeerJS/WebRTC) + local 2-player split screen.
- "Pause and zoom out to see who's destroying" → pause menu with full-map view; mini map in HUD.
- "Please add a mini map" → live mini map.
- "Power-ups (speed, second chance)" → Power-Up mode: Ngebut, Perisai, Nyawa+1, Bom Cat.
- "Always the same mode, gets boring" → Klasik, Power-Up, Adu 3 Menit, Main Berdua, Online.
- "Territory suddenly disappears" → deterministic grid rules, spawn protection.
- Grindy skins → every skin unlockable with coins earned by playing + daily gift.

## Core loop
Leave land → draw loop (risk grows with trail length) → return → land fills with a satisfying
pop → steal others' land, cut their trails → climb the leaderboard → die → free continue.

## Screens & flow
Boot → Title (animated arena behind) → Mode select → Game ⇄ Pause → Results → Title
Title also: Skins (shop), Settings, How to play, Online (Create / Join room → Lobby).
Back button: Game → Pause; Pause → resume; overlays → close; Title → press twice to exit.

## Mechanics
- Grid 320×320 cells, arena circle radius 150 cells. Cube ≈ 2.2 cells, speed 10 cells/s,
  turn rate 7 rad/s, free 360° steering (drag anywhere = floating joystick; WASD/arrows).
- Trail stamped as a disc (r 1.25) while outside own land. Returning closes the loop:
  trail → land, enclosed cells (flood fill from bbox border) → land (stolen from others).
- Death: someone touches your trail, head-on with bigger player, or all your land is taken.
  Touching your own trail is harmless (user request). Cutting someone's trail (or winning a
  head-on) hands their whole land + trail to the killer (user request). Spawn protection 2 s.
- Power-ups: Ngebut ×1.5 speed 5 s · Perisai 6 s (your trail can't be cut) · Nyawa+1
  (die → respawn on your land) · Bom Cat (instantly paint a circle around you).
- Adu 3 Menit: biggest land when timer ends wins; respawn after death.
- Online: host simulates, clients send steering; 20 Hz snapshots, grid deltas RLE.
  Any player can pause the room (3-2-1 resume). Host can add bots and toggle power-ups.

- Edge boost (user request): within 6.5 cells of the arena wall you speed up to x1.45; the
  wall lane glows gold under you.
- Win at 95% land (bots can't spawn on owned land, so it's reachable) → whole map becomes
  yours → WAKTU BONUS: 10 s golden arena full of coins; Orb Magnet pulls coins within 26 cells
  for 2.5 s, Orb Waktu adds +2 s. Coins collected are added to the reward (user request).

## Progression
Coins = land% ×2 + kills ×5 + seconds/10. ~45 skins (colors, characters, real-texture
skins: kayu, jeans, bata, besi…), prices 0–600. Daily gift +60. Stats: best %, kills, games.
Bot difficulty: Santai / Normal / Jago.

## Art direction
Bright candy arcade like the reference: pale arena floor, saturated slabs with a darker
front edge, translucent trails, grassy outside (real CC0 Poly Haven textures), chunky
Lilita One headings with navy outline, Fredoka body. Palette: navy #1b2a6b, sky #3fb8ff,
sun #ffc83d, pink #ff5d9e, mint #3fe0b0, floor #eef3fb.

## Audio
SFX from myinstants.com (trimmed/normalized): tap, pop, bubble, confetti, coin, whoosh,
swoosh, kill (vine boom), boom, die (trombone), victory, newbest, powerup, ding, boing,
splash, buzz, buy, wow. Music generated: title happy 112 bpm seed 7, game upbeat 128 seed 11.

## Save data
coins, owned skins, selected skin, name, settings (music, sfx, haptics, quality, joystick
side, bot level), stats (best%, kills, games), daily gift date.
