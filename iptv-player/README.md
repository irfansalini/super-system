# IPTV Player

A one-file web app for watching live TV from an M3U playlist.

## How to use
1. Download `index.html` and double-click it to open it in Chrome, Edge or Firefox.
2. Load a playlist in one of three ways:
   - **File**: pick a `.m3u` file from your computer.
   - **URL**: paste a playlist link.
   - **Paste**: paste the playlist text, or a single stream link.
3. Click a channel to watch it. You can search, filter by group, mark favourites with ★, and switch channels with Prev/Next or the ↑/↓ keys. Press `f` for fullscreen.

The app remembers your last playlist and your favourites.

## If a channel won't play
Browsers have stricter rules than apps like VLC:
- **CORS**: many IPTV servers only allow apps to play their streams, not websites.
- **http on an https page**: if you host this page on an `https://` site, browsers block `http://` streams. Opening the file straight from your computer avoids this.
- The channel may simply be offline. Free playlists go stale quickly.

In those cases, press **Copy link** and paste the link into VLC (Media → Open Network Stream).
