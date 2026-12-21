# Lirikin
Lyric visualizer for whatever is playing in Spotify (or any media app) on Android.
Reads the active media session through a NotificationListener (no Spotify login, works with free Spotify),
fetches synced lyrics from lrclib.net, and plays kinetic typography synced to the song position.

- Screens: setup (notification access, restricted-settings hint, demo), stage (fullscreen visualizer + auto-hiding HUD), search sheet, settings sheet, off screen.
- Styles (18): pop, karaoke, echo, letter, book, tunnel, neon, stack, type, split, chat, flip, marquee, wave, sticker, retro, rain, minimal (toggleable, optional shuffle).
- Controls: prev/play/next/seek through MediaController, per-song sync offset (±0.5s), power button exits app (music keeps playing).
- Palette: yellow #e3f20a, electric blue #2418e6, pink #ff2d95, ink #0b0a10. Fonts: Archivo Black, Inter, DM Serif Text.
- Saved: options, lyric cache (150 songs), offsets per song.
- Landscape (sensorLandscape), immersive, keep screen awake.
