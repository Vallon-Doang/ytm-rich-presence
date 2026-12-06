'use strict';

function cleanText(value, maxLength = 128) {
  return typeof value === 'string' ? value.trim().slice(0, maxLength) : '';
}

function safeArtworkUrl(value) {
  if (typeof value !== 'string' || value.length > 2048) return null;
  try {
    const url = new URL(value);
    return url.protocol === 'https:' ? url.href : null;
  } catch (_error) {
    return null;
  }
}

function createDiscordActivity(input, now = Date.now()) {
  if (!input || typeof input !== 'object') return null;
  const title = cleanText(input.title);
  const artist = cleanText(input.artist);
  if (!title || !artist || input.isPlaying !== true) return null;

  const currentTime = Number.isFinite(input.currentTime) && input.currentTime > 0 ? input.currentTime : 0;
  const duration = Number.isFinite(input.duration) && input.duration > 0 ? input.duration : 0;
  const artwork = safeArtworkUrl(input.artwork);
  const activity = {
    details: title,
    state: artist,
    statusDisplayType: 1,
    type: 2
  };

  const album = cleanText(input.album);
  if (album) activity.largeImageText = album;
  if (artwork) activity.largeImageKey = artwork;
  if (input.hasPosition !== false && duration > currentTime) {
    activity.startTimestamp = Math.floor(now - currentTime * 1000);
    activity.endTimestamp = Math.floor(now + (duration - currentTime) * 1000);
  }

  return activity;
}

function validateActivityInput(input) {
  if (!input || typeof input !== 'object') return null;
  const title = cleanText(input.title, 256);
  const artist = cleanText(input.artist, 256);
  if (!title || !artist) return null;

  return {
    title,
    artist,
    album: cleanText(input.album, 256) || null,
    artwork: safeArtworkUrl(input.artwork),
    isPlaying: input.isPlaying === true,
    currentTime: Number.isFinite(input.currentTime) ? Math.max(0, input.currentTime) : 0,
    duration: Number.isFinite(input.duration) ? Math.max(0, input.duration) : 0,
    hasPosition: input.hasPosition !== false
  };
}

async function applyDiscordActivity(user, input) {
  if (!user) throw new Error('Discord RPC user is not ready');
  if (input === null || input.isPlaying !== true) {
    if (typeof user.clearActivity !== 'function') {
      throw new Error('Discord RPC client does not support clearActivity');
    }
    return user.clearActivity();
  }
  if (typeof user.setActivity !== 'function') {
    throw new Error('Discord RPC client does not support setActivity');
  }
  return user.setActivity(createDiscordActivity(input));
}

module.exports = { createDiscordActivity, validateActivityInput, safeArtworkUrl, applyDiscordActivity };
