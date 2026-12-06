# YTM Rich Presence

A Firefox extension and native helper that display YouTube Music playback in Discord Rich Presence. Version 1 targets Firefox desktop on Fedora and a regular Discord desktop installation.

## Current scope

- Track title and artist (artist used for the compact status text)
- Album name and album artwork when YouTube Music exposes them
- Discord's native track progress bar
- Clear the presence immediately when playback is paused

The extension uses Discord's native Rich Presence progress bar, anchoring both start and end timestamps to YouTube Music's actual playhead and track duration. It updates on track changes, seeks, and duration changes rather than periodically resetting the activity. The artist is selected as the compact status text. The expanded card's application name remains the static name configured in the Discord Developer Portal. Paused tracks are not shown.

Listen Together, Snap/Flatpak support, and presence buttons are intentionally out of scope for v1.
For the MVP, use one YouTube Music tab at a time; multiple simultaneous tabs are not coordinated yet.

## Requirements

- Firefox 140 or newer (the extension declares Firefox's built-in data-collection consent and uses its `MAIN` content-script world)
- Node.js 18 or newer and npm
- Discord desktop running on the same Fedora user session
- Discord desktop with the project's shared application ID (not a bot token)

## Development setup

1. Install the native helper:

   ```sh
   node scripts/install-native-host.mjs
   ```

   The installer copies the helper to `~/.local/share/ytm-rich-presence/native-host/`, installs its Node dependencies, and registers it under `~/.mozilla/native-messaging-hosts/`. Node.js 18+ and npm are required. Rerun the installer to update the helper.

   The helper uses the project's shared Discord Application ID, which is public and included in the source. If you are developing and want to override it with your own app, run:

   ```sh
   node scripts/configure-discord-app.mjs
   ```

2. In Firefox, open `about:debugging#/runtime/this-firefox`, choose **Load Temporary Add-on…**, and select `extension/manifest.json`.
3. Open YouTube Music and play a track. Discord's **Display current activity as a status message** setting must be enabled.

The extension is temporarily loaded for development and will need to be loaded again after Firefox restarts. For public installs, submit the XPI to AMO and install the native helper separately using the instructions above.

## Uninstall the native helper registration

```sh
node scripts/uninstall-native-host.mjs
```

This removes the Firefox native-host registration and the helper installed under `~/.local/share/ytm-rich-presence/`. It does not remove your optional Discord ID override in `~/.config/ytm-rich-presence/`.

## Tests

From the project root:

```sh
npm test
```

## Build the Firefox add-on

From the project root:

```sh
npx --yes web-ext lint --source-dir extension
npx --yes web-ext build --source-dir extension --artifacts-dir web-ext-artifacts
```

Upload the generated archive from `web-ext-artifacts/` to the [AMO Developer Hub](https://addons.mozilla.org/developers/). The archive contains only the extension; Firefox requires the native helper to be installed separately.

## Privacy and licensing

Track title, artist, album, artwork URL, playback position, and duration are read from YouTube Music and sent to the local native helper. The helper communicates with the Discord desktop client over local IPC. The extension has no analytics or project relay server; Discord processes and displays the activity under its own privacy policy. Firefox declares this as required `websiteContent` data. See [`privacy_policy.md`](privacy_policy.md) for details and `LICENSE` for the MIT license.
