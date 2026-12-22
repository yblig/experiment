# Lirikin
Lyric visualizer for whatever is playing in Spotify (or any media app) on Android.
Reads the active media session through a NotificationListener (no Spotify login, works with free Spotify),
fetches synced lyrics from lrclib.net, and plays kinetic typography synced to the song position.

- Screens: setup (notification access, restricted-settings hint, demo), stage (fullscreen visualizer + auto-hiding HUD), search sheet, settings sheet, off screen.
- Templates (43): see STYLES in src/scenes.js. Lock a template globally or per song, shuffle, recommended set.
- Controls: prev/play/next/seek through MediaController, per-song sync offset (±0.5s), power button exits app (music keeps playing).
- Palette: yellow #e3f20a, electric blue #2418e6, pink #ff2d95, ink #0b0a10. Fonts: Archivo Black, Inter, DM Serif Text.
- Saved: options, lyric cache (150 songs), offsets per song.
- Landscape (sensorLandscape), immersive, keep screen awake.
- v2 features: floating lyric overlay over games (OverlayService, foreground specialUse, fetches lrclib itself), album art + accent colour, full lyric text, template lock, text size, font choice + caps, next-line preview, sleep timer (also in overlay), song history, own photo background, line-change wipe.
- v2.1 Minecraft: MinecraftLink.java is a tiny loopback WebSocket server (port 19555) inside OverlayService. Minecraft Bedrock joins with /connect 127.0.0.1:19555; song and lines go out as `scriptevent lirik:lagu|baris|info|menu|mati`, chat lines starting with ! come back as controls. The add-on "Lirik Spotify" draws them. The bubble hides while the game is connected.
