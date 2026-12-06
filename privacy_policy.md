# Privacy Policy

Last updated: December 6, 2026

YTM Rich Presence reads the currently playing track's title, artist, album, artwork URL, playback position, and duration from `music.youtube.com` so it can display that activity in Discord.

The Firefox extension sends this playback information to the native helper installed on the same computer. The helper communicates with the Discord desktop client over local IPC. Discord then processes and displays the activity according to [Discord's Privacy Policy](https://discord.com/privacy).

YTM Rich Presence does not operate a server, analytics service, or relay, and does not collect Discord login credentials or user tokens. Playback data is held in memory by the helper while the activity is active; the extension does not persist track history. An optional Discord Application ID override is stored locally in `~/.config/ytm-rich-presence/config.json`.

To stop sharing activity, pause playback (which clears the activity), disable or remove the extension, and optionally run `node scripts/uninstall-native-host.mjs` to unregister and remove the native helper.
