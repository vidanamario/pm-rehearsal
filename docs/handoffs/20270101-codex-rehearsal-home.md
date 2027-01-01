# PM Rehearsal homepage and Advanced mode

The [homepage](https://vidanamario.github.io/pm-rehearsal/) now serves the simplified interface from index.html. Select a part and song, or choose **Advanced mode** in the top right for the [original V7.2 room](https://vidanamario.github.io/pm-rehearsal/advanced.html). **Simple mode** takes you back. Switching pages restarts the session.

The previous rehearsal.html link redirects to the homepage and retains query parameters and fragments. Guitar Study returns to Advanced mode. A study opened from disk links to the hosted Advanced page because playback of recordings requires HTTP.

## Verification

- All 16 Node tests passed. The two modes use the same engine, arrangements and characters.
- The Chromium suite in tests/browser.py passed with all nine tracks using silent buffers. It checked navigation, the local study link, WebGL fallback, all three guitars and pick contacts.
- In a local HTTP preview, both desktop and phone-sized Chromium windows passed navigation, song selection, speed, loop, mute and camera checks. The homepage header fit at widths from 320 to 1366 pixels.
- The recordings and song data did not change. No physical phone or recorded audio was used in these checks.

For a local preview, serve the repository over HTTP. Include ui/ if using sparse checkout. The original audio/ directory is needed for actual playback.
