# YTM Rich Presence

A Firefox extension and native helper that display YouTube Music playback in Discord Rich Presence. The initial target is Firefox on Fedora with a regular Discord desktop installation.

## Current scope

- Track title and artist (artist used for the compact status text)
- Album name and album artwork when YouTube Music exposes them
- Discord's native track progress bar
- Clear the presence immediately when playback is paused

The extension uses Discord's native Rich Presence progress bar, anchoring both start and end timestamps to YouTube Music's actual playhead and track duration. It updates on track changes, seeks, and duration changes rather than periodically resetting the activity. The artist is selected as the compact status text. The expanded card's application name remains the static name configured in the Discord Developer Portal. Paused tracks are not shown.

Listen Together, Snap/Flatpak support, buttons, and a polished installer are intentionally out of scope for the first version.
For the MVP, use one YouTube Music tab at a time; multiple simultaneous tabs are not coordinated yet.

## Requirements

- Firefox 140 or newer (the extension declares Firefox's built-in data-collection consent and uses its `MAIN` content-script world)
- Node.js 18 or newer and npm
- Discord desktop running on the same Fedora user session
- A Discord application ID (not a bot token)

## Development setup

1. Create an application in the [Discord Developer Portal](https://discord.com/developers/applications) and copy its **Application ID**. Do not create or share a Discord user token.
2. Install the native helper dependencies:

   ```sh
   cd native-host
   npm install
   cd ..
   ```

3. Save your Discord application ID in the user config file:

   ```sh
   node scripts/configure-discord-app.mjs
   ```

4. Register the native helper for your Firefox add-on ID:

   ```sh
   node scripts/install-native-host.mjs
   ```

   The helper manifest is installed under `~/.mozilla/native-messaging-hosts/` and points at this checkout. Keep the checkout in place after installation; rerun the installer if you move it.

5. In Firefox, open `about:debugging#/runtime/this-firefox`, choose **Load Temporary Add-on…**, and select `extension/manifest.json`.
6. Open YouTube Music and play a track. Discord's **Display current activity as a status message** setting must be enabled.

The extension is temporarily loaded for development and will need to be loaded again after Firefox restarts. A signed XPI and end-user installer are future work.
The current Gecko add-on ID uses a development placeholder (`ytm-rich-presence@local.invalid`); choose the final ID before submitting to AMO.

## Uninstall the native helper registration

```sh
node scripts/uninstall-native-host.mjs
```

This removes only the Firefox native-host manifest installed by this project. It does not remove the checkout, npm dependencies, or Discord config.

## Tests

From the project root:

```sh
npm test
```

## Privacy and licensing

Track metadata is sent from the extension to the local native helper, then to the Discord desktop client to set Rich Presence. The manifest declares this as required `websiteContent` data because playback metadata is read from YouTube Music and passed to Discord. This initial version does not use a relay service. This project is licensed under the MIT License; see `LICENSE`. Review third-party dependency licenses before redistribution.
