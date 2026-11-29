# Nada Tiles — design notes

**Concept.** A Magic-Tiles-style 4-lane rhythm game where players also *create*: upload an MP3,
let Auto Tiling chart it, fine-tune in a note editor (or record taps live), then publish to a
public Market where anyone can play, like and download it.

Interpretation of the brief ("app kaya video ini … banyak anim … upload mp3 … contoh lagu …
atur notes sendiri … auto tiling … marketplace publik … repo experiment"):
Android APK built from `yblig/experiment` (folder `nada-tiles/`), backend on Vercel
(`nada-tiles` project, functions in `api/`, Vercel Blob store `nada-tiles-market`).
The same web build is deployed at the Vercel URL, so shared links open in a browser.

## Core loop
Tap the "MULAI" tile → tiles fall in sync with the audio clock → tap / hold → stars at 1/3, 2/3,
end (background palette shifts at every star, e.g. sunset → candy → neon) → crowns for accuracy.
Miss or wrong tap = fail (record-scratch slowdown, red blink, scroll-back), one free revive.
Mode Santai = no fail.

## Screens
Onboarding (3 slides + name) · Lagu (featured carousel, filters, list) · Song sheet (speed, santai,
play, edit/remix, publish, delete) · Play (loading, ready, countdown, pause, revive, results with
confetti) · Studio (Upload+Auto Tiling, Rekam Ketukan, Komposisi Piano, Karyaku) · Editor
(scroll timeline, waveform, beat grid/snap, add/erase/hold-draw, selection panel, pitch keyboard,
record pads, auto-tile all/from playhead/30 s, info: BPM tap-tempo/offset/theme, undo/redo,
test-play from playhead, autosave) · Market (search, sort, cards with likes/plays/downloads,
detail, download, like, share) · Publish sheet · Settings (volumes, haptics, hit sound, speed,
santai, latency slider + calibration).

## Auto Tiling (src/core/autotile.js)
Multi-band spectral flux → tempo by autocorrelation + whole-song comb refinement → adaptive
peak picking → snap to grid → density per difficulty (Santai/Normal/Susah/Gila) → chords on the
strongest hits → holds where RMS sustains → lane assignment following spectral-centroid contour,
never overlapping tiles in a lane.

## Art direction
Night-neon UI: bg #0b0920, accents pink #ff4fa3 / purple #8b5cff / cyan #3fe0ff / yellow #ffd23f.
Fonts Fredoka (display) + Nunito (body). Gameplay themes in src/core/themes.js (Senja, Neon,
Samudra, Galaksi, Permen, Hutan) with procedural scenes (city skyline with lit windows, waves,
stars, bubbles, mountains), beat-pulsing glow orb, rays, bokeh, equalizer from the audio analyser.

## Audio
SFX spec in audio/sfx.json (sfx.mjs). Menu music: chill 90 bpm seed 4. Example tracks:
neon-rush (upbeat 128, seed 5, 40 bars), pixel-hearts (retro 140, seed 8), midnight-drive
(action 150, seed 3), charted by `node tools/build-examples.mjs`. Piano songs use the WebAudio
piano in src/core/piano.js (additive partials + hammer + convolution reverb).

## Saved data
IndexedDB: songs + audio blobs. Preferences/localStorage: settings, best scores, likes, device id.

## Marketplace API (api/)
GET /api/songs · POST /api/publish (start/finish) · PUT|GET /api/chunk (3 MB audio chunks / proxy)
· POST /api/stat (like/unlike/play/download, one per device) · DELETE /api/song (owner key).
Song id = sha256(owner key)[0..12], so ownership is checked without storing secrets.
