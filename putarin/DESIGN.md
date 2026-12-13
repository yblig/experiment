# Putarin

Music player app (Android APK + web) in the style of a streaming app. Dark warm charcoal (#0e0d10) with a coral accent (#ff4f7b), Figtree type.

## Music sources
- **Deezer API** (JSONP, no key): search, Top Indonesia (playlist 1116188761), Top Global, genres, artist/album pages, artist radio. Plays the official 30-second previews only.
- **Audius API**: full-length songs that artists upload for free streaming.
- **Own MP3 files** stored in IndexedDB.
- **lrclib.net** for lyrics; Whisper tiny in a worker as a fallback lyric detector.
- Full versions of mainstream songs open in YouTube Music / Spotify / YouTube / Deezer.

## Screens
Beranda (greeting, recent, Toby Fox section, mixes, charts, Audius, popular artists, genres), Cari (songs, artists, albums, Audius, library), Pustaka (library lists, smart playlists, playlists), artist, album, genre, chart, radio, mix, full-screen player, lyrics (view/edit/tap sync), queue, settings, onboarding (favorite artists, Toby Fox preselected).

## Saved
Songs (local blobs + saved online tracks), likes, playlists, plays/history, settings, favorite artists, search history.
