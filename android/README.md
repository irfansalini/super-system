# IPTV Player for Android

A simple Android app for watching live TV from an M3U playlist.

## Install
1. On your phone, open this repository's **Releases** page and tap **IPTV-Player.apk**.
2. Open the downloaded file. If Android asks, allow your browser to "install unknown apps".
3. Open **IPTV Player** and add your playlist.

The APK is built automatically by GitHub Actions (`.github/workflows/android.yml`) every time the code in `android/` changes.

## Features
- Load a playlist from a file, a link, pasted text, or an Xtream Codes login
- Tap an `.m3u` file in your file manager to open it in the app
- Search, group filters, and ★ favourites
- Full-screen player with next/previous channel buttons
- Picture-in-picture: press Home while watching to keep a small floating video
- Plays HLS (`.m3u8`), MPEG-TS, DASH and MP4 streams, including `http://` links
- Respects per-channel `User-Agent` / `Referer` (`#EXTVLCOPT` or `url|User-Agent=…`)

## Notes
- `app/debug.keystore` is a throw-away signing key (password `android`). It is committed so every build has the same signature, which lets new versions install over old ones. It is not secret; use your own key if you publish the app.
- To build locally, open the `android` folder in Android Studio and press Run.
