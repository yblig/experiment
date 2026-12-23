# Masteran Kicau

Android app for training song birds ("masteran"): plays several bird-song MP3s at once on loop for hours, keeps going with the screen off (foreground media service + wake lock), and has a notification to stop it. Made for an older user: big type (Nunito 18px+), big buttons, warm cream (#f4efe1), forest green (#1d5c3c / #2f8f5b), sun yellow (#ffc845) play button.

Screens: one page. Status deck with a huge Putar / Berhenti button, up to 6 sound cards (bird, name, file, level meter, volume 0-150%, on/off), settings: mode (all together / one at a time every N minutes), auto stop, daily schedule, rest breaks, extra loud (gain + limiter), keep screen on.

Saved: MP3 files in IndexedDB, settings via Capacitor Preferences. No UI sounds on purpose, so the birds only hear the training songs.
